import type { Role } from './constants';
import type { Ref } from './types';

/** `public` also shows on the login page, without a sign-in. */
export const NOTICE_AUDIENCES = ['public', 'everyone', 'role', 'department', 'section'] as const;
export type NoticeAudience = (typeof NOTICE_AUDIENCES)[number];

export const NOTICE_CATEGORIES = ['Academic', 'Registration', 'Exam', 'Account', 'General'] as const;
export type NoticeCategory = (typeof NOTICE_CATEGORIES)[number];

/** What everybody can read. It never tells who wrote the notice. */
export interface PublicNoticeDto {
  id: string;
  title: string;
  category: NoticeCategory;
  /** Paragraphs are separated by an empty line. */
  body: string;
  publishedAt: string;
}

export interface NoticeDto extends PublicNoticeDto {
  author: string;
  /** For example "Everyone", "Students" or "CSE-400 A". */
  audienceLabel: string;
  isRead: boolean;
}

/** A notice in the list of its author, or in the list of an admin. */
export interface ManagedNoticeDto extends NoticeDto {
  audience: NoticeAudience;
  role: Role | null;
  department: Ref | null;
  section: Ref | null;
  /** The last calendar day on campus, or null when the notice stays. */
  expiresOn: string | null;
  isExpired: boolean;
  isArchived: boolean;
}

export interface NoticeInboxDto {
  items: NoticeDto[];
  total: number;
  page: number;
  pageSize: number;
  unread: number;
}

/** Sent to each reader when a notice is published. */
export interface NoticeEvent {
  id: string;
  title: string;
}

export interface EventDto {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  place: string;
}

export interface ManagedEventDto extends EventDto {
  isPublic: boolean;
  isArchived: boolean;
}

export interface PublicNewsDto {
  notices: PublicNoticeDto[];
  events: EventDto[];
}

/** The paragraphs of a notice. */
export const paragraphsOf = (body: string) =>
  body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
