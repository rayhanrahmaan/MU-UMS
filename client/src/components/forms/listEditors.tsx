import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  hasBreakAfter,
  MEETING_KINDS,
  ROOM_TYPE_LABELS,
  ROOM_TYPES,
  TOTAL_MARKS,
  WEEKDAYS,
  type Period,
  type Ref,
} from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { cx } from '@/lib/cx';
import type { FormValues } from './fields';

interface EditorProps<T> {
  value: T[];
  onChange: (value: T[]) => void;
}

const replaceAt = <T,>(items: T[], index: number, change: Partial<T>) =>
  items.map((item, position) => (position === index ? { ...item, ...change } : item));
const removeAt = <T,>(items: T[], index: number) => items.filter((_, position) => position !== index);

function RemoveButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-control text-slate transition hover:bg-crimson/10 hover:text-crimson-dark disabled:opacity-40"
    >
      <Trash2 size={18} aria-hidden />
    </button>
  );
}

export function DaysEditor({ value, onChange }: EditorProps<number>) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {WEEKDAYS.map((day, index) => {
        const isOn = value.includes(index);
        return (
          <button
            key={day}
            type="button"
            aria-pressed={isOn}
            onClick={() => onChange(isOn ? value.filter((item) => item !== index) : [...value, index])}
            className={cx(
              'h-10 rounded-[10px] border px-3 text-sm font-bold transition',
              isOn ? 'border-navy bg-navy text-white' : 'border-soft bg-fill text-navy hover:border-royal hover:bg-white',
            )}
          >
            {day.slice(0, 3)}
            <span className="sr-only">{day.slice(3)}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PeriodsEditor({ value, onChange }: EditorProps<Period>) {
  return (
    <div className="space-y-2">
      {value.map((period, index) => (
        <div key={index}>
          <div className="flex items-center gap-2">
            <span className="w-6 shrink-0 font-bold text-navy tabular-nums">{index + 1}</span>
            <Input
              type="time"
              aria-label={`Period ${index + 1} start`}
              value={period.start}
              onChange={(event) => onChange(replaceAt(value, index, { start: event.target.value }))}
            />
            <span>to</span>
            <Input
              type="time"
              aria-label={`Period ${index + 1} end`}
              value={period.end}
              onChange={(event) => onChange(replaceAt(value, index, { end: event.target.value }))}
            />
            <RemoveButton
              label={`Remove period ${index + 1}`}
              disabled={value.length === 1}
              onClick={() => onChange(removeAt(value, index))}
            />
          </div>
          {hasBreakAfter(value, index) && (
            <p className="py-1.5 pl-8 text-[13px] font-semibold">
              Break from {period.end} to {value[index + 1]!.start}
            </p>
          )}
        </div>
      ))}
      <Button
        variant="soft"
        size="sm"
        onClick={() => onChange([...value, { start: value.at(-1)?.end ?? '09:00', end: '' }])}
      >
        <Plus size={16} aria-hidden /> Add period
      </Button>
    </div>
  );
}

export function MeetingsEditor({ value, onChange }: EditorProps<FormValues>) {
  return (
    <div className="space-y-3">
      {value.map((meeting, index) => {
        const set = (change: FormValues) => onChange(replaceAt(value, index, change));
        return (
          <div key={index} className="flex items-end gap-2">
            <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
              <label className="text-xs font-semibold">
                Type
                <Select value={meeting.kind} onChange={(event) => set({ kind: event.target.value })} className="mt-1">
                  {MEETING_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {kind === 'lab' ? 'Lab' : 'Theory'}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="text-xs font-semibold">
                Per week
                <Input
                  type="number"
                  min={1}
                  max={7}
                  value={meeting.perWeek}
                  onChange={(event) => set({ perWeek: event.target.value })}
                  className="mt-1"
                />
              </label>
              <label className="text-xs font-semibold">
                Periods long
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={meeting.length}
                  onChange={(event) => set({ length: event.target.value })}
                  className="mt-1"
                />
              </label>
              <label className="text-xs font-semibold">
                Room
                <Select
                  value={meeting.roomType}
                  onChange={(event) => set({ roomType: event.target.value })}
                  className="mt-1"
                >
                  {ROOM_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {ROOM_TYPE_LABELS[type]}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
            <RemoveButton
              label={`Remove weekly class ${index + 1}`}
              disabled={value.length === 1}
              onClick={() => onChange(removeAt(value, index))}
            />
          </div>
        );
      })}
      {value.length < 4 && (
        <Button
          variant="soft"
          size="sm"
          onClick={() => onChange([...value, { kind: 'lab', perWeek: 1, length: 2, roomType: 'computer_lab' }])}
        >
          <Plus size={16} aria-hidden /> Add weekly class
        </Button>
      )}
    </div>
  );
}

export function MultiSelect({ value, onChange, options, label }: EditorProps<string> & { options: Ref[]; label: string }) {
  const [search, setSearch] = useState('');
  const text = search.trim().toLowerCase();
  const matches = options.filter((option) => option.label.toLowerCase().includes(text));
  return (
    <div className="rounded-control border border-soft bg-white">
      <Input
        type="search"
        aria-label={`Search ${label}`}
        placeholder="Search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="rounded-b-none border-0 border-b border-line"
      />
      <ul className="max-h-40 overflow-y-auto p-1.5">
        {matches.map((option) => (
          <li key={option.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-sky/60">
              <input
                type="checkbox"
                className="size-4 accent-royal"
                checked={value.includes(option.id)}
                onChange={(event) =>
                  onChange(event.target.checked ? [...value, option.id] : value.filter((id) => id !== option.id))
                }
              />
              {option.label}
            </label>
          </li>
        ))}
        {matches.length === 0 && <li className="px-2 py-1.5 text-sm">Nothing found</li>}
      </ul>
      <p className="border-t border-line px-3.5 py-2 text-xs font-semibold tabular-nums">{value.length} selected</p>
    </div>
  );
}

export function MarksEditor({ value, onChange }: EditorProps<FormValues>) {
  const total = value.reduce((sum, part) => sum + (Number(part.max) || 0), 0);
  return (
    <div className="space-y-2">
      {value.map((part, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            aria-label={`Part ${index + 1} name`}
            value={part.name}
            onChange={(event) => onChange(replaceAt(value, index, { name: event.target.value }))}
          />
          <div className="w-28 shrink-0">
            <Input
              type="number"
              min={1}
              max={TOTAL_MARKS}
              aria-label={`Part ${index + 1} marks`}
              value={part.max}
              onChange={(event) => onChange(replaceAt(value, index, { max: event.target.value }))}
              className="tabular-nums"
            />
          </div>
          <RemoveButton
            label={`Remove part ${index + 1}`}
            disabled={value.length === 1}
            onClick={() => onChange(removeAt(value, index))}
          />
        </div>
      ))}
      <div className="flex items-center justify-between">
        <Button
          variant="soft"
          size="sm"
          disabled={value.length >= 8}
          onClick={() => onChange([...value, { name: '', max: '' }])}
        >
          <Plus size={16} aria-hidden /> Add part
        </Button>
        <p className={cx('text-sm font-bold tabular-nums', total === TOTAL_MARKS ? 'text-positive' : 'text-caution')}>
          {total} of {TOTAL_MARKS} marks
        </p>
      </div>
    </div>
  );
}
