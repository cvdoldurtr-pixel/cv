/**
 * E-posta Kontrolü: CV'deki e-posta adresinin işverene nasıl göründüğünü tarayıcıda değerlendirir.
 * Takma ad, takım/yıl, doğum yılı, uzun rakam dizileri gibi işaretlere bakar. Adres hiçbir yere gönderilmez.
 */
import { isValidEmail } from './quality';

export interface EmailFlag { level: 'bad' | 'warn'; text: string }
export interface EmailResult { valid: boolean; verdict: 'iyi' | 'idare' | 'degistir' | 'gecersiz'; flags: EmailFlag[]; suggestion: string }

/** Yalnızca takma ad olarak kullanılan kelimeler (Aslan, Kaplan, Melek, Güzel gibi gerçek ad/soyadlar bilerek yok) */
const NICK = ['kralice', 'kraliçe', 'kral', 'prenses', 'askim', 'aşkım', 'bebegim', 'bebeğim', 'efsane', 'yakisikli', 'yakışıklı', 'sexy', 'seksi', 'babe', 'baby', 'gamer', 'kanka', 'delikanli', 'delikanlı', 'cilgin', 'çılgın', 'serseri', 'hayalet', 'romantik', 'princess', 'queen', 'killer', 'xxx'];
const TEAM = /(?:fb|gs|bjk|ts|fener|cimbom|kartal)[._-]?(?:1907|1905|1903|1967)|1907|1905|1903/i;
const TEAM_WORD = /(fenerli|fenerbahce|fenerbahçe|galatasaray|cimbom|besiktas|beşiktaş|trabzonspor|carsi|çarşı)/i;

export function checkEmail(raw: string): EmailResult {
  const e = (raw || '').trim().toLowerCase();
  const flags: EmailFlag[] = [];
  if (!isValidEmail(e)) return { valid: false, verdict: 'gecersiz', flags: [{ level: 'bad', text: 'Geçerli bir e-posta adresi gibi görünmüyor (ör. ad.soyad@gmail.com).' }], suggestion: '' };
  const [local, domain] = e.split('@');
  const plain = local.replace(/[._-]/g, '');

  const nick = NICK.find((w) => plain.includes(w));
  if (nick) flags.push({ level: 'bad', text: `“${nick}” gibi takma adlar işverende ciddiyet sorusu doğurur.` });
  if (TEAM.test(local) || TEAM_WORD.test(local)) flags.push({ level: 'bad', text: 'Takım adı veya kuruluş yılı (1907, 1905, 1903…) CV için uygun değil.' });
  const year = local.match(/(19[5-9]\d|200\d)/);
  if (year && !TEAM.test(local)) flags.push({ level: 'warn', text: `Doğum yılı gibi duran “${year[1]}” yaşınızı belli eder; gerek yoksa çıkarın.` });
  const digits = (local.match(/\d/g) || []).length;
  if (digits >= 4 && !year) flags.push({ level: 'warn', text: 'Uzun rakam dizisi akılda kalmayı zorlaştırır.' });
  if (/(.)\1{2,}/.test(plain)) flags.push({ level: 'warn', text: 'Tekrarlanan harfler (ör. “aaa”) özensiz görünür.' });
  if ((local.match(/[._-]/g) || []).length >= 3) flags.push({ level: 'warn', text: 'Çok fazla nokta/alt çizgi var; yazarken hata yapılır.' });
  if (local.length > 24) flags.push({ level: 'warn', text: 'Adres uzun; telefonla söylerken veya yazarken hata riski artar.' });
  if (/^(info|admin|iletisim|muhasebe|satis|destek)$/.test(local)) flags.push({ level: 'warn', text: 'Kurumsal ortak adres gibi; başvuruda kişisel adresinizi kullanın.' });
  if (/(hotmail|outlook|gmail|yandex|icloud|yahoo)\.(com|com\.tr)$/.test(domain) === false && /\.(edu\.tr|edu)$/.test(domain)) flags.push({ level: 'warn', text: 'Okul adresi mezun olunca kapanabilir; kalıcı bir adres kullanın.' });

  const bad = flags.some((f) => f.level === 'bad');
  const verdict = bad ? 'degistir' : flags.length ? 'idare' : 'iyi';
  const suggestion = bad || flags.length ? 'Önerilen biçim: ad.soyad@gmail.com (alınmışsa ad.soyad.meslek@ veya adsoyad.sehir@).' : '';
  return { valid: true, verdict, flags, suggestion };
}
