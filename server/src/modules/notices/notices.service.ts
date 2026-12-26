import type { Types } from 'mongoose';
import {
  CAMPUS_OFFSET_MS,
  type ManagedNoticeDto,
  type NoticeDto,
  type NoticeInboxDto,
  type Page,
  type PublicNewsDto,
  type PublicNoticeDto,
  type Ref,
  type Role,
} from '@ums/shared';
import type { CurrentUser } from '../../middleware/auth';
import { getIo, roleRoom, userRoom } from '../../sockets/io';
import { conflict, forbidden, invalidField, notFound } from '../../utils/errors';
import { DepartmentModel } from '../academics/academics.models';
import { findActiveSections, sectionNameRefs, toSectionName, type NamedSection } from '../sections/access';
import { toUserDtos } from '../users/user.dto';
import { UserModel, type User } from '../users/user.model';
import { findReaders, isShown, visibleTo } from './audience';
import { EventModel } from './event.model';
import { toEventDto } from './events.service';
import { NoticeModel, NoticeReadModel, type Notice } from './notice.model';
import type { CreateNoticeInput, UpdateNoticeInput } from './notices.schema';

type NoticeWithRefs = Omit<Notice, 'department' | 'section'> & {
  department: { _id: Types.ObjectId; name: string } | null;
  section: NamedSection | null;
};

const noticeRefs = [
  { path: 'department', select: 'name' },
  { path: 'section', populate: sectionNameRefs },
];

const roleGroups: Record<Role, string> = {
  student: 'Students',
  teacher: 'Teachers',
  admin: 'Administrators',
  staff: 'Registrar staff',
};

function audienceLabel({ audience, role, department, section }: NoticeWithRefs): string {
  if (audience === 'public') return 'Everyone and the login page';
  if (audience === 'role') return roleGroups[role!];
  if (audience === 'department') return department?.name ?? 'A department';
  if (audience === 'section') return section ? toSectionName(section).name : 'A section';
  return 'Everyone';
}

const toPublicDto = ({ _id, title, category, body, createdAt }: Pick<Notice, '_id' | 'title' | 'category' | 'body' | 'createdAt'>): PublicNoticeDto => ({
  id: _id.toString(),
  title,
  category,
  body,
  publishedAt: createdAt.toISOString(),
});

/** Adds the author names and the read marks of one reader. */
async function toNoticeDtos(notices: NoticeWithRefs[], reader: Types.ObjectId): Promise<NoticeDto[]> {
  const [users, reads] = await Promise.all([
    UserModel.find({ _id: { $in: notices.map((item) => item.author) } }).lean<User[]>(),
    NoticeReadModel.distinct('notice', { user: reader, notice: { $in: notices.map((item) => item._id) } }),
  ]);
  const nameOf = new Map((await toUserDtos(users)).map((user) => [user.id, user.name]));
  const read = new Set(reads.map(String));
  return notices.map((notice) => ({
    ...toPublicDto(notice),
    author: nameOf.get(notice.author.toString()) ?? 'Former user',
    audienceLabel: audienceLabel(notice),
    isRead: notice.author.equals(reader) || read.has(notice._id.toString()),
  }));
}

/** The own notices never count as unread. */
async function unreadFilter(user: CurrentUser, visible: Record<string, unknown>) {
  const read = await NoticeReadModel.distinct('notice', { user: user.id });
  return { ...visible, author: { $ne: user.id }, _id: { $nin: read } };
}

export async function getInbox(user: CurrentUser, { page, pageSize }: { page: number; pageSize: number }): Promise<NoticeInboxDto> {
  const visible = await visibleTo(user);
  const [notices, total, unread] = await Promise.all([
    NoticeModel.find(visible)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate(noticeRefs)
      .lean<NoticeWithRefs[]>(),
    NoticeModel.countDocuments(visible),
    unreadFilter(user, visible).then((filter) => NoticeModel.countDocuments(filter)),
  ]);
  return { items: await toNoticeDtos(notices, user.id), total, page, pageSize, unread };
}

const markRead = (user: Types.ObjectId, notices: Types.ObjectId[]) =>
  NoticeReadModel.insertMany(
    notices.map((notice) => ({ user, notice })),
    { ordered: false },
  ).catch((error: { code?: unknown }) => {
    // Another tab marked the same notice a moment ago.
    if (error.code !== 11000) throw error;
  });

export async function readOne(user: CurrentUser, id: string): Promise<void> {
  const notice = await NoticeModel.findOne({ $and: [{ _id: id }, await visibleTo(user)] }, '_id').lean();
  if (!notice) throw notFound('Notice');
  await markRead(user.id, [notice._id]);
}

export async function readAll(user: CurrentUser): Promise<void> {
  const unread = await NoticeModel.distinct('_id', await unreadFilter(user, await visibleTo(user)));
  if (unread.length > 0) await markRead(user.id, unread);
}

/** The last moment of a calendar day on campus. */
const endOfDay = (date: string | null) => (date ? new Date(Date.parse(date) + 86_400_000 - 1 - CAMPUS_OFFSET_MS) : null);

async function toManagedDtos(notices: NoticeWithRefs[], user: Types.ObjectId): Promise<ManagedNoticeDto[]> {
  const dtos = await toNoticeDtos(notices, user);
  return notices.map((notice, index) => ({
    ...dtos[index]!,
    audience: notice.audience,
    role: notice.role,
    department: notice.department && { id: notice.department._id.toString(), label: notice.department.name },
    section: notice.section && { id: notice.section._id.toString(), label: toSectionName(notice.section).name },
    expiresOn: notice.expiresAt && new Date(notice.expiresAt.getTime() + CAMPUS_OFFSET_MS).toISOString().slice(0, 10),
    isExpired: notice.expiresAt !== null && notice.expiresAt <= new Date(),
    isArchived: notice.isArchived,
  }));
}

/** All notices for an admin and the own ones for a teacher. */
export async function listManaged(
  user: CurrentUser,
  { page, pageSize, archived }: { page: number; pageSize: number; archived: boolean },
): Promise<Page<ManagedNoticeDto>> {
  const filter = { isArchived: archived, ...(user.role === 'admin' ? {} : { author: user.id }) };
  const [notices, total] = await Promise.all([
    NoticeModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate(noticeRefs)
      .lean<NoticeWithRefs[]>(),
    NoticeModel.countDocuments(filter),
  ]);
  return { items: await toManagedDtos(notices, user.id), total, page, pageSize };
}

/** The sections that this user can write to. */
export async function listTargetSections(user: CurrentUser): Promise<Ref[]> {
  const sections = await findActiveSections(user);
  return sections.map((section) => {
    const { id, name, courseTitle } = toSectionName(section);
    return { id, label: `${name}, ${courseTitle}` };
  });
}

/** Tells the readers who are online now. The others find the notice after their next login. */
async function announce(notice: Notice) {
  const io = getIo();
  if (!io) return;
  const event = { id: notice._id.toString(), title: notice.title };
  const others = io.except(userRoom(notice.author.toString()));
  if (notice.audience === 'public' || notice.audience === 'everyone') others.emit('notice:new', event);
  else if (notice.audience === 'role') others.to(roleRoom(notice.role!)).emit('notice:new', event);
  else {
    const readers = await findReaders(notice);
    if (readers.length > 0) others.to(readers.map((id) => userRoom(id.toString()))).emit('notice:new', event);
  }
}

export async function createNotice(user: CurrentUser, { expiresOn, ...input }: CreateNoticeInput): Promise<ManagedNoticeDto> {
  if (user.role !== 'admin' && input.audience !== 'section') {
    throw forbidden('You can write notices only for your own sections');
  }
  if (input.audience === 'section') {
    const sections = await findActiveSections(user);
    if (!sections.some((section) => section._id.equals(input.section))) {
      throw forbidden('You can write only to your own sections of the active semester');
    }
  }
  if (input.audience === 'department' && !(await DepartmentModel.exists({ _id: input.department, isArchived: false }))) {
    throw invalidField('department', 'Choose a department that is not archived');
  }
  const notice = await NoticeModel.create({ ...input, author: user.id, expiresAt: endOfDay(expiresOn) });
  await announce(notice.toObject());
  return loadManaged(user, notice._id);
}

async function loadManaged(user: CurrentUser, id: Types.ObjectId | string): Promise<ManagedNoticeDto> {
  const notice = await NoticeModel.findById(id).populate(noticeRefs).lean<NoticeWithRefs>();
  if (!notice) throw notFound('Notice');
  return (await toManagedDtos([notice], user.id))[0]!;
}

/** An admin can change every notice and a teacher only the own ones. */
async function requireManaged(user: CurrentUser, id: string) {
  const notice = await NoticeModel.findById(id, 'author isArchived').lean();
  if (!notice) throw notFound('Notice');
  if (user.role !== 'admin' && !notice.author.equals(user.id)) throw forbidden('This is not your notice');
  return notice;
}

export async function updateNotice(user: CurrentUser, id: string, { expiresOn, ...input }: UpdateNoticeInput): Promise<ManagedNoticeDto> {
  const notice = await requireManaged(user, id);
  if (notice.isArchived) throw conflict('Restore the notice before you change it');
  await NoticeModel.updateOne({ _id: id }, { ...input, expiresAt: endOfDay(expiresOn) }, { runValidators: true });
  return loadManaged(user, id);
}

export async function setArchived(user: CurrentUser, id: string, isArchived: boolean): Promise<ManagedNoticeDto> {
  await requireManaged(user, id);
  await NoticeModel.updateOne({ _id: id }, { isArchived });
  return loadManaged(user, id);
}

/** For the login page. Only public records and only the fields that a visitor needs. */
export async function getPublicNews(): Promise<PublicNewsDto> {
  const [notices, events] = await Promise.all([
    NoticeModel.find({ ...isShown(), audience: 'public' }, 'title category body createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .limit(4)
      .lean(),
    EventModel.find({ isArchived: false, isPublic: true, endsAt: { $gt: new Date() } })
      .sort({ startsAt: 1 })
      .limit(4)
      .lean(),
  ]);
  return { notices: notices.map(toPublicDto), events: events.map(toEventDto) };
}
