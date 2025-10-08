// pages/api/share-links/index.ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import ShareLink from '../../../models/ShareLink';
import Project from '../../../models/Project';
import '../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();

  switch (req.method) {
    case 'GET': {
      try {
        const projectId = (req.query.projectId as string | undefined)?.toString();
        const user = (req.query.user as string | undefined)?.toString();
        if (!projectId) {
          return res.status(400).json({ success: false, error: 'Missing projectId' });
        }
        if (user) {
          const project = await Project.findById(projectId).select('owner members');
          if (!project) return res.status(404).json({ success: false, error: 'Project not found' });
          const isOwner = String((project as any).owner) === String(user);
          const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
          const membership = members.find((m: any) => String(m?.user) === String(user));
          const canView = isOwner || (membership && membership.role === 'admin');
          if (!canView) return res.status(403).json({ success: false, error: 'Not authorized' });
        }
        const links = await ShareLink.find({ project: projectId, isActive: true });
        return res.status(200).json({ success: true, data: links });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to fetch share links' });
      }
    }
    case 'POST': {
      try {
        const { projectId, createdBy, role, expiresAt, maxUses } = req.body || {};
        if (!projectId || !createdBy) {
          return res.status(400).json({ success: false, error: 'Missing projectId or createdBy' });
        }
        const normalizedRole = ['admin','editor','viewer'].includes(String(role)) ? String(role) : 'viewer';

        const project = await Project.findById(projectId).select('owner members');
        if (!project) return res.status(404).json({ success: false, error: 'Project not found' });
        const isOwner = String((project as any).owner) === String(createdBy);
        const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
        const membership = members.find((m: any) => String(m?.user) === String(createdBy));
        const canCreate = isOwner || (membership && membership.role === 'admin');
        if (!canCreate) return res.status(403).json({ success: false, error: 'Not authorized to create share link' });

        const token = `slink_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        const link = await ShareLink.create({
          project: projectId,
          token,
          role: normalizedRole,
          createdBy,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          maxUses: typeof maxUses === 'number' ? maxUses : null,
        });
        return res.status(201).json({ success: true, data: link });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to create share link' });
      }
    }
    default:
      return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '2mb',
    },
  },
};
