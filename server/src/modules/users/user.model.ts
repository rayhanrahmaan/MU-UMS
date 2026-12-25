import { model, Schema, type Types } from 'mongoose';
import { ROLES, type Role } from '@ums/shared';

export interface User {
  _id: Types.ObjectId;
  email: string;
  loginId: string;
  passwordHash: string;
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
    // Never selected by default, so it cannot leak through a normal query.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: true },
  },
  { timestamps: true },
);
userSchema.index({ role: 1, loginId: 1 });

export const UserModel = model<User>('User', userSchema);
