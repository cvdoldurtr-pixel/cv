// PayTR bildirim URL'si (PayTR panelinde tanımlanır). Ödemeyi doğrular ve kaydeder.
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { PLANS, bump, sendMail, paidAmountOk, quotaFor, MAX_DEVICES, payMode } from './_lib.mjs';
import { once } from './_quota.mjs';
import { redisReady, redis } from './_redis.mjs';

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const KEY = process.env.PAYTR_MERCHANT_KEY, SALT = process.env.PAYTR_MERCHANT_SALT;
  if (!KEY || !SALT) return new Response('not configured', { status: 503 });
  const p = new URLSearchParams(await req.text());
  const oid = p.get('merchant_oid') || '', status = p.get('status') || '', total = p.get('total_amount') || '', hash = p.get('hash') || '';

  const expected = crypto.createHmac('sha256', KEY).update(oid + SALT + status + total).digest('base64');
  if (hash !== expected) return new Response('bad hash', { status: 400 });

  const store = getStore('orders');
  // Güçlü okuma: ödemeden hemen sonra gelen mükerrer bildirim eski (önbellekteki) kaydı görmesin
  const order = await store.get(oid, { type: 'json', consistency: 'strong' });
  // Ödenmiş sipariş bir daha asla değiştirilmez (mükerrer ya da sonradan gelen farklı bildirim etkisizdir)
  let cur = order;
  if (order && order.status !== 'paid') {
    const success = status === 'success';
    // Test ödemesi yalnızca site test modundayken (PAYTR_TEST_MODE=1) kabul edilir. Canlıda test kartıyla
    // yapılmış bir ödeme bildirimi gelirse (yanlış ayar, eski test siparişi) erişim AÇILMAZ.
    const testPay = p.get('test_mode') === '1';
    const testOk = !testPay || payMode() === '1';
    // Ek güvenlik: başarılı bildirimde tahsil edilen tutar sipariş tutarını karşılamalı
    const amountOk = !success || paidAmountOk(order, p);
    const ok = success && amountOk && testOk;
    const paidAt = Date.now();
    const plan = PLANS[order.plan];
    // Test modunda açılan paketler en fazla 1 gün geçerlidir (canlıya geçince test paketleri kalmasın)
    const days = Math.min(Number(order.days) || (plan ? plan.days : 0), testPay ? 1 : Infinity);
    cur = {
      ...order,
      status: ok ? 'paid' : !success ? 'failed' : !testOk ? 'test_rejected' : 'amount_mismatch',
      total,
      paymentAmount: p.get('payment_amount') || '',
      testMode: p.get('test_mode') || '',
      paidAt,
      ...(ok ? { exp: paidAt + days * 86400000 } : {}),
    };
    await store.setJSON(oid, cur);
    // PayTR aynı bildirimi birden fazla kez gönderebilir: sayaç yalnızca bir kez
    let first = true;
    if (redisReady()) { try { first = await once(`paid:${oid}:${ok ? 'ok' : 'x'}`); } catch { first = true; } }
    if (first && success && !amountOk) await bump('paid_mismatch');
    if (first && ok && plan) await bump('paid');
  }
  // E-posta: ödenmiş siparişte, daha önce başarıyla gönderilmediyse (mükerrer bildirimde yeniden denenir)
  if (cur && cur.status === 'paid' && status === 'success' && PLANS[cur.plan]) {
    await mailOnce(oid, cur, PLANS[cur.plan], Number(cur.exp) || Date.now());
  }
  // PayTR sadece düz "OK" bekler; aksi halde bildirimi tekrar tekrar gönderir.
  return new Response('OK', { status: 200 });
};

/**
 * Sipariş kodunu e-postayla bir kez gönderir. Aynı anda gelen mükerrer bildirimlerden yalnızca biri gönderir
 * (atomik SET NX). Gönderim başarısız olursa işaret kaldırılır; sonraki bildirimde yeniden denenir.
 */
async function mailOnce(oid, order, plan, exp) {
  const key = `cvd:mail:${oid}`;
  let claimed = true;
  // Kilit 45 sn: işlev yarıda kesilse bile PayTR'nin bir sonraki denemesinde gönderim yeniden yapılabilir
  if (redisReady()) { try { claimed = (await redis(['SET', key, 'sending', 'NX', 'EX', 45])) === 'OK'; } catch { claimed = true; } }
  if (!claimed) return;
  const q = quotaFor(order);
  const until = new Date(exp).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' });
  const site = (process.env.SITE_URL || '').replace(/\/$/, '');
  const msg = {
    to: order.email,
    subject: 'CVDoldur erişim kodunuz',
    html: `<p>Teşekkürler! <b>${plan.label}</b> paketiniz aktif (son gün: ${until}).</p>
<p>Paketinizde: <b>${q.tailor} ilana özel CV uyarlaması</b>, ${q.write} AI yazım, ${q.import} CV içe aktarma. Haklar paket süresi boyunca geçerlidir, her gün sıfırlanmaz.</p>
<p><b>Sipariş kodunuz:</b> <code>${oid}</code></p>
<p>Tarayıcı verilerini sildiyseniz veya başka cihazdan devam edecekseniz sitede "Satın alımı geri yükle" bölümüne bu kodu ve bu e-posta adresini girin: <a href="${site}/?restore=1">${site}/?restore=1</a>. Paketiniz aynı anda en fazla ${MAX_DEVICES} cihazda açık kalabilir.</p>
<p>Bu kodu kimseyle paylaşmayın.</p>`,
  };
  const sent = (await sendMail(msg)) || (await sendMail(msg));
  if (!redisReady()) return;
  try {
    if (sent) await redis(['SET', key, 'sent', 'EX', 30 * 86400]);
    else await redis(['DEL', key]);
  } catch { /* önemsiz */ }
}
