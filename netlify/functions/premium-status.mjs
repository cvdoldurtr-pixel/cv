// Paket durumu.
// GET  ?oid=...&dev=...  Ödeme sonrası tarayıcı yoklar. Erişim anahtarı YALNIZCA siparişi ilk sahiplenen cihaza
//                        (ödemeyi yapan tarayıcı) ya da zaten kayıtlı bir cihaza verilir. Adres çubuğundaki
//                        sipariş kodunu ele geçiren başka biri anahtar alamaz; "geri yükle" (kod + e-posta) kullanmalıdır.
// POST { token, dev }    Uygulama açılışında: anahtar geçerli mi, bu cihaz bu pakette açık mı, kalan haklar.
import { PLANS, json, signAccess, verifyAccess, loadPaidOrder, quotaFor, getIp, memThrottle, SLOW_DOWN } from './_lib.mjs';
import { getStore } from '@netlify/blobs';
import { redisReady } from './_redis.mjs';
import { statusPaid } from './_quota.mjs';

const OID_RE = /^[A-Za-z0-9]{10,80}$/;

export default async (req) => {
  // Ödeme sonrası yoklama 3 sn'de bir gelir; bu sınır gerçek kullanımın çok üstündedir (Redis komutu harcamaz)
  if (!memThrottle(`st:${getIp(req)}`, 120)) return json({ error: SLOW_DOWN }, 503);
  if (req.method === 'POST') {
    const { token, dev } = await req.json().catch(() => ({}));
    let v = null;
    try { v = verifyAccess(token); } catch { return json({ error: 'config' }, 503); }
    if (!v) return json({ valid: false });
    if (!redisReady()) return json({ error: 'config' }, 503);
    try {
      const order = await loadPaidOrder(v.oid);
      if (!order) return json({ valid: false });
      const s = await statusPaid({ oid: v.oid, exp: v.exp, quota: order.quota, dev });
      if (!s.ok) return json({ valid: false, reason: 'device' });
      return json({ valid: true, plan: v.plan, exp: v.exp, left: s.left, quota: order.quota });
    } catch {
      return json({ error: 'temporary' }, 503);   // istemci anahtarı silmez, sonra yeniden dener
    }
  }

  if (req.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  const url = new URL(req.url);
  const oid = url.searchParams.get('oid') || '';
  const dev = url.searchParams.get('dev') || '';
  if (!OID_RE.test(oid)) return json({ status: 'unknown' }, 400);
  const order = await getStore('orders').get(oid, { type: 'json', consistency: 'strong' }).catch(() => null);
  if (!order) return json({ status: 'unknown' });
  if (order.status !== 'paid') return json({ status: order.status });
  const paid = await loadPaidOrder(oid).catch(() => null);
  if (!paid || !PLANS[paid.plan]) return json({ status: 'unknown' });
  if (paid.exp < Date.now()) return json({ status: 'expired' });
  if (!redisReady() || !process.env.TOKEN_SECRET) return json({ status: 'error', error: 'Sunucu yapılandırması eksik' }, 503);
  try {
    const s = await statusPaid({ oid, exp: paid.exp, quota: quotaFor(paid), dev });
    if (!s.ok) return json({ status: 'paid', claim: 'restore' });   // sipariş başka bir cihazda açılmış
    return json({ status: 'paid', plan: paid.plan, exp: paid.exp, token: signAccess(oid, paid.plan, paid.exp), left: s.left, quota: paid.quota });
  } catch {
    return json({ status: 'error', error: 'Geçici sorun' }, 503);
  }
};
