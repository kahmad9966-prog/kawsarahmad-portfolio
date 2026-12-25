// On Vercel this is Vercel Blob. On your own computer it is plain files.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';

const onVercel = Boolean(process.env.VERCEL);

async function save(path, body) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.from(body));
}

export async function put(path, body, options) {
  if (onVercel) return (await import('@vercel/blob')).put(path, body, options);
  if (path.startsWith('uploads/')) {
    const url = `images/uploads/${Date.now()}-${path.slice(8)}`;
    await save(url, body);
    return { url };
  }
  await save(`.data/${path}`, body);
  return { url: path };
}

export async function get(path, options) {
  if (onVercel) return (await import('@vercel/blob')).get(path, options);
  try {
    const file = await readFile(`.data/${path}`);
    return { statusCode: 200, stream: Readable.toWeb(Readable.from([file])) };
  } catch {
    return null;
  }
}
