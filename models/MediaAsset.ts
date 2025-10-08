// models/MediaAsset.ts
import mongoose, { Schema, Document } from 'mongoose';
import { IUser } from './User';

export interface IMediaAsset extends Document {
  owner: IUser['_id'];
  type: 'image' | 'video' | 'audio';
  name: string;
  dataUrl?: string; // base64 data URL (legacy or DB mode)
  url?: string;     // external storage URL (Cloudinary/S3)
  size?: number;
  lastModified?: Date;
  createdAt: Date;
}

const MediaAssetSchema: Schema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['image', 'video', 'audio'], required: true },
  name: { type: String, required: true },
  dataUrl: { type: String },
  url: { type: String },
  size: { type: Number },
  lastModified: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.MediaAsset || mongoose.model<IMediaAsset>('MediaAsset', MediaAssetSchema);
