// pages/api/media/[id].ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import MediaAsset from '../../../models/MediaAsset';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  try {
    await connectDB();
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error?.message || 'Failed to connect to database' });
  }

  switch (req.method) {
    case 'GET': {
      try {
        const asset = await MediaAsset.findById(id);
        if (!asset) return res.status(404).json({ success: false, error: 'Media not found' });
        return res.status(200).json({ success: true, data: asset });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to fetch media' });
      }
    }
    case 'DELETE': {
      try {
        const result = await MediaAsset.deleteOne({ _id: id });
        if (!result.deletedCount) return res.status(404).json({ success: false, error: 'Media not found' });
        return res.status(200).json({ success: true, data: {} });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to delete media' });
      }
    }
    default:
      return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
}
