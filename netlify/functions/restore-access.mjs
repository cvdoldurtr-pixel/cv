// Satın alımı geri yükle: sipariş kodu + ödemede kullanılan e-posta eşleşirse bu cihaza erişim anahtarı verir.
// Paket aynı anda en fazla MAX_DEVICES cihazda açık kalır; sınır aşılırsa en uzun süredir kullanılmayan cihaz düşer.
// Aynı sipariş için günde RESTORES_PER_DAY geri yükleme; IP başına saatte 8 deneme (tahmin saldırılarına karşı).
import { json, getIp, signAccess, bump, loadPaidOrder, MAX_DEVICES, memThrottle } from './_lib.mjs';
import { getStore } from '@netlify/blobs';
import { redisReady } from './_redis.mjs';
import { restoreDevice, statusPaid, rateLimit, ipHash } from './_quota.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!memThrottle(`rs:${getIp(req)}`, 20)) return json({ error: 'Çok fazla deneme. Biraz sonra tekrar deneyin.' }, 429);
  const { oid = '', email = '', dev = '' } = await req.json().catch(() => ({}));
  const id = String(oid).trim();
  const mail = String(email).trim().toLowerCase();
  if (!/^[A-Za-z0-9]{10,80}$/.test(id) || !/^\S+@\S+\.\S+$/.test(mail)) {
    return json({ error: 'Sipariş kodu ve e-posta gerekli' }, 400);
  }
  if (!redisReady() || !process.env.TOKEN_SECRET) return json({ error: 'Sunucu yapılandırması eksik, lütfen bize yazın' }, 503);

  try {
    const hour = new Date().toISOString().slice(0, 13);
    if (!(await rateLimit(`restore:${hour}:${ipHash(getIp(req))}`, 8, 3600))) {
      return json({ error: 'Çok fazla deneme. Bir saat sonra tekrar deneyin.' }, 429);
    }
    const raw = await getStore('orders').get(id, { type: 'json', consistency: 'strong' });
    if (!raw || String(raw.email || '').toLowerCase() !== mail) return json({ error: 'Bilgiler eşleşmedi veya ödeme bulunamadı' }, 404);
    const order = await loadPaidOrder(id);
    if (!order) return json({ error: 'Bilgiler eşleşmedi veya ödeme bulunamadı' }, 404);
    if (order.exp < Date.now()) return json({ error: 'Bu erişimin süresi dolmuş' }, 410);

    const r = await restoreDevice({ oid: id, exp: order.exp, dev });
    if (!r.ok && r.reason === 'device') return json({ error: 'Tarayıcınız bu işlemi desteklemiyor (gizli sekme veya kapalı depolama). Normal bir sekmede deneyin.' }, 400);
    if (!r.ok) return json({ error: 'Bu sipariş için bugün çok fazla geri yükleme yapıldı. Yarın tekrar deneyin veya bize yazın.' }, 429);
    const s = await statusPaid({ oid: id, exp: order.exp, quota: order.quota, dev });
    await bump(r.evicted ? 'restore_evict' : 'restore_ok');
    return json({
      token: signAccess(id, order.plan, order.exp), plan: order.plan, exp: order.exp,
      left: s.ok ? s.left : null, quota: order.quota, evicted: r.evicted, maxDevices: MAX_DEVICES,
    });
  } catch {
    return json({ error: 'Geçici bir sorun oluştu, biraz sonra tekrar deneyin' }, 503);
  }
};
