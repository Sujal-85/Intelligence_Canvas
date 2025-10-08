// models/Project.ts
import mongoose, { Schema, Document } from 'mongoose';
import { IUser } from './User';

export type MemberRole = 'admin' | 'editor' | 'viewer';

export interface IProjectMember {
  user: IUser['_id'];
  role: MemberRole;
  addedBy?: IUser['_id'];
  addedAt?: Date;
}

export interface IProject extends Document {
  title: string;
  description?: string;
  lastEdited: Date;
  editedBy: string;
  thumbnail?: string;
  createdAt: Date;
  isPublic: boolean;
  owner: IUser['_id'];
  members?: IProjectMember[];
  isFavorite: boolean;
}

const MemberSchema = new Schema<IProjectMember>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['admin', 'editor', 'viewer'], default: 'viewer' },
  addedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  addedAt: { type: Date, default: Date.now },
}, { _id: false });

const ProjectSchema: Schema = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  lastEdited: { type: Date, default: Date.now },
  editedBy: { type: String, required: true },
  thumbnail: { type: String },
  createdAt: { type: Date, default: Date.now },
  isPublic: { type: Boolean, default: false },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  members: { type: [MemberSchema], default: [] },
  isFavorite: { type: Boolean, default: false },
});

ProjectSchema.index({ 'members.user': 1 });

export default mongoose.models.Project || mongoose.model<IProject>('Project', ProjectSchema);
