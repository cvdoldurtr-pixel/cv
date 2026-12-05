// PayTR iFrame API — ödeme başlatır. POST { planId, email, name, consent, waiver }
// consent: ön bilgilendirme ve mesafeli satış sözleşmesi onayı; waiver: anında ifa / cayma hakkı istisnası onayı (MSY m.15/1-ğ).
// İkisi de ayrı, önceden işaretlenmemiş kutularla alınır; onay zamanı, sözleşme sürümü ve IP sipariş kaydına yazılır.
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { PLANS, json, getIp, TERMS_VERSION, payMode, memThrottle, SLOW_DOWN, trDay } from './_lib.mjs';
import { redisReady } from './_redis.mjs';
import { rateLimit } from './_quota.mjs';

// Test modunda site geneli günlük ödeme denemesi sınırı: herkese açık test kartlarıyla toplu "satın alma"
// yapılıp AI maliyeti çıkarılmasının önüne geçer (sahibin kendi testleri için fazlasıyla yeterli).
const TEST_CHECKOUTS_PER_DAY = 10;

/** Ödeme ayarları tam mı? GET ile yalnızca açık/kapalı ve test bilgisi döner; hiçbir anahtar paylaşılmaz.
 *  Atomik sayaç (Upstash Redis) yoksa ya da PAYTR_TEST_MODE "0"/"1" dışında bir değerse satış açılmaz. */
const paymentsReady = () =>
  !!(process.env.TOKEN_SECRET && process.env.PAYTR_MERCHANT_ID && process.env.PAYTR_MERCHANT_KEY && process.env.PAYTR_MERCHANT_SALT &&
    redisReady() && payMode());

export default async (req) => {
  if (req.method === 'GET') return json({ enabled: paymentsReady(), test: payMode() === '1' });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!memThrottle(`pay:${getIp(req)}`, 10)) return json({ error: SLOW_DOWN }, 429);   // 503 değil: arayüz 503'ü "satış kapalı" sayar
  const { planId = 'pro', email = '', name = 'CV Kullanicisi', consent, waiver } = await req.json().catch(() => ({}));
  const plan = PLANS[planId];
  if (!plan) return json({ error: 'Geçersiz plan' }, 400);
  if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Geçerli bir e-posta girin' }, 400);
  if (consent !== true || waiver !== true) return json({ error: 'Devam etmek için iki onay kutusunu da işaretleyin' }, 400);

  const MID = process.env.PAYTR_MERCHANT_ID, KEY = process.env.PAYTR_MERCHANT_KEY, SALT = process.env.PAYTR_MERCHANT_SALT;
  const SITE = (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');
  if (!process.env.TOKEN_SECRET) return json({ error: 'Ödeme sistemi yapılandırılmadı (TOKEN_SECRET eksik).' }, 503);
  const mode = payMode();
  if (!MID || !KEY || !SALT || !redisReady() || !mode) return json({ error: 'Ödeme sistemi şu an hazırlanıyor. Lütfen kısa süre sonra tekrar deneyin.' }, 503);
  if (mode === '1') {
    let allowed = false;
    try { allowed = await rateLimit(`test-checkout:${trDay()}`, TEST_CHECKOUTS_PER_DAY, 2 * 86400); } catch { allowed = false; }
    if (!allowed) return json({ error: 'Ödeme sistemi test aşamasında; bugünkü deneme sınırı doldu. Lütfen daha sonra tekrar deneyin.' }, 429);
  }

  const userIp = getIp(req);
  // PayTR: merchant_oid yalnızca harf ve rakam içermeli
  const oid = 'CV' + Date.now() + crypto.randomBytes(4).toString('hex') + planId.toUpperCase();
  const amount = String(plan.amountTL * 100); // kuruş
  const basket = Buffer.from(JSON.stringify([[plan.label, plan.amountTL.toFixed(2), 1]])).toString('base64');
  // Tek çekim: taksitte vade farkı müşteriye yansıyabilir; sözleşmede "ödeme ekranında ek ücret yoktur" yazar.
  const noInstallment = '1', maxInstallment = '0', currency = 'TL';
  const testMode = mode;

  const hashStr = MID + userIp + oid + email + amount + basket + noInstallment + maxInstallment + currency + testMode;
  const paytrToken = crypto.createHmac('sha256', KEY).update(hashStr + SALT).digest('base64');

  const body = new URLSearchParams({
    merchant_id: MID, user_ip: userIp, merchant_oid: oid, email, payment_amount: amount,
    paytr_token: paytrToken, user_basket: basket, debug_on: testMode, no_installment: noInstallment,
    max_installment: maxInstallment, user_name: String(name).slice(0, 60), user_address: 'Türkiye',
    user_phone: '05000000000', merchant_ok_url: `${SITE}/?odeme=ok&oid=${oid}`,
    merchant_fail_url: `${SITE}/?odeme=fail`, timeout_limit: '30', currency, test_mode: testMode, lang: 'tr',
  });

  try {
    const r = await fetch('https://www.paytr.com/odeme/api/get-token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body,
    });
    const data = await r.json();
    if (data.status !== 'success') return json({ error: 'PayTR: ' + (data.reason || 'token alınamadı') }, 400);
    const now = Date.now();
    await getStore('orders').setJSON(oid, {
      plan: planId, email, amount: Number(amount), status: 'pending', createdAt: now, test: testMode === '1',
      quota: { ...plan.quota }, days: plan.days, terms: TERMS_VERSION,           // satın alma anındaki haklar ve sözleşme sürümü
      consent: { at: now, ip: userIp, terms: true, waiver: true, v: TERMS_VERSION },
    });
    return json({ iframeUrl: `https://www.paytr.com/odeme/guvenli/${data.token}`, oid });
  } catch (e) {
    return json({ error: 'PayTR servisine ulaşılamadı' }, 502);
  }
};
