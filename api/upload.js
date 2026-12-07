import { handleUpload } from '@vercel/blob/client';
import { isAuthed } from './_auth.js';

export default async function handler(req, res) {
  try {
    const result = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async () => {
        if (!isAuthed(req)) throw new Error('not signed in');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'],
          maximumSizeInBytes: 300 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return res.status(200).json(result);
  } catch (e) {
    return res.status(400).json({ error: String(e.message || e) });
  }
}
