import { get, put } from './_store.js';
import { allowed, json } from './_lib.js';

const FILE = 'content/data.json';

async function read() {
  const file = await get(FILE, { access: 'public', useCache: false });
  if (!file || file.statusCode !== 200) return null;
  return JSON.parse(await new Response(file.stream).text());
}

// The site loads this as a script; the admin asks for ?format=json.
export async function GET(request) {
  const wantsJson = new URL(request.url).searchParams.get('format') === 'json';
  let data = null;
  try {
    data = await read();
  } catch (error) {
    if (error?.name !== 'BlobNotFoundError') {
      console.error(error);
      if (wantsJson) return json({ error: 'Could not read saved content. Check the Blob store.' }, 500);
    }
  }
  if (wantsJson) return json({ data });
  const body = 'window.SH_DATA=' + JSON.stringify(data).replace(/</g, '\\u003c') + ';';
  return new Response(body, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=30',
    },
  });
}

const text = (v, max = 2000) => String(v ?? '').slice(0, max);
const list = (v) => (Array.isArray(v) ? v : []).slice(0, 100);
const link = (v) => (/^https?:\/\//i.test(v || '') ? text(v) : '');
const image = (v) => (/^(https:\/\/|images\/)[^\s"'()]+$/i.test(v || '') ? text(v) : '');
const two = (i) => String(i + 1).padStart(2, '0');

const URL_KEY = /^(liveUrl|link|linkedin|facebook|github|whatsapp|cv)$/;
const IMG_KEY = /^(image|src|hero)$/;

// Trims every value and only lets safe links and image paths through.
function deep(value, key = '', depth = 0) {
  if (depth > 5) return null;
  if (Array.isArray(value)) return value.slice(0, 300).map((v) => deep(v, key, depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).slice(0, 600).map(([k, v]) => [k.slice(0, 2000), deep(v, key === 'texts' ? '' : k, depth + 1)]));
  }
  if (typeof value === 'number') return value;
  const s = String(value ?? '').slice(0, 2000);
  if (URL_KEY.test(key)) return /^https?:\/\//i.test(s) ? s : '';
  if (IMG_KEY.test(key)) return /^(https:\/\/|images\/)[^\s"'()]+$/i.test(s) ? s : '';
  return s;
}

function clean(input) {
  const out = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, deep(v, k, 1)]));
  const two = (i) => String(i + 1).padStart(2, '0');
  out.projects = (out.projects || []).map((p, i) => ({ ...p, id: 'p' + i, number: two(i), platform: p.platform === 'shopify' ? 'shopify' : 'wordpress', highlights: (p.highlights || []).filter(Boolean), stack: (p.stack || []).filter(Boolean) }));
  out.services = (out.services || []).map((s, i) => ({ ...s, number: two(i) }));
  out.experience = (out.experience || []).map((x, i) => ({ ...x, id: 'x' + i, focus: (x.focus || []).filter(Boolean) }));
  out.gallery = (out.gallery || []).filter((g) => g.src);
  return out;
}

export async function POST(request) {
  if (!allowed(request)) return json({ error: 'Wrong password' }, 401);
  try {
    const data = clean(await request.json());
    await put(FILE, JSON.stringify(data), {
      access: 'public',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
    return json({ data });
  } catch (error) {
    console.error(error);
    return json({ error: 'Save failed. Check that the Blob store is connected.' }, 500);
  }
}
