// Yönetici paneli: /.netlify/functions/stats?key=ADMIN_KEY  (son 14 gün, olay sayıları + basit dönüşüm)
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { EVENTS, PLANS, DEFAULT_MODEL, trDay, tokKey, payMode } from './_lib.mjs';
import { redisReady, redis } from './_redis.mjs';

const eq = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export default async (req) => {
  const ADMIN = process.env.ADMIN_KEY;
  const key = new URL(req.url).searchParams.get('key') || '';
  if (!ADMIN || ADMIN.length < 12 || !eq(key, ADMIN)) return new Response('Yetkisiz', { status: 401 });

  const store = getStore('stats');
  const days = [];
  for (let i = 0; i < 14; i++) days.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  const rows = await Promise.all(days.map(async (d) => ({ d, c: (await store.get(d, { type: 'json' })) || {} })));
  const evs = [...EVENTS];
  const sum = (e) => rows.reduce((s, r) => s + (r.c[e] || 0), 0);
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : '-');

  const th = evs.map((e) => `<th>${e}</th>`).join('');
  const body = rows.map((r) => `<tr><td>${r.d}</td>${evs.map((e) => `<td>${r.c[e] || 0}</td>`).join('')}</tr>`).join('');
  // Gerçek AI token kullanımı ve tahmini maliyet (Anthropic liste fiyatı, USD / 1M token)
  const PRICE = { 'claude-haiku-5-5': [0.10, 0.50], 'claude-haiku-4-5-20251001': [1, 5] };
  const tdays = [];
  for (let i = 0; i < 14; i++) tdays.push(trDay(Date.now() - i * 86400000));
  // Redis: cvd:tok:<gün> → alanlar "<model>|calls|in|out". Redis yoksa tablo boş kalır.
  const readTok = async (d) => {
    const m = {};
    try {
      const flat = redisReady() ? (await redis(['HGETALL', tokKey(d)])) || [] : [];
      for (let i = 0; i + 1 < flat.length; i += 2) {
        const [model, f] = String(flat[i]).split('|');
        if (!['calls', 'in', 'out'].includes(f)) continue;
        (m[model] ||= { calls: 0, in: 0, out: 0 })[f] = Number(flat[i + 1]) || 0;
      }
    } catch { /* Redis'e ulaşılamadı */ }
    return m;
  };
  const tok = await Promise.all(tdays.map(async (d) => ({ d, m: await readTok(d) })));
  let totalUsd = 0;
  const tokRows = tok.flatMap(({ d, m }) => Object.entries(m).map(([model, v]) => {
    const p = PRICE[model] || [1, 5];
    const usd = (v.in / 1e6) * p[0] + (v.out / 1e6) * p[1];
    totalUsd += usd;
    return `<tr><td>${d}</td><td>${model}</td><td>${v.calls}</td><td>${v.in}</td><td>${v.out}</td><td>$${usd.toFixed(4)}</td></tr>`;
  })).join('');
  const html = `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>CVDoldur istatistik</title>
<style>body{font:14px system-ui;margin:24px}table{border-collapse:collapse}td,th{border:1px solid #ddd;padding:4px 8px;text-align:right}th{background:#f4f4f4}td:first-child{text-align:left}</style>
<h2>Son 14 gün</h2>
<p>Ziyaret → başlama: <b>${pct(sum('start'), sum('app_open'))}</b> · Başlama → ödeme ekranı: <b>${pct(sum('checkout'), sum('start'))}</b> · Ödeme ekranı → ödeme: <b>${pct(sum('paid'), sum('checkout'))}</b></p>
<table><tr><th>gün</th>${th}</tr>${body}</table>
<h2>AI kullanımı (son 14 gün, gerçek token)</h2>
<p>Varsayılan model: <b>${process.env.AI_MODEL || DEFAULT_MODEL}</b> · Sayaç deposu (Upstash Redis): <b>${redisReady() ? 'bağlı' : 'YOK — satış kapalı'}</b> · Tahmini toplam: <b>$${totalUsd.toFixed(3)}</b></p>
<p>PayTR: <b>${{ '1': 'TEST MODU (test paketleri 1 gün geçerli, günde en fazla 10 deneme)', '0': 'CANLI' }[payMode()] || 'HATALI AYAR — PAYTR_TEST_MODE 0 ya da 1 olmalı, satış kapalı'}</b> · Sipariş e-postası: <b>${process.env.RESEND_API_KEY && process.env.MAIL_FROM ? 'açık' : 'KAPALI (sipariş kodu yalnızca ekranda görünür)'}</b></p>
<table><tr><th>gün</th><th>model</th><th>çağrı</th><th>girdi token</th><th>çıktı token</th><th>tahmini $</th></tr>${tokRows || '<tr><td colspan="6">Henüz kayıt yok</td></tr>'}</table>
<p style="color:#666">Sayılar yaklaşık izleme içindir; kesin fatura Anthropic Console'dadır. Paketler: ${Object.entries(PLANS).map(([k, p]) => `${p.name} ${p.amountTL} TL (${p.quota.tailor} uyarlama / ${p.quota.write} yazım / ${p.quota.import} içe aktarma)`).join(' · ')}</p>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
};
