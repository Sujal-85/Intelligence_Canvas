// pages/api/workflows/index.ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import Workflow from '../../../models/Workflow';
import Project from '../../../models/Project';
import '../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();

  switch (req.method) {
    case 'GET':
      try {
        const user = (req.query.user as string | undefined)?.toString();
        if (!user) {
          return res.status(200).json({ success: true, data: [] });
        }
        const workflows = await Workflow.find({}).populate('project');
        const filtered = workflows.filter((wf: any) => {
          const proj = wf.project as any;
          if (!proj) return false;
          const isOwner = String(proj.owner) === String(user) || String(proj.owner?._id) === String(user);
          const members: any[] = Array.isArray(proj.members) ? proj.members : [];
          const isMember = members.some((m: any) => String(((m as any)?.user ?? m)) === String(user));
          return isOwner || isMember;
        });
        res.status(200).json({ success: true, data: filtered });
      } catch (error: any) {
        res.status(400).json({ success: false, error: error?.message || 'Failed to fetch workflows' });
      }
      break;
    case 'POST':
      try {
        // Restrict creation to users with write access on the project
        const projectId = (req.body as any)?.project;
        const user = (req.query.user as string | undefined)?.toString();
        if (user && projectId) {
          const project = await Project.findById(projectId).select('owner members');
          if (!project) return res.status(404).json({ success: false, error: 'Project not found' });
          const isOwner = String((project as any).owner) === String(user);
          const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
          const membership = members.find((m: any) => String(m?.user) === String(user));
          const hasWrite = isOwner || (membership && ['admin', 'editor'].includes(membership.role));
          if (!hasWrite) {
            return res.status(403).json({ success: false, error: 'Not authorized to create workflow' });
          }
        }
        const workflow = await Workflow.create(req.body);
        res.status(201).json({ success: true, data: workflow });
      } catch (error) {
        res.status(400).json({ success: false });
      }
      break;
    default:
      res.status(400).json({ success: false });
      break;
  }
}
