// v9.3 şablon kalite testi: 25 şablonun her biri 5 farklı veriyle açılır, ekran ve PDF kontrol edilir.
// Çalıştırma: npm run build && npx vite preview --port 4173 &  →  node tests/templates.mjs
// Kontroller: hata yok · sayfa dışına taşan öğe yok · tüm içerik görünür · boş bölüm başlığı yok ·
// İngilizce başlıklar · tam CV tek sayfa · uzun CV'de hiçbir madde kaybolmuyor, boş sayfa yok · filigran kuralı.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const BASE = 'http://localhost:4173';
const OUT = new URL('.', import.meta.url).pathname;
const SRC = fs.readFileSync(new URL('../src/utils/templates.ts', import.meta.url), 'utf8');
const IDS = [...SRC.matchAll(/\{ id: '([a-z]+)', name: '([^']+)'/g)].map((m) => ({ id: m[1], name: m[2] }));
const COLOR = Object.fromEntries([...SRC.matchAll(/id: '([a-z]+)'[^\n]*?color: '(#[0-9a-f]{6})'/g)].map((m) => [m[1], m[2]]));
const FULL = JSON.parse(fs.readFileSync(OUT + 'ornek-tam-cv.json', 'utf8'));
const BUILTIN = new Set(['ats', 'modern', 'classic', 'sidebar', 'minimal']);

let fails = 0, passes = 0;
const ok = (n, c, x = '') => { if (c) passes++; else { fails++; console.log(`FAIL  ${n}${x ? '  — ' + x : ''}`); } };
const clone = (o) => JSON.parse(JSON.stringify(o));
// Büyük harfli tasarımlar (ad, başlık) metni CSS ile büyütür: karşılaştırma Türkçe büyük harfle yapılır
const U = (s) => s.toLocaleUpperCase('tr-TR');
const has = (text, s) => U(text).includes(U(s));

const scenarios = {
  full: (d) => d,
  en: (d) => { d.language = 'en'; return d; },
  min: (d) => {
    d.personal = { ...d.personal, photo: null, summary: '', birthDate: '', maritalStatus: '', drivingLicense: [], workPreference: '', travel: '', availability: '', linkedin: '', city: '' };
    d.experiences = d.experiences.slice(0, 1); d.educations = []; d.skills = []; d.languages = []; d.certificates = []; d.references = [];
    return d;
  },
  long: (d) => {
    for (let i = 0; i < 6; i++) d.experiences.push({ ...d.experiences[0], id: 'x' + i, company: `Firma ${i} A.Ş.`, achievements: [`Uzun bir başarı maddesi ${i}: sayfayı doldurmak için yazılmış örnek metin, rakam 120 içerir ve satır sonuna kadar uzar`, `İkinci madde ${i}`, `Üçüncü madde ${i}`] });
    d.personal.linkedin = 'linkedin.com/in/cok-uzun-bir-kullanici-adi-ornegi-elif-yildirim-muhasebe-uzmani-izmir';
    return d;
  },
  tight: (d) => { d.density = 'tight'; return d; },
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });

async function open(data) {
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.route('**/.netlify/functions/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"valid":false}' }));
  await p.addInitScript(([d]) => { localStorage.setItem('cvdoldur_data', d); localStorage.setItem('cvdoldur_ui', JSON.stringify({ started: true, step: 0 })); }, [JSON.stringify(data)]);
  await p.goto(BASE + '/');
  await p.waitForSelector('#cv-preview');
  await p.waitForTimeout(250);
  return { p, errs };
}

/* Önizleme dışına taşan metin/öğe var mı? (gizli taşmaları da yakalar) */
const overflowCheck = (p) => p.evaluate(() => {
  const root = document.querySelector('#cv-preview');
  const R = root.getBoundingClientRect();
  const bad = [];
  root.querySelectorAll('*').forEach((el) => {
    if (el.closest('.cv-watermark')) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.right > R.right + 1 || r.left < R.left - 1) bad.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().slice(0, 30)} → ${Math.round(r.right - R.right)}px`);
    // Metin, kendi kutusundan taşıyor mu (kesilmiş satır)?
    if (el.children.length === 0 && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') bad.push(`kırpılmış: ${el.textContent.slice(0, 30)}`);
  });
  return bad.slice(0, 5);
});

async function pdfText(p, name, printBackground = true) {
  await p.emulateMedia({ media: 'print' });
  const f = `${OUT}tpl-${name}.pdf`;
  fs.writeFileSync(f, await p.pdf({ format: 'A4', printBackground, preferCSSPageSize: true }));
  const pages = Number(execSync(`pdfinfo ${f}`).toString().match(/Pages:\s+(\d+)/)[1]);
  const perPage = [];
  for (let i = 1; i <= pages; i++) perPage.push(execSync(`pdftotext -f ${i} -l ${i} ${f} -`).toString());
  fs.unlinkSync(f);
  return { pages, perPage, all: perPage.join('\n') };
}

for (const { id, name } of IDS) {
  const label = `${name} (${id})`;
  for (const [sc, mut] of Object.entries(scenarios)) {
    const d = mut(clone(FULL));
    d.template = id;
    if (COLOR[id]) d.color = COLOR[id];
    const { p, errs } = await open(d);
    const text = await p.locator('#cv-preview').innerText();
    ok(`${label} ${sc}: hata yok`, errs.length === 0, errs.join(' | '));
    const over = await overflowCheck(p);
    ok(`${label} ${sc}: taşma yok`, over.length === 0, over.join('; '));

    if (sc === 'full' || sc === 'tight') {
      for (const s of ['Elif Yıldırım', 'Kıdemli Muhasebe Uzmanı', 'Ege Lojistik A.Ş.', 'Dokuz Eylül Üniversitesi', 'Logo Tiger', 'İngilizce', 'SMMM Staj Başlama Belgesi', 'Ahmet Kaya', 'Banka mutabakatlarını haftalık rutine bağladım', 'elif.yildirim@ornek.com', '14.03.1992']) {
        ok(`${label} ${sc}: "${s}" görünüyor`, has(text, s));
      }
      ok(`${label} ${sc}: fotoğraf`, (await p.locator('#cv-preview img:not(.cv-watermark img)').count()) >= 1);
      const wm = await p.locator('#cv-preview .cv-watermark img').count();
      ok(`${label} ${sc}: filigran kuralı`, id === 'ats' ? wm === 0 : wm === 1, `filigran=${wm}`);
    }
    if (sc === 'full') {
      const r = await pdfText(p, `${id}-full`, false);
      if (!BUILTIN.has(id)) ok(`${label}: zengin örnek CV tek sayfa`, r.pages === 1, `sayfa=${r.pages}`);
      ok(`${label}: PDF metninde ad ve deneyim (ATS okur)`, has(r.all, 'Elif Yıldırım') && has(r.all, 'Kıdemli Muhasebe Uzmanı'));
      ok(`${label}: filigran PDF metnine karışmıyor`, !/Önizleme|CVDoldur/.test(r.all));
    }
    if (sc === 'en') {
      ok(`${label} en: ad İngilizce CV'de de doğru büyük harf (ELİF, ELIF değil)`, !/ELIF/.test(text));
      ok(`${label} en: İngilizce başlıklar`, /Experience/i.test(text) && /Education/i.test(text) && !/İş Deneyimi|Eğitim\b/.test(text));
      ok(`${label} en: "Present" ve "Native"`, text.includes('Present') && text.includes('Native'));
    }
    if (sc === 'min') {
      const tr = { skills: 'Yetenekler', langs: 'Diller', edu: 'Eğitim', refs: 'Referanslar', certs: 'Sertifikalar', summary: 'Özet' };
      for (const [k, h] of Object.entries(tr)) ok(`${label} min: boş "${h}" başlığı yok`, !new RegExp(h, 'i').test(text), k);
      ok(`${label} min: ad ve tek deneyim var`, has(text, 'Elif Yıldırım') && has(text, 'Ege Lojistik A.Ş.'));
      ok(`${label} min: büyük harfli ad Türkçe kurala uygun`, !/ELIF/.test(text));
    }
    if (sc === 'long') {
      const r = await pdfText(p, `${id}-long`);
      const missing = [];
      for (let i = 0; i < 6; i++) for (const s of [`Firma ${i} A.Ş.`, `Üçüncü madde ${i}`]) if (!r.all.includes(s)) missing.push(s);
      ok(`${label} long: PDF'te hiçbir madde kaybolmuyor`, missing.length === 0, missing.join(', '));
      ok(`${label} long: boş sayfa yok`, r.perPage.every((t) => t.trim().length > 20), `sayfa=${r.pages}`);
      ok(`${label} long: makul sayfa sayısı`, r.pages >= 2 && r.pages <= 3, `sayfa=${r.pages}`);
    }
    if (sc === 'full' && !BUILTIN.has(id)) await p.locator('#cv-preview').screenshot({ path: `${OUT}tpl-${id}.png` });
    await p.close();
  }
  process.stdout.write(`${label} tamam\n`);
}

await browser.close();
console.log(`\n${passes} kontrol geçti, ${fails} başarısız`);
process.exit(fails ? 1 : 0);
