/** Gerçek AI (Claude Haiku) — Netlify Function üzerinden. Haklar sunucuda sayılır; tarayıcı yalnızca gösterir. */
import { getToken, openGate, isPremiumNow, deviceId, setLeft, openQuotaGate, deviceLost, type Kind } from './premium';
import { track } from './track';
import { CVData } from '../types/cv';

export type AIType = 'summary' | 'achievement' | 'cover';
export class AILimitError extends Error { constructor() { super('LIMIT'); } }
/** "Eksik bölümü ücretsiz tekrar dene" artık mümkün değil (24 saat geçti ya da bölüm hakkı kesinleşti). Hak düşülmedi. */
export class RetryClosedError extends Error {}

const BUSY_MSG = 'Bugünkü ücretsiz AI kontenjanı doldu. Yarın tekrar deneyin veya bir paketle hemen devam edin.';

/**
 * Ortak hata işleme. Hak bitti / cihaz kapandı gibi durumlarda ilgili pencereyi açar.
 * Döner: gösterilecek hata metni; pencere açıldıysa AILimitError fırlatır.
 */
function handleError(status: number, data: Record<string, unknown>, freeKind: 'write' | 'import' | 'analysis' | null): string {
  if (status === 401 && data.error === 'DEVICE') { deviceLost(); throw new AILimitError(); }
  if (status === 429) {
    if (data.error === 'BUSY') return BUSY_MSG;
    if (isPremiumNow() && data.kind) { openQuotaGate(data.kind as Kind, data.left as never); throw new AILimitError(); }
    if (freeKind === 'analysis') return 'Bugünkü ücretsiz uyum analizi hakkınızı kullandınız. Yarın yenilenir; tam uyarlama için paket seçebilirsiniz.';
    openGate('ai'); throw new AILimitError();
  }
  if (status === 402) { openGate('tailor'); throw new AILimitError(); }
  if (typeof data.error === 'string' && data.error) return data.error;
  return status >= 500 ? slowMsg() : 'AI şu an kullanılamıyor';
}

/** Sunucu zamanında yanıt veremedi (işlev yarıda kesildi). Paketli kullanıcının hakkı birkaç dakika içinde kendiliğinden geri gelir. */
export const slowMsg = () => (isPremiumNow()
  ? 'Sunucu zamanında yanıt veremedi. Hakkınız düşmez (en geç 2 dakika içinde geri gelir); biraz sonra tekrar deneyin.'
  : 'Sunucu zamanında yanıt veremedi; biraz sonra tekrar deneyin.');

async function call(type: AIType, context: Record<string, unknown>): Promise<string> {
  const res = await fetch('/.netlify/functions/ai-generate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, context, token: getToken(), dev: deviceId() }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(handleError(res.status, data, 'write'));
  setLeft(data.left);
  track('ai_use');
  return data.text as string;
}

export function aiSummary(d: CVData) {
  const exp = d.experiences.slice(0, 3)
    .map((e) => `${e.position} @ ${e.company}: ${e.achievements.filter((a) => a.trim()).slice(0, 2).join(', ')}`)
    .filter((s) => s.trim() !== '@:').join('; ');
  return call('summary', {
    title: d.personal.title, experience: exp || d.personal.summary,
    skills: d.skills.slice(0, 8).map((s) => s.name).join(', '), lang: d.language,
  });
}

export async function aiAchievements(position: string, company: string) {
  const t = await call('achievement', { position, company });
  return t.split('\n').map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean).slice(0, 5);
}

export function aiCover(d: CVData) {
  return call('cover', {
    name: d.personal.fullName, position: d.coverLetter.position || d.personal.title,
    company: d.coverLetter.company, summary: d.personal.summary, lang: d.language,
  });
}

/* ---------- İlana özel CV uyarlama ---------- */
export interface TailorCore { verdict: string; score: number; summary: string; keywords: { term: string; where: string }[]; free?: boolean }
export interface TailorBullets { experiences: { i: number; bullets: string[] }[] }
export interface TailorExtra { coverLetter: string; questions: { q: string; tip: string }[] }
export type TailorPart = 'core' | 'bullets' | 'extra';

const tailorCv = (d: CVData) => ({
  lang: d.language, title: d.personal.title, summary: d.personal.summary,
  skills: d.skills.map((s) => s.name),
  experiences: d.experiences.slice(0, 4).map((e) => ({
    position: e.position, company: e.company, description: e.description,
    achievements: e.achievements.filter((a) => a.trim()),
  })),
});

async function tailorCall<T>(part: TailorPart, d: CVData, paid: boolean, retry = false): Promise<T> {
  const res = await fetch('/.netlify/functions/ai-tailor', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ part, token: paid ? getToken() : '', dev: deviceId(), job: d.jobDescription, cv: tailorCv(d), retry }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 409 && data.code === 'RETRY_CLOSED') throw new RetryClosedError(String(data.error || ''));
  if (!res.ok) throw new Error(handleError(res.status, data, paid ? null : 'analysis'));
  setLeft(data.left);
  return data as T;
}

/**
 * Ücretli tam uyarlama. Parçalar paralel çalışır; biri düşerse diğerleri yine gösterilir.
 * retry=true: yalnızca verilen eksik parçalar, aynı ilan için ücretsiz yeniden denenir; sunucu bu istekle
 * asla yeni uyarlama hakkı düşmez (mümkün değilse closed=true döner).
 */
export async function aiTailor(d: CVData, parts: TailorPart[] = ['core', 'bullets', 'extra'], retry = false) {
  const run = <T,>(p: TailorPart) => (parts.includes(p) ? tailorCall<T>(p, d, true, retry) : Promise.resolve(null as T | null));
  const [core, bullets, extra] = await Promise.allSettled([run<TailorCore>('core'), run<TailorBullets>('bullets'), run<TailorExtra>('extra')]);
  const val = <T,>(r: PromiseSettledResult<T | null>) => (r.status === 'fulfilled' ? r.value : null);
  const rejected = [core, bullets, extra].filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
  const limit = rejected.some((r) => r.reason instanceof AILimitError);
  const closed = rejected.some((r) => r.reason instanceof RetryClosedError);
  const settledByPart = { core, bullets, extra } as const;
  const closedParts = (Object.keys(settledByPart) as TailorPart[])
    .filter((k) => { const s = settledByPart[k]; return s.status === 'rejected' && s.reason instanceof RetryClosedError; });
  const firstErr = rejected.find((r) => !(r.reason instanceof AILimitError));
  return {
    core: val(core), bullets: val(bullets), extra: val(extra), limit, closed, closedParts,
    error: firstErr ? String((firstErr.reason as Error)?.message || '') : '',
  };
}

/** Ücretsiz uyum analizi: skor, dürüst değerlendirme ve eksik terimler (günde sınırlı). */
export function aiAnalyze(d: CVData): Promise<TailorCore> {
  return tailorCall<TailorCore>('core', d, false);   // sayaç sunucuda (tailor_free)
}
