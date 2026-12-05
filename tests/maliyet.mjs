// En kötü durum AI maliyeti — koddaki GERÇEK sınırlarla.
// İşlevleri en büyük izinli girdiyle çalıştırır, Anthropic'e giden istemi ve max_tokens'ı yakalar.
// Varsayımlar bilerek kötümserdir: her yanıt çıktı sınırına kadar uzar; Türkçe metin 2,5 karakter/token
// (Haiku 4.5) ve Haiku 5.5'te aynı metin %30 daha fazla token sayılır.
// Çalıştırma: node --import ./tests/register.mjs tests/maliyet.mjs
import { startRedis } from './redis-harness.mjs';

const R = await startRedis();
Object.assign(process.env, { UPSTASH_REDIS_REST_URL: R.url, UPSTASH_REDIS_REST_TOKEN: R.token, TOKEN_SECRET: 'test-secret-1234567890', ANTHROPIC_API_KEY: 't' });
const FX = 50.90, PAYTR = 0.03, KDV = 1.20;                 // TCMB 04.12.2026; PayTR komisyonu kötümser %3
const PRICE = { h55: [0.10, 0.50], h45: [1, 5] };           // USD / 1M token (≤100k istem)
const CHARS_PER_TOKEN_45 = 2.5, TOKENIZER_55 = 1.30;

const realFetch = globalThis.fetch;
let captured = null;
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith(R.url)) return realFetch(url, init);
  captured = JSON.parse(init.body);
  return new Response(JSON.stringify({ content: [{ type: 'text', text: '{}' }], usage: { input_tokens: 0, output_tokens: 0 } }), { status: 200 });
};
const { default: gen } = await import('../netlify/functions/ai-generate.mjs');
const { default: tai } = await import('../netlify/functions/ai-tailor.mjs');
const { default: imp } = await import('../netlify/functions/ai-import.mjs');
const lib = await import('../netlify/functions/_lib.mjs');
const { getStore } = await import('@netlify/blobs');

const W = (n) => 'ş'.repeat(n);
const bigCv = { lang: 'tr', title: W(500), summary: W(5000), skills: Array.from({ length: 60 }, () => W(200)),
  experiences: Array.from({ length: 8 }, () => ({ position: W(500), company: W(500), description: W(2000), achievements: Array.from({ length: 10 }, () => W(1000)) })) };
const exp = Date.now() + 864e5;
await getStore('orders').setJSON('CVMALIYET0001PRO', { plan: 'pro', email: 'a@b.co', status: 'paid', paidAt: Date.now(), exp, quota: { tailor: 99, write: 99, import: 99 } });
const token = lib.signAccess('CVMALIYET0001PRO', 'pro', exp);
const dev = 'dev-maliyet-xxxxxxxxxxxx';
let ipn = 0;
const call = async (fn, body, paid) => {
  captured = null;
  await fn(new Request('https://x/f', { method: 'POST', headers: { 'x-nf-client-connection-ip': `10.99.0.${ipn++}` }, body: JSON.stringify(paid ? { ...body, token, dev } : body) }));
  return { chars: captured.messages[0].content.length, out: captured.max_tokens };
};

const ops = {};
for (const type of ['summary', 'achievement', 'cover']) ops['yazım:' + type] = await call(gen, { type, context: { title: W(2000), experience: W(5000), skills: W(2000), position: W(500), company: W(500), name: W(500), summary: W(3000) } }, true);
for (const part of ['core', 'bullets', 'extra']) ops['uyarlama:' + part] = await call(tai, { part, job: W(20000), cv: bigCv }, true);
ops['ücretsiz analiz'] = await call(tai, { part: 'core', job: W(20000), cv: bigCv }, false);
ops['içe aktarma'] = await call(imp, { text: W(50000) }, true);
await R.stop();

// captured.max_tokens Haiku 5.5 için zaten 1,35 kat; 4.5 için temel değeri geri hesapla
const cost = (o, m) => {
  const inTok45 = o.chars / CHARS_PER_TOKEN_45;
  const out55 = o.out, out45 = Math.round(o.out / 1.35);
  const [pi, po] = PRICE[m];
  const tin = m === 'h55' ? inTok45 * TOKENIZER_55 : inTok45;
  const tout = m === 'h55' ? out55 : out45;
  return (tin / 1e6) * pi + (tout / 1e6) * po;   // USD
};
const tl = (usd) => usd * FX;
const opCost = (m) => ({
  write: Math.max(cost(ops['yazım:summary'], m), cost(ops['yazım:achievement'], m), cost(ops['yazım:cover'], m)),
  tailor: cost(ops['uyarlama:core'], m) + cost(ops['uyarlama:bullets'], m) + cost(ops['uyarlama:extra'], m),
  import: cost(ops['içe aktarma'], m),
  analysis: cost(ops['ücretsiz analiz'], m),
  worstCall: Math.max(...Object.values(ops).map((o) => cost(o, m))),
});

const out = [];
out.push('### Ölçülen istem boyutları (en büyük izinli girdiyle)\n');
out.push('| İşlem | İstem (karakter) | Çıktı sınırı (Haiku 5.5) |');
out.push('|---|---|---|');
for (const [k, o] of Object.entries(ops)) out.push(`| ${k} | ${o.chars.toLocaleString('tr-TR')} | ${o.out} |`);
for (const m of ['h55', 'h45']) {
  const c = opCost(m);
  out.push(`\n### İşlem başına en kötü maliyet — ${m === 'h55' ? 'Haiku 5.5 (varsayılan)' : 'Haiku 4.5 (geri dönüş)'}\n`);
  out.push('| İşlem | USD | TL |');
  out.push('|---|---|---|');
  for (const [k, v] of Object.entries({ '1 ilan uyarlaması (3 çağrı)': c.tailor, '1 AI yazım': c.write, '1 CV içe aktarma': c.import, '1 ücretsiz uyum analizi': c.analysis })) out.push(`| ${k} | $${v.toFixed(5)} | ${tl(v).toFixed(3)} TL |`);
  out.push(`\n### Paket başına en kötü durum — ${m === 'h55' ? 'Haiku 5.5' : 'Haiku 4.5'}\n`);
  out.push('Her hak sonuna kadar, her yanıt çıktı sınırına kadar kullanılır; ayrıca paket başına izin verilen 5 faturalanan iade (en pahalı çağrı) eklenir.\n');
  out.push('| Paket | Net gelir (KDV ve %3 PayTR sonrası) | Haklar | İade payı | Toplam AI | Net gelirin %si |');
  out.push('|---|---|---|---|---|---|');
  for (const [k, p] of Object.entries(lib.PLANS)) {
    const net = p.amountTL / KDV - p.amountTL * PAYTR;
    const base = tl(p.quota.tailor * c.tailor + p.quota.write * c.write + p.quota.import * c.import);
    const refunds = tl(5 * c.worstCall);
    const tot = base + refunds;
    out.push(`| ${p.name} ${p.amountTL} TL | ${net.toFixed(2)} TL | ${base.toFixed(2)} TL | ${refunds.toFixed(2)} TL | **${tot.toFixed(2)} TL** | **%${((tot / net) * 100).toFixed(1)}** |`);
  }
  const caps = lib.FREE_CAPS;
  const freeDay = tl(caps.write * c.write + caps.import * c.import + caps.analysis * c.analysis);
  out.push(`\nÜcretsiz katman, site geneli günlük tavanların tamamı en pahalı biçimde dolarsa: **${freeDay.toFixed(2)} TL/gün**, **${(freeDay * 30).toFixed(0)} TL/ay** (tavanlar: ${caps.write} yazım, ${caps.import} içe aktarma, ${caps.analysis} analiz).`);
}
console.log(out.join('\n'));
