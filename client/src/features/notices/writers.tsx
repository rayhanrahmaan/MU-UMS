import { NOTICE_CATEGORIES, type ManagedEventDto, type ManagedNoticeDto, type NoticeAudience } from '@ums/shared';
import type { FieldDef, FormValues } from '@/components/forms/fields';
import { Badge } from '@/components/ui/Badge';
import type { Column } from '@/components/ui/DataTable';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { formatDay, formatMoment, toLocalInput } from '@/lib/format';
import { eventTimes } from './EventRows';
import { ManagedList } from './ManagedList';

const contentFields: FieldDef[] = [
  { name: 'title', label: 'Title', kind: 'text', isWide: true },
  { name: 'body', label: 'Text', kind: 'textarea', hint: 'An empty line starts a new paragraph.', isWide: true },
  {
    name: 'category',
    label: 'Category',
    kind: 'select',
    options: NOTICE_CATEGORIES.map((item) => ({ id: item, label: item })),
  },
  { name: 'expiresOn', label: 'Last day', kind: 'date', hint: 'Without a date the notice stays.', isOptional: true },
];

const isFor = (audience: NoticeAudience) => (values: FormValues) => values.audience === audience;
const sectionField: FieldDef = {
  name: 'section',
  label: 'Section',
  kind: 'select',
  optionsPath: '/notices/sections',
  isWide: true,
};
const audienceFields: FieldDef[] = [
  {
    name: 'audience',
    label: 'Who gets it',
    kind: 'select',
    options: [
      { id: 'public', label: 'Everyone and the login page' },
      { id: 'everyone', label: 'Everyone who is signed in' },
      { id: 'role', label: 'One role' },
      { id: 'department', label: 'One department' },
      { id: 'section', label: 'One section' },
    ],
    hint: 'This cannot change later.',
    isWide: true,
  },
  {
    name: 'role',
    label: 'Role',
    kind: 'select',
    options: [
      { id: 'student', label: 'Students' },
      { id: 'teacher', label: 'Teachers' },
      { id: 'staff', label: 'Registrar staff' },
      { id: 'admin', label: 'Administrators' },
    ],
    isWide: true,
    showIf: isFor('role'),
  },
  {
    name: 'department',
    label: 'Department',
    kind: 'select',
    optionsPath: '/academics/departments/options',
    isWide: true,
    showIf: isFor('department'),
  },
  { ...sectionField, showIf: isFor('section') },
];

function noticeColumns(showAuthor: boolean): Column<ManagedNoticeDto>[] {
  return [
    { header: 'Title', cell: (row) => <span className="line-clamp-2 break-words">{row.title}</span> },
    { header: 'For', cell: (row) => row.audienceLabel },
    ...(showAuthor ? [{ header: 'From', cell: (row: ManagedNoticeDto) => row.author }] : []),
    { header: 'Published', cell: (row) => <span className="tabular-nums">{formatMoment(row.publishedAt)}</span> },
    {
      header: 'Last day',
      cell: (row) =>
        row.isExpired ? (
          <Badge tone="caution">Expired</Badge>
        ) : (
          <span className="tabular-nums">{row.expiresOn ? formatDay(row.expiresOn) : 'Stays'}</span>
        ),
    },
  ];
}

export function WrittenNotices() {
  const isAdmin = useCurrentUser().role === 'admin';
  return (
    <ManagedList<ManagedNoticeDto>
      singular="notice"
      queryKey="notices"
      listPath="/notices/managed"
      basePath="/notices"
      columns={noticeColumns(isAdmin)}
      createFields={isAdmin ? [...audienceFields, ...contentFields] : [sectionField, hiddenAudience, ...contentFields]}
      editFields={contentFields}
      empty={{
        audience: isAdmin ? '' : 'section',
        role: '',
        department: '',
        section: '',
        title: '',
        body: '',
        category: isAdmin ? 'General' : 'Academic',
        expiresOn: '',
      }}
      toForm={(row) => ({ title: row.title, body: row.body, category: row.category, expiresOn: row.expiresOn ?? '' })}
      saveLabel="Publish notice"
      savedText="The notice is published"
    />
  );
}

/** A teacher writes only to a section, so there is nothing to choose. */
const hiddenAudience: FieldDef = { name: 'audience', label: 'Who gets it', kind: 'hidden' };

const eventFields: FieldDef[] = [
  { name: 'title', label: 'Title', kind: 'text', isWide: true },
  { name: 'startsAt', label: 'Starts at', kind: 'datetime' },
  { name: 'endsAt', label: 'Ends at', kind: 'datetime' },
  { name: 'place', label: 'Place', kind: 'text' },
  {
    name: 'isPublic',
    label: 'Who sees it',
    kind: 'select',
    options: [
      { id: 'yes', label: 'Everyone and the login page' },
      { id: 'no', label: 'Everyone who is signed in' },
    ],
  },
];

const eventColumns: Column<ManagedEventDto>[] = [
  { header: 'Title', cell: (row) => <span className="line-clamp-2 break-words">{row.title}</span> },
  { header: 'Time', cell: (row) => <span className="tabular-nums">{eventTimes(row)}</span> },
  { header: 'Place', cell: (row) => row.place },
  {
    header: 'Shown',
    cell: (row) =>
      new Date(row.endsAt) < new Date() ? (
        <Badge>Over</Badge>
      ) : row.isPublic ? (
        <Badge tone="info">Login page and app</Badge>
      ) : (
        <Badge tone="navy">App only</Badge>
      ),
  },
];

export const WrittenEvents = () => (
  <ManagedList<ManagedEventDto>
    singular="event"
    queryKey="events"
    listPath="/events"
    basePath="/events"
    columns={eventColumns}
    createFields={eventFields}
    editFields={eventFields}
    empty={{ title: '', startsAt: '', endsAt: '', place: '', isPublic: 'yes' }}
    toForm={(row) => ({
      title: row.title,
      startsAt: toLocalInput(row.startsAt),
      endsAt: toLocalInput(row.endsAt),
      place: row.place,
      isPublic: row.isPublic ? 'yes' : 'no',
    })}
    saveLabel="Publish event"
    savedText="The event is published"
  />
);
