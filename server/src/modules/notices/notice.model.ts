import { model, Schema, type Types } from 'mongoose';
import {
  NOTICE_AUDIENCES,
  NOTICE_CATEGORIES,
  ROLES,
  type NoticeAudience,
  type NoticeCategory,
  type Role,
} from '@ums/shared';

export interface Notice {
  _id: Types.ObjectId;
  title: string;
  category: NoticeCategory;
  body: string;
  author: Types.ObjectId;
  audience: NoticeAudience;
  /** Only the field that belongs to the audience is set. */
  role: Role | null;
  department: Types.ObjectId | null;
  section: Types.ObjectId | null;
  /** The end of the last day on campus. */
  expiresAt: Date | null;
  isArchived: boolean;
  createdAt: Date;
}

const noticeSchema = new Schema<Notice>(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, enum: NOTICE_CATEGORIES, required: true },
    body: { type: String, required: true, trim: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    audience: { type: String, enum: NOTICE_AUDIENCES, required: true },
    role: { type: String, enum: [...ROLES, null], default: null },
    department: { type: Schema.Types.ObjectId, ref: 'Department', default: null },
    section: { type: Schema.Types.ObjectId, ref: 'Section', default: null },
    expiresAt: { type: Date, default: null },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true },
);
noticeSchema.index({ isArchived: 1, audience: 1, createdAt: -1 });

export const NoticeModel = model<Notice>('Notice', noticeSchema);

export interface NoticeRead {
  user: Types.ObjectId;
  notice: Types.ObjectId;
}

/** One record for each notice that a user has read. It keeps the unread count between logins. */
const noticeReadSchema = new Schema<NoticeRead>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    notice: { type: Schema.Types.ObjectId, ref: 'Notice', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
noticeReadSchema.index({ user: 1, notice: 1 }, { unique: true });

export const NoticeReadModel = model<NoticeRead>('NoticeRead', noticeReadSchema);
