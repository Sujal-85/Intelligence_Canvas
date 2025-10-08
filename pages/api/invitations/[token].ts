// pages/api/invitations/[token].ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import mongoose from 'mongoose';
import Invitation from '../../../models/Invitation';
import Project from '../../../models/Project';
import User from '../../../models/User';

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const rawToken = req.query.token;
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;

  try {
    await connectDB();
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error?.message || 'Failed to connect to database' });
  }

  switch (req.method) {
    case 'GET':
      try {
        const invitation = await Invitation.findOne({ token, status: 'pending' }).populate('project inviter inviteeUser');
        if (!invitation) return res.status(404).json({ success: false, error: 'Invitation not found' });
        return res.status(200).json({ success: true, data: invitation });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to fetch invitation' });
      }

    case 'POST':
      try {
        const { action, userId } = req.body || {};
        if (!action || !['accept', 'decline'].includes(action)) {
          return res.status(400).json({ success: false, error: 'Invalid action' });
        }
        const invitation = await Invitation.findOne({ token, status: 'pending' });
        if (!invitation) return res.status(404).json({ success: false, error: 'Invitation not found or already handled' });

        // Resolve user: prefer userId (validate), fallback to invitee email
        let user = (userId && mongoose.Types.ObjectId.isValid(String(userId))) ? await User.findById(userId) : null;
        if (!user) {
          // Case-insensitive email match for safety
          const emailPattern = new RegExp(`^${escapeRegex(String(invitation.inviteeEmail || ''))}$`, 'i');
          user = await User.findOne({ email: emailPattern });
        }

        if (action === 'accept') {
          if (!user) {
            return res.status(400).json({ success: false, error: 'No matching user found for this invitation. Please log in with the invited email or ensure you are authenticated.' });
          }
          // Add user as member with role
          let project: any = null;
          try {
            project = await Project.findById(invitation.project).select('members');
          } catch (e: any) {
            // If reading fails due to bad stored type (e.g., string in members), reset and refetch
            const msg = String(e?.message || '');
            if (e?.name === 'CastError' || /path\s+"members/.test(msg)) {
              await Project.updateOne({ _id: invitation.project }, { $set: { members: [] } });
              project = await Project.findById(invitation.project).select('members');
            } else {
              throw e;
            }
          }
          if (!project) {
            // Project was deleted; auto-decline the invitation and inform client
            invitation.status = 'declined';
            await invitation.save();
            return res.status(410).json({ success: false, error: 'Project no longer exists. Invitation has been closed.' });
          }
          if (user) {
            // Normalize/sanitize existing members before pushing
            const rawMembers: any = (project as any).members;
            let membersArray: any[] = Array.isArray(rawMembers) ? rawMembers : [];
            if (!Array.isArray(rawMembers)) {
              await Project.updateOne({ _id: invitation.project }, { $set: { members: [] } });
            }

            const toObjectId = (val: any) => {
              try {
                if (val && typeof val === 'string') {
                  const match = val.match(/ObjectId\('([0-9a-fA-F]{24})'\)/);
                  if (match) return new mongoose.Types.ObjectId(match[1]);
                  if (mongoose.Types.ObjectId.isValid(val)) return new mongoose.Types.ObjectId(val);
                }
                if (val && typeof val === 'object') {
                  const s = String(val);
                  if (mongoose.Types.ObjectId.isValid(s)) return new mongoose.Types.ObjectId(s);
                }
              } catch {}
              return null;
            };

            const sanitized: any[] = [];
            let changed = false;
            for (const m of membersArray) {
              if (m && typeof m === 'object' && (m as any).user) {
                const uid = toObjectId((m as any).user);
                if (uid) {
                  if (String((m as any).user) !== String(uid)) changed = true;
                  const addedBy = toObjectId((m as any).addedBy || undefined) || undefined;
                  const roleRaw = String((m as any).role);
                  const role = ['admin','editor','viewer'].includes(roleRaw) ? roleRaw : 'viewer';
                  if (role !== roleRaw) changed = true;
                  sanitized.push({ user: uid, role, ...(addedBy ? { addedBy } : {}) });
                }
              } else if (typeof m === 'string' || mongoose.Types.ObjectId.isValid(String(m))) {
                const uid = toObjectId(m);
                if (uid) {
                  sanitized.push({ user: uid, role: 'viewer' });
                  changed = true;
                }
              }
            }

            // Replace only if sanitization changed anything or original was invalid
            if (!Array.isArray(rawMembers) || sanitized.length !== membersArray.length || changed) {
              await Project.updateOne(
                { _id: invitation.project },
                { $set: { members: sanitized } }
              );
            }
            // After normalization, upsert membership or update role
            const exists = await Project.findOne({ _id: invitation.project, 'members.user': user._id }).select('_id');
            if (!exists) {
              await Project.updateOne(
                { _id: invitation.project },
                { $push: { members: { user: user._id, role: (invitation as any).role || 'viewer', addedBy: (invitation as any).inviter } } }
              );
            } else {
              await Project.updateOne(
                { _id: invitation.project, 'members.user': user._id },
                { $set: { 'members.$.role': (invitation as any).role || 'viewer' } }
              );
            }
            // Save linkage
            invitation.inviteeUser = user._id;
          }
          invitation.status = 'accepted';
          await invitation.save();
          return res.status(200).json({ success: true, data: { status: 'accepted', project: String(invitation.project), user: String(user._id) } });
        } else {
          invitation.status = 'declined';
          await invitation.save();
          return res.status(200).json({ success: true, data: { status: 'declined' } });
        }
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to handle invitation' });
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
