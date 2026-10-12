/**
 * İlan Röntgeni: iş ilanı metnini tarayıcıda okuyup Türkiye'deki ilanlarda sık geçen
 * şartları ayıklar (deneyim yılı, eğitim, ehliyet/SRC, askerlik, dil, sınav, program, çalışma şekli, şehir)
 * ve CV'de geçmesi gereken anahtar kelimeleri çıkarır. Hiçbir yere gönderilmez, AI kullanmaz.
 */
import { tokenize, isNoiseToken } from './atsMatch';

export interface XrayGroup { key: string; title: string; items: string[] }
export interface XrayResult { groups: XrayGroup[]; keywords: string[]; tips: string[]; charCount: number }

const low = (s: string) => s.toLocaleLowerCase('tr-TR');
const uniq = (a: string[]) => Array.from(new Set(a.filter(Boolean)));

const SOFTWARE: [RegExp, string][] = [
  [/\blogo\b(?:\s*(tiger|go|netsis))?/i, 'Logo'], [/\bmikro\b/i, 'Mikro'], [/\bluca\b/i, 'Luca'], [/\bnetsis\b/i, 'Netsis'],
  [/\beta\b/i, 'ETA'], [/\bzirve\b/i, 'Zirve'], [/\bsap\b/i, 'SAP'], [/\boracle\b/i, 'Oracle'], [/\berp\b/i, 'ERP'], [/\bcrm\b/i, 'CRM'],
  [/\bwms\b/i, 'WMS'], [/\bexcel\b/i, 'Excel'], [/\bms\s*office\b|\bmicrosoft\s*office\b|\boffice\s*program/i, 'MS Office'],
  [/\bword\b/i, 'Word'], [/\bpower\s*point\b|\bpowerpoint\b/i, 'PowerPoint'], [/\bpower\s*bi\b/i, 'Power BI'],
  [/\bauto\s*cad\b/i, 'AutoCAD'], [/\bsolid\s*works\b/i, 'SolidWorks'], [/\brevit\b/i, 'Revit'], [/\bcatia\b/i, 'CATIA'],
  [/\bphotoshop\b/i, 'Photoshop'], [/\billustrator\b/i, 'Illustrator'], [/\bfigma\b/i, 'Figma'], [/\bcanva\b/i, 'Canva'],
  [/\bsql\b/i, 'SQL'], [/\bpython\b/i, 'Python'], [/\bjava\b(?!script)/i, 'Java'], [/\bjavascript\b/i, 'JavaScript'],
  [/\btypescript\b/i, 'TypeScript'], [/\breact\b/i, 'React'], [/\bnode(?:\.js)?\b/i, 'Node.js'], [/\bc#|\.net\b/i, 'C# / .NET'],
  [/\bplc\b/i, 'PLC'], [/\bscada\b/i, 'SCADA'], [/\bcnc\b/i, 'CNC'], [/\be-?fatura\b/i, 'e-Fatura'], [/\be-?defter\b/i, 'e-Defter'],
  [/\be-?arşiv\b/i, 'e-Arşiv'], [/\bpos\b/i, 'POS / yazar kasa'], [/\bgoogle\s*ads\b/i, 'Google Ads'], [/\bmeta\s*ads\b|\bfacebook\s*ads\b/i, 'Meta Ads'],
  [/\bseo\b/i, 'SEO'], [/\bhbys\b/i, 'HBYS'],
];

const CITIES = ['Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kilis', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Şanlıurfa', 'Siirt', 'Sinop', 'Şırnak', 'Sivas', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak', 'İskenderun', 'Gebze', 'İzmit', 'Antakya', 'Çorlu', 'Alanya', 'Bodrum'];

const LANGS = ['İngilizce', 'Almanca', 'Arapça', 'Rusça', 'Fransızca', 'İspanyolca', 'İtalyanca', 'Çince', 'Japonca', 'Korece', 'Farsça', 'Kürtçe'];

/** Anahtar kelime listesinden çıkarılacak, ilanlarda her yerde geçen kelimeler */
const NOISE = new Set([
  'aday', 'adaylar', 'adayların', 'arıyoruz', 'arayışımız', 'aranmaktadır', 'aranıyor', 'beklenmektedir', 'beklenen', 'tercih', 'tercihen', 'sebebiyle',
  'sahip', 'olmak', 'olması', 'olmalı', 'bilgisi', 'bilgisine', 'bilgili', 'konusunda', 'alanında', 'üzere', 'kadrosu', 'kadromuza', 'ekibimize',
  'ekibimiz', 'firmamız', 'firmamızın', 'şirketimiz', 'şirketimizin', 'bünyesinde', 'bünyemizde', 'pozisyonu', 'pozisyon', 'görevlendirilmek',
  'çalışacak', 'çalışma', 'çalışmak', 'iyi', 'derecede', 'genel', 'yapabilecek', 'yürütecek', 'takip', 'edecek', 'etmek', 'yapmak', 'tüm',
  'gerekli', 'gereken', 'ilgili', 'süreçlerinde', 'süreçlerini', 'süreçleri', 'tercihimizdir', 'olup', 'olan', 'mevcut', 'yeni', 'ofisimiz',
  'ofisimizde', 'merkez', 'merkezimiz', 'adres', 'başvuru', 'başvurular', 'cv', 'özgeçmiş', 'detaylı', 'kişi', 'kişiler', 'arkadaş', 'arkadaşlar',
  'en', 'az', 'fazla', 'yıl', 'yıllık', 'min', 'minimum', 'tam', 'zamanlı', 'lisans', 'mezun', 'mezunu', 'üniversite', 'üniversitelerin',
  'bölümlerinden', 'bölümünden', 'dair', 'uygun', 'yurt', 'içi', 'dışı', 'adet', 'cihazı', 'yönelik', 'olarak', 'ayrıca', 'konularında', 'kullanabilen', 'kullanımı', 'hakim', 'hâkim',
]);

export function analyzeJobAd(text: string): XrayResult {
  const t = text || '';
  const L = low(t);
  const groups: XrayGroup[] = [];
  const add = (key: string, title: string, items: string[]) => { const u = uniq(items); if (u.length) groups.push({ key, title, items: u }); };

  // Deneyim
  const exp: string[] = [];
  for (const m of t.matchAll(/(?:en\s*az|min(?:imum)?\.?)?\s*(\d{1,2})\s*(?:\+|-\s*\d{1,2})?\s*(?:yıl|sene)\b/gi)) {
    const n = Number(m[1]);
    if (n > 0 && n < 31) exp.push(`${/en\s*az|min/i.test(m[0]) ? 'En az ' : ''}${n} yıl deneyim`);
  }
  if (/deneyimsiz|tecrübesiz|deneyim\s*şartı\s*(?:aranmamaktadır|yoktur)|yeni\s*mezun/i.test(t)) exp.push('Deneyimsiz / yeni mezun kabul');
  add('exp', 'Deneyim', exp);

  // Eğitim
  const edu: string[] = [];
  if (/yüksek\s*lisans/i.test(t)) edu.push('Yüksek lisans');
  const L2 = L.replace(/yüksek\s*lisans|ön\s*lisans/g, ' ');
  if (/lisans\s*(?:mezun|derece)|üniversite(?:lerin)?(?:\s*\S+){0,3}\s*mezun/.test(L2)) edu.push('Lisans (üniversite)');
  if (/ön\s*lisans|meslek\s*yüksek\s*okulu|myo\b/i.test(t)) edu.push('Ön lisans');
  if (/lise\s*(?:ve\s*dengi\s*)?(?:okul\s*)?mezun|meslek\s*lisesi/i.test(t)) edu.push('Lise');
  for (const m of t.matchAll(/([A-ZÇĞİÖŞÜ][\wçğıöşü]+(?:\s+[A-ZÇĞİÖŞÜ][\wçğıöşü]+){0,3})\s+bölüm(?:ü|lerinden|ünden)/g)) edu.push(m[1] + ' bölümü');
  add('edu', 'Eğitim', edu);

  // Ehliyet ve belgeler
  const lic: string[] = [];
  for (const m of t.matchAll(/\b(A1|A2|B1|BE|CE|C1E|C1|D1E|D1|DE|[ABCDEFGM])\s*(?:sınıfı|sınıf)?\s*(?:sürücü\s*belgesi|ehliyet)/gi)) lic.push(`${m[1].toUpperCase()} sınıfı ehliyet`);
  if (/ehliyet|sürücü\s*belgesi/i.test(t) && !lic.length) lic.push('Sürücü belgesi');
  if (/\bsrc\s*-?\s*([1-5])?/i.test(t)) { const m = t.match(/\bsrc\s*-?\s*([1-5])?/i); lic.push(m && m[1] ? `SRC ${m[1]}` : 'SRC belgesi'); }
  if (/psiko\s*teknik/i.test(t)) lic.push('Psikoteknik belgesi');
  if (/forklift/i.test(t)) lic.push('Forklift belgesi');
  if (/\bmyk\b|mesleki\s*yeterlilik/i.test(t)) lic.push('MYK mesleki yeterlilik');
  if (/ustalık\s*belgesi/i.test(t)) lic.push('Ustalık belgesi');
  if (/hijyen\s*belgesi/i.test(t)) lic.push('Hijyen belgesi');
  if (/\bisg\b|iş\s*sağlığı/i.test(t)) lic.push('İSG eğitimi / belgesi');
  if (/smmm/i.test(t)) lic.push('SMMM ruhsatı / stajı');
  if (/pedagojik\s*formasyon|formasyon/i.test(t)) lic.push('Pedagojik formasyon');
  add('lic', 'Ehliyet ve belgeler', lic);

  // Askerlik
  const mil: string[] = [];
  if (/askerl(?:ik|iğ)/i.test(t)) {
    if (/tecil/i.test(t)) mil.push('Askerlik: tecilli olabilir');
    else if (/muaf/i.test(t)) mil.push('Askerlik: tamamlanmış veya muaf');
    else mil.push('Askerlik: tamamlanmış');
  }
  add('mil', 'Askerlik', mil);

  // Dil ve sınavlar
  const lang: string[] = [];
  for (const name of LANGS) {
    const re = new RegExp(`(çok\\s*iyi|ileri|iyi|orta|akıcı|temel)?\\s*(?:derecede|seviyede)?\\s*${low(name)}`);
    const m = L.match(re);
    if (m) lang.push(m[1] ? `${name} (${m[1].replace(/\\s+/g, ' ')})` : name);
  }
  if (/\benglish\b/i.test(t) && !lang.some((x) => x.startsWith('İngilizce'))) lang.push('İngilizce');
  add('lang', 'Yabancı dil', lang);

  const exams: string[] = [];
  for (const [re, label] of [[/\bkpss\b/i, 'KPSS'], [/\byds\b/i, 'YDS'], [/yökdil/i, 'YÖKDİL'], [/\bales\b/i, 'ALES'], [/toefl/i, 'TOEFL'], [/ielts/i, 'IELTS'], [/\bdgs\b/i, 'DGS']] as [RegExp, string][]) {
    if (!re.test(t)) continue;
    const near = new RegExp(re.source + '[^.]{0,25}(?:aranmamaktadır|aranmaz|yoktur|gerekmez)', 'i');
    exams.push(near.test(t) ? `${label} şartı yok` : label);
  }
  add('exam', 'Sınav puanları', exams);

  // Programlar
  add('sw', 'Program ve araçlar', SOFTWARE.filter(([re]) => re.test(t)).map(([, l]) => l));

  // Çalışma şekli
  const mode: string[] = [];
  if (/vardiya/i.test(t)) mode.push('Vardiyalı çalışma');
  if (/hafta\s*sonu|cumartesi/i.test(t)) mode.push('Hafta sonu / cumartesi çalışma');
  if (/uzaktan|remote/i.test(t)) mode.push('Uzaktan');
  if (/hibrit|hybrid/i.test(t)) mode.push('Hibrit');
  if (/yarı\s*zamanlı|part[\s-]*time/i.test(t)) mode.push('Yarı zamanlı');
  if (/tam\s*zamanlı|full[\s-]*time/i.test(t)) mode.push('Tam zamanlı');
  if (/seyahat/i.test(t)) mode.push('Seyahat engeli olmamalı');
  if (/servis/i.test(t)) mode.push('Servis imkânı');
  if (/staj|stajyer/i.test(t)) mode.push('Staj');
  add('mode', 'Çalışma şekli', mode);

  // Şehir
  add('city', 'Konum', CITIES.filter((c) => new RegExp(`(^|[^\\p{L}])${low(c)}(?![\\p{L}])`, 'u').test(L)));

  // Anahtar kelimeler: yukarıdaki gruplarda olmayan, ilanda öne çıkan kelimeler
  const known = new Set(groups.flatMap((g) => g.items).flatMap((x) => tokenize(x)));
  const knownStems = Array.from(known).filter((k) => k.length >= 5).map((k) => k.slice(0, 5)).concat(['asker', 'ehliy', 'sürüc', 'belge', 'seyah', 'vardi', 'servi', 'yemek']);
  const counts = new Map<string, number>();
  const toks = L.replace(/[()[\]{}.,:;!?/\\|+=*"'`´•·\-–—]/g, ' ').split(/\s+/).filter(Boolean);
  toks.forEach((w) => {
    if (w.length < 4 || /^\d+$/.test(w) || NOISE.has(w) || known.has(w) || isNoiseToken(w)) return;
    if (knownStems.some((k) => w.startsWith(k))) return;
    counts.set(w, (counts.get(w) || 0) + 1);
  });
  const valid = new Set(tokenize(t));
  const keywords = Array.from(counts.entries())
    .filter(([w]) => valid.has(w))
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 14)
    .map(([w]) => w);

  const tips: string[] = [];
  if (groups.some((g) => g.key === 'lic')) tips.push('Ehliyet ve belgeleri CV’de ayrı satırda, sınıfıyla birlikte yazın (ör. “B, CE, SRC 2”).');
  if (groups.some((g) => g.key === 'mil')) tips.push('Askerlik durumunu kişisel bilgilerde açıkça belirtin; ilanda soruluyor.');
  if (groups.some((g) => g.key === 'sw')) tips.push('İlandaki programları “Yetenekler” bölümüne aynı yazımla ekleyin; ATS yazıma bakar.');
  if (groups.some((g) => g.key === 'exp')) tips.push('Deneyim sürenizi tarihlerle gösterin; “3+ yıl” şartı tarihlerden hesaplanır.');
  if (keywords.length) tips.push('Aşağıdaki kelimelerden gerçekten yaptığınız işleri başarı maddelerinize yerleştirin.');

  return { groups, keywords, tips, charCount: t.trim().length };
}

export const XRAY_SAMPLE =
  'Lojistik firmamızın Gebze deposu için Tır Şoförü arıyoruz. CE sınıfı ehliyet, SRC 2 ve psikoteknik belgesi olan, en az 3 yıl tır kullanma deneyimine sahip, askerliğini tamamlamış adaylar. Takograf kullanımı, sevk irsaliyesi ve teslimat evrak takibi bilgisi. Yurt içi seyahat engeli olmayan, vardiyalı çalışmaya uygun. Servis ve yemek imkânı.';
