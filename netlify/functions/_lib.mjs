// Ortak yardımcılar: paketler, imzalı token, IP, AI çağrısı
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { PLAN_DATA } from './_plans.mjs';
import { evalLua, redisReady } from './_redis.mjs';

// PAKETLER: tek kaynak paketler.json (python3 build.py → _plans.mjs). Burada elle fiyat yazmayın.
// quota = paket süresi boyunca TOPLAM hak (her gün sıfırlanmaz): tailor (ilan uyarlaması), write (AI yazım), import (CV içe aktarma)
export const PLANS = Object.fromEntries(Object.entries(PLAN_DATA.plans).map(([id, p]) => [id, {
  ...p, label: `CVDoldur ${p.name} ${p.days} Gün`,
}]));
export const FREE = PLAN_DATA.free;           // ücretsiz: IP başına günlük hak
export const FREE_CAPS = PLAN_DATA.freeCaps;  // ücretsiz: site geneli günlük tavan (maliyet kalkanı)
export const MAX_DEVICES = PLAN_DATA.maxDevices;
export const RESTORES_PER_DAY = PLAN_DATA.restoresPerDay;
// Okunamayan/yarım AI yanıtında paket başına en fazla bu kadar hak iadesi (kötüye kullanım kalkanı; sözleşmede yazar)
export const BILLABLE_REFUNDS = Number.isInteger(PLAN_DATA.billableRefunds) ? PLAN_DATA.billableRefunds : 5;
export const TERMS_VERSION = PLAN_DATA.termsVersion;

/** Türkiye günü (UTC+3, yaz saati yok): günlük ücretsiz haklar gece yarısı yenilenir */
export const trDay = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);

/** Satın alma anındaki haklar (siparişe kopyalanır). Eski siparişlerde paketin güncel hakları kullanılır. */
export const quotaFor = (order) => {
  const base = PLANS[order?.plan]?.quota || { tailor: 0, write: 0, import: 0 };
  const q = order && order.quota && typeof order.quota === 'object' ? order.quota : base;
  return { tailor: Math.max(0, Number(q.tailor) || 0), write: Math.max(0, Number(q.write) || 0), import: Math.max(0, Number(q.import) || 0) };
};

/** Paket bitiş zamanı (ms) */
export const orderExp = (order) =>
  Number(order?.exp) || (Number(order?.paidAt) || Date.now()) + (Number(order?.days) || PLANS[order?.plan]?.days || 0) * 86400000;

/** Ödenmiş siparişi güçlü tutarlılıkla okur (ödemeden hemen sonra eski kopya okunmasın). Yoksa null. */
export async function loadPaidOrder(oid) {
  if (!/^[A-Za-z0-9]{10,80}$/.test(String(oid || ''))) return null;
  const order = await getStore('orders').get(oid, { type: 'json', consistency: 'strong' });
  if (!order || order.status !== 'paid' || !PLANS[order.plan]) return null;
  return { ...order, quota: quotaFor(order), exp: orderExp(order) };
}

/**
 * PayTR bildirimindeki tutar, siparişin tutarını karşılıyor mu? (kuruş)
 * payment_amount: sipariş tutarı; total_amount: müşteriden çekilen toplam (taksit farkı dahil, >= sipariş tutarı).
 * Sipariş oluşturulurken kaydedilen tutar esas alınır; yoksa plan fiyatı.
 */
export function paidAmountOk(order, params) {
  const expected = Number(order?.amount) || (PLANS[order?.plan] ? PLANS[order.plan].amountTL * 100 : NaN);
  if (!Number.isFinite(expected) || expected <= 0) return false;
  const pay = Number(params.get('payment_amount'));
  const total = Number(params.get('total_amount'));
  const paid = Number.isFinite(pay) && pay > 0 ? pay : total;
  return Number.isFinite(paid) && paid >= expected;
}

// AI modeli: varsayılan Claude Haiku 5.5. Netlify'da AI_MODEL ile tek yerden değiştirilebilir
// (ör. geri dönmek için AI_MODEL=claude-haiku-4-5-20251001). İşleve özel TAILOR_MODEL / IMPORT_MODEL / GENERATE_MODEL önceliklidir.
export const DEFAULT_MODEL = 'claude-haiku-5-5';
export const aiModel = (specific) => process.env[specific] || process.env.AI_MODEL || DEFAULT_MODEL;

// Claude 4.7 ve sonrası modeller yeni tokenizer kullanır: aynı metin ~%30 daha fazla token sayılır.
// Çıktı sınırları Haiku 4.5'e göre ayarlanmıştı; yeni modellerde metin yarıda kesilmesin diye pay bırakılır.
const OLD_TOKENIZER = /claude-(3|haiku-4-5|sonnet-4-[0-6]|opus-4-[0-6])\b/;
export const outputBudget = (base, model) => (OLD_TOKENIZER.test(model) ? base : Math.ceil(base * 1.35));

/**
 * Anthropic Messages API çağrısı. Haiku 5.5'te "düşünme" varsayılan açıktır ve max_tokens bütçesinden yer;
 * kısa yanıtlar yarım kalmasın diye kapatılır (dokümana göre Haiku 5.5'te high ve altı effort'ta izinli).
 * Döner: { ok, text, usage, stop } — ok=false ise status/hata bilgisi.
 */
/**
 * AI çağrısının üst süresi (ms). Netlify işlevleri en fazla 60 sn çalışır; süre dolmadan çağrı kesilir ki
 * hak iadesi ve yanıt işlevin içinde tamamlanabilsin. AI_TIMEOUT_MS ile değiştirilebilir (5-55 sn).
 */
export const aiTimeoutMs = () => {
  const v = Number(process.env.AI_TIMEOUT_MS);
  return Number.isFinite(v) && v > 0 ? Math.min(55000, Math.max(5000, Math.floor(v))) : 50000;
};

export async function callClaude({ model, maxTokens, prompt }) {
  const KEY = process.env.ANTHROPIC_API_KEY;
  const body = { model, max_tokens: outputBudget(maxTokens, model), messages: [{ role: 'user', content: prompt }] };
  if (/^claude-haiku-5/.test(model)) body.thinking = { type: 'disabled' };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), aiTimeoutMs());
  let r, data;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    if (!r.ok) return { ok: false, status: r.status };
    data = await r.json().catch(() => ({}));
  } catch {
    return { ok: false, status: 0, timeout: ctl.signal.aborted };
  } finally {
    clearTimeout(timer);
  }
  // Yalnızca metin blokları: düşünme blokları (varsa) yanıta karışmaz
  const text = (data.content || []).filter((c) => c && c.type === 'text').map((c) => c.text || '').join('').trim();
  await recordUsage(model, data.usage);
  return { ok: true, text, usage: data.usage || null, stop: data.stop_reason || '' };
}

// Gerçek token kullanımı (yönetici panelinde maliyet için). Redis'te atomik sayaç: aynı anda gelen
// çağrılar birbirinin sayısını ezmez. 40 gün sonra kendiliğinden silinir. Hata asla işlemi bozmaz.
const LUA_TOK = `
redis.call('HINCRBY', KEYS[1], ARGV[1] .. '|calls', 1)
redis.call('HINCRBY', KEYS[1], ARGV[1] .. '|in', ARGV[2])
redis.call('HINCRBY', KEYS[1], ARGV[1] .. '|out', ARGV[3])
redis.call('EXPIRE', KEYS[1], 3456000)
return 1
`;
export const tokKey = (day) => `cvd:tok:${day}`;
async function recordUsage(model, usage) {
  try {
    if (!usage || !redisReady()) return;
    const n = (x) => Math.max(0, Math.floor(Number(x) || 0));
    const input = n(usage.input_tokens) + n(usage.cache_creation_input_tokens) + n(usage.cache_read_input_tokens);
    await evalLua(LUA_TOK, [tokKey(trDay())], [String(model).replace(/[^A-Za-z0-9._-]/g, '').slice(0, 60) || 'model', input, n(usage.output_tokens)]);
  } catch { /* sayaç hatası önemsiz */ }
}

export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

export const getIp = (req) =>
  (req.headers.get('x-nf-client-connection-ip') ||
   (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
   '127.0.0.1');

/**
 * Bellek içi hız kısıcı (işlev örneği başına). Redis komutu harcamaz: tek bir adresten gelen seri isteklerin
 * Upstash komut bütçesini ve Netlify çağrı kotasını tüketmesini zorlaştırır. Gerçek kullanıcıyı etkilemeyecek
 * kadar geniştir; asıl hak/kota denetimi her zaman Redis'te atomik yapılır. Döner: true izinli.
 */
const _mem = new Map();
export function memThrottle(key, limit, windowMs = 60000) {
  const now = Date.now();
  if (_mem.size > 5000) { for (const [k, v] of _mem) if (now - v.t > windowMs) _mem.delete(k); }
  const e = _mem.get(key);
  if (!e || now - e.t > windowMs) { _mem.set(key, { t: now, n: 1 }); return true; }
  e.n += 1;
  return e.n <= limit;
}
export const SLOW_DOWN = 'Çok sık istek gönderildi. Birkaç saniye sonra tekrar deneyin.';

/**
 * PayTR modu: PAYTR_TEST_MODE tam olarak "1" (test) ya da "0" (canlı) olmalı. Başka her değer (boş dahil)
 * hatalı ayar sayılır ve satış kapanır: canlıda yanlışlıkla test modunda kalıp test kartıyla paket
 * açılmasının önüne geçer. Döner: '1' | '0' | null
 */
export const payMode = () => {
  const v = String(process.env.PAYTR_TEST_MODE ?? '').trim();
  return v === '1' || v === '0' ? v : null;
};

// Erişim anahtarı imzası için ayrı, zorunlu bir gizli anahtar (PayTR anahtarından bağımsız). Yoksa hata verir (fail-closed).
const secret = () => {
  const v = process.env.TOKEN_SECRET;
  if (!v || v.length < 16) throw new Error('TOKEN_SECRET tanımlı değil veya çok kısa (en az 16 karakter)');
  return v;
};

/** Gizli anahtarla tek yönlü kısa özet (IP, cihaz kimliği, ilan metni). Geri çevrilemez; TOKEN_SECRET yoksa hata verir. */
export const keyedHash = (label, value, len = 20) =>
  crypto.createHmac('sha256', secret()).update(`${label}:${value}`).digest('hex').slice(0, len);

// Ödeme sonrası sunucunun verdiği imzalı erişim anahtarı: oid.plan.exp.imza
export function signAccess(oid, plan, exp) {
  const body = `${oid}.${plan}.${exp}`;
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('hex').slice(0, 32);
  return `${body}.${sig}`;
}

export function verifyAccess(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [oid, plan, exp, sig] = parts;
  const good = crypto.createHmac('sha256', secret()).update(`${oid}.${plan}.${exp}`).digest('hex').slice(0, 32);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  if (!PLANS[plan] || Number(exp) < Date.now()) return null;
  return { oid, plan, exp: Number(exp) };
}

// ---- Anonim sayaç (track.mjs / stats.mjs) ----
export const EVENTS = [
  'app_open', 'start', 'gate_pdf', 'gate_ai', 'gate_tailor', 'checkout', 'paid',
  'pdf_print', 'pdf_image', 'tailor_core', 'tailor_bullets', 'tailor_extra', 'ai_use', 'restore_ok',
  'import_open', 'import_ok', 'import_ai', 'apps_open', 'paid_mismatch',
  // v9.1 (önceden sunucu listesinde yoktu, sayılmıyordu) ve v9.2
  'pdf_free_ats', 'gate_free_ats', 'hero_template', 'hero_start', 'tool_ilan', 'tool_ilan_cv', 'tool_madde', 'tool_eposta', 'pay_unavailable',
  // v9.4
  'tailor_free', 'gate_quota', 'restore_evict', 'device_lost',
];
// Olay sayıları yaklaşık izleme içindir (Blobs; eşzamanlı artışlarda birkaç sayı kaybolabilir). Kesin satış
// bilgisi PayTR panelinde, kesin AI maliyeti Anthropic Console'dadır. En fazla 1,5 sn beklenir: yavaş bir
// sayaç, AI yanıtının kullanıcıya ulaşmasını geciktirmesin.
// track.mjs yalnızca bunları kabul eder; ödeme, iade ve sunucu sayaçları (paid, tailor_*, import_ai, restore_*)
// yalnızca sunucu kodundan artırılır, dışarıdan gönderilerek şişirilemez.
export const CLIENT_EVENTS = [
  'app_open', 'start', 'gate_pdf', 'gate_ai', 'gate_tailor', 'checkout', 'pdf_print', 'pdf_image', 'ai_use',
  'import_open', 'import_ok', 'apps_open', 'pdf_free_ats', 'gate_free_ats', 'hero_template', 'hero_start',
  'tool_ilan', 'tool_ilan_cv', 'tool_madde', 'tool_eposta', 'pay_unavailable', 'gate_quota', 'device_lost',
];
export async function bump(event) {
  if (!EVENTS.includes(event)) return;
  const work = (async () => {
    const store = getStore('stats');
    const day = new Date().toISOString().slice(0, 10);
    const cur = (await store.get(day, { type: 'json' })) || {};
    cur[event] = (cur[event] || 0) + 1;
    await store.setJSON(day, cur);
  })().catch(() => { /* sayaç hatası asla işlemi bozmasın */ });
  let timer;
  await Promise.race([work, new Promise((r) => { timer = setTimeout(r, 1500); })]);
  clearTimeout(timer);
}

// ---- E-posta (isteğe bağlı): RESEND_API_KEY ve MAIL_FROM tanımlıysa gönderir ----
export async function sendMail({ to, subject, html }) {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!key || !from) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, html }),
      signal: AbortSignal.timeout(8000),   // takılan gönderim ödeme bildirimini (PayTR "OK" bekler) bekletmesin
    });
    return r.ok;
  } catch { return false; }
}
