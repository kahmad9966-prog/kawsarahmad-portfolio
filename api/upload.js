import { put } from './_store.js';
import { allowed, json } from './_lib.js';

const TYPES = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

export async function POST(request) {
  if (!allowed(request)) return json({ error: 'Wrong password' }, 401);
  const type = request.headers.get('content-type') || '';
  if (!TYPES[type]) return json({ error: 'Only JPG, PNG or WEBP images' }, 400);
  try {
    const body = await request.arrayBuffer();
    if (body.byteLength > 4_000_000) return json({ error: 'Image is too large' }, 413);
    const blob = await put(`uploads/image.${TYPES[type]}`, body, {
      access: 'public',
      addRandomSuffix: true,
      contentType: type,
    });
    return json({ url: blob.url });
  } catch (error) {
    console.error(error);
    return json({ error: 'Upload failed. Check that the Blob store is connected.' }, 500);
  }
}
