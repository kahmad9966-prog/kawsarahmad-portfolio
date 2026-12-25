import { createHash, timingSafeEqual } from 'node:crypto';

const hash = (v) => createHash('sha256').update(String(v)).digest();

export function allowed(request) {
  const real = process.env.ADMIN_PASSWORD;
  const given = decodeURIComponent(request.headers.get('x-admin-password') || '');
  return Boolean(real) && timingSafeEqual(hash(given), hash(real));
}

export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
