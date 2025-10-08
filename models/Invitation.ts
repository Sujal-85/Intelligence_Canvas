// models/Invitation.ts
import mongoose, { Schema, Document } from 'mongoose';
import { IProject } from './Project';
import { IUser } from './User';

export interface IInvitation extends Document {
  project: IProject['_id'];
  inviter: IUser['_id'];
  inviteeEmail: string;
  inviteeUser?: IUser['_id'];
  role: 'admin' | 'editor' | 'viewer';
  status: 'pending' | 'accepted' | 'declined';
  token: string;
  createdAt: Date;
  updatedAt: Date;
}

const InvitationSchema: Schema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    inviter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    inviteeEmail: { type: String, required: true, lowercase: true, trim: true },
    inviteeUser: { type: Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['admin', 'editor', 'viewer'], default: 'viewer' },
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
    token: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

InvitationSchema.index({ inviteeEmail: 1, project: 1, status: 1 });

export default mongoose.models.Invitation || mongoose.model<IInvitation>('Invitation', InvitationSchema);
