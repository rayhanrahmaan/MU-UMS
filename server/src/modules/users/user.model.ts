import { model, Schema, type Types } from 'mongoose';
import { ROLES, type Role } from '@ums/shared';

export interface User {
  _id: Types.ObjectId;
  email: string;
  loginId: string;
  /** Only for admin and staff. Students and teachers have their name in their own record. */
  name: string | null;
  /** Empty until the account is activated. */
  passwordHash: string | null;
  /** Older accounts have no value here. They count as activated. */
  needsActivation?: boolean;
  activationHash?: string | null;
  activationExpiresAt?: Date | null;
  /** Part of every access token. Raising it ends all logins at once. */
  sessionVersion?: number;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<User>(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    loginId: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, default: null, trim: true },
    // Hashes are never selected by default, so they cannot leak through a normal query.
    passwordHash: { type: String, default: null, select: false },
    needsActivation: { type: Boolean, default: false },
    activationHash: { type: String, default: null, select: false },
    activationExpiresAt: { type: Date, default: null },
    sessionVersion: { type: Number, default: 0 },
    role: { type: String, enum: ROLES, required: true },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true },
);
userSchema.index({ role: 1, loginId: 1 });
// One administrator and one registrar. The database refuses a second one.
userSchema.index(
  { role: 1 },
  { name: 'one_admin_one_staff', unique: true, partialFilterExpression: { role: { $in: ['admin', 'staff'] } } },
);

export const UserModel = model<User>('User', userSchema);
