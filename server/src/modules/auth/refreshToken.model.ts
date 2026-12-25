import { model, Schema, type Types } from 'mongoose';

export interface RefreshToken {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  tokenHash: string;
  /** All tokens from one login share a family. */
  familyId: string;
  usedAt: Date | null;
  expiresAt: Date;
}

const refreshTokenSchema = new Schema<RefreshToken>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  familyId: { type: String, required: true, index: true },
  usedAt: { type: Date, default: null },
  expiresAt: { type: Date, required: true },
});
// MongoDB removes a token once expiresAt has passed.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshTokenModel = model<RefreshToken>('RefreshToken', refreshTokenSchema);
