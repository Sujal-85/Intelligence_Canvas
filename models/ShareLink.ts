// models/ShareLink.ts
import mongoose, { Schema, Document } from 'mongoose';
import { IProject } from './Project';
import { IUser } from './User';

export interface IShareLink extends Document {
  project: IProject['_id'];
  token: string;
  role: 'admin' | 'editor' | 'viewer';
  createdBy: IUser['_id'];
  createdAt: Date;
  expiresAt?: Date | null;
  isActive: boolean;
  maxUses?: number | null;
  uses?: number;
}

const ShareLinkSchema = new Schema<IShareLink>({
  project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  token: { type: String, required: true, unique: true },
  role: { type: String, enum: ['admin', 'editor', 'viewer'], default: 'viewer' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
  maxUses: { type: Number, default: null },
  uses: { type: Number, default: 0 },
});

ShareLinkSchema.index({ project: 1, isActive: 1 });
ShareLinkSchema.index({ token: 1 }, { unique: true });

export default mongoose.models.ShareLink || mongoose.model<IShareLink>('ShareLink', ShareLinkSchema);
