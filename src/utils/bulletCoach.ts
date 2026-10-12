/**
 * Madde Güçlendirici: tek bir CV başarı maddesini tarayıcıda puanlar ve somut öneri verir.
 * Editördeki renkli nokta ile aynı ölçütü (quality.ts → bulletQuality) kullanır; AI kullanmaz.
 */
import { bulletQuality, hasPlaceholder, type BulletLevel } from './quality';

export interface CoachCheck { ok: boolean; text: string }
export interface CoachResult { level: BulletLevel; score: number; checks: CoachCheck[]; verbs: string[] }

const WEAK_START = /^(görev\s*aldım|sorumluydum|sorumlu\s*oldum|çalıştım|yardımcı\s*oldum|ilgilendim|katıldım|bulundum|destek\s*verdim|yaptım|işlerini\s*yaptım)/i;
const WEAK_ANY = /(sorumluydum|görev\s*aldım|yardımcı\s*oldum|ilgilendim|işlerine\s*baktım|işlerini\s*yaptım)/i;
const PASSIVE = /(ıldı|ildi|uldu|üldü|ındı|indi|undu|ündü|lendi|landı)(?=[.!,;]|\s|$)/i;
const FIRST_PERSON_PAST = /(dım|dim|dum|düm|tım|tim|tum|tüm)[.!]?\s*$/i;
const NUMBER = /\d|%|₺|\btl\b|\bbin\b|\bmilyon\b|\bkat\b/i;
const RESULT_WORD = /(artır|azalt|düşür|indir|hızlandır|kısalt|yükselt|kazan|tasarruf|iyileştir|büyüt|önle|sıfırla|aştı|aştım|ulaştı|rekor|öne\s*çek|tamamla|bitir|sağla|getir)/i;

const VERBS_BY_TOPIC: [RegExp, string[]][] = [
  [/satış|müşteri|ciro|bayi|pazar/i, ['Artırdım', 'Kazandırdım', 'Büyüttüm', 'Açtım', 'Kapattım']],
  [/muhasebe|fatura|beyan|mutabakat|kdv|sgk|bordro/i, ['Kısalttım', 'Hatasız yürüttüm', 'Otomatikleştirdim', 'Düzenledim', 'Kapattım']],
  [/ekip|personel|çalışan|eğitim|stajyer/i, ['Yönettim', 'Eğittim', 'Yetiştirdim', 'Koordine ettim', 'Kurdum']],
  [/maliyet|bütçe|stok|fire|israf/i, ['Azalttım', 'Düşürdüm', 'Tasarruf sağladım', 'Önledim', 'Optimize ettim']],
  [/teslimat|sevkiyat|araç|rota|depo|lojistik|şoför/i, ['Zamanında teslim ettim', 'Kısalttım', 'Planladım', 'Sıfırladım', 'Hızlandırdım']],
  [/yazılım|sistem|uygulama|kod|site|veri/i, ['Geliştirdim', 'Hızlandırdım', 'Otomatikleştirdim', 'Yayına aldım', 'Taşıdım']],
];
const DEFAULT_VERBS = ['Artırdım', 'Azalttım', 'Hızlandırdım', 'Yönettim', 'Kurdum', 'Geliştirdim'];

export function coachBullet(raw: string): CoachResult {
  const t = (raw || '').trim();
  const level = bulletQuality(t);
  const checks: CoachCheck[] = [];
  const hasNum = NUMBER.test(t);
  checks.push({ ok: !hasPlaceholder(t), text: hasPlaceholder(t) ? '[X] yerine kendi gerçek rakamınızı yazın' : 'Yer tutucu yok' });
  checks.push({ ok: hasNum, text: hasNum ? 'Ölçülebilir sonuç var (rakam, %, ₺)' : 'Rakam ekleyin: kaç kişi, kaç ₺, yüzde kaç, kaç günde?' });
  checks.push({ ok: !WEAK_START.test(t) && !WEAK_ANY.test(t), text: WEAK_ANY.test(t) ? '“Sorumluydum / görev aldım” yerine ne başardığınızı yazın' : 'Güçlü bir eylemle anlatılıyor' });
  checks.push({ ok: RESULT_WORD.test(t), text: RESULT_WORD.test(t) ? 'Sonucu söylüyor (artırdım, kısalttım…)' : 'Sonucu söyleyin: neyi artırdınız, kısalttınız, azalttınız?' });
  checks.push({ ok: !PASSIVE.test(t) || FIRST_PERSON_PAST.test(t), text: PASSIVE.test(t) && !FIRST_PERSON_PAST.test(t) ? 'Edilgen dil (“yapıldı”) yerine “yaptım” deyin' : 'Etken ve birinci tekil' });
  const len = t.length;
  checks.push({ ok: len >= 25 && len <= 160, text: len < 25 ? 'Çok kısa: ne yaptınız ve sonucu ne oldu?' : len > 160 ? 'Çok uzun: tek satıra (160 karakter) indirin' : 'Uzunluk iyi (tek satır)' });

  const passed = checks.filter((c) => c.ok).length;
  let score = Math.round((passed / checks.length) * 100);
  if (!t) score = 0;
  if (hasPlaceholder(t)) score = Math.min(score, 50);

  const topic = VERBS_BY_TOPIC.find(([re]) => re.test(t));
  return { level, score, checks, verbs: topic ? topic[1] : DEFAULT_VERBS };
}

export const COACH_EXAMPLES = [
  { weak: 'Müşterilerle ilgilendim', strong: 'Haftada 60+ müşteri talebini yanıtlayıp şikâyet oranını %12’den %7’ye düşürdüm' },
  { weak: 'Depo işlerinden sorumluydum', strong: 'Depo sayım farkını aylık 40 kalemden 6 kaleme indirdim' },
  { weak: 'Faturaları kestim', strong: 'Aylık 1.500+ faturayı Logo’da hatasız işleyip kapanışı 2 gün öne çektim' },
];
