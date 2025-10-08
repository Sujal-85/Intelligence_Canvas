// pages/api/workflows/[id].ts
import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import Project from '../../../models/Project';
import Workflow from '../../../models/Workflow';
import '../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query; // project id
  if (!id) return res.status(400).json({ success: false, error: 'Project id is required' });

  await connectDB();

  try {
    const user = (req.query.user as string | undefined)?.toString();

    // Permission check via Project
    const project = await Project.findById(id).select('owner members').populate('members.user');
    if (!project) return res.status(404).json({ success: false, error: 'Project not found' });

    if (user) {
      const isOwner = String((project as any).owner) === String(user);
      const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
      const membership = members.find((m: any) => String(((m as any)?.user?._id) ?? ((m as any)?.user) ?? m) === String(user));
      const isMember = !!membership;

      // GET requires read: owner or member
      // PUT requires write: owner or admin/editor
      if (req.method === 'GET') {
        if (!isOwner && !isMember) {
          return res.status(404).json({ success: false, error: 'Workflow not found' });
        }
      } else if (req.method === 'PUT') {
        const hasWrite = isOwner || (membership && ['admin', 'editor'].includes(membership.role));
        if (!hasWrite) {
          return res.status(403).json({ success: false, error: 'Not authorized to update this workflow' });
        }
      }
    }

    switch (req.method) {
      case 'GET': {
        const wf = await Workflow.findOne({ project: id });
        if (!wf) {
          return res.status(200).json({ success: true, data: null });
        }
        return res.status(200).json({ success: true, data: { nodes: wf.nodes || [], edges: wf.edges || [], viewport: wf.viewport || {} } });
      }
      case 'PUT': {
        const { nodes = [], edges = [], viewport = {} } = (req.body || {}) as { nodes?: any[]; edges?: any[]; viewport?: any };
        const wf = await Workflow.findOneAndUpdate(
          { project: id },
          { $set: { nodes, edges, viewport } },
          { upsert: true, new: true }
        );
        return res.status(200).json({ success: true, data: { nodes: wf.nodes || [], edges: wf.edges || [], viewport: wf.viewport || {} } });
      }
      default:
        return res.status(405).json({ success: false, error: 'Method not allowed' });
    }
  } catch (err: any) {
    console.error('Workflow API error', err);
    return res.status(500).json({ success: false, error: err?.message || 'Internal server error' });
  }
}

export const config = {
  api: {
    bodyParser: { sizeLimit: '10mb' },
  },
};
