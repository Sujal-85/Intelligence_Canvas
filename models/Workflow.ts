// models/Workflow.ts
import mongoose, { Schema, Document } from 'mongoose';
import { IProject } from './Project';

export interface IWorkflow extends Document {
  project: IProject['_id'];
  nodes: any[];
  edges: any[];
  viewport: any;
}

const WorkflowSchema: Schema = new Schema({
  project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  nodes: { type: Array, default: [] },
  edges: { type: Array, default: [] },
  viewport: { type: Object, default: {} },
});

export default mongoose.models.Workflow || mongoose.model<IWorkflow>('Workflow', WorkflowSchema);
