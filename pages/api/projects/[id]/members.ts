// pages/api/projects/[id]/members.ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../../lib/database';
import Project from '../../../../models/Project';
import '../../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();
  const { id } = req.query;
  const projectId = Array.isArray(id) ? id[0] : id;

  const requireProjectWithAuth = async (userId?: string) => {
    const project = await Project.findById(projectId).select('owner members');
    if (!project) return { error: 'Project not found' as const };
    if (!userId) return { project };
    const isOwner = String((project as any).owner) === String(userId);
    const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
    const membership = members.find((m: any) => String((m as any)?.user ?? m) === String(userId));
    return { project, isOwner, membership } as const;
  };

  switch (req.method) {
    case 'GET': {
      try {
        const user = (req.query.user as string | undefined)?.toString();
        const { project, error } = await requireProjectWithAuth(user);
        if (error) return res.status(404).json({ success: false, error });
        // Any member or owner can view members
        if (user) {
          const isOwner = String((project as any).owner) === String(user);
          const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
          const isMember = members.some((m: any) => String((m as any)?.user ?? m) === String(user));
          if (!isOwner && !isMember) return res.status(403).json({ success: false, error: 'Not authorized' });
        }
        const populated = await Project.findById(projectId).select('members').populate('members.user');
        return res.status(200).json({ success: true, data: populated?.members || [] });
      } catch (e: any) {
        return res.status(400).json({ success: false, error: e?.message || 'Failed to fetch members' });
      }
    }
    case 'POST': {
      try {
        const { userId, role } = req.body || {};
        const reqUser = (req.query.user as string | undefined)?.toString();
        if (!userId) return res.status(400).json({ success: false, error: 'Missing userId' });
        const normalizedRole = ['admin','editor','viewer'].includes(String(role)) ? String(role) : 'viewer';

        const { project, error, isOwner, membership } = await requireProjectWithAuth(reqUser);
        if (error) return res.status(404).json({ success: false, error });
        const canManage = isOwner || (membership && membership.role === 'admin');
        if (!canManage) return res.status(403).json({ success: false, error: 'Not authorized' });

        // Avoid duplicates
        const existing: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
        const already = existing.some((m: any) => String((m as any)?.user ?? m) === String(userId));
        if (already) return res.status(409).json({ success: false, error: 'User already a member' });

        await Project.updateOne({ _id: projectId }, { $push: { members: { user: userId, role: normalizedRole, addedBy: reqUser } } });
        const populated = await Project.findById(projectId).select('members').populate('members.user');
        return res.status(201).json({ success: true, data: populated?.members || [] });
      } catch (e: any) {
        return res.status(400).json({ success: false, error: e?.message || 'Failed to add member' });
      }
    }
    case 'PUT': {
      try {
        const { userId, role } = req.body || {};
        const reqUser = (req.query.user as string | undefined)?.toString();
        if (!userId || !role) return res.status(400).json({ success: false, error: 'Missing userId or role' });
        const normalizedRole = ['admin','editor','viewer'].includes(String(role)) ? String(role) : 'viewer';

        const { project, error, isOwner, membership } = await requireProjectWithAuth(reqUser);
        if (error) return res.status(404).json({ success: false, error });
        const canManage = isOwner || (membership && membership.role === 'admin');
        if (!canManage) return res.status(403).json({ success: false, error: 'Not authorized' });

        // Prevent changing owner via this endpoint
        if (String((project as any).owner) === String(userId)) {
          return res.status(400).json({ success: false, error: 'Cannot change role of the owner' });
        }

        await Project.updateOne({ _id: projectId, 'members.user': userId }, { $set: { 'members.$.role': normalizedRole } });
        const populated = await Project.findById(projectId).select('members').populate('members.user');
        return res.status(200).json({ success: true, data: populated?.members || [] });
      } catch (e: any) {
        return res.status(400).json({ success: false, error: e?.message || 'Failed to update role' });
      }
    }
    case 'DELETE': {
      try {
        const reqUser = (req.query.user as string | undefined)?.toString();
        const targetUserId = (req.query.userId as string | undefined)?.toString();
        if (!targetUserId) return res.status(400).json({ success: false, error: 'Missing userId' });

        const { project, error, isOwner, membership } = await requireProjectWithAuth(reqUser);
        if (error) return res.status(404).json({ success: false, error });
        const canManage = isOwner || (membership && membership.role === 'admin');
        if (!canManage) return res.status(403).json({ success: false, error: 'Not authorized' });

        // Prevent removing owner
        if (String((project as any).owner) === String(targetUserId)) {
          return res.status(400).json({ success: false, error: 'Cannot remove the owner' });
        }

        await Project.updateOne({ _id: projectId }, { $pull: { members: { user: targetUserId } } });
        const populated = await Project.findById(projectId).select('members').populate('members.user');
        return res.status(200).json({ success: true, data: populated?.members || [] });
      } catch (e: any) {
        return res.status(400).json({ success: false, error: e?.message || 'Failed to remove member' });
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
