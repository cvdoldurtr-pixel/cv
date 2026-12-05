// v9.3 iletişim sayfası testi: Web3Forms isteği taklit edilir (gerçek e-posta gitmez).
// Çalıştırma: npm run build && npx vite preview --port 4173 &  →  node tests/contact.mjs
import { chromium } from 'playwright';

const BASE = 'http://localhost:4173';
const OUT = new URL('.', import.meta.url).pathname;
let fails = 0, passes = 0;
const ok = (n, c, x = '') => { if (c) passes++; else { fails++; console.log(`FAIL  ${n}${x ? '  — ' + x : ''}`); } };

const browser = await chromium.launch();

async function open(path = '/iletisim', vp = { width: 1440, height: 1000 }, reply = { status: 200, body: '{"success":true,"message":"ok"}' }) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = [], posts = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.route('https://api.web3forms.com/**', (r) => {
    posts.push(JSON.parse(r.request().postData() || '{}'));
    if (reply === 'abort') return r.abort();
    return r.fulfill({ status: reply.status, contentType: 'application/json', body: reply.body });
  });
  await p.goto(BASE + path);
  return { p, ctx, errs, posts };
}

async function fill(p, msg = 'PDF indirirken sayfa ikiye bölünüyor, nasıl düzeltirim?') {
  await p.fill('#g-contact input[name=name]', 'Ayşe Demir');
  await p.fill('#g-contact input[name=email]', 'ayse@example.com');
  await p.fill('#g-contact textarea[name=message]', msg);
}

/* 1) Görünüm: masaüstü iki sütun, yasal bilgi altta, sayfa taşmıyor */
{
  const { p, ctx, errs } = await open();
  ok('hata yok', errs.length === 0, errs.join(' | '));
  ok('başlık', (await p.locator('h1').innerText()) === 'İletişim');
  ok('form Web3Forms\'a gidiyor', (await p.getAttribute('#g-contact', 'action')) === 'https://api.web3forms.com/submit');
  ok('erişim anahtarı var', /^[0-9a-f-]{36}$/.test(await p.inputValue('input[name=access_key]')));
  ok('6 konu seçeneği', (await p.locator('.c-topics input').count()) === 6);
  ok('varsayılan konu Destek', (await p.locator('.c-topics input:checked').getAttribute('value')) === 'Destek');
  ok('sipariş kodu alanı başta gizli', !(await p.locator('#c-order').isVisible()));
  const form = await p.locator('#g-contact').boundingBox(), side = await p.locator('.c-side').boundingBox();
  ok('masaüstü: form solda, yardım kartları sağda', side.x > form.x + form.width - 1 && Math.abs(side.y - form.y) < 2);
  const legal = await p.locator('.c-legal').boundingBox(), faq = await p.locator('.c-faq').boundingBox();
  ok('yasal bilgi SSS\'nin altında', legal.y > faq.y + faq.height - 1);
  const legalText = await p.locator('.c-legal').innerText();
  for (const s of ['Hüseyin OLGUN', 'Kömür Sk.', '6410172700', '0542', 'cvdoldurtr@gmail.com', '6563']) ok(`yasal bilgi: ${s}`, legalText.includes(s));
  ok('yatay taşma yok', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.screenshot({ path: OUT + 'contact-desktop.png', fullPage: true });
  await ctx.close();
}

/* 2) Konu seçimi: sipariş/iade'de sipariş kodu görünür; başka konuya geçince temizlenir */
{
  const { p, ctx } = await open();
  await p.click('.c-topics label:has-text("İade")');
  ok('İade: sipariş kodu görünür', await p.locator('#c-order').isVisible());
  await p.fill('#c-order input', 'CV123ABC');
  await p.click('.c-topics label:has-text("Öneri veya hata")');
  ok('Öneri: sipariş kodu gizli', !(await p.locator('#c-order').isVisible()));
  ok('gizlenince değer temizlenir', (await p.inputValue('#c-order input')) === '');
  await p.click('.c-topics label:has-text("Sipariş / ödeme")');
  ok('Sipariş: sipariş kodu görünür', await p.locator('#c-order').isVisible());
  // Klavye: konu pill'leri ok tuşlarıyla gezilebilir (radio grubu)
  await p.focus('.c-topics input[value="Sipariş / ödeme"]');
  await p.keyboard.press('ArrowRight');
  ok('klavye ile konu değişir', (await p.locator('.c-topics input:checked').getAttribute('value')) === 'İade');
  await ctx.close();
}

/* 3) ?konu= ile ön seçim */
for (const [q, v, order] of [['iade', 'İade', true], ['kvkk', 'Kişisel veri (KVKK) talebi', false], ['kurumsal', 'Kurumsal (İşletme)', false], ['xyz', 'Destek', false]]) {
  const { p, ctx } = await open('/iletisim?konu=' + q);
  ok(`?konu=${q} → ${v}`, (await p.locator('.c-topics input:checked').getAttribute('value')) === v);
  ok(`?konu=${q} sipariş alanı ${order ? 'açık' : 'kapalı'}`, (await p.locator('#c-order').isVisible()) === order);
  await ctx.close();
}

/* 4) Boş/yanlış form gönderilmez */
{
  const { p, ctx, posts } = await open();
  await p.click('#g-contact button[type=submit]');
  await p.fill('#g-contact input[name=name]', 'Ayşe');
  await p.fill('#g-contact input[name=email]', 'gecersiz');
  await p.fill('#g-contact textarea[name=message]', 'kısa');
  await p.click('#g-contact button[type=submit]');
  await p.waitForTimeout(300);
  ok('geçersiz form istek atmaz', posts.length === 0, `istek=${posts.length}`);
  ok('form hâlâ görünür', await p.locator('#g-contact').isVisible());
  await ctx.close();
}

/* 5) Başarılı gönderim: doğru veri, teşekkür paneli, yeni mesaj */
{
  const { p, ctx, posts, errs } = await open('/iletisim?konu=iade');
  await fill(p);
  await p.fill('#c-order input', 'CV1730000000abcdPRO');
  await p.type('#g-contact textarea[name=message]', ' Ek.');
  ok('karakter sayacı', /\/ 2000$/.test(await p.locator('#c-count').innerText()) && !(await p.locator('#c-count').innerText()).startsWith('0 '));
  await p.click('#g-contact button[type=submit]');
  await p.waitForSelector('#c-done:not([hidden])');
  const d = posts[0] || {};
  ok('tek istek', posts.length === 1, `istek=${posts.length}`);
  ok('konu başlığı', d.subject === 'CVDoldur · İade · Ayşe Demir', d.subject);
  ok('yanıt adresi', d.replyto === 'ayse@example.com' && d.email === 'ayse@example.com');
  ok('konu alanı', d.topic === 'İade');
  ok('sipariş kodu gider', d.order === 'CV1730000000abcdPRO');
  ok('mesaj gider', (d.message || '').startsWith('PDF indirirken'));
  ok('erişim anahtarı gider', /^[0-9a-f-]{36}$/.test(d.access_key || ''));
  ok('bot alanı boş gider', !d.botcheck);
  ok('teşekkür paneli', (await p.locator('#c-done').innerText()).includes('ayse@example.com'));
  ok('form gizlendi', !(await p.locator('#g-contact').isVisible()));
  await p.screenshot({ path: OUT + 'contact-done.png' });
  await p.click('#c-again');
  ok('yeni mesaj: form boş açılır', (await p.locator('#g-contact').isVisible()) && (await p.inputValue('#g-contact input[name=name]')) === '');
  ok('hata yok', errs.length === 0, errs.join(' | '));
  await ctx.close();
}

/* 6) Konu sipariş değilse sipariş alanı gönderilmez */
{
  const { p, ctx, posts } = await open();
  await fill(p);
  await p.click('#g-contact button[type=submit]');
  await p.waitForSelector('#c-done:not([hidden])');
  ok('Destek: order alanı yok', !('order' in (posts[0] || {})));
  ok('Destek konu başlığı', posts[0]?.subject === 'CVDoldur · Destek · Ayşe Demir');
  await ctx.close();
}

/* 7) Sunucu hatası ve bağlantı hatası: mesaj kaybolmaz, e-posta yolu gösterilir, buton geri gelir */
for (const reply of [{ status: 400, body: '{"success":false,"message":"Invalid"}' }, { status: 500, body: 'oops' }, 'abort']) {
  const { p, ctx } = await open('/iletisim', undefined, reply);
  await fill(p);
  await p.click('#g-contact button[type=submit]');
  await p.waitForSelector('.c-status.err');
  const t = await p.locator('.c-status').innerText();
  const tag = typeof reply === 'string' ? reply : reply.status;
  ok(`hata ${tag}: açıklama ve e-posta`, t.includes('gönderilemedi') && t.includes('cvdoldurtr@gmail.com'));
  ok(`hata ${tag}: mesaj korunur`, (await p.inputValue('#g-contact textarea[name=message]')).startsWith('PDF indirirken'));
  ok(`hata ${tag}: buton tekrar aktif`, await p.locator('#g-contact button[type=submit]').isEnabled());
  if (tag === 400) await p.locator('#g-contact').screenshot({ path: OUT + 'contact-error.png' });
  await ctx.close();
}

/* 8) Bot tuzağı dolu → istek atılmaz ama bota başarı gösterilir */
{
  const { p, ctx, posts } = await open();
  await fill(p);
  await p.evaluate(() => { document.querySelector('input[name=botcheck]').checked = true; });
  await p.click('#g-contact button[type=submit]');
  await p.waitForTimeout(300);
  ok('bot: istek yok', posts.length === 0);
  await ctx.close();
}

/* 9) Mobil: tek sütun, taşma yok, buton tam genişlik */
{
  const { p, ctx } = await open('/iletisim', { width: 375, height: 800 });
  ok('mobil: yatay taşma yok', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const form = await p.locator('#g-contact').boundingBox(), side = await p.locator('.c-side').boundingBox();
  ok('mobil: kartlar formun altında', side.y > form.y + form.height - 1);
  const btn = await p.locator('#g-contact button[type=submit]').boundingBox();
  ok('mobil: buton tam genişlik', btn.width > form.width - 60);
  await p.screenshot({ path: OUT + 'contact-mobile.png', fullPage: true });
  await ctx.close();
}

/* 10) SSS açılır, hızlı bağlantılar doğru adreslere gider */
{
  const { p, ctx } = await open();
  await p.click('.c-faq summary >> nth=0');
  ok('SSS açılır', await p.locator('.c-faq details >> nth=0').evaluate((d) => d.open));
  const hrefs = await p.locator('.c-quick').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  ok('hızlı bağlantılar', JSON.stringify(hrefs) === JSON.stringify(['/?restore=1', '/#sss', '/iptal-ve-iade', '/kvkk-aydinlatma-metni']), hrefs.join(','));
  await p.click('.c-quick >> nth=0');
  await p.waitForSelector('[role=dialog]', { timeout: 5000 }).catch(() => {});
  ok('"Paketim görünmüyor" geri yükleme penceresini açar', (await p.locator('[role=dialog]').innerText().catch(() => '')).includes('Satın alımı geri yükle'));
  await ctx.close();
}

await browser.close();
console.log(`\n${passes} kontrol geçti, ${fails} başarısız`);
process.exit(fails ? 1 : 0);
