// pages/api/projects/[id].ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import Project from '../../../models/Project';
import '../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  await connectDB();

  switch (req.method) {
    case 'GET':
      try {
        const user = (req.query.user as string | undefined)?.toString();
        const project = await Project.findById(id).populate('owner').populate('members.user');
        if (!project) {
          return res.status(404).json({ success: false, error: 'Project not found' });
        }
        if (user) {
          const isOwner = String((project as any).owner?._id || (project as any).owner) === String(user);
          const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
          const isMember = members.some((m: any) => String(((m as any)?.user?._id) ?? ((m as any)?.user) ?? m) === String(user));
          if (!isOwner && !isMember) {
            return res.status(404).json({ success: false, error: 'Project not found' });
          }
        }
        res.status(200).json({ success: true, data: project });
      } catch (error) {
        res.status(400).json({ success: false });
      }
      break;
    case 'PUT':
      try {
        const user = (req.query.user as string | undefined)?.toString();
        if (user) {
          const existing = await Project.findById(id).select('owner members');
          if (!existing) {
            return res.status(404).json({ success: false, error: 'Project not found' });
          }
          const isOwner = String((existing as any).owner) === String(user);
          const members: any[] = Array.isArray((existing as any).members) ? (existing as any).members : [];
          const membership = members.find((m: any) => String(((m as any)?.user?._id) ?? ((m as any)?.user) ?? m) === String(user));
          const hasWrite = isOwner || (membership && ['admin', 'editor'].includes(membership.role));
          if (!hasWrite) {
            return res.status(403).json({ success: false, error: 'Not authorized to update this project' });
          }
        }
        const project = await Project.findByIdAndUpdate(id, req.body, {
          new: true,
          runValidators: true,
        });
        if (!project) {
          return res.status(404).json({ success: false, error: 'Project not found' });
        }
        res.status(200).json({ success: true, data: project });
      } catch (error) {
        res.status(400).json({ success: false });
      }
      break;
    case 'DELETE':
      try {
        // Optional: if user provided, only owner can delete
        const user = (req.query.user as string | undefined)?.toString();
        if (user) {
          const existing = await Project.findById(id).select('owner');
          if (!existing) {
            return res.status(404).json({ success: false, error: 'Project not found' });
          }
          const isOwner = String((existing as any).owner) === String(user);
          if (!isOwner) {
            return res.status(403).json({ success: false, error: 'Only owner can delete this project' });
          }
        }
        const deletedProject = await Project.deleteOne({ _id: id });
        if (!deletedProject.deletedCount) {
          return res.status(404).json({ success: false, error: 'Project not found' });
        }
        res.status(200).json({ success: true, data: {} });
      } catch (error) {
        res.status(400).json({ success: false });
      }
      break;
    default:
      res.status(400).json({ success: false });
      break;
  }
}
