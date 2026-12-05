// v9.2 ana sayfa testleri: vitrin, ücretsiz araçlar, ödeme kapalıyken davranış, filigran (vite preview üzerinde).
// Çalıştırma: npm run build && npx vite preview --port 4173 &  →  node tests/landing.mjs
import { chromium } from 'playwright';

const BASE = 'http://localhost:4173';
const OUT = new URL('.', import.meta.url).pathname;
let fails = 0;
const ok = (n, c, x = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x ? '  — ' + x : ''}`); if (!c) fails++; };
const browser = await chromium.launch();

async function page(viewport = { width: 1366, height: 860 }, opts = {}, fn) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, ...opts });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); fails++; });
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.route('**/.netlify/functions/**', (r) => (fn ? fn(r) : r.fulfill({ status: 204, body: '' })));
  return p;
}
const front = (p) => p.locator('.hero-card.is-front').getAttribute('data-template');

/* ---------- Vitrin ---------- */
{
  const p = await page();
  await p.goto(BASE + '/');
  await p.waitForSelector('.hero-card');
  ok('Vitrin: 4 gerçek şablon kartı', (await p.locator('.hero-card').count()) === 4);
  ok('Vitrin: önde ATS Sade + "Ücretsiz" rozeti', (await front(p)) === 'ats' && (await p.locator('.hero-card.is-front .hero-badge').innerText()).includes('Ücretsiz'));
  ok('Vitrin: kartta gerçek şablon içeriği', (await p.locator('.hero-card.is-front').innerText()).includes('Elif Yıldırım'));
  await p.waitForTimeout(1700);
  const score = Number((await p.locator('.hero-chip-score text').textContent()) || 0);
  ok('Vitrin: kalite skoru sayacı hesaplanan değere ulaştı', score >= 90 && score <= 100, `skor=${score}`);
  const match = await p.locator('.hero-chip-match').innerText();
  ok('Vitrin: örnek ilan uyumu ve eksik kelime', /%9\d/.test(match) && /muhtasar/.test(match), match.replace(/\s+/g, ' '));
  await p.click('.hero-switch button:has-text("Lacivert Bant")');
  await p.waitForTimeout(700);
  ok('Vitrin: şablon seçici öne getiriyor', (await front(p)) === 'lacivert');
  ok('Vitrin: ücretli şablonda "Paketle" rozeti', (await p.locator('.hero-card.is-front .hero-badge').innerText()).includes('Paketle'));
  ok('Vitrin: seçili düğme aria-pressed', (await p.locator('.hero-switch button[aria-pressed="true"]').innerText()).startsWith('Lacivert'));
  const box = await p.locator('.hero-stage').boundingBox();
  await p.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.25, { steps: 6 });
  await p.waitForTimeout(400);
  ok('Vitrin: fareyle yelpaze açılıyor', await p.locator('.hero-deck.is-hover').count() === 1);
  const ry = await p.locator('.hero-deck').evaluate((el) => el.style.getPropertyValue('--ry'));
  ok('Vitrin: imleci 3B eğimle izliyor', parseFloat(ry) > 1, `--ry=${ry}`);
  await p.screenshot({ path: OUT + '09-hero-hover.png' });
  await p.mouse.move(5, 5);
  await p.waitForTimeout(400);
  const before = await front(p);
  await p.waitForTimeout(5600);
  ok('Vitrin: birkaç saniyede bir sıradaki şablon öne geliyor', (await front(p)) !== before, `${before} → ${await front(p)}`);
  await p.click('.hero-switch button:has-text("Antrasit")');
  await p.waitForTimeout(300);
  await p.click('button.hero-start');
  await p.waitForSelector('#cv-preview', { state: 'attached' });
  const tpl = await p.evaluate(() => JSON.parse(localStorage.getItem('cvdoldur_data')).template);
  ok('Vitrin: "… şablonuyla başla" editörü o şablonla açıyor', tpl === 'antrasit', tpl);
  await p.context().close();
}

/* ---------- Hareketi azalt ---------- */
{
  const p = await page({ width: 1366, height: 860 }, { reducedMotion: 'reduce' });
  await p.goto(BASE + '/');
  await p.waitForSelector('.hero-card');
  const a = await front(p);
  await p.waitForTimeout(5600);
  ok('Hareketi azalt: vitrin kendiliğinden dönmüyor', (await front(p)) === a);
  await p.context().close();
}

/* ---------- Ücretsiz araçlar ---------- */
{
  const p = await page();
  await p.goto(BASE + '/');
  await p.waitForSelector('#xray-text');
  await p.click('button:has-text("Örnek ilanla dene")');
  const t = await p.locator('#panel-ilan').innerText();
  for (const s of ['CE sınıfı ehliyet', 'SRC 2', 'Psikoteknik belgesi', 'Askerlik: tamamlanmış', 'En az 3 yıl deneyim', 'Gebze', 'takograf']) ok(`İlan Röntgeni: "${s}"`, t.includes(s));
  ok('İlan Röntgeni: kalıp kelimeler anahtar kelime sayılmıyor', !/arıyoruz|adaylar|deneyimine/.test(t));
  await p.screenshot({ path: OUT + '10-ilan-rontgeni.png', fullPage: false, clip: await p.locator('#araclar').boundingBox() });

  await p.click('[role="tab"]:has-text("Madde Güçlendirici")');
  await p.fill('#coach-text', 'Müşterilerle ilgilendim');
  let c = await p.locator('#panel-madde').innerText();
  ok('Madde: zayıf madde tespit', c.includes('Zayıf') && c.includes('Rakam ekleyin'));
  await p.fill('#coach-text', 'Depo sayım farkını aylık 40 kalemden 6 kaleme indirdim');
  c = await p.locator('#panel-madde').innerText();
  ok('Madde: güçlü madde tespit', c.includes('Güçlü') && c.includes('100/100'), c.split('\n').slice(0, 2).join(' '));

  await p.click('[role="tab"]:has-text("E-posta Kontrolü")');
  await p.fill('#mail-text', 'fenerli1907@hotmail.com');
  ok('E-posta: takım yılı uyarısı', (await p.locator('#panel-eposta').innerText()).includes('değiştirmenizi'));
  await p.fill('#mail-text', 'mehmet.aslan@gmail.com');
  ok('E-posta: gerçek soyad (Aslan) yanlış alarm vermiyor', (await p.locator('#panel-eposta').innerText()).includes('Profesyonel görünüyor'));

  await p.click('[role="tab"]:has-text("İlan Röntgeni")');
  await p.click('button:has-text("Bu ilana göre CV")');
  await p.waitForSelector('#cv-preview', { state: 'attached' });
  const jd = await p.evaluate(() => JSON.parse(localStorage.getItem('cvdoldur_data')).jobDescription);
  ok('İlan → editör: ilan metni aktarıldı (boş CV → kişisel bilgilerden başlar)', jd.includes('Tır Şoförü') && (await p.locator('text=Kişisel Bilgiler').count()) > 0);
  ok('İlan → editör: "İlanınız aktarıldı" bilgisi ve kısayol', (await p.locator('text=İlanınız aktarıldı').count()) === 1);
  await p.click('button:has-text("İlan adımına git")');
  await p.waitForTimeout(400);
  ok('Kısayol İlan adımını açıyor, ilan yazılı', (await p.locator('textarea').first().inputValue()).includes('Tır Şoförü'));
  await p.context().close();
}
{
  // Dolu CV varken: doğrudan İlan adımı
  const p = await page();
  await p.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('cvdoldur_data', JSON.stringify({ personal: { fullName: 'Deneme Kişi', email: 'deneme@ornek.com' }, experiences: [], educations: [], skills: [], languages: [] }));
  });
  await p.goto(BASE + '/');
  await p.waitForSelector('#xray-text');
  await p.fill('#xray-text', 'Kasiyer arıyoruz. Lise mezunu, vardiyalı çalışabilecek, POS cihazı kullanabilen, hafta sonu çalışabilecek adaylar. İstanbul Kadıköy.');
  await p.click('button:has-text("Bu ilana göre CV")');
  await p.waitForSelector('textarea', { state: 'attached' });
  await p.waitForTimeout(400);
  const val = await p.locator('textarea').first().inputValue();
  ok('İlan → editör: CV doluysa İlan adımı açılıyor ve ilan yazılı', val.startsWith('Kasiyer arıyoruz'));
  await p.context().close();
}

/* ---------- Telefon ---------- */
{
  const p = await page({ width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await p.goto(BASE + '/');
  await p.waitForSelector('.hero-card');
  await p.waitForTimeout(800);
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok('Telefon: yatay taşma yok (vitrin dahil)', sw <= 390, `scrollWidth=${sw}`);
  ok('Telefon: vitrin görünür', await p.locator('.hero-card.is-front').isVisible());
  ok('Telefon: alt çubuk başta gizli', (await p.locator('.landing-sticky.is-on').count()) === 0);
  await p.evaluate(() => window.scrollTo(0, 1800));
  await p.waitForTimeout(500);
  ok('Telefon: aşağı inince alt çağrı çubuğu', (await p.locator('.landing-sticky.is-on').count()) === 1);
  await p.screenshot({ path: OUT + '11-landing-mobile-sticky.png' });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + '12-hero-mobile.png', fullPage: false });
  await p.context().close();
}

/* ---------- Ödeme altyapısı kapalıyken ---------- */
{
  const p = await page({ width: 1366, height: 860 }, {}, (r) => {
    const u = r.request().url();
    if (u.includes('paytr-token') && r.request().method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: '{"enabled":false}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"valid":false}' });
  });
  await p.goto(BASE + '/?role=muhasebe');
  await p.waitForSelector('#cv-preview', { state: 'attached' });
  ok('Filigran resim olarak basılıyor', (await p.locator('#cv-preview .cv-watermark img').count()) === 1);
  ok('Filigran yazısı CV metnine karışmıyor', !(await p.locator('#cv-preview').innerText()).includes('Önizleme'));
  p.on('dialog', (d) => d.accept());
  await p.locator('button:has-text("PDF İndir")').first().click();
  await p.waitForSelector('text=Paket satışı çok yakında açılıyor');
  ok('Ödeme kapalı: bilgilendirme gösteriliyor, form yok', (await p.locator('[role="dialog"] input[type="email"]').count()) === 0);
  ok('Ödeme kapalı: ATS Sade ile ücretsiz indirme seçeneği duruyor', (await p.locator('button:has-text("ATS Sade ile ücretsiz indir")').count()) === 1);
  await p.screenshot({ path: OUT + '13-odeme-yakinda.png' });
  await p.context().close();
}
{
  // Durum bilinmiyorken (GET cevapsız) ödeme denemesi 503 dönerse
  const p = await page({ width: 1366, height: 860 }, {}, (r) => {
    const u = r.request().url();
    if (u.includes('paytr-token') && r.request().method() === 'POST') return r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Ödeme sistemi şu an hazırlanıyor."}' });
    return r.fulfill({ status: 500, body: '' });
  });
  await p.goto(BASE + '/?role=muhasebe');
  await p.waitForSelector('#cv-preview', { state: 'attached' });
  p.on('dialog', (d) => d.accept());
  await p.locator('button:has-text("PDF İndir")').first().click();
  await p.waitForSelector('[role="dialog"] input[type="email"]');
  await p.fill('[role="dialog"] input[type="email"]', 'deneme@ornek.com');
  // v9.4: iki ayrı onay (sözleşmeler + cayma hakkı istisnası); ikisi de işaretlenmeden ödeme başlamaz
  const boxes = p.locator('[role="dialog"] input[type="checkbox"]');
  ok('Ödeme penceresinde iki ayrı onay kutusu', (await boxes.count()) === 2);
  await boxes.nth(0).check();
  ok('Tek onayla öde düğmesi kapalı', await p.locator('button:has-text("ile güvenle öde")').isDisabled());
  await boxes.nth(1).check();
  await p.click('button:has-text("ile güvenle öde")');
  await p.waitForSelector('text=Paket satışı çok yakında açılıyor');
  ok('Ödeme 503: kullanıcıya anlaşılır bilgi', true);
  await p.context().close();
}

await browser.close();
console.log(fails ? `${fails} başarısız` : 'Hepsi geçti');
process.exit(fails ? 1 : 0);
