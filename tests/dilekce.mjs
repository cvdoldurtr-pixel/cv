// Dilekçe aracı testleri (v9.6): metin kurucu, bildirim süresi, doğrulamalar ve PDF üretimi.
// Çalıştırma: node tests/dilekce.mjs   (ek paket gerekmez; pdftotext varsa PDF metni de kontrol edilir)
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const P = (p) => path.join(ROOT, 'public/dilekce', p);
let f = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}`); if (!c) f++; };

// Tarayıcı dosyalarını olduğu gibi yükle (UMD): jsPDF + çekirdek
const ctx = { console, Uint8Array, ArrayBuffer, TextEncoder, TextDecoder, atob, btoa, Date, Math };
ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(P('jspdf.umd.min.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(P('dilekce-core.js'), 'utf8'), ctx);
const C = ctx.DilekceCore, JsPDF = ctx.jspdf.jsPDF;
const fonts = {
  regular: fs.readFileSync(P('fonts/CVDoldurDilekceSerif-Regular.ttf')).toString('base64'),
  bold: fs.readFileSync(P('fonts/CVDoldurDilekceSerif-Bold.ttf')).toString('base64'),
};
ok('Yazı tipi lisansı (OFL) dosyası var', fs.existsSync(P('fonts/OFL.txt')));

// --- bildirim süresi (4857 m.17) ---
const d = C.parse, w = (a, b) => C.noticeWeeks(d(a), d(b));
ok('Bildirim: 5 ay → 2 hafta', w('2026-01-01', '2026-06-01') === 2);
ok('Bildirim: tam 6 ay → 4 hafta', w('2026-01-01', '2026-07-01') === 4);
ok('Bildirim: 1 yıl → 4 hafta', w('2025-01-01', '2026-01-01') === 4);
ok('Bildirim: 2 yıl → 6 hafta', w('2024-01-01', '2026-01-01') === 6);
ok('Bildirim: 3 yıl 9 ay → 8 hafta', w('2023-03-01', '2026-12-17') === 8);
ok('Bildirim: tersi tarih → null', w('2026-12-17', '2026-01-01') === null);
ok('Süre metni', C.service(d('2023-03-01'), d('2026-12-17')) === '3 yıl 9 ay');
ok('Ay sonu: 31 Ocak + 1 ay = 28 Şubat', C.iso(C.addDays(d('2026-01-31'), 28)) === '2026-02-28');
ok('Geçersiz tarih reddedilir', d('2026-02-30') === null && d('abc') === null);

// --- doğrulamalar ---
ok('TCKN: geçerli', C.tcValid('10000000146'));
ok('TCKN: hatalı', !C.tcValid('12345678901') && !C.tcValid('01234567890'));
ok('IBAN: geçerli (mod 97)', C.ibanValid('TR33 0006 1005 1978 6457 8413 26'));
ok('IBAN: hatalı', !C.ibanValid('TR33 0006 1005 1978 6457 8413 27'));

const base = { ad: 'Ayşe Yıldırım', isveren: 'Örnek Gıda Sanayi ve Ticaret A.Ş.', birim: 'ik', sehir: 'İzmir', gorev: 'Ön Muhasebe Elemanı', giris: '2023-03-01', tarih: '2026-12-17', adres: 'Atatürk Mah. No: 5\nİzmir', tel: '0555 000 00 00' };

// --- istifa ---
let r = C.build('istifa', { ...base, sekil: 'bildirimli', t_izin: true, t_belge: true });
ok('İstifa: hatasız', r.errors.length === 0);
ok('İstifa: 8 hafta, 11.02.2027', r.notice.weeks === 8 && r.notice.end === '11.02.2027');
ok('İstifa: muhatap büyük harf (Türkçe)', r.doc.to[0] === 'ÖRNEK GIDA SANAYİ VE TİCARET A.Ş.' && r.doc.to[1] === 'İNSAN KAYNAKLARI MÜDÜRLÜĞÜNE');
ok('İstifa: şehir İZMİR', r.doc.city === 'İZMİR');
ok('İstifa: m.17 ve tarih metinde', C.toText(r.doc).includes('17. maddesi uyarınca 8 haftalık bildirim') && C.toText(r.doc).includes('11.02.2027'));
ok('İstifa: talepler tek cümle', C.toText(r.doc).includes('Ayrıca kullanmadığım yıllık izin') && C.toText(r.doc).includes('çalışma belgesi verilmesini talep ederim.'));
ok('İstifa: adres tek satır', r.doc.info[0][1] === 'Atatürk Mah. No: 5, İzmir');

r = C.build('istifa', { ...base, sekil: 'tarihli', sonGun: '2026-12-31' });
ok('İstifa (tarihli): erken son gün uyarısı', r.errors.length === 0 && r.warnings.some((x) => x.includes('ihbar tazminatı')));
r = C.build('istifa', { ...base, sekil: 'tarihli', sonGun: '2026-12-01' });
ok('İstifa (tarihli): geçmiş son gün hata', r.errors.some((x) => x.includes('Son çalışma günü')));
r = C.build('istifa', { ...base, sekil: 'hakli' });
ok('İstifa (haklı): neden yoksa hata', r.errors.some((x) => x.includes('en az bir neden')));
r = C.build('istifa', { ...base, sekil: 'hakli', h_ucret: true, h_diger: 'eylül maaşım ödenmedi' });
ok('İstifa (haklı): m.24, liste ve kıdem talebi', r.errors.length === 0 && r.doc.list.length === 2 && r.doc.list[1] === 'Eylül maaşım ödenmedi.' && C.toText(r.doc).includes('24. maddesi') && C.toText(r.doc).includes('Kıdem tazminatımın'));
r = C.build('istifa', { tarih: '2026-12-17' });
ok('İstifa: zorunlu alanlar', r.errors.length === 3);
r = C.build('istifa', { ...base, tc: '12345678901' });
ok('İstifa: hatalı TCKN uyarısı', r.warnings.some((x) => x.includes('T.C.')));
r = C.build('istifa', { ...base, isveren: '<script>alert(1)</script>' });
ok('Ön izleme HTML kaçışlı', !C.toHtml(r.doc).includes('<script>') && C.toHtml(r.doc).includes('&lt;SCR'));

// --- ihbar ---
r = C.build('ihbar', { ...base, arama: 'toplu', t_izin: true });
ok('İhbar: 8 hafta, toplu iş arama izni', r.errors.length === 0 && r.notice.weeks === 8 && C.toText(r.doc).includes('toplu olarak'));
r = C.build('ihbar', { ...base, hafta: '12' });
ok('İhbar: sözleşmedeki uzun süre kullanılır', r.notice.weeks === 12 && C.toText(r.doc).includes('iş sözleşmemdeki bildirim sürem 12 haftadır'));
r = C.build('ihbar', { ...base, hafta: '3' });
ok('İhbar: kısa süre uyarı + yasal süre', r.notice.weeks === 8 && r.warnings.length === 1);
r = C.build('ihbar', { ...base, gorev: '' });
ok('İhbar: görev zorunlu', r.errors.some((x) => x.includes('Görev')));

// --- kıdem ---
r = C.build('kidem', { ...base, cikis: '2026-11-30', sekil: 'isveren', t_ihbar: true, t_izin: true, iban: 'TR330006100519786457841326', sure: '10' });
const kt = C.toText(r.doc);
ok('Kıdem: hatasız, ihbar dahil, 10 gün', r.errors.length === 0 && kt.includes('ihbar tazminatımın') && kt.includes('10 gün içinde'));
ok('Kıdem: faiz ve arabuluculuk', kt.includes('1475 sayılı') && kt.includes('arabulucuya'));
ok('Kıdem: IBAN biçimli', kt.includes('IBAN: TR33 0006 1005 1978 6457 8413 26'));
r = C.build('kidem', { ...base, cikis: '2026-11-30', sekil: 'hakli', t_ihbar: true });
ok('Kıdem (haklı fesih): ihbar istenmez', !C.toText(r.doc).includes('ihbar tazminatımın'));
r = C.build('kidem', { ...base, giris: '2026-06-01', cikis: '2026-11-30' });
ok('Kıdem: 1 yıldan az uyarısı', r.warnings.some((x) => x.includes('en az bir yıl')));
r = C.build('kidem', { ...base, cikis: '2026-11-30', sekil: 'emeklilik', ekler: 'Bordro' });
ok('Kıdem (emeklilik): SGK yazısı eki + kullanıcı eki', r.doc.ekler.length === 2 && r.doc.ekler[0].startsWith('SGK'));
r = C.build('kidem', { ...base, cikis: '2026-11-30', sekil: 'evlilik', evlilik: '2025-01-10' });
ok('Kıdem (evlilik): 1 yıl uyarısı', r.warnings.some((x) => x.includes('bir yıl içinde')));

// --- PDF ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dlk-'));
let hasPdftotext = true;
try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch { hasPdftotext = false; }
for (const [type, extra] of [['istifa', { sekil: 'hakli', h_ucret: true, h_sgk: true }], ['ihbar', { arama: 'gunluk', t_belge: true }], ['kidem', { cikis: '2026-11-30', t_ihbar: true, ekler: 'Bordro örnekleri' }]]) {
  const b = C.build(type, { ...base, tc: '10000000146', ...extra });
  const pdf = C.makePdf(JsPDF, b.doc, fonts);
  const buf = Buffer.from(pdf.output('arraybuffer'));
  const file = path.join(tmp, C.fileName(b.doc));
  fs.writeFileSync(file, buf);
  ok(`PDF ${type}: geçerli ve tek sayfa`, buf.subarray(0, 5).toString() === '%PDF-' && pdf.getNumberOfPages() === 1);
  ok(`PDF ${type}: dosya adı Türkçe karaktersiz`, /^[a-z0-9-]+\.pdf$/.test(path.basename(file)));
  if (hasPdftotext) {
    const txt = execFileSync('pdftotext', ['-layout', file, '-']).toString().replace(/\s+/g, ' ');
    ok(`PDF ${type}: Türkçe karakterler doğru (İ, ş, ğ, ü, ö, ç, ı)`, txt.includes('İNSAN KAYNAKLARI MÜDÜRLÜĞÜNE') && txt.includes('Ayşe Yıldırım') && txt.includes('Gereğini saygılarımla arz ederim.'));
    ok(`PDF ${type}: konu satırı`, txt.includes('KONU: ' + b.doc.subject));
  }
}
// Uzun metin taşarsa ikinci sayfaya geçer
const long = C.build('istifa', { ...base, sekil: 'hakli', h_diger: 'Somut açıklama. '.repeat(260) });
ok('PDF: uzun metin sayfa ekler', C.makePdf(JsPDF, long.doc, fonts).getNumberOfPages() >= 2);
if (!hasPdftotext) console.log('NOT  pdftotext yok; PDF metin kontrolü atlandı');
fs.rmSync(tmp, { recursive: true, force: true });

// --- üretilen sayfalar ---
for (const s of ['istifa-dilekcesi', 'ihbar-dilekcesi', 'kidem-tazminati-dilekcesi', 'dilekce-ornekleri']) {
  const t = fs.readFileSync(path.join(ROOT, 'public', s + '.html'), 'utf8');
  ok(`Sayfa ${s}: FAQ şeması ve hukuki not`, t.includes('"FAQPage"') && t.includes('hukuki danışmanlık değildir'));
  if (s !== 'dilekce-ornekleri') ok(`Sayfa ${s}: araç ve betikler`, t.includes('data-dlk="') && t.includes('/dilekce/dilekce-core.js') && t.includes('/dilekce/dilekce-ui.js'));
}
console.log(f ? `${f} başarısız` : 'Dilekçe testleri geçti'); process.exit(f ? 1 : 0);
