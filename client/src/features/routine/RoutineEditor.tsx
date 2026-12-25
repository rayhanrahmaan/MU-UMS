import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CircleCheck } from 'lucide-react';
import {
  createClashChecker,
  describeTime,
  findUnplaced,
  slotKey,
  type BoardEntry,
  type MovingClass,
  type Position,
  type RoutineBoardDto,
  type SlotCheck,
} from '@ums/shared';
import { WeekGrid } from '@/components/routine/WeekGrid';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Field';
import { SectionHeading } from '@/components/ui/Heading';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { cx } from '@/lib/cx';
import { CardFace, cardClass, ClassCard } from './ClassCard';
import { DropSlot } from './DropSlot';
import { choicesFor, entriesInView, isUnplacedInView, VIEW_KINDS, viewLabels, type RoutineView } from './routineView';
import { SelectionBar } from './SelectionBar';
import { currentPlace, type Settle } from './settle';
import { isPendingEntry, useBoardEditor } from './useBoardEditor';

/** The class that is looking for a place, and the card it belongs to. */
interface Active {
  cardId: string;
  moving: MovingClass;
}

export function RoutineEditor({ initial }: { initial: RoutineBoardDto }) {
  const { board, settle, run, slideBack } = useBoardEditor(initial);
  const { week, sections, rooms, entries } = board;
  const isDraft = board.routine.status === 'draft';
  const basePath = `/routines/${board.routine.id}`;
  const showToast = useToast();

  const [view, setView] = useState<RoutineView>(() => ({ kind: 'cohort', id: choicesFor(initial, 'cohort')[0]?.id ?? '' }));
  const choices = useMemo(() => choicesFor({ sections, rooms }, view.kind), [sections, rooms, view.kind]);
  const [selected, setSelected] = useState<Active | null>(null);
  const [dragged, setDragged] = useState<Active | null>(null);
  const [isSwapping, setIsSwapping] = useState(false);
  const active = dragged ?? selected;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // A short hold starts a drag on touch screens, so a normal swipe still scrolls.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );

  const checker = useMemo(() => createClashChecker(board), [board]);
  const sectionById = useMemo(() => new Map(sections.map((item) => [item.id, item])), [sections]);
  const roomName = (id: string | null) => rooms.find((room) => room.id === id)?.name;
  const entryById = (id: string | undefined) => entries.find((entry) => entry.id === id) ?? null;

  const activeEntry = entryById(active?.moving.entryId);
  const isLookingForSlot = active !== null && !activeEntry?.isLocked && (dragged !== null || !isSwapping);

  /** Free or blocked, for every slot of the week. */
  const checks = useMemo(() => {
    const result = new Map<string, SlotCheck>();
    if (!isLookingForSlot || !active) return result;
    const preferredRoomId = entries.find((entry) => entry.id === active.moving.entryId)?.roomId;
    for (const day of week.workingDays) {
      week.periods.forEach((_, startPeriod) => {
        result.set(
          slotKey(day, startPeriod),
          checker.checkSlot(
            active.moving,
            { day, startPeriod },
            // The room view places classes only in the room on the screen.
            view.kind === 'room' ? { onlyRoomId: view.id } : { preferredRoomId },
          ),
        );
      });
    }
    return result;
  }, [active, checker, entries, isLookingForSlot, view, week]);

  const visibleEntries = entriesInView(board, view);
  const unplaced = findUnplaced(board);
  const visibleUnplaced = unplaced.filter((item) => isUnplacedInView(board, item, view));

  function clearSelection() {
    setSelected(null);
    setIsSwapping(false);
  }

  function moveTo({ cardId, moving }: Active, position: Position, roomId: string, from: Settle['from'] | null) {
    const { day, startPeriod } = position;
    clearSelection();
    if (moving.entryId) {
      const entry = entryById(moving.entryId);
      if (entry?.day === day && entry.startPeriod === startPeriod && entry.roomId === roomId) {
        if (from) slideBack(cardId, from);
        return;
      }
      run({
        movedId: moving.entryId,
        returnId: moving.entryId,
        from,
        apply: (current) => ({
          ...current,
          entries: current.entries.map((item) =>
            item.id === moving.entryId ? { ...item, day, startPeriod, roomId } : item,
          ),
        }),
        request: () =>
          api<RoutineBoardDto>(`${basePath}/entries/${moving.entryId}`, {
            method: 'PATCH',
            body: { day, startPeriod, room: roomId },
          }),
      });
      return;
    }

    const { sectionId, meetingIndex } = moving;
    const { length } = sectionById.get(sectionId)!.meetings[meetingIndex]!;
    const id = `new-${crypto.getRandomValues(new Uint32Array(1))[0]}`;
    run({
      movedId: id,
      returnId: cardId,
      from,
      apply: (current) => ({
        ...current,
        entries: [
          ...current.entries,
          { id, sectionId, meetingIndex, roomId, day, startPeriod, length, isLocked: false },
        ],
      }),
      request: () =>
        api<RoutineBoardDto>(`${basePath}/entries`, {
          method: 'POST',
          body: { section: sectionId, meetingIndex, room: roomId, day, startPeriod },
        }),
    });
  }

  function chooseSlot(position: Position) {
    if (!selected) return;
    const check = checks.get(slotKey(position.day, position.startPeriod));
    if (check?.roomId) moveTo(selected, position, check.roomId, currentPlace(selected.cardId));
    else if (check?.problem) showToast(check.problem.message, 'error');
  }

  function handleDragEnd({ active: card, over }: DragEndEvent) {
    const item = dragged;
    setDragged(null);
    if (!item) return;
    const from = card.rect.current.translated;
    const check = over ? checks.get(String(over.id)) : undefined;
    if (over && check?.roomId) {
      const [day, startPeriod] = String(over.id).split('-').map(Number) as [number, number];
      moveTo(item, { day, startPeriod }, check.roomId, from);
      return;
    }
    if (check?.problem) showToast(check.problem.message, 'error');
    if (from) slideBack(item.cardId, from);
  }

  function swapWith(other: BoardEntry) {
    if (!activeEntry) return;
    const { problem, firstRoomId, secondRoomId } = checker.checkSwap(activeEntry, other);
    if (problem) {
      showToast(problem.message, 'error');
      return;
    }
    const first = activeEntry;
    clearSelection();
    run({
      movedId: first.id,
      returnId: first.id,
      from: currentPlace(first.id),
      apply: (current) => ({
        ...current,
        entries: current.entries.map((item) => {
          if (item.id === first.id) {
            return { ...item, day: other.day, startPeriod: other.startPeriod, roomId: firstRoomId! };
          }
          if (item.id === other.id) {
            return { ...item, day: first.day, startPeriod: first.startPeriod, roomId: secondRoomId! };
          }
          return item;
        }),
      }),
      request: () =>
        api<RoutineBoardDto>(`${basePath}/swap`, { method: 'POST', body: { first: first.id, second: other.id } }),
    });
  }

  function toggleLock(entry: BoardEntry) {
    run({
      apply: (current) => ({
        ...current,
        entries: current.entries.map((item) =>
          item.id === entry.id ? { ...item, isLocked: !entry.isLocked } : item,
        ),
      }),
      request: () =>
        api<RoutineBoardDto>(`${basePath}/entries/${entry.id}/lock`, {
          method: 'PATCH',
          body: { isLocked: !entry.isLocked },
        }),
    });
  }

  function takeOut(entry: BoardEntry) {
    clearSelection();
    run({
      apply: (current) => ({ ...current, entries: current.entries.filter((item) => item.id !== entry.id) }),
      request: () => api<RoutineBoardDto>(`${basePath}/entries/${entry.id}`, { method: 'DELETE' }),
    });
  }

  function select(cardId: string, moving: MovingClass) {
    const isSame = selected?.cardId === cardId;
    setIsSwapping(false);
    setSelected(isSame ? null : { cardId, moving });
  }

  /** Text on a card while another class is on the move or looks for a swap. */
  function noteFor(entry: BoardEntry) {
    if (!active || entry.id === active.moving.entryId) return undefined;
    if (isSwapping && !dragged && activeEntry) {
      const { problem } = checker.checkSwap(activeEntry, entry);
      return { text: problem ? problem.short : 'Can swap', isGood: !problem };
    }
    const problem = checks.get(slotKey(entry.day, entry.startPeriod))?.problem;
    return problem ? { text: problem.short, isGood: false } : undefined;
  }

  const activeSection = active && sectionById.get(active.moving.sectionId);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={({ active: card }) => {
        clearSelection();
        setDragged({ cardId: String(card.id), moving: card.data.current!.moving as MovingClass });
      }}
      onDragCancel={() => setDragged(null)}
      onDragEnd={handleDragEnd}
    >
      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_280px]">
        <Card>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <SegmentedControl
              label="Show the routine by"
              value={view.kind}
              options={VIEW_KINDS.map((kind) => ({ value: kind, label: viewLabels[kind] }))}
              onChange={(kind) => {
                clearSelection();
                setView({ kind, id: choicesFor(board, kind)[0]?.id ?? '' });
              }}
            />
            <Select
              aria-label={viewLabels[view.kind]}
              value={view.id}
              onChange={(event) => {
                clearSelection();
                setView({ ...view, id: event.target.value });
              }}
              className="sm:w-auto sm:max-w-72 sm:min-w-52"
            >
              {choices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.label}
                </option>
              ))}
            </Select>
            {isDraft && (
              <p className="text-sm sm:ml-auto">Drag a class, or select it and then choose a green slot.</p>
            )}
          </div>
          <WeekGrid
            label="Class routine"
            week={week}
            renderSlot={(day, period) => {
              const key = slotKey(day, period);
              const check = checks.get(key);
              return (
                <DropSlot
                  id={key}
                  time={describeTime(week, day, period)}
                  check={check}
                  roomName={roomName(check?.roomId ?? null)}
                  onChoose={() => chooseSlot({ day, startPeriod: period })}
                />
              );
            }}
            items={visibleEntries.map((entry) => {
              const section = sectionById.get(entry.sectionId)!;
              const moving = { sectionId: entry.sectionId, meetingIndex: entry.meetingIndex, entryId: entry.id };
              return {
                key: entry.id,
                day: entry.day,
                startPeriod: entry.startPeriod,
                length: entry.length,
                content: (
                  <ClassCard
                    id={entry.id}
                    moving={moving}
                    section={section}
                    meeting={section.meetings[entry.meetingIndex]!}
                    roomName={roomName(entry.roomId)}
                    isLocked={entry.isLocked}
                    isPending={isPendingEntry(entry.id)}
                    isReadOnly={!isDraft}
                    isSelected={selected?.cardId === entry.id}
                    isTall
                    settle={settle}
                    note={noteFor(entry)}
                    onSelect={() =>
                      isSwapping && entry.id !== selected?.cardId ? swapWith(entry) : select(entry.id, moving)
                    }
                  />
                ),
              };
            })}
          />
        </Card>

        <Card className="2xl:sticky 2xl:top-20">
          <SectionHeading>Without a place</SectionHeading>
          {visibleUnplaced.length === 0 ? (
            <p className="mt-5 flex items-start gap-2 font-semibold text-positive">
              <CircleCheck size={20} className="mt-px shrink-0" aria-hidden />
              Every class in this view has a place.
            </p>
          ) : (
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-1">
              {visibleUnplaced.map((item) => {
                const section = sectionById.get(item.sectionId)!;
                const moving = { sectionId: item.sectionId, meetingIndex: item.meetingIndex };
                return (
                  <li key={item.key}>
                    <ClassCard
                      id={item.key}
                      moving={moving}
                      section={section}
                      meeting={section.meetings[item.meetingIndex]!}
                      isReadOnly={!isDraft}
                      isSelected={selected?.cardId === item.key}
                      settle={settle}
                      onSelect={() => select(item.key, moving)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
          {unplaced.length > visibleUnplaced.length && (
            <p className="mt-4 text-sm tabular-nums">
              {unplaced.length - visibleUnplaced.length} more in other views.
            </p>
          )}
        </Card>
      </div>

      {selected && activeSection && !dragged && (
        <SelectionBar
          board={board}
          checker={checker}
          section={activeSection}
          entry={activeEntry}
          isSwapping={isSwapping}
          onRoomChange={(roomId) => activeEntry && moveTo(selected, activeEntry, roomId, null)}
          onLock={() => activeEntry && toggleLock(activeEntry)}
          onSwap={() => setIsSwapping(true)}
          onRemove={() => activeEntry && takeOut(activeEntry)}
          onClose={() => (isSwapping ? setIsSwapping(false) : clearSelection())}
        />
      )}

      <DragOverlay dropAnimation={null}>
        {dragged && activeSection && (
          <div className={cx(cardClass, 'cursor-grabbing border-royal shadow-raised')}>
            <CardFace
              section={activeSection}
              meeting={activeSection.meetings[dragged.moving.meetingIndex]!}
              roomName={activeEntry ? roomName(activeEntry.roomId) : undefined}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
