// pages/api/media/index.ts
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/database';
import MediaAsset from '../../../models/MediaAsset';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    await connectDB();
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error?.message || 'Failed to connect to database' });
  }

  switch (req.method) {
    case 'GET': {
      try {
        const { owner, type } = req.query;
        const filter: any = {};
        if (owner) filter.owner = owner;
        if (type && (type === 'image' || type === 'video' || type === 'audio')) filter.type = type;
        const assets = await MediaAsset.find(filter).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, data: assets });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to fetch media' });
      }
    }
    case 'POST': {
      try {
        const { owner, type, name, dataUrl, size, lastModified } = req.body || {};
        if (!owner) return res.status(400).json({ success: false, error: 'Missing owner' });
        if (!type || (type !== 'image' && type !== 'video' && type !== 'audio')) return res.status(400).json({ success: false, error: 'Invalid type' });
        if (!name) return res.status(400).json({ success: false, error: 'Missing name' });

        const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
        const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
        const useCloudinary = !!cloudName && !!uploadPreset;

        let assetData: any = {
          owner,
          type,
          name,
          size,
          lastModified: lastModified ? new Date(lastModified) : undefined,
        };

        if (useCloudinary) {
          if (!dataUrl) return res.status(400).json({ success: false, error: 'Missing dataUrl for Cloudinary upload' });
          // Upload to Cloudinary using unsigned preset
          const form = new FormData();
          form.append('file', dataUrl);
          form.append('upload_preset', uploadPreset as string);
          // Use auto resource type to support images/videos/audio
          const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`;
          const upRes = await fetch(uploadUrl, {
            method: 'POST',
            body: form as any,
          });
          if (!upRes.ok) {
            const t = await upRes.text().catch(() => '');
            return res.status(400).json({ success: false, error: t || 'Cloudinary upload failed' });
          }
          const upJson = await upRes.json();
          assetData.url = upJson.secure_url || upJson.url;
        } else {
          if (!dataUrl) return res.status(400).json({ success: false, error: 'Missing dataUrl' });
          assetData.dataUrl = dataUrl;
        }

        const asset = await MediaAsset.create(assetData);
        return res.status(201).json({ success: true, data: asset });
      } catch (error: any) {
        return res.status(400).json({ success: false, error: error?.message || 'Failed to create media' });
      }
    }
    default:
      return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '12mb',
    },
  },
};
