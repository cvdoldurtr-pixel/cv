// Anonim kullanım sayacı: çerez yok, IP/kimlik saklanmaz; yalnızca günlük olay sayıları.
// Yalnızca tarayıcının gönderebileceği olaylar kabul edilir (CLIENT_EVENTS); satış/iade sayaçları sunucuya aittir.
import { bump, CLIENT_EVENTS, getIp, memThrottle } from './_lib.mjs';

export default async (req) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  if (!memThrottle(`trk:${getIp(req)}`, 60)) return new Response(null, { status: 204 });
  const { e } = await req.json().catch(() => ({}));
  if (!CLIENT_EVENTS.includes(e)) return new Response(null, { status: 204 });
  await bump(e);
  return new Response(null, { status: 204 });
};
