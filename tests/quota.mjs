// v9.4 kota, cihaz ve ödeme testleri — GERÇEK redis-server üzerinde (Upstash REST taklidi önünde).
// Çalıştırma: node --import ./tests/register.mjs tests/quota.mjs   (gerekli: redis-server)
import { startRedis } from './redis-harness.mjs';
import crypto from 'node:crypto';

let f = 0, n = 0;
const ok = (name, c, x = '') => { n++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}${x ? '  — ' + x : ''}`); if (!c) f++; };

const R = await startRedis();
process.env.CVD_TEST = '1';   // yalnızca testte: kira süresi QUOTA_LEASE_MS ile kısaltılabilir
process.env.UPSTASH_REDIS_REST_URL = R.url;
process.env.UPSTASH_REDIS_REST_TOKEN = R.token;
process.env.TOKEN_SECRET = 'test-secret-1234567890';
process.env.ANTHROPIC_API_KEY = 'test';
delete process.env.AI_MODEL;

/* ---------- Anthropic taklidi (Redis istekleri gerçek sunucuya gider) ---------- */
const realFetch = globalThis.fetch;
const ai = { calls: 0, bodies: [], fail: null, delayMs: 0, raw: null, mails: 0, mailFail: false, badPart: null, emptyBullets: false };
const partOf = (p) => (p.includes('"coverLetter"') ? 'extra' : p.includes('"verdict"') ? 'core' : p.includes('CV yazım uzmanısın') ? 'bullets' : p.includes('ŞEMA') ? 'import' : 'write');
globalThis.fetch = async (url, init) => {
  const u = String(url);
  if (u.startsWith(R.url)) return realFetch(url, init);
  if (u.startsWith('https://api.resend.com')) { ai.mails++; return new Response('{}', { status: ai.mailFail ? 500 : 200 }); }
  if (!u.startsWith('https://api.anthropic.com')) throw new Error('beklenmeyen istek ' + u);
  const body = JSON.parse(init.body);
  const prompt = body.messages[0].content;
  const part = partOf(prompt);
  ai.calls++; ai.bodies.push(body);
  if (ai.delayMs) {
    await new Promise((res, rej) => {
      const t = setTimeout(res, ai.delayMs);
      init.signal?.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('aborted', 'AbortError')); });
    });
  }
  if (ai.fail && (ai.fail === 'all' || ai.fail === part)) return new Response('err', { status: 500 });
  if (ai.raw) return new Response(JSON.stringify(ai.raw), { status: 200 });
  const usage = { input_tokens: 1000, output_tokens: 200 };
  if (ai.badPart === part) return new Response(JSON.stringify({ content: [{ type: 'text', text: 'bozuk yanıt' }], usage, stop_reason: 'end_turn' }), { status: 200 });
  if (ai.emptyBullets && part === 'bullets') return new Response(JSON.stringify({ content: [{ type: 'text', text: '{"experiences":[]}' }], usage, stop_reason: 'end_turn' }), { status: 200 });
  const text = {
    core: '{"verdict":"Uyum orta.","score":61,"summary":"GİZLİ ÖZET","keywords":[{"term":"SQL","where":"Beceriler"}]}',
    bullets: '{"experiences":[{"i":0,"bullets":["Satışı [X] artırdım"]}]}',
    extra: '{"coverLetter":"Sayın Yetkili, ... Saygılarımla,","questions":[{"q":"Neden biz?","tip":"Deneyiminizi anlatın"}]}',
    import: '{"language":"tr","personal":{"fullName":"Ayşe Demir"},"experiences":[]}',
    write: 'Satış odaklı profesyonel.',
  }[part];
  return new Response(JSON.stringify({ content: [{ type: 'thinking', thinking: 'iç düşünce' }, { type: 'text', text }], usage: { input_tokens: 1000, output_tokens: 200 }, stop_reason: 'end_turn' }), { status: 200 });
};

const { default: generate } = await import('../netlify/functions/ai-generate.mjs');
const { default: tailor } = await import('../netlify/functions/ai-tailor.mjs');
const { default: importFn } = await import('../netlify/functions/ai-import.mjs');
const { default: status } = await import('../netlify/functions/premium-status.mjs');
const { default: restore } = await import('../netlify/functions/restore-access.mjs');
const { default: payToken } = await import('../netlify/functions/paytr-token.mjs');
const { default: callback } = await import('../netlify/functions/paytr-callback.mjs');
const lib = await import('../netlify/functions/_lib.mjs');
const quota = await import('../netlify/functions/_quota.mjs');
const { getStore } = await import('@netlify/blobs');
const orders = getStore('orders');

let seq = 0;
const newOid = (plan = 'pro') => `CV${Date.now()}${crypto.randomBytes(4).toString('hex')}${(seq++).toString(36)}${plan.toUpperCase()}`;
const dev = (k) => `dev-${k}-${'x'.repeat(20)}`;
async function paidOrder({ plan = 'pro', q = null, exp = Date.now() + 864e5, email = 'a@b.co' } = {}) {
  const oid = newOid(plan);
  await orders.setJSON(oid, { plan, email, amount: lib.PLANS[plan].amountTL * 100, status: 'paid', paidAt: Date.now(), exp, ...(q ? { quota: q } : {}) });
  return { oid, token: lib.signAccess(oid, plan, exp), exp };
}
const post = (fn, path, body, ip = '10.0.0.1') => fn(new Request(`https://x/.netlify/functions/${path}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'x-nf-client-connection-ip': ip }, body: JSON.stringify(body),
}));
const get = (fn, qs, ip = '10.0.0.1') => fn(new Request(`https://x/.netlify/functions/premium-status?${qs}`, { headers: { 'x-nf-client-connection-ip': ip } }));
const JOB = 'Satış Temsilcisi aranıyor. CRM, SQL ve müşteri ilişkileri deneyimi olan, sahada çalışabilecek adaylar başvurabilir. İstanbul.';
const CV = { lang: 'tr', title: 'Satış', summary: 'x', skills: ['CRM'], experiences: [{ position: 'Satış', company: 'ABC', achievements: ['Satış yaptım'] }] };
const tail3 = (token, d, job = JOB, ip) => Promise.all(['core', 'bullets', 'extra'].map((part) => post(tailor, 'ai-tailor', { part, token, dev: d, job, cv: CV }, ip)));
const js = async (r) => ({ s: r.status, j: await r.json() });
const statusOf = async (token, d) => js(await post(status, 'premium-status', { token, dev: d }));

/* ======================= 1) Model ve istek biçimi ======================= */
{
  const o = await paidOrder();
  await statusOf(o.token, dev('m'));
  ai.bodies = [];
  const r = await js(await post(generate, 'ai-generate', { type: 'summary', context: { title: 'Satış' }, token: o.token, dev: dev('m') }));
  const b = ai.bodies[0];
  ok('Varsayılan model claude-haiku-5-5', b.model === 'claude-haiku-5-5');
  ok('Haiku 5.5: thinking kapalı', b.thinking && b.thinking.type === 'disabled');
  ok('Yeni tokenizer payı: 400 → 540 çıktı token', b.max_tokens === 540);
  ok('Düşünme bloğu yanıta karışmaz, yalnızca metin', r.s === 200 && r.j.text === 'Satış odaklı profesyonel.');
  process.env.AI_MODEL = 'claude-haiku-4-5-20251001';
  ai.bodies = [];
  await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: dev('m') });
  ok('AI_MODEL ile geri dönüş: Haiku 4.5, thinking alanı yok, 400 token', ai.bodies[0].model === 'claude-haiku-4-5-20251001' && !('thinking' in ai.bodies[0]) && ai.bodies[0].max_tokens === 400);
  delete process.env.AI_MODEL;
}

/* ======================= 2) Paket toplam hakları ======================= */
{
  const o = await paidOrder({ q: { tailor: 1, write: 3, import: 1 } });
  const d = dev('t1');
  let s = await statusOf(o.token, d);
  ok('Açılış: cihaz sahiplenir, tam haklar', s.j.valid && s.j.left.write === 3 && s.j.left.tailor === 1);
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: d })).status);
  ok('AI yazım: 3 hak → 3 başarılı, 4. istek 429', codes.join(',') === '200,200,200,429', codes.join(','));
  const lim = await js(await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: d }));
  ok('Hak bitince LIMIT + tür + kalan', lim.j.error === 'LIMIT' && lim.j.kind === 'write' && lim.j.left.write === 0);
  s = await statusOf(o.token, d);
  ok('Haklar günlük sıfırlanmaz (toplam): kalan yazım 0', s.j.left.write === 0);
  ok('Sipariş anındaki hak (snapshot) uygulanır, paketin güncel hakkı değil', s.j.quota.write === 3 && lib.PLANS.pro.quota.write > 3);
  const r = await js(await post(importFn, 'ai-import', { text: 'Ayşe Demir\nSatış\n' + 'deneyim '.repeat(20), token: o.token, dev: d }));
  ok('İçe aktarma ayrı hak: 1 → başarılı', r.s === 200 && r.j.left.import === 0 && r.j.left.write === 0);
  const r2 = await post(importFn, 'ai-import', { text: 'Ayşe Demir\nSatış\n' + 'deneyim '.repeat(20), token: o.token, dev: d });
  ok('İçe aktarma hakkı bitince 429', r2.status === 429);
  const fake = await js(await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: d, quota: { write: 999 }, left: { write: 999 } }));
  ok('İstemcinin gönderdiği kota/kalan değerleri yok sayılır (GPT #8)', fake.s === 429);
}

/* ======================= 3) Eşzamanlılık: 1 hak, 20 istek (GPT #1) ======================= */
{
  const o = await paidOrder({ q: { tailor: 1, write: 1, import: 1 } });
  const d = dev('c1');
  await statusOf(o.token, d);
  ai.calls = 0; ai.delayMs = 50;
  const rs = await Promise.all(Array.from({ length: 20 }, () => post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: d })));
  ai.delayMs = 0;
  const okc = rs.filter((r) => r.status === 200).length, lim = rs.filter((r) => r.status === 429).length;
  ok('20 paralel istek, 1 hak → tam 1 başarılı, 19 reddedildi', okc === 1 && lim === 19, `200=${okc} 429=${lim}`);
  ok('AI yalnızca 1 kez çağrıldı (reddedilenler AI başlatmadı)', ai.calls === 1, `çağrı=${ai.calls}`);
  const u = await R.raw(['HGET', `cvd:{o:${o.oid}}:u`, 'uw']);
  ok('Redis sayacı tam 1', u === '1');
  // Aynı paket 3 cihazda, 30 paralel uyarlama isteği, 1 uyarlama hakkı
  const o2 = await paidOrder({ q: { tailor: 1, write: 1, import: 1 } });
  await statusOf(o2.token, dev('p1'));
  await post(restore, 'restore-access', { oid: o2.oid, email: 'a@b.co', dev: dev('p2') }, '10.9.9.1');
  await post(restore, 'restore-access', { oid: o2.oid, email: 'a@b.co', dev: dev('p3') }, '10.9.9.1');
  ai.calls = 0; ai.delayMs = 30;
  const jobs = Array.from({ length: 10 }, (_, i) => JOB + ' İlan no ' + i);
  const all = await Promise.all(jobs.flatMap((jb, i) => ['core', 'bullets', 'extra'].map((part) => post(tailor, 'ai-tailor', { part, token: o2.token, dev: dev('p' + ((i % 3) + 1)), job: jb, cv: CV }))));
  ai.delayMs = 0;
  const okT = all.filter((r) => r.status === 200).length;
  ok('3 cihaz, 10 farklı ilan, 30 paralel parça, 1 uyarlama hakkı → en fazla 1 ilanın 3 parçası', okT === 3 && ai.calls === 3, `200=${okT} AI=${ai.calls}`);
  const ut = await R.raw(['HGET', `cvd:{o:${o2.oid}}:u`, 'ut']);
  ok('Uyarlama sayacı tam 1 (havuz aşılmadı, GPT #5)', ut === '1');
}

/* ======================= 4) İlan uyarlaması oturumu ======================= */
{
  const o = await paidOrder({ q: { tailor: 2, write: 1, import: 1 } });
  const d = dev('j1');
  await statusOf(o.token, d);
  let rs = await tail3(o.token, d);
  let bodies = await Promise.all(rs.map((r) => r.json()));
  ok('Üç parça paralel → hepsi başarılı', rs.every((r) => r.status === 200));
  ok('Üç parça birlikte 1 uyarlama hakkı', bodies.every((b) => b.left.tailor === 1), bodies.map((b) => b.left.tailor).join(','));
  ok('Ücretli core özet içerir', bodies[0].summary === 'GİZLİ ÖZET');
  rs = await tail3(o.token, d);
  ok('Aynı ilan, yeni tıklama → yeni uyarlama (kalan 0)', (await rs[0].json()).left.tailor === 0);
  rs = await tail3(o.token, d, JOB + ' farklı');
  ok('Hak bitince üç parça da 429', rs.every((r) => r.status === 429));

  // Kısmi hata: bullets düşer → hak yine 1 düşer; bullets aynı oturumda ücretsiz yeniden denenir
  const o2 = await paidOrder({ q: { tailor: 1, write: 1, import: 1 } });
  const d2 = dev('j2');
  await statusOf(o2.token, d2);
  ai.fail = 'bullets';
  rs = await tail3(o2.token, d2);
  ai.fail = null;
  ok('Kısmi hata: core ve extra 200, bullets 502', rs.map((r) => r.status).join(',') === '200,502,200');
  let s = await statusOf(o2.token, d2);
  ok('Kısmi hata: uyarlama hakkı düştü (kalan 0)', s.j.left.tailor === 0);
  const retry = await post(tailor, 'ai-tailor', { part: 'bullets', token: o2.token, dev: d2, job: JOB, cv: CV });
  ok('Eksik parça aynı ilanla ücretsiz yeniden denenir (hak 0 iken bile)', retry.status === 200);
  const again = await post(tailor, 'ai-tailor', { part: 'bullets', token: o2.token, dev: d2, job: JOB, cv: CV });
  ok('Başarılı parçayı tekrar istemek yeni uyarlama sayılır → hak yok 429', again.status === 429);

  // Tam hata: üç parça da düşer → hak iade
  const o3 = await paidOrder({ q: { tailor: 1, write: 1, import: 1 } });
  const d3 = dev('j3');
  await statusOf(o3.token, d3);
  ai.fail = 'all';
  rs = await tail3(o3.token, d3);
  ai.fail = null;
  s = await statusOf(o3.token, d3);
  ok('AI hatası: üç parça 502, uyarlama hakkı iade (GPT #2)', rs.every((r) => r.status === 502) && s.j.left.tailor === 1);
  // Bozuk/yarım JSON (GPT #10)
  ai.raw = { content: [{ type: 'text', text: '{"verdict":"yarım' }], stop_reason: 'max_tokens', usage: { input_tokens: 1, output_tokens: 1 } };
  const bad = await js(await post(tailor, 'ai-tailor', { part: 'core', token: o3.token, dev: d3, job: JOB, cv: CV }));
  ai.raw = null;
  s = await statusOf(o3.token, d3);
  ok('Yarım JSON: 502 + "yarım kaldı" + hak iade', bad.s === 502 && /yarım/.test(bad.j.error) && s.j.left.tailor === 1);
  ai.fail = 'write';
  const o4 = await paidOrder({ q: { tailor: 1, write: 2, import: 1 } });
  await statusOf(o4.token, dev('j4'));
  await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o4.token, dev: dev('j4') });
  ai.fail = null;
  s = await statusOf(o4.token, dev('j4'));
  ok('AI yazım hatası: hak iade', s.j.left.write === 2);
}

/* ======================= 4b) Bozuk yanıt döngüsüyle maliyet çıkarma engeli ======================= */
{
  const o = await paidOrder({ q: { tailor: 1, write: 10, import: 1 } });
  const d = dev('bb');
  await statusOf(o.token, d);
  ai.raw = { content: [{ type: 'text', text: '' }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 1 } };
  const msgs = [];
  for (let i = 0; i < 6; i++) msgs.push((await js(await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: d }))).j.error);
  ai.raw = null;
  const st = await statusOf(o.token, d);
  ok('Faturalanan bozuk yanıt: paket başına ilk 5 iade, 6. hakkından düşer', st.j.left.write === 9, `kalan=${st.j.left.write}`);
  ok('Bozuk yanıt mesajları doğru', /düşmedi/.test(msgs[0]) && /düşmedi/.test(msgs[4]) && /düşüldü/.test(msgs[5]));
  ai.calls = 0;
  ai.fail = 'write';
  for (let i = 0; i < 5; i++) await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: d });
  ai.fail = null;
  const st2 = await statusOf(o.token, d);
  ok('Faturalanmayan hata (sunucu hatası): sınırsız iade', st2.j.left.write === 9 && ai.calls === 5);
  const ip = '10.20.0.1';
  ai.raw = { content: [{ type: 'text', text: 'saçma' }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 1 } };
  const fr = await js(await post(tailor, 'ai-tailor', { part: 'core', job: JOB, cv: CV }, ip));
  ai.raw = null;
  const again = await post(tailor, 'ai-tailor', { part: 'core', job: JOB, cv: CV }, ip);
  ok('Ücretsiz: faturalanan bozuk yanıt iade edilmez (döngü engeli)', fr.s === 502 && again.status === 429);
}

/* ======================= 5) Cihaz sınırı ve sızıntı (GPT #5, #7) ======================= */
{
  const o = await paidOrder({ q: { tailor: 2, write: 5, import: 1 } });
  const a = dev('A'), b = dev('B'), c = dev('C'), d = dev('D');
  let g = await js(await get(status, `oid=${o.oid}&dev=${a}`));
  ok('Ödeme sonrası: ilk cihaz anahtar alır', g.j.status === 'paid' && !!g.j.token && g.j.left.write === 5);
  g = await js(await get(status, `oid=${o.oid}&dev=${b}`));
  ok('Adres çubuğundaki kodla başka cihaz anahtar ALAMAZ', g.j.status === 'paid' && !g.j.token && g.j.claim === 'restore');
  g = await js(await get(status, `oid=${o.oid}&dev=${a}`));
  ok('Aynı cihaz tekrar sorarsa anahtar alır', !!g.j.token);
  const stolen = await js(await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: b }));
  ok('Kopyalanan anahtar başka cihazda AI kullanamaz (401 DEVICE)', stolen.s === 401 && stolen.j.error === 'DEVICE');
  let st = await statusOf(o.token, b);
  ok('Kopyalanan anahtar başka cihazda geçersiz', st.j.valid === false && st.j.reason === 'device');
  const wrong = await post(restore, 'restore-access', { oid: o.oid, email: 'x@y.co', dev: b }, '10.1.1.1');
  ok('Geri yükleme: yanlış e-posta 404', wrong.status === 404);
  let rr = await js(await post(restore, 'restore-access', { oid: o.oid, email: 'A@B.CO', dev: b }, '10.1.1.2'));
  ok('Geri yükleme: doğru kod + e-posta → 2. cihaz', rr.s === 200 && !!rr.j.token && rr.j.evicted === 0);
  const w1 = await js(await post(generate, 'ai-generate', { type: 'summary', context: {}, token: rr.j.token, dev: b }));
  const w2 = await js(await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: a }));
  ok('İki cihaz aynı havuzu paylaşır', w1.j.left.write === 4 && w2.j.left.write === 3);
  await post(restore, 'restore-access', { oid: o.oid, email: 'a@b.co', dev: c }, '10.1.1.3');
  await statusOf(o.token, b);   // B ve C yakın zamanda kullanıldı; A en eskisi
  await new Promise((r) => setTimeout(r, 5));
  rr = await js(await post(restore, 'restore-access', { oid: o.oid, email: 'a@b.co', dev: d }, '10.1.1.4'));
  ok('4. cihaz: en uzun süredir kullanılmayan cihaz düşer', rr.j.evicted === 1);
  st = await statusOf(o.token, a);
  ok('Düşen cihazın erişimi kapanır', st.j.valid === false);
  st = await statusOf(o.token, d);
  ok('Yeni cihaz açık', st.j.valid === true);
  const cnt = await R.raw(['ZCARD', `cvd:{o:${o.oid}}:d`]);
  ok('Aynı anda en fazla 3 cihaz', cnt === 3);
  const codes = [];
  for (let i = 0; i < 3; i++) codes.push((await post(restore, 'restore-access', { oid: o.oid, email: 'a@b.co', dev: dev('E' + i) }, '10.1.2.' + i)).status);
  ok('Aynı sipariş için günde 5 geri yükleme, 6. reddedilir', codes.join(',') === '200,200,429', codes.join(','));
  const ipc = [];
  for (let i = 0; i < 9; i++) ipc.push((await post(restore, 'restore-access', { oid: newOid(), email: 'z@z.co', dev: dev('R') }, '10.7.7.7')).status);
  ok('Geri yükleme tahmini: IP başına saatte 8 deneme', ipc.slice(0, 8).every((s) => s === 404) && ipc[8] === 429, ipc.join(','));
  const other = await paidOrder();
  const cross = await js(await get(status, `oid=${other.oid}&dev=${a}`));
  ok('Başka siparişin kodu: o siparişi ilk açan cihaz olunmadıkça anahtar yok', !!cross.j.token);   // sahipsiz sipariş ilk gelene açılır
  const cross2 = await js(await get(status, `oid=${other.oid}&dev=${b}`));
  ok('…ve sahiplenilmiş siparişe ikinci cihaz giremez', !cross2.j.token);
  const forged = lib.signAccess(other.oid, 'proplus', other.exp).replace(/.$/, (ch) => (ch === 'a' ? 'b' : 'a'));
  ok('Değiştirilmiş anahtar reddedilir', lib.verifyAccess(forged) === null);
  const plusFromPro = lib.signAccess(other.oid, 'pro', other.exp).replace('.pro.', '.proplus.');
  ok('59/149 TL anahtarı İşletme anahtarına çevrilemez', lib.verifyAccess(plusFromPro) === null);
}

/* ======================= 6) Süre dolumu (GPT #6) ======================= */
{
  const o = await paidOrder({ exp: Date.now() - 1000 });
  ok('Süresi geçmiş anahtar geçersiz', lib.verifyAccess(o.token) === null);
  const t = await post(tailor, 'ai-tailor', { part: 'bullets', token: o.token, dev: dev('X'), job: JOB, cv: CV });
  ok('Süresi geçmiş pakette ücretli uyarlama yok (402)', t.status === 402);
  const st = await statusOf(o.token, dev('X'));
  ok('Süresi geçmiş paket: açılışta geçersiz', st.j.valid === false);
  const rr = await post(restore, 'restore-access', { oid: o.oid, email: 'a@b.co', dev: dev('X') }, '10.3.3.3');
  ok('Süresi geçmiş paket geri yüklenemez (410)', rr.status === 410);
}

/* ======================= 7) Ücretsiz katman ======================= */
{
  const ip = '10.5.5.5';
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await post(generate, 'ai-generate', { type: 'summary', context: {} }, ip)).status);
  ok('Ücretsiz yazım: günde 3, 4. istek 429', codes.join(',') === '200,200,200,429', codes.join(','));
  ok('Başka IP etkilenmez', (await post(generate, 'ai-generate', { type: 'summary', context: {} }, '10.5.5.6')).status === 200);
  const an = await js(await post(tailor, 'ai-tailor', { part: 'core', job: JOB, cv: CV }, ip));
  ok('Ücretsiz uyum analizi: skor + değerlendirme + eksik terimler', an.s === 200 && an.j.free === true && an.j.score === 61 && an.j.keywords.length === 1);
  ok('Ücretsiz analizde ilana uyarlanmış özet SIZMAZ', an.j.summary === '' && !JSON.stringify(an.j).includes('GİZLİ'));
  ok('Ücretsiz analiz istemi ilana uyarlanmış özet istemez', !ai.bodies.at(-1).messages[0].content.includes('ilana uyarlanmış 3-4 cümlelik') && ai.bodies.at(-1).max_tokens === Math.ceil(700 * 1.35));
  ok('Ücretsiz analiz günde 1', (await post(tailor, 'ai-tailor', { part: 'core', job: JOB, cv: CV }, ip)).status === 429);
  ok('Ücretsizde madde/ön yazı yok (402)', (await post(tailor, 'ai-tailor', { part: 'bullets', job: JOB, cv: CV }, '10.5.5.7')).status === 402);
  const i1 = await post(importFn, 'ai-import', { text: 'Ayşe Demir\nSatış\n' + 'deneyim '.repeat(20) }, '10.6.6.6');
  const i2 = await post(importFn, 'ai-import', { text: 'Ayşe Demir\nSatış\n' + 'deneyim '.repeat(20) }, '10.6.6.6');
  ok('Ücretsiz içe aktarma günde 1', i1.status === 200 && i2.status === 429);
  process.env.FREE_WRITE_DAILY_CAP = String(Number(await R.raw(['HGET', `cvd:{f:${lib.trDay()}}:g`, 'write'])) + 1);
  const g1 = await post(generate, 'ai-generate', { type: 'summary', context: {} }, '10.8.0.1');
  const g2 = await js(await post(generate, 'ai-generate', { type: 'summary', context: {} }, '10.8.0.2'));
  delete process.env.FREE_WRITE_DAILY_CAP;
  ok('Site geneli ücretsiz tavan dolunca BUSY', g1.status === 200 && g2.s === 429 && g2.j.error === 'BUSY');
  ai.fail = 'write';
  await post(generate, 'ai-generate', { type: 'summary', context: {} }, '10.8.0.9');
  ai.fail = null;
  const ipKey = `cvd:{f:${lib.trDay()}}:i:${quota.ipHash('10.8.0.9')}`;
  ok('Ücretsiz: AI hatasında hak iade', (await R.raw(['HGET', ipKey, 'write'])) === '0');
  const keys = await R.raw(['KEYS', '*']);
  ok('Redis anahtarlarında ham IP yok (özetlenmiş)', !keys.some((k) => k.includes('10.5.5.5') || k.includes('10.6.6.6')));
  ok('Ücretsiz sayaçlar kendiliğinden silinir (TTL)', Number(await R.raw(['TTL', ipKey])) > 0);
}

/* ======================= 8) Ödeme: onay, kayıt, mükerrer bildirim (GPT #4) ======================= */
{
  process.env.PAYTR_MERCHANT_ID = '123'; process.env.PAYTR_MERCHANT_KEY = 'k'; process.env.PAYTR_MERCHANT_SALT = 's';
  process.env.PAYTR_TEST_MODE = '0';
  process.env.RESEND_API_KEY = 're_test'; process.env.MAIL_FROM = 'CVDoldur <a@b.co>';
  let r = await js(await payToken(new Request('https://x/.netlify/functions/paytr-token', { method: 'GET' })));
  ok('Ödeme açık: PayTR + Redis tamam', r.j.enabled === true);
  r = await js(await post(payToken, 'paytr-token', { planId: 'week', email: 'a@b.co' }));
  ok('Onay kutuları işaretsizse ödeme başlamaz (400)', r.s === 400);
  r = await js(await post(payToken, 'paytr-token', { planId: 'week', email: 'a@b.co', consent: true, waiver: false }));
  ok('Cayma onayı olmadan ödeme başlamaz', r.s === 400);
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => (String(url).includes('paytr.com') ? new Response(JSON.stringify({ status: 'success', token: 'T' }), { status: 200 }) : prevFetch(url, init));
  r = await js(await post(payToken, 'paytr-token', { planId: 'week', email: 'a@b.co', consent: true, waiver: true }, '10.4.4.4'));
  globalThis.fetch = prevFetch;
  const ord = await orders.get(r.j.oid, { type: 'json' });
  ok('Sipariş: satın alma anındaki haklar kaydedildi', ord.quota.tailor === lib.PLANS.week.quota.tailor && ord.quota.write === lib.PLANS.week.quota.write && ord.days === 7);
  ok('Sipariş: onay zamanı, sözleşme sürümü ve IP kaydedildi', ord.consent.terms && ord.consent.waiver && ord.consent.v === lib.TERMS_VERSION && ord.consent.ip === '10.4.4.4');
  const cb = (oid, st, total) => new Request('https://x/cb', { method: 'POST', body: new URLSearchParams({ merchant_oid: oid, status: st, total_amount: total, payment_amount: total, hash: crypto.createHmac('sha256', 'k').update(oid + 's' + st + total).digest('base64') }).toString() });
  ai.mails = 0;
  const [c1, c2] = await Promise.all([callback(cb(r.j.oid, 'success', '5900')), callback(cb(r.j.oid, 'success', '5900'))]);
  await callback(cb(r.j.oid, 'success', '5900'));
  const paid = await orders.get(r.j.oid, { type: 'json' });
  ok('Mükerrer bildirim: hepsine "OK", sipariş ödendi', (await c1.text()) === 'OK' && (await c2.text()) === 'OK' && paid.status === 'paid' && paid.exp > Date.now());
  ok('Mükerrer bildirim: e-posta yalnızca 1 kez', ai.mails === 1, `e-posta=${ai.mails}`);
  delete process.env.RESEND_API_KEY; delete process.env.MAIL_FROM;
}

/* ======================= 9) Redis yoksa: güvenli kapanış ======================= */
{
  const o = await paidOrder();
  const saved = process.env.UPSTASH_REDIS_REST_URL;
  process.env.UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:1';
  const r = await js(await post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: dev('Z') }));
  ok('Redis ulaşılamaz: AI 503, AI çağrılmadı, "hakkınız düşmedi"', r.s === 503 && /düşmedi/.test(r.j.error));
  const st = await post(status, 'premium-status', { token: o.token, dev: dev('Z') });
  ok('Redis ulaşılamaz: açılışta 503 (istemci anahtarı silmez)', st.status === 503);
  delete process.env.UPSTASH_REDIS_REST_URL;
  const p = await js(await payToken(new Request('https://x/.netlify/functions/paytr-token', { method: 'GET' })));
  ok('Redis tanımlı değil: satış kapalı (enabled=false)', p.j.enabled === false);
  process.env.UPSTASH_REDIS_REST_URL = saved;
}

/* ======================= 10) Yeniden başlatma ve veri ayrımı (GPT #3, #9) ======================= */
{
  const o = await paidOrder({ q: { tailor: 1, write: 2, import: 1 } });
  await statusOf(o.token, dev('K'));
  const res = await quota.reservePaid({ oid: o.oid, exp: o.exp, quota: { tailor: 1, write: 2, import: 1 }, dev: dev('K'), op: { kind: 'write' } });
  // İşlev burada "çöktü" varsayalım: iade çağrılmadı. Durum Redis'te kalıcıdır; yeni istekler tutarlı görür.
  const st = await statusOf(o.token, dev('K'));
  ok('Yarıda kalan işlem: ayrılan hak kalıcı, havuz tutarlı (aşım yok)', res.code === 'OK' && st.j.left.write === 1);
  const keys = await R.raw(['KEYS', '*']);
  const vals = await Promise.all(keys.map(async (k) => {
    const t = await R.raw(['TYPE', k]);
    return t === 'hash' ? JSON.stringify(await R.raw(['HGETALL', k])) : t === 'zset' ? JSON.stringify(await R.raw(['ZRANGE', k, '0', '-1'])) : String(await R.raw(['GET', k]));
  }));
  const blob = JSON.stringify([...globalThis.__stores.orders.values()]) + vals.join('');
  ok('CV ve ilan metni hiçbir yerde saklanmaz (GPT #9)', !blob.includes('Satış yaptım') && !blob.includes('CRM, SQL') && !blob.includes('Ayşe Demir'));
  const devKeys = keys.filter((k) => k.endsWith(':d'));
  const members = (await Promise.all(devKeys.map((k) => R.raw(['ZRANGE', k, '0', '-1'])))).flat();
  ok('Cihaz kimlikleri ham değil, özet olarak saklanır', members.length > 0 && members.every((m) => /^[0-9a-f]{20}$/.test(m)));
  const ttl = await R.raw(['PTTL', `cvd:{o:${o.oid}}:u`]);
  ok('Paket sayaçları paket bitiminden 7 gün sonra kendiliğinden silinir', ttl > 7 * 864e5 && ttl <= 8 * 864e5 + 5000);
}

/* ======================= 11) Kira: yarıda kesilen işlevin hakkı kendiliğinden iade edilir (v9.4) ======================= */
{
  process.env.QUOTA_LEASE_MS = '300';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const Q = { tailor: 5, write: 3, import: 2 };
  const o = await paidOrder({ q: Q });
  const D = dev('L');
  await statusOf(o.token, D);
  const base = { oid: o.oid, exp: o.exp, quota: Q, dev: D };

  // a) yazım: işlev çöktü (ne onay ne iade) → kira dolunca hak geri gelir
  const a = await quota.reservePaid({ ...base, op: { kind: 'write' } });
  const a1 = (await statusOf(o.token, D)).j.left.write;
  await wait(400);
  const a2 = (await statusOf(o.token, D)).j.left.write;
  ok('Kira: çöken işlevde hak önce ayrılı, kira dolunca iade', a.code === 'OK' && a1 === 2 && a2 === 3, `${a1}→${a2}`);

  // b) iade, süpürmeden sonra gelirse ikinci kez iade etmez
  const b = await quota.reservePaid({ ...base, op: { kind: 'write' } });
  await wait(400);
  await statusOf(o.token, D);                       // süpürme: iade
  const b2 = await quota.refundPaid({ oid: o.oid, ticket: b.ticket });
  const b3 = (await statusOf(o.token, D)).j.left.write;
  ok('Kira: süpürülen hakkı geç gelen iade ikinci kez vermez', b2 === false && b3 === 3, `iade=${b2} kalan=${b3}`);

  // c) onaylanan (başarılı) işlemin hakkı kira dolsa da iade edilmez
  const c = await quota.reservePaid({ ...base, op: { kind: 'import' } });
  const c1 = await quota.commitPaid({ oid: o.oid, ticket: c.ticket });
  await wait(400);
  const c2 = (await statusOf(o.token, D)).j.left.import;
  ok('Kira: başarılı işlem onaylanınca hak kesinleşir', c1 === true && c2 === 1, `kalan=${c2}`);

  // d) onaydan sonra gelen iade hiçbir şey yapmaz (çifte işlem yok)
  const d1 = await quota.refundPaid({ oid: o.oid, ticket: c.ticket });
  const d2 = (await statusOf(o.token, D)).j.left.import;
  ok('Kira: onaylanmış işleme iade uygulanmaz', d1 === false && d2 === 1);

  // e) uyarlama: core yarıda kaldı, bullets+extra başarılı. Hemen tekrar → INFLIGHT (yeni hak düşmez);
  //    kira dolunca aynı oturumda ücretsiz tamamlanır.
  const jh = quota.jobHash(JOB + ' kira');
  const r3 = await Promise.all(['core', 'bullets', 'extra'].map((part) => quota.reservePaid({ ...base, op: { kind: 'tailor', job: jh, part } })));
  await quota.commitPaid({ oid: o.oid, ticket: r3[1].ticket });
  await quota.commitPaid({ oid: o.oid, ticket: r3[2].ticket });
  const e0 = (await statusOf(o.token, D)).j.left.tailor;
  const e1 = await quota.reservePaid({ ...base, op: { kind: 'tailor', job: jh, part: 'core' } });
  const e2 = (await statusOf(o.token, D)).j.left.tailor;
  ok('Kira: aynı bölüm hâlâ kiradayken tekrar istenirse INFLIGHT, hak düşmez', r3.every((x) => x.code === 'OK') && e0 === 4 && e1.code === 'INFLIGHT' && e2 === 4, `${e0} ${e1.code} ${e2}`);
  await wait(400);
  const e3 = await quota.reservePaid({ ...base, op: { kind: 'tailor', job: jh, part: 'core' } });
  const e4 = (await statusOf(o.token, D)).j.left.tailor;
  ok('Kira: kira dolunca eksik bölüm aynı uyarlamada ücretsiz yeniden denenir', e3.code === 'OK' && e3.ticket.opened === false && e4 === 4, `açıldı=${e3.ticket && e3.ticket.opened} kalan=${e4}`);
  await quota.commitPaid({ oid: o.oid, ticket: e3.ticket });

  // f) üç bölüm de yarıda kaldı → kira dolunca uyarlama hakkı tamamen iade
  const jh2 = quota.jobHash(JOB + ' hepsi');
  await Promise.all(['core', 'bullets', 'extra'].map((part) => quota.reservePaid({ ...base, op: { kind: 'tailor', job: jh2, part } })));
  const f1 = (await statusOf(o.token, D)).j.left.tailor;
  await wait(400);
  const f2 = (await statusOf(o.token, D)).j.left.tailor;
  ok('Kira: hiçbir bölüm teslim edilmediyse uyarlama hakkı geri gelir', f1 === 3 && f2 === 4, `${f1}→${f2}`);

  // g) HTTP üzerinden: başarılı çağrıdan sonra açık kira kalmaz
  await post(generate, 'ai-generate', { type: 'summary', context: { title: 'Satış' }, token: o.token, dev: D });
  await tail3(o.token, D, JOB + ' http');
  const open = await R.raw(['ZCARD', `cvd:{o:${o.oid}}:p`]);
  ok('Kira: başarılı yanıtlarda kira kapanır (açık kira yok)', Number(open) === 0, `açık=${open}`);

  // h) HTTP: aynı bölüm kiradayken tekrar → 409 ve "hakkınız düşmez"
  const jh3 = JOB + ' inflight';
  ai.delayMs = 250;
  const slow = post(tailor, 'ai-tailor', { part: 'core', token: o.token, dev: D, job: jh3, cv: CV });
  await wait(60);
  const dup = await js(await post(tailor, 'ai-tailor', { part: 'core', token: o.token, dev: D, job: jh3, cv: CV }));
  await slow;
  ai.delayMs = 0;
  ok('Kira: çift tıklama/eşzamanlı aynı bölüm → 409, ikinci hak düşmez', dup.s === 409 && /düşmez/.test(dup.j.error), `${dup.s}`);
  delete process.env.QUOTA_LEASE_MS;
}

/* ======================= 12) AI zaman aşımı (v9.4) ======================= */
{
  process.env.AI_TIMEOUT_MS = '5000';
  const Q = { tailor: 2, write: 2, import: 2 };
  const o = await paidOrder({ q: Q });
  const o2 = await paidOrder({ q: Q });
  const D = dev('T');
  await statusOf(o.token, D);
  await statusOf(o2.token, D);
  await R.raw(['HSET', `cvd:{o:${o2.oid}}:u`, 'rb', String(quota.BILLABLE_REFUNDS)]);   // iade sınırı dolmuş paket
  ai.delayMs = 5600;
  const t0 = Date.now();
  const [paidR, freeR, capR] = await Promise.all([
    post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: D }),
    post(generate, 'ai-generate', { type: 'summary', context: {}, token: '', dev: D }, '10.77.0.1'),
    post(generate, 'ai-generate', { type: 'summary', context: {}, token: o2.token, dev: D }),
  ]);
  ai.delayMs = 0;
  const p = await js(paidR), fr = await js(freeR), cp = await js(capR);
  const took = Date.now() - t0;
  const left = (await statusOf(o.token, D)).j.left.write;
  const st2 = await statusOf(o2.token, D);
  const left2 = st2.j.left ? st2.j.left.write : -1;
  ok('Zaman aşımı: çağrı ~5 sn\'de kesilir (işlev süresi dolmadan)', took >= 4900 && took < 5600, `${took} ms`);
  ok('Zaman aşımı (paket): 504, hakkınız düşmedi, hak iade', p.s === 504 && /düşmedi/.test(p.j.error) && left === 2, `${p.s} kalan=${left}`);
  ok('Zaman aşımı (paket, iade sınırı dolmuş): hak düşer ve açıkça söylenir', cp.s === 504 && /hakkınızdan düşüldü/.test(cp.j.error) && left2 === 1, `${cp.s} kalan=${left2}`);
  const ipKey = `cvd:{f:${lib.trDay()}}:i:${quota.ipHash('10.77.0.1')}`;
  ok('Zaman aşımı (ücretsiz): 504, "ücretsiz hakkınızdan sayıldı", iade edilmez (maliyet kalkanı)', fr.s === 504 && /ücretsiz hakkınızdan sayıldı/.test(fr.j.error) && (await R.raw(['HGET', ipKey, 'write'])) === '1');
  delete process.env.AI_TIMEOUT_MS;
}

/* ======================= 13) Token sayacı Redis'te, eşzamanlı çağrılarda kayıp yok (v9.4) ======================= */
{
  const before = Number(await R.raw(['HGET', lib.tokKey(lib.trDay()), 'claude-haiku-5-5|calls'])) || 0;
  const o = await paidOrder({ q: { tailor: 0, write: 20, import: 0 } });
  const D = dev('S');
  await statusOf(o.token, D);
  await Promise.all(Array.from({ length: 10 }, () => post(generate, 'ai-generate', { type: 'summary', context: {}, token: o.token, dev: D })));
  const after = Number(await R.raw(['HGET', lib.tokKey(lib.trDay()), 'claude-haiku-5-5|calls'])) || 0;
  const outTok = Number(await R.raw(['HGET', lib.tokKey(lib.trDay()), 'claude-haiku-5-5|out'])) || 0;
  ok('Token sayacı: 10 eşzamanlı çağrının 10\'u da sayıldı', after - before === 10, `${after - before}`);
  ok('Token sayacı: çıktı token toplamı tutarlı', outTok >= 10 * 200);
  process.env.ADMIN_KEY = 'admin-key-123456';
  const { default: stats } = await import('../netlify/functions/stats.mjs');
  const html = await (await stats(new Request('https://x/.netlify/functions/stats?key=admin-key-123456'))).text();
  ok('Yönetici paneli: Redis\'teki token tablosunu gösterir', html.includes('claude-haiku-5-5') && html.includes('bağlı'));
}

/* ======================= 14) Bağımsız denetim düzeltmeleri (v9.4) ======================= */
{
  // a) PAYTR_TEST_MODE yalnızca "0"/"1": boş ya da hatalıysa satış kapalı (canlıda yanlışlıkla test modu kalmasın)
  process.env.PAYTR_MERCHANT_ID = '123'; process.env.PAYTR_MERCHANT_KEY = 'k'; process.env.PAYTR_MERCHANT_SALT = 's';
  const mode = async () => (await js(await payToken(new Request('https://x/.netlify/functions/paytr-token', { method: 'GET' })))).j;
  delete process.env.PAYTR_TEST_MODE;
  const m0 = await mode();
  process.env.PAYTR_TEST_MODE = 'false';
  const m1 = await mode();
  process.env.PAYTR_TEST_MODE = '1';
  const m2 = await mode();
  ok('PayTR modu boş/hatalı → satış kapalı; "1" → açık ve test', m0.enabled === false && m1.enabled === false && m2.enabled === true && m2.test === true);

  // b) PayTR isteği: tek çekim, test modu; sipariş "test" işaretli
  const sent = [];
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('paytr.com')) { sent.push(new URLSearchParams(String(init.body))); return new Response(JSON.stringify({ status: 'success', token: 'T' }), { status: 200 }); }
    return prevFetch(url, init);
  };
  const buy = (ip) => post(payToken, 'paytr-token', { planId: 'proplus', email: 'test@b.co', consent: true, waiver: true }, ip);
  const t1 = await js(await buy('10.9.0.1'));
  ok('Ödeme isteği: tek çekim (taksit yok), test_mode=1', sent[0] && sent[0].get('no_installment') === '1' && sent[0].get('max_installment') === '0' && sent[0].get('test_mode') === '1');
  ok('Test modunda sipariş "test" olarak işaretlenir', (await orders.get(t1.j.oid, { type: 'json' })).test === true);

  // c) Test modunda site geneli günde en fazla 10 ödeme denemesi (herkese açık test kartıyla toplu paket açılamasın)
  const codes = [];
  for (let i = 0; i < 10; i++) codes.push((await buy(`10.9.1.${i}`)).status);
  globalThis.fetch = prevFetch;
  ok('Test modu: günde 10 deneme, 11. reddedilir (429)', codes.slice(0, 9).every((c) => c === 200) && codes[9] === 429, codes.join(','));

  // d) Test ödemesi: test modunda 1 gün geçerli; canlı modda gelen test bildirimi erişim açmaz
  const cbt = (oid, total, test) => new Request('https://x/cb', { method: 'POST', body: new URLSearchParams({
    merchant_oid: oid, status: 'success', total_amount: total, payment_amount: total, test_mode: test,
    hash: crypto.createHmac('sha256', 'k').update(oid + 's' + 'success' + total).digest('base64'),
  }).toString() });
  await callback(cbt(t1.j.oid, '49900', '1'));
  const tPaid = await orders.get(t1.j.oid, { type: 'json' });
  ok('Test modunda test ödemesi: paket açılır, en fazla 1 gün geçerli', tPaid.status === 'paid' && tPaid.exp - tPaid.paidAt === 864e5);
  const liveOid = newOid('pro');
  await orders.setJSON(liveOid, { plan: 'pro', email: 'x@y.co', amount: 14900, status: 'pending', createdAt: Date.now(), quota: { ...lib.PLANS.pro.quota }, days: 30 });
  process.env.PAYTR_TEST_MODE = '0';
  const resp = await callback(cbt(liveOid, '14900', '1'));
  const lOrd = await orders.get(liveOid, { type: 'json' });
  const lst = await js(await get(status, `oid=${liveOid}&dev=${dev('tx')}`));
  ok('Canlı modda test kartı ödemesi erişim açmaz (test_rejected); PayTR\'ye yine "OK"', (await resp.text()) === 'OK' && lOrd.status === 'test_rejected' && !lst.j.token && lst.j.status === 'test_rejected');

  // e) E-posta: gönderilemezse sonraki bildirimde yeniden denenir; başarıdan sonra bir daha gönderilmez
  process.env.RESEND_API_KEY = 're_test'; process.env.MAIL_FROM = 'CVDoldur <a@b.co>';
  const mOid = newOid('week');
  await orders.setJSON(mOid, { plan: 'week', email: 'm@y.co', amount: 5900, status: 'pending', createdAt: Date.now(), quota: { ...lib.PLANS.week.quota }, days: 7 });
  ai.mails = 0; ai.mailFail = true;
  await callback(cbt(mOid, '5900', '0'));
  const failedTries = ai.mails;
  ai.mailFail = false;
  await callback(cbt(mOid, '5900', '0'));
  await callback(cbt(mOid, '5900', '0'));
  ok('E-posta: başarısız gönderim sonraki bildirimde yeniden denenir, sonra tekrar gönderilmez', failedTries === 2 && ai.mails === 3, `deneme=${failedTries} toplam=${ai.mails}`);
  const mOrd = await orders.get(mOid, { type: 'json' });
  ok('Ödenmiş sipariş mükerrer bildirimle değişmez', mOrd.status === 'paid' && mOrd.exp - mOrd.paidAt === 7 * 864e5);
  delete process.env.RESEND_API_KEY; delete process.env.MAIL_FROM;

  // e2) Aynı siparişte önce "failed" sonra "success" bildirimi: müşteri lehine ödeme kabul edilir, ödeyen tarayıcı sahiplenir
  const fsOid = newOid('pro');
  await orders.setJSON(fsOid, { plan: 'pro', email: 'f@y.co', amount: 14900, status: 'pending', createdAt: Date.now(), quota: { ...lib.PLANS.pro.quota }, days: 30 });
  const failCb = new Request('https://x/cb', { method: 'POST', body: new URLSearchParams({
    merchant_oid: fsOid, status: 'failed', total_amount: '14900',
    hash: crypto.createHmac('sha256', 'k').update(fsOid + 's' + 'failed' + '14900').digest('base64'),
  }).toString() });
  await callback(failCb);
  const fs1 = (await orders.get(fsOid, { type: 'json' })).status;
  await callback(cbt(fsOid, '14900', '0'));
  const fsSt = await js(await get(status, `oid=${fsOid}&dev=${dev('fs')}`));
  ok('Önce "failed" sonra "success": sipariş ödenmiş olur, ödeyen cihaz erişim alır', fs1 === 'failed' && fsSt.j.status === 'paid' && !!fsSt.j.token);

  // f) Herkese açık sayaç: "paid" dışarıdan gönderilemez
  const { default: track } = await import('../netlify/functions/track.mjs');
  const day = new Date().toISOString().slice(0, 10);
  const sStore = getStore('stats');
  const cnt = async (e) => (((await sStore.get(day, { type: 'json' })) || {})[e] || 0);
  const p0 = await cnt('paid'), a0 = await cnt('app_open');
  await track(new Request('https://x/t', { method: 'POST', body: JSON.stringify({ e: 'paid' }) }));
  await track(new Request('https://x/t', { method: 'POST', body: JSON.stringify({ e: 'app_open' }) }));
  ok('Sayaç: dışarıdan "paid" gönderilemez, "app_open" sayılır', (await cnt('paid')) === p0 && (await cnt('app_open')) === a0 + 1);

  // g) "Eksik bölümleri tekrar dene (hak düşmez)": sunucu bu istekle asla yeni uyarlama hakkı düşmez
  const Q = { tailor: 3, write: 5, import: 2 };
  const o = await paidOrder({ q: Q });
  const D = dev('G');
  await statusOf(o.token, D);
  const tq = (part, job, extra = {}) => post(tailor, 'ai-tailor', { part, token: o.token, dev: D, job, cv: CV, ...extra });
  //   g1) meşru: sunucu hatasıyla düşen bölüm aynı uyarlamada ücretsiz tamamlanır
  const J1 = JOB + ' g1';
  ai.fail = 'extra';
  await tail3(o.token, D, J1);
  ai.fail = null;
  const g1 = await js(await tq('extra', J1, { retry: true }));
  const g1l = (await statusOf(o.token, D)).j.left.tailor;
  ok('Tekrar dene: düşen bölüm ücretsiz tamamlanır', g1.s === 200 && g1l === 2, `${g1.s} kalan=${g1l}`);
  //   g2) 24 saat geçmiş oturum: yeni hak düşmez, 409 RETRY_CLOSED
  await R.raw(['HSET', `cvd:{o:${o.oid}}:j:${quota.jobHash(J1)}`, 't', String(Date.now() - 25 * 3600e3)]);
  const g2 = await js(await tq('core', J1, { retry: true }));
  const g2l = (await statusOf(o.token, D)).j.left.tailor;
  ok('Tekrar dene: 24 saat geçtiyse hak düşmez, açıkça söylenir (409)', g2.s === 409 && g2.j.code === 'RETRY_CLOSED' && g2l === 2, `${g2.s} kalan=${g2l}`);
  //   g3) iade sınırı dolmuşken bozuk bölüm: tekrar dene yeni hak düşmez
  await R.raw(['HSET', `cvd:{o:${o.oid}}:u`, 'rb', String(quota.BILLABLE_REFUNDS)]);
  const J3 = JOB + ' g3';
  ai.badPart = 'bullets';
  const r3 = await Promise.all((await tail3(o.token, D, J3)).map(js));
  ai.badPart = null;
  const g3a = (await statusOf(o.token, D)).j.left.tailor;
  const g3 = await js(await tq('bullets', J3, { retry: true }));
  const g3b = (await statusOf(o.token, D)).j.left.tailor;
  ok('Tekrar dene: iade sınırı dolmuşsa da yeni hak düşmez (409)', r3[1].s === 502 && /hakkınızdan düşüldü/.test(r3[1].j.error) && g3a === 1 && g3.s === 409 && g3b === 1, `${r3[1].s} ${g3a}→${g3.s}→${g3b}`);

  // h) Boş sonuç başarı sayılmaz: CV'de madde varken boş "bullets" ve boş içe aktarma iade edilir
  const o3 = await paidOrder({ q: { tailor: 2, write: 2, import: 2 } });
  const D3 = dev('H');
  await statusOf(o3.token, D3);
  ai.emptyBullets = true;
  const hb = await Promise.all((await tail3(o3.token, D3, JOB + ' h')).map(js));
  ai.emptyBullets = false;
  const hr = await js(await post(tailor, 'ai-tailor', { part: 'bullets', token: o3.token, dev: D3, job: JOB + ' h', cv: CV, retry: true }));
  const hl = (await statusOf(o3.token, D3)).j.left.tailor;
  ok('Boş madde sonucu: başarı sayılmaz, hak düşmez, aynı uyarlamada yeniden denenir', hb[1].s === 502 && /düşmedi/.test(hb[1].j.error) && hr.s === 200 && hr.j.experiences.length === 1 && hl === 1, `${hb[1].s} ${hr.s} kalan=${hl}`);
  ai.raw = { content: [{ type: 'text', text: '{}' }], usage: { input_tokens: 10, output_tokens: 2 }, stop_reason: 'end_turn' };
  const imp = await js(await post(importFn, 'ai-import', { text: 'x'.repeat(200), token: o3.token, dev: D3 }));
  ai.raw = null;
  const il = (await statusOf(o3.token, D3)).j.left.import;
  ok('Boş içe aktarma: başarı sayılmaz, hak düşmez', imp.s === 502 && /düşmedi/.test(imp.j.error) && il === 2, `${imp.s} kalan=${il}`);

  // i) Ücretsiz kullanıcıya "bu pakette" denmez
  ai.raw = { content: [], usage: { input_tokens: 10, output_tokens: 0 }, stop_reason: 'end_turn' };
  const fb = await js(await post(generate, 'ai-generate', { type: 'summary', context: {}, token: '', dev: D3 }, '10.66.0.1'));
  ai.raw = null;
  ok('Ücretsiz bozuk yanıt: "ücretsiz hakkınızdan sayıldı" (paket sözü yok)', fb.s === 502 && /ücretsiz hakkınızdan sayıldı/.test(fb.j.error) && !/pakette/.test(fb.j.error), fb.j.error);

  // j) Kira süresi canlıda kısaltılamaz
  const savedT = process.env.CVD_TEST;
  delete process.env.CVD_TEST; process.env.QUOTA_LEASE_MS = '100';
  const lm = quota.leaseMs();
  process.env.CVD_TEST = savedT; delete process.env.QUOTA_LEASE_MS;
  ok('Kira süresi canlıda kısaltılamaz (en az 75 sn)', lm >= 75000, `${lm}`);
}

await R.stop();
console.log(f ? `\n${f}/${n} başarısız` : `\nKota testleri geçti (${n})`);
process.exit(f ? 1 : 0);
