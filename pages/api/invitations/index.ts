// pages/api/invitations/index.ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import Invitation from '../../../models/Invitation';
import Project from '../../../models/Project';
import User from '../../../models/User';
import { sendEmail, buildInvitationEmail } from '../../../lib/mailer';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    await connectDB();
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error?.message || 'Failed to connect to database' });
  }

  switch (req.method) {
    case 'GET':
      try {
        const projectId = (req.query.projectId as string | undefined)?.toString();
        const inviterId = (req.query.inviterId as string | undefined)?.toString();
        const status = ((req.query.status as string | undefined)?.toLowerCase() || 'pending') as 'pending' | 'accepted' | 'declined';

        // Sender view: by project
        if (projectId) {
          let project: any = null;
          try {
            project = await Project.findById(projectId).select('owner members');
          } catch (e: any) {
            const msg = String(e?.message || '');
            if (e?.name === 'CastError' || /path\s+"members/.test(msg)) {
              await Project.updateOne({ _id: projectId }, { $set: { members: [] } });
              project = await Project.findById(projectId).select('owner members');
            } else {
              throw e;
            }
          }
          if (!project) return res.status(404).json({ success: false, error: 'Project not found' });
          if (!inviterId) return res.status(400).json({ success: false, error: 'Missing inviterId' });
          const isOwner = String((project as any).owner) === String(inviterId);
          const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
          const inviterMembership = members.find((m: any) => String(((m as any)?.user ?? m)) === String(inviterId));
          const canView = isOwner || (inviterMembership && inviterMembership.role === 'admin');
          if (!canView) return res.status(403).json({ success: false, error: 'Not authorized' });

          const invites = await Invitation.find({ project: projectId, status }).populate('project inviter');
          return res.status(200).json({ success: true, data: invites });
        }

        // Invitee view: by user or email
        const userId = (req.query.user as string | undefined)?.toString();
        const userEmail = (req.query.userEmail as string | undefined)?.toLowerCase();

        let email = userEmail;
        if (!email && userId) {
          const user = await User.findById(userId);
          email = user?.email?.toLowerCase();
        }
        if (!email) {
          return res.status(400).json({ success: false, error: 'Missing user or userEmail' });
        }

        const invites = await Invitation.find({ inviteeEmail: email, status: 'pending' }).populate('project inviter');
        return res.status(200).json({ success: true, data: invites });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to fetch invitations' });
      }

    case 'POST':
      try {
        const { projectId, inviteeEmail, inviterId, role } = req.body || {};
        if (!projectId || !inviteeEmail || !inviterId) {
          return res.status(400).json({ success: false, error: 'Missing projectId, inviteeEmail, or inviterId' });
        }
        const normalizedRole = ['admin','editor','viewer'].includes(String(role)) ? String(role) : 'viewer';
        let project: any = null;
        try {
          project = await Project.findById(projectId).select('title owner members');
        } catch (e: any) {
          const msg = String(e?.message || '');
          if (e?.name === 'CastError' || /path\s+"members/.test(msg)) {
            await Project.updateOne({ _id: projectId }, { $set: { members: [] } });
            project = await Project.findById(projectId).select('title owner members');
          } else {
            throw e;
          }
        }
        if (!project) return res.status(404).json({ success: false, error: 'Project not found' });

        // Authorization: inviter must be owner or admin
        const isOwner = String((project as any).owner) === String(inviterId);
        const members: any[] = Array.isArray((project as any).members) ? (project as any).members : [];
        const inviterMembership = members.find((m: any) => String(((m as any)?.user ?? m)) === String(inviterId));
        const canInvite = isOwner || (inviterMembership && inviterMembership.role === 'admin');
        if (!canInvite) {
          return res.status(403).json({ success: false, error: 'Not authorized to invite collaborators' });
        }

        const emailLower = inviteeEmail.toLowerCase();
        const invitee = await User.findOne({ email: emailLower });

        // Prevent inviting existing members
        const isAlreadyMember = members.some((m: any) => String(((m as any)?.user ?? m)) === String(invitee?._id));
        if (invitee && isAlreadyMember) {
          return res.status(409).json({ success: false, error: 'User is already a project member' });
        }

        // Prevent duplicate pending invites for same email/project
        const existingPending = await Invitation.findOne({ project: projectId, inviteeEmail: emailLower, status: 'pending' });
        if (existingPending) {
          return res.status(409).json({ success: false, error: 'An invitation is already pending for this user' });
        }

        // Create invite with unique token
        const token = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        const invitation = await Invitation.create({
          project: projectId,
          inviter: inviterId,
          inviteeEmail: emailLower,
          inviteeUser: invitee?._id,
          role: normalizedRole,
          token,
          status: 'pending',
        });

        // Build accept/decline URLs
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
        const acceptUrl = `${baseUrl}/dashboard?invite=${invitation.token}&action=accept`;
        const declineUrl = `${baseUrl}/dashboard?invite=${invitation.token}&action=decline`;

        const emailPayload = buildInvitationEmail(
          emailLower,
          (await User.findById(inviterId))?.name || 'A collaborator',
          (project as any).title,
          acceptUrl,
          declineUrl
        );
        await sendEmail(emailPayload);

        return res.status(201).json({ success: true, data: invitation, links: { acceptUrl, declineUrl } });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to create invitation' });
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
