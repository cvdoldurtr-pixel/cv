// v9.4 paket arayüzü: fiyatlar, iki onay kutusu, ücretsiz uyum analizi, kalan haklar, eksik bölümü ücretsiz
// yeniden deneme, hak bitti penceresi, cihaz sınırı/geri yükleme, yasal sayfalar. Sunucu işlevleri taklit edilir.
// Çalıştırma: npm run build && npx vite preview --port 4173 &   sonra   node tests/paket.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:4173';
const OUT = new URL('.', import.meta.url).pathname + 'paket-ekran/';
fs.mkdirSync(OUT, { recursive: true });

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m); } else { fail++; console.log('  ✗', m); } };

const JOB = 'Frontend geliştirici arıyoruz. React, TypeScript ve REST API deneyimi; test yazımı, performans iyileştirme ve ekip içi iletişim becerisi beklenir. En az 3 yıl deneyim.';
const LEFT = (t, w, i) => ({ tailor: t, write: w, import: i });

function mock(ctx, opts = {}) {
  const log = [];
  let tailorCalls = 0;
  // failLeft: bölüm başına kaç kez 503 dönecek (ör. { extra: 2 }); retryClosedParts: yeniden denemede kapanan bölümler
  const failLeft = { ...(opts.failCount || {}) };
  if (opts.extraFailOnce) failLeft.extra = (failLeft.extra || 0) + 1;
  ctx.route('**/.netlify/functions/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const fn = url.pathname.split('/').pop();
    const method = req.method();
    let body = {};
    try { body = JSON.parse(req.postData() || '{}'); } catch { /* boş */ }
    log.push({ fn, method, body, q: Object.fromEntries(url.searchParams) });
    const json = (status, obj) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(obj) });
    if (fn === 'track') return json(200, {});
    if (fn === 'paytr-token' && method === 'GET') return json(200, { enabled: opts.payEnabled !== false, test: true });
    if (fn === 'paytr-token' && method === 'POST') {
      if (opts.payThrottle) return json(429, { error: 'Çok sık istek gönderildi. Birkaç saniye sonra tekrar deneyin.' });
      return json(200, { iframeUrl: 'about:blank', oid: 'CV1TESTOID' });
    }
    if (fn === 'premium-status' && method === 'GET') {
      if (opts.pendingPaid) return json(200, { status: 'paid', plan: 'week', exp: Date.now() + 7 * 864e5, token: `${url.searchParams.get('oid')}.x.y`, left: LEFT(8, 40, 3), quota: LEFT(8, 40, 3) });
      if (opts.orderFailed) return json(200, { status: 'failed' });
      return json(200, { status: 'pending' });
    }
    if (fn === 'premium-status' && method === 'POST') {
      if (opts.deviceLost) return json(200, { valid: false, reason: 'device' });
      if (opts.premium) return json(200, { valid: true, plan: opts.premium, exp: Date.now() + 25 * 864e5, left: LEFT(29, 148, 10), quota: LEFT(30, 150, 10) });
      return json(200, { valid: false });
    }
    if (fn === 'restore-access') return json(200, { token: 'CV1TESTOID.x.y', plan: 'pro', exp: Date.now() + 20 * 864e5, left: LEFT(12, 90, 4), quota: LEFT(30, 150, 10), evicted: true, maxDevices: 3 });
    if (fn === 'ai-generate') {
      if (opts.writeLimit) return json(429, { error: 'LIMIT', kind: 'write', left: LEFT(5, 0, 2) });
      return json(200, { text: 'Deneyimli yazılım geliştirici.', left: LEFT(29, 147, 10) });
    }
    if (fn === 'ai-tailor') {
      tailorCalls++;
      if (!body.token) return json(200, { verdict: 'İlana orta düzeyde uygunsunuz.', score: 64, summary: '', keywords: [{ term: 'TypeScript', where: 'skills' }, { term: 'test', where: 'experience' }], free: true });
      if (body.retry && (opts.retryClosed || (opts.retryClosedParts || []).includes(body.part))) return json(409, { error: 'Bu bölüm artık ücretsiz yeniden denenemiyor (24 saat geçti ya da bu pakette çok sayıda başarısız deneme oldu).', code: 'RETRY_CLOSED' });
      if (failLeft[body.part] > 0) { failLeft[body.part]--; return json(503, { error: 'AI şu an yanıt vermiyor; hakkınız düşmedi.' }); }
      if (body.part === 'core') return json(200, { verdict: 'Güçlü aday', score: 78, summary: 'Uyarlanmış özet.', keywords: [{ term: 'REST', where: 'skills' }], left: LEFT(28, 148, 10) });
      if (body.part === 'bullets') return json(200, { experiences: [{ i: 0, bullets: ['Madde 1', 'Madde 2'] }], left: LEFT(28, 148, 10) });
      if (body.part === 'extra') {
        return json(200, { coverLetter: 'Sayın yetkili, ...', questions: [{ q: 'Neden biz?', tip: 'Şirketi araştırın.' }], left: LEFT(28, 148, 10) });
      }
    }
    return json(404, { error: 'mock yok: ' + fn });
  });
  return { log, tailorCalls: () => tailorCalls };
}

async function newPage(browser, { width = 1280, height = 860, storage = {}, ...opts } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, locale: 'tr-TR' });
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) { try { if (!localStorage.getItem('__seeded_' + k)) { localStorage.setItem(k, v); localStorage.setItem('__seeded_' + k, '1'); } } catch {} } }, storage);
  const m = mock(ctx, opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error' && !/Failed to load resource|favicon|fonts\.g/i.test(msg.text())) errors.push('console: ' + msg.text()); });
  return { ctx, page, m, errors };
}

const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

async function gotoJobStep(page) {
  await page.goto(BASE + '/?start=1', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^İlan$|İlan/ }).first().click();
  await page.waitForSelector('textarea');
  const ta = page.locator('textarea').first();
  await ta.fill(JOB);
}

const browser = await chromium.launch();
try {
  console.log('1) Ana sayfa (masaüstü)');
  {
    const { page, errors, ctx } = await newPage(browser);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const txt = await page.locator('#fiyatlar').innerText();
    ok(/Başlangıç/.test(txt) && /₺59/.test(txt), 'Başlangıç ₺59 kartı');
    ok(/Pro/.test(txt) && /₺149/.test(txt), 'Pro ₺149 kartı');
    ok(/İşletme/.test(txt) && /₺499/.test(txt), 'İşletme ₺499 kartı');
    ok((txt.match(/KDV dâhil/g) || []).length >= 3, 'Her ücretli kartta "KDV dâhil"');
    ok(/8 ilana özel CV uyarlaması|8 ilan uyarlaması/.test(txt), 'Başlangıç: 8 ilan uyarlaması yazıyor');
    ok(/en fazla 3 cihaz/.test(txt), 'Cihaz sınırı açıklaması');
    const all = await page.locator('body').innerText();
    ok(!/Pro\+|günde 24|24 AI/.test(all), 'Eski ifadeler (Pro+, günde 24) yok');
    await page.locator('#fiyatlar').screenshot({ path: OUT + '/1-fiyatlar.png' });
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('2) Ana sayfa (telefon 375px)');
  {
    const { page, errors, ctx } = await newPage(browser, { width: 375, height: 760 });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    ok(await noHScroll(page), 'Yatay kaydırma yok');
    await page.locator('#fiyatlar').scrollIntoViewIfNeeded();
    await page.screenshot({ path: OUT + '/2-mobil-fiyatlar.png', fullPage: false });
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('3) Ücretsiz uyum analizi + satın alma penceresi (telefon)');
  {
    const { page, errors, ctx, m } = await newPage(browser, { width: 390, height: 844 });
    await gotoJobStep(page);
    const btn = page.getByRole('button', { name: /Ücretsiz uyum analizi yap/ });
    ok(await btn.isEnabled(), 'Analiz düğmesi etkin (ilan ≥80 karakter)');
    await btn.click();
    await page.getByText('64').first().waitFor({ timeout: 8000 });
    ok(await page.getByText(/İlana orta düzeyde uygunsunuz/).isVisible(), 'Skor ve değerlendirme göründü');
    const tailorReq = m.log.find((l) => l.fn === 'ai-tailor');
    ok(tailorReq && tailorReq.body.token === '' && tailorReq.body.part === 'core' && /^[A-Za-z0-9-]{16,64}$/.test(tailorReq.body.dev), 'Ücretsiz analiz: token yok, part=core, cihaz kimliği gönderildi');
    const cta = page.getByRole('button', { name: /Paketi seç · 8 ilan uyarlaması ₺59/ });
    ok(await cta.isVisible(), 'CTA: "Paketi seç · 8 ilan uyarlaması ₺59"');
    await page.screenshot({ path: OUT + '/3a-ucretsiz-analiz.png', fullPage: false });
    await cta.click();
    const dlg = page.getByRole('dialog');
    await dlg.waitFor();
    ok(/İlana özel CV uyarlama/.test(await dlg.innerText()), 'Paket penceresi açıldı');
    ok((await dlg.innerText()).match(/KDV dâhil/g)?.length >= 3, 'Pencerede fiyat altında "KDV dâhil"');
    const payBtn = dlg.getByRole('button', { name: /ile güvenle öde/ });
    ok(await payBtn.isDisabled(), 'Öde düğmesi onaylar olmadan kapalı');
    await dlg.locator('input[type=email]').fill('test@ornek.com');
    const boxes = dlg.locator('input[type=checkbox]');
    ok(await boxes.count() === 2, 'İki ayrı onay kutusu var');
    ok(!(await boxes.nth(0).isChecked()) && !(await boxes.nth(1).isChecked()), 'Kutular önceden işaretli değil');
    await boxes.nth(0).check();
    ok(await payBtn.isDisabled(), 'Tek onayla hâlâ kapalı');
    await boxes.nth(1).check();
    ok(await payBtn.isEnabled(), 'İki onayla açıldı');
    ok(/m\.15\/1-\(ğ\)/.test(await dlg.innerText()), 'Cayma istisnası (m.15/1-ğ) metni var');
    await page.screenshot({ path: OUT + '/3b-odeme-penceresi.png', fullPage: false });
    ok(await noHScroll(page), 'Pencerede yatay kaydırma yok');
    await payBtn.click();
    await page.waitForSelector('iframe[title="PayTR güvenli ödeme"]', { timeout: 8000 });
    const post = m.log.find((l) => l.fn === 'paytr-token' && l.method === 'POST');
    ok(post && post.body.consent === true && post.body.waiver === true && post.body.planId === 'pro' && post.body.email === 'test@ornek.com', 'Ödeme isteği: consent+waiver true, planId=pro');
    ok(await noHScroll(page), 'Ödeme çerçevesi açıkken yatay kaydırma yok');
    ok(await page.locator('[role=dialog].max-w-xl, [role=dialog] .max-w-xl, .max-w-xl[role=dialog]').count() >= 1 || await page.locator('div.max-w-xl').count() >= 1, 'Çerçeve açıkken pencere genişledi (max-w-xl)');
    ok(/Sipariş kodunuz: CV1TESTOID/.test(await page.getByRole('dialog').innerText()), 'Ödeme penceresinde sipariş kodu hemen görünüyor');
    const pend = await page.evaluate(() => JSON.parse(localStorage.getItem('cvdoldur_pending') || 'null'));
    ok(pend && pend.oid === 'CV1TESTOID', 'Ödeme sürerken sipariş kodu tarayıcıda saklanıyor (sekme kapanırsa kaldığı yerden)');
    await page.getByRole('dialog').getByRole('button', { name: 'Kapat' }).click();
    await page.getByRole('button', { name: /Paketi seç/ }).click();
    const dlg2 = page.getByRole('dialog');
    await dlg2.waitFor();
    ok(await dlg2.locator('iframe').count() === 0 && await dlg2.getByRole('button', { name: /ile güvenle öde/ }).count() === 1, 'Pencere yeniden açılınca eski ödeme çerçevesi değil paketler görünüyor');
    const b2 = dlg2.locator('input[type=checkbox]');
    ok(!(await b2.nth(0).isChecked()) && !(await b2.nth(1).isChecked()), 'Yeni satın almada onay kutuları yeniden işaretsiz');
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('3b) Ödeme sırasında sekme kapandı: açılışta kaldığı yerden');
  {
    const { page, errors, ctx } = await newPage(browser, { pendingPaid: true, storage: { cvdoldur_pending: JSON.stringify({ oid: 'CV1PENDINGOID', at: Date.now() }) } });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.getByText(/Ödeme onaylandı/).waitFor({ timeout: 8000 });
    const st = await page.evaluate(() => ({ tok: localStorage.getItem('cvdoldur_access'), pend: localStorage.getItem('cvdoldur_pending') }));
    ok(st.tok === 'CV1PENDINGOID.x.y' && !st.pend, 'Paket açıldı, bekleyen kayıt silindi');
    ok(/CV1PENDINGOID/.test(await page.locator('body').innerText()), 'Sipariş kodu bildirimde gösterildi');
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }
  {
    // 2 saat sonra açılış: sık yoklama yok, tek kontrol; sonradan ödenmişse yine bu cihazda açılır
    const { page, ctx, m } = await newPage(browser, { pendingPaid: true, storage: { cvdoldur_pending: JSON.stringify({ oid: 'CV1LATEPAIDOID', at: Date.now() - 2 * 3600e3 }) } });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.getByText(/Ödeme onaylandı/).waitFor({ timeout: 8000 });
    await page.waitForTimeout(3500);
    const polls = m.log.filter((l) => l.fn === 'premium-status' && l.method === 'GET').length;
    ok(polls === 1, `Geç açılışta tek kontrol (${polls} istek) ve paket açıldı`);
    await ctx.close();
  }
  {
    const { page, ctx } = await newPage(browser, { storage: { cvdoldur_pending: JSON.stringify({ oid: 'CV1OLDPENDING1', at: Date.now() - 3600e3 }) } });
    await page.goto(BASE + '/?restore=1', { waitUntil: 'networkidle' });
    await page.getByRole('dialog').waitFor({ timeout: 8000 });
    ok(/Satın alımı geri yükle/.test(await page.getByRole('dialog').innerText()), 'Bekleyen ödeme varken de e-postadaki geri yükleme bağlantısı çalışıyor');
    await ctx.close();
  }
  {
    const { page, ctx } = await newPage(browser, { orderFailed: true, storage: { cvdoldur_pending: JSON.stringify({ oid: 'CV1FAILEDOID1', at: Date.now() }) } });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    const pend = await page.evaluate(() => localStorage.getItem('cvdoldur_pending'));
    ok(!!pend && pend.includes('CV1FAILEDOID1'), 'Başarısız bildirimde yoklama durur ama kayıt kalır (sonradan başarı gelirse açılışta yakalanır)');
    await ctx.close();
  }
  {
    // PayTR ödeme sonunda siteyi kendi çerçevesinde açar; çerçeve ana pencereye haber verir
    const { page, ctx } = await newPage(browser, { pendingPaid: true });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => window.postMessage({ cvdOdeme: 'ok', oid: 'CV1FRAMEMSGOID' }, window.location.origin));
    await page.getByText(/Ödeme onaylandı/).waitFor({ timeout: 8000 });
    const tok = await page.evaluate(() => localStorage.getItem('cvdoldur_access'));
    ok(tok === 'CV1FRAMEMSGOID.x.y', 'Ödeme çerçevesinden gelen bildirimle paket hemen açılıyor');
    await ctx.close();
  }

  console.log('4) Ödeme kapalıyken (Redis/PayTR ayarsız)');
  {
    const { page, errors, ctx } = await newPage(browser, { payEnabled: false });
    await gotoJobStep(page);
    await page.getByRole('button', { name: /Paketi seç/ }).click();
    const dlg = page.getByRole('dialog');
    await dlg.waitFor();
    await page.getByText(/Paket satışı çok yakında açılıyor/).waitFor({ timeout: 5000 });
    ok(await dlg.locator('input[type=email]').count() === 0, 'Ödeme kapalıyken e-posta/öde alanı gösterilmiyor');
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('4b) Ödeme isteği kısıldığında "satış kapalı" denmez');
  {
    const { page, ctx } = await newPage(browser, { payThrottle: true });
    await gotoJobStep(page);
    await page.getByRole('button', { name: /Paketi seç/ }).click();
    const dlg = page.getByRole('dialog');
    await dlg.waitFor();
    await dlg.locator('input[type=email]').fill('test@ornek.com');
    const boxes = dlg.locator('input[type=checkbox]');
    await boxes.nth(0).check(); await boxes.nth(1).check();
    await dlg.getByRole('button', { name: /ile güvenle öde/ }).click();
    await dlg.getByText(/Çok sık istek gönderildi/).waitFor({ timeout: 5000 });
    ok(!/çok yakında açılıyor/.test(await dlg.innerText()) && await dlg.getByRole('button', { name: /ile güvenle öde/ }).count() === 1, 'Kısıtlama mesajı gösterildi, satış penceresi açık kaldı');
    await ctx.close();
  }

  console.log('5) Paketli kullanıcı: uyarlama + eksik bölümü ücretsiz yeniden deneme');
  {
    const { page, errors, ctx, m } = await newPage(browser, { premium: 'pro', extraFailOnce: true, storage: { cvdoldur_access: 'CV1TESTOID.abc.def' } });
    await gotoJobStep(page);
    await page.getByText(/Kalan:/).waitFor({ timeout: 8000 });
    ok(/29 ilan uyarlaması/.test(await page.locator('body').innerText()), 'Kalan hak gösteriliyor (29)');
    await page.getByRole('button', { name: /İlana göre uyarla/ }).click();
    await page.getByRole('button', { name: /Eksik bölümleri tekrar dene \(hak düşmez\)/ }).waitFor({ timeout: 8000 });
    ok(true, 'Bir bölüm düşünce "Eksik bölümleri tekrar dene (hak düşmez)" çıktı');
    ok(/28 ilan uyarlaması/.test(await page.locator('body').innerText()), 'Sunucudan gelen kalan hak güncellendi (28)');
    const paidCalls = m.log.filter((l) => l.fn === 'ai-tailor' && l.body.token);
    ok(paidCalls.length === 3 && new Set(paidCalls.map((c) => c.body.part)).size === 3, 'Üç bölüm paralel istendi (core/bullets/extra)');
    await page.screenshot({ path: OUT + '/5a-eksik-bolum.png', fullPage: false });
    await page.getByRole('button', { name: /Eksik bölümleri tekrar dene/ }).click();
    await page.waitForTimeout(800);
    const retry = m.log.filter((l) => l.fn === 'ai-tailor' && l.body.token).slice(3);
    ok(retry.length === 1 && retry[0].body.part === 'extra', 'Yeniden denemede yalnızca eksik bölüm (extra) istendi');
    ok(retry[0] && retry[0].body.job === JOB, 'Yeniden deneme aynı ilan metniyle');
    ok(await page.getByRole('button', { name: /Eksik bölümleri tekrar dene/ }).count() === 0, 'Tamamlanınca yeniden deneme düğmesi kayboldu');

    console.log('   Başlık menüsü: Paketim');
    await page.getByRole('button', { name: 'Diğer işlemler' }).click();
    const menuTxt = await page.locator('body').innerText();
    ok(/Paketim: Pro/.test(menuTxt), 'Menüde "Paketim: Pro …"');
    ok(/CV1TESTOID/.test(menuTxt), 'Menüde sipariş kodu');
    await page.screenshot({ path: OUT + '/5b-paketim.png', fullPage: false });
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('5b) Ücretsiz yeniden deneme kapandıysa düğme kalkar (hak düşmez)');
  {
    const { page, errors, ctx, m } = await newPage(browser, { premium: 'pro', extraFailOnce: true, retryClosed: true, storage: { cvdoldur_access: 'CV1TESTOID.abc.def' } });
    await gotoJobStep(page);
    await page.getByText(/Kalan:/).waitFor({ timeout: 8000 });
    await page.getByRole('button', { name: /İlana göre uyarla/ }).click();
    const retryBtn = page.getByRole('button', { name: /Eksik bölümleri tekrar dene \(hak düşmez\)/ });
    await retryBtn.waitFor({ timeout: 8000 });
    await retryBtn.click();
    await page.getByText(/artık ücretsiz yeniden denenemiyor/).waitFor({ timeout: 8000 });
    const retryReq = m.log.filter((l) => l.fn === 'ai-tailor' && l.body.retry === true);
    ok(retryReq.length === 1 && retryReq[0].body.part === 'extra', 'Tekrar dene isteği "retry" işaretiyle gidiyor (sunucu yeni hak düşmez)');
    ok(await retryBtn.count() === 0, 'Ücretsiz deneme kapandığında düğme kalkıyor, açıklama görünüyor');
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }
  {
    // İki bölüm eksik: biri kapandı (bullets), diğeri yine düştü (extra) → düğme yalnızca extra için kalır
    const { page, ctx, m } = await newPage(browser, { premium: 'pro', failCount: { bullets: 1, extra: 2 }, retryClosedParts: ['bullets'], storage: { cvdoldur_access: 'CV1TESTOID.abc.def' } });
    await gotoJobStep(page);
    await page.getByText(/Kalan:/).waitFor({ timeout: 8000 });
    await page.getByRole('button', { name: /İlana göre uyarla/ }).click();
    const retryBtn = page.getByRole('button', { name: /Eksik bölümleri tekrar dene \(hak düşmez\)/ });
    await retryBtn.waitFor({ timeout: 8000 });
    await retryBtn.click();
    await page.waitForTimeout(800);
    ok(await retryBtn.count() === 1, 'Kapanan bölüm düşer, diğer eksik bölüm için düğme kalır');
    await retryBtn.click();
    await page.waitForTimeout(800);
    const last = m.log.filter((l) => l.fn === 'ai-tailor' && l.body.retry === true).pop();
    ok(last && last.body.part === 'extra' && await retryBtn.count() === 0, 'İkinci denemede yalnızca extra istendi ve tamamlandı');
    await ctx.close();
  }

  console.log('6) Paketli kullanıcı: yazım hakkı bitti → üst paket önerisi');
  {
    const { page, errors, ctx } = await newPage(browser, { premium: 'week', writeLimit: true, storage: { cvdoldur_access: 'CV1TESTOID.abc.def' } });
    await page.goto(BASE + '/?start=1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /AI ile Yaz/ }).first().click();
    const dlg = page.getByRole('dialog');
    await dlg.waitFor({ timeout: 8000 });
    const t = await dlg.innerText();
    ok(/AI yazım hakkı bitti/.test(t), 'Başlık: "Paketinizdeki AI yazım hakkı bitti"');
    ok(/Kalan hakkınız: 5 ilan uyarlaması · 0 AI yazım · 2 CV içe aktarma/.test(t), 'Kalan haklar listelendi');
    ok(/Aktif paketiniz var/.test(t) && /hakları birleşmez/.test(t), 'Aktif paket uyarısı (haklar birleşmez)');
    const sel = await dlg.locator('button.border-teal-500').innerText();
    ok(/Pro/.test(sel) && !/Başlangıç/.test(sel), 'Başlangıç sahibine Pro önerildi (seçili)');
    await page.screenshot({ path: OUT + '/6-hak-bitti.png', fullPage: false });
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('7) Cihaz sınırı: paket bu cihazda kapandı → geri yükleme');
  {
    const { page, errors, ctx, m } = await newPage(browser, { deviceLost: true, storage: { cvdoldur_access: 'CV1TESTOID.abc.def' } });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const dlg = page.getByRole('dialog');
    await dlg.waitFor({ timeout: 8000 });
    const t = await dlg.innerText();
    ok(/Satın alımı geri yükle/.test(t) && /en fazla 3 cihazda/.test(t), 'Geri yükleme penceresi + cihaz notu');
    ok(await dlg.locator('input').first().inputValue() === 'CV1TESTOID', 'Sipariş kodu önceden dolduruldu');
    const tok = await page.evaluate(() => localStorage.getItem('cvdoldur_access'));
    ok(!tok, 'Geçersiz anahtar tarayıcıdan silindi');
    await dlg.locator('input[type=email]').fill('test@ornek.com');
    await dlg.getByRole('button', { name: /Erişimi geri yükle/ }).click();
    await page.getByText(/Erişiminiz geri yüklendi/).waitFor({ timeout: 8000 });
    ok(/en uzun süredir kullanılmayan cihaz/.test(await page.locator('body').innerText()), 'Geri yükleme bildirimi: eski cihaz kapandı notu');
    const r = m.log.find((l) => l.fn === 'restore-access');
    ok(r && r.body.oid === 'CV1TESTOID' && r.body.email === 'test@ornek.com' && /^[A-Za-z0-9-]{16,64}$/.test(r.body.dev), 'Geri yükleme isteği: oid + e-posta + cihaz');
    await page.screenshot({ path: OUT + '/7-geri-yukleme.png', fullPage: false });
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('8) Ödeme dönüşü: adres çubuğundan sipariş kodu silinir');
  {
    const { page, errors, ctx } = await newPage(browser);
    await page.goto(BASE + '/?odeme=ok&oid=CV1TESTOID', { waitUntil: 'networkidle' });
    ok(!/oid=|odeme=/.test(page.url()), 'URL temizlendi: ' + page.url());
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log('9) Yasal ve rehber sayfalar');
  {
    const { page, errors, ctx } = await newPage(browser, { width: 375, height: 760 });
    for (const p of ['/mesafeli-satis-sozlesmesi.html', '/kullanim-sartlari.html', '/iptal-ve-iade.html', '/gizlilik-politikasi.html', '/kvkk-aydinlatma-metni.html']) {
      const r = await page.goto(BASE + p, { waitUntil: 'domcontentloaded' });
      if (!r || r.status() !== 200) { ok(false, p + ' açılamadı (' + (r && r.status()) + ')'); continue; }
      const t = await page.locator('body').innerText();
      ok(await noHScroll(page), p + ' yatay kaydırma yok');
      if (p.includes('mesafeli')) {
        ok(/KDV dâhil/.test(t) && /8 ilana özel CV uyarlaması/.test(t) && /İşletme/.test(t), 'Sözleşmede paket hakları + KDV dâhil + İşletme');
        ok(/Sözleşme sürümü/.test(t) || /sürüm/i.test(t), 'Sözleşme sürümü yazıyor');
      }
      if (p.includes('kullanim')) ok(/Hakların işleyişi/.test(t) && /24 saat/.test(t), 'Kullanım şartları: hakların işleyişi + 24 saat');
      if (p.includes('gizlilik')) ok(/Cihaz kimliği/.test(t), 'Gizlilik: cihaz kimliği maddesi');
      if (p.includes('kvkk')) ok(/cihaz/i.test(t), 'KVKK: cihaz özeti geçiyor');
    }
    const DIST = new URL('../dist/', import.meta.url).pathname;
    const guide = fs.readdirSync(DIST).filter((f) => f.endsWith('.html'));
    let withBox = 0;
    for (const f of guide) { if (fs.readFileSync(DIST + f, 'utf8').includes('class="g-pricing"')) withBox++; }
    ok(withBox >= 10, `Rehber sayfalarında fiyat kutusu (${withBox} sayfa)`);
    const one = guide.find((f) => fs.readFileSync(DIST + f, 'utf8').includes('class="g-pricing"'));
    await page.goto(BASE + '/' + one, { waitUntil: 'domcontentloaded' });
    const box = await page.locator('.g-pricing').innerText();
    ok(/KDV dâhil/.test(box) && /₺?59/.test(box) && /₺?499/.test(box), `${one}: fiyat kutusu güncel`);
    ok(await noHScroll(page), `${one}: yatay kaydırma yok`);
    await page.locator('.g-pricing').scrollIntoViewIfNeeded();
    await page.screenshot({ path: OUT + '/9-rehber-fiyat.png', fullPage: false });
    ok(errors.length === 0, 'Konsol/sayfa hatası yok' + (errors.length ? ' → ' + errors.join(' | ') : ''));
    await ctx.close();
  }
} catch (e) {
  fail++;
  console.log('  ✗ BEKLENMEYEN:', e.message.split('\n')[0]);
} finally {
  await browser.close();
}
console.log(`\nSONUÇ: ${pass} geçti, ${fail} kaldı`);
process.exit(fail ? 1 : 0);
