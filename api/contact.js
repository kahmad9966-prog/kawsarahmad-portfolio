// Sends the portfolio contact form to your inbox through Resend (resend.com).
// Vercel > Settings > Environment Variables: RESEND_API_KEY (required), CONTACT_EMAIL (optional).
const TO = process.env.CONTACT_EMAIL || 'kahmad9966@gmail.com';

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const clean = (v, max) => String(v ?? '').trim().slice(0, max);
const esc = (v) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function template({ name, email, phone, service, message }) {
  const digits = phone.replace(/\D/g, '');
  const button = (href, label, bg, color) =>
    `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 24px;border-radius:99px;background:${bg};color:${color};font-weight:700;font-size:14px;text-decoration:none">${label}</a>`;
  const row = (label, value) =>
    `<tr><td style="padding:11px 0;border-bottom:1px solid #1e2740;color:#9aa3b5;font-size:11px;letter-spacing:2px;text-transform:uppercase;width:90px">${label}</td><td style="padding:11px 0;border-bottom:1px solid #1e2740;color:#f2f4f8;font-size:15px">${value}</td></tr>`;
  return `<!doctype html><body style="margin:0;background:#eef0e8;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" style="max-width:580px;margin:0 auto;border-collapse:separate;border-spacing:0">
<tr><td style="background:#c8ff00;border-radius:22px 22px 0 0;padding:28px 30px;color:#111113">
  <div style="font-size:12px;font-weight:700;letter-spacing:3px">KAWSAR. PORTFOLIO</div>
  <div style="font-size:34px;line-height:1.1;font-weight:900;margin-top:14px">NEW PROJECT<br>ENQUIRY</div>
  <div style="display:inline-block;margin-top:16px;background:#111113;color:#c8ff00;border-radius:99px;padding:7px 16px;font-size:12px;font-weight:700">${esc(service)}</div>
</td></tr>
<tr><td style="background:#0a0e1a;padding:24px 30px">
  <table role="presentation" width="100%" style="border-collapse:collapse">
    ${row('Name', esc(name))}${row('Email', esc(email))}${row('Phone', esc(phone || 'Not provided'))}
  </table>
  <div style="margin-top:22px;background:#141b2c;border-left:4px solid #c8ff00;border-radius:12px;padding:18px 20px;color:#f2f4f8;font-size:15px;line-height:1.7;white-space:pre-wrap">${esc(message)}</div>
</td></tr>
<tr><td style="background:#0a0e1a;border-radius:0 0 22px 22px;padding:4px 30px 26px">
  ${button(`mailto:${esc(email)}`, 'Reply by email', '#c8ff00', '#111113')}
  ${digits.length >= 8 ? button(`https://wa.me/${digits}`, 'Open WhatsApp', '#25d366', '#ffffff') : ''}
</td></tr>
</table></body>`;
}

export async function POST(request) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return json({ error: 'Email is not set up yet' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const data = {
    name: clean(body.name, 100),
    email: clean(body.email, 150),
    phone: clean(body.phone, 40),
    service: clean(body.service, 120) || 'General enquiry',
    message: clean(body.message, 4000),
  };
  if (!data.name || !data.message || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.email)) return json({ error: 'Missing details' }, 400);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Kawsar Portfolio <onboarding@resend.dev>',
      to: [TO],
      reply_to: data.email,
      subject: `New enquiry: ${data.service} — ${data.name}`.replace(/[\r\n]+/g, ' '),
      html: template(data),
      text: `Name: ${data.name}\nEmail: ${data.email}\nPhone: ${data.phone || 'Not provided'}\nService: ${data.service}\n\n${data.message}`,
    }),
  });
  if (!res.ok) {
    console.error('Resend error', res.status, await res.text());
    return json({ error: 'Could not send the email' }, 502);
  }
  return json({ ok: true });
}
