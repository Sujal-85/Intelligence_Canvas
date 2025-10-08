// pages/api/share-links/[token].ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import ShareLink from '../../../models/ShareLink';
import Project from '../../../models/Project';
import User from '../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();
  const rawToken = req.query.token;
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;

  switch (req.method) {
    case 'GET': {
      try {
        const link = await ShareLink.findOne({ token, isActive: true });
        if (!link) return res.status(404).json({ success: false, error: 'Share link not found' });
        // Expiry check
        if (link.expiresAt && new Date(link.expiresAt).getTime() < Date.now()) {
          return res.status(410).json({ success: false, error: 'Share link expired' });
        }
        return res.status(200).json({ success: true, data: link });
      } catch (e: any) {
        return res.status(400).json({ success: false, error: e?.message || 'Failed to fetch share link' });
      }
    }
    case 'POST': {
      try {
        const { action, userId } = req.body || {};
        if (!action || action !== 'accept') {
          return res.status(400).json({ success: false, error: 'Invalid action' });
        }
        const link = await ShareLink.findOne({ token, isActive: true });
        if (!link) return res.status(404).json({ success: false, error: 'Share link not found' });
        // Expiry and usage checks
        if (link.expiresAt && new Date(link.expiresAt).getTime() < Date.now()) {
          return res.status(410).json({ success: false, error: 'Share link expired' });
        }
        if (typeof link.maxUses === 'number' && link.maxUses !== null && (link.uses || 0) >= link.maxUses) {
          return res.status(429).json({ success: false, error: 'Share link has reached its usage limit' });
        }

        // Resolve user
        let user = userId ? await User.findById(userId) : null;
        if (!user) return res.status(400).json({ success: false, error: 'User required' });

        const project = await Project.findById(link.project).select('members');
        if (!project) return res.status(404).json({ success: false, error: 'Project not found' });

        const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
        const existingIndex = members.findIndex((m: any) => String((m as any)?.user ?? m) === String(user!._id));
        if (existingIndex === -1) {
          await Project.updateOne(
            { _id: link.project },
            { $push: { members: { user: user._id, role: (link as any).role || 'viewer', addedBy: (link as any).createdBy } } }
          );
        } else {
          await Project.updateOne(
            { _id: link.project, 'members.user': user._id },
            { $set: { 'members.$.role': (link as any).role || 'viewer' } }
          );
        }

        // Increment uses and optionally deactivate
        await ShareLink.updateOne({ _id: link._id }, { $inc: { uses: 1 } });

        return res.status(200).json({ success: true, data: { status: 'accepted', projectId: link.project } });
      } catch (e: any) {
        return res.status(400).json({ success: false, error: e?.message || 'Failed to accept share link' });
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
