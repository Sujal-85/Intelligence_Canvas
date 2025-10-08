// pages/api/projects/index.ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import Project from '../../../models/Project';
import '../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    await connectDB();
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error?.message || 'Failed to connect to database' });
  }

  switch (req.method) {
    case 'GET':
      try {
        const user = (req.query.user as string | undefined)?.toString();
        const owner = (req.query.owner as string | undefined)?.toString();
        if (!user && !owner) {
          // Strict separation: do not return global projects list
          return res.status(200).json({ success: true, data: [] });
        }
        const filter: any = user
          ? { $or: [ { owner: user }, { members: { $elemMatch: { user } } } ] }
          : { owner };
        const projects = await Project.find(filter).populate('owner');
        res.status(200).json({ success: true, data: projects });
      } catch (error: any) {
        res.status(400).json({ success: false, error: error?.message || 'Failed to fetch projects' });
      }
      break;
    case 'POST':
      try {
        const project = await Project.create(req.body);
        res.status(201).json({ success: true, data: project });
      } catch (error: any) {
        res.status(400).json({ success: false, error: error?.message || 'Failed to create project' });
      }
      break;
    default:
      res.status(400).json({ success: false });
      break;
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
};
