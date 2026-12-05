/**
 * Premium durumu. Tarayıcıda yalnızca sunucunun imzaladığı erişim anahtarı saklanır;
 * anahtar her açılışta sunucuda doğrulanır (premium-status). Anahtar uydurulamaz.
 */
import { useSyncExternalStore } from 'react';
import { isFreeTemplateId } from './templates';
import { track } from './track';
import type { CVData } from '../types/cv';
import { cvFileBase } from './cvView';
import { findPlaceholders } from './quality';

import { PLANS, FREE, PLAN_IDS, price, planLabel, MAX_DEVICES, KIND_LABEL, type PlanId, type Kind, type Left } from './plans';

const TOKEN_KEY = 'cvdoldur_access';
const DEV_KEY = 'cvdoldur_dev';
const PENDING_KEY = 'cvdoldur_pending';   // ödeme sürerken sipariş kodu (sekme kapanır/yenilenirse kaldığı yerden yoklanır)
const PENDING_ACTIVE_MS = 45 * 60e3;   // PayTR ödeme ekranı 30 dk'da kapanır: bu sürede sık yoklanır
const PENDING_MAX_MS = 7 * 86400e3;    // sonrasında 7 güne kadar her açılışta tek kontrol (sonradan ödenmişse bu cihaz sahiplenir)

export type { PlanId, Kind, Left };
export type GateFeature = 'pdf' | 'ai' | 'tailor' | 'restore' | 'pdfmenu' | 'profiles' | 'quota';
interface State {
  plan: 'free' | PlanId; exp: number; token: string; oid: string; gate: GateFeature | null; toast: string;
  left: Left | null; quota: Left | null; quotaKind: Kind | null; restoreOid: string; restoreNote: string;
}

// Fiyat gösterimi: tek kaynak paketler.json (src/utils/plans.ts). Gerçek tutar sunucuda da aynı dosyadan gelir.
export const PLAN_PRICES = Object.fromEntries(PLAN_IDS.map((k) => [k, { label: planLabel(k), price: price(k), desc: PLANS[k].kime }])) as Record<PlanId, { label: string; price: string; desc: string }>;

/** Kayıtlı CV profili sınırı (plana göre). Tarayıcı depolamasını da korur. */
export const PROFILE_LIMIT: Record<'free' | PlanId, number> = { free: FREE.profil, week: PLANS.week.profil, pro: PLANS.pro.profil, proplus: PLANS.proplus.profil };

let state: State = { plan: 'free', exp: 0, token: '', oid: '', gate: null, toast: '', left: null, quota: null, quotaKind: null, restoreOid: '', restoreNote: '' };
const listeners = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const snap = () => state;

/** İstişare kararı: ATS Sade şablonu ücretsiz ve filigransız indirilir; diğer şablonlar paket ister. */
export const FREE_TEMPLATE = 'ats';
/** Hangi şablonların ücretsiz olduğu katalogda (utils/templates.ts → free: true) */
export const isFreeTemplate = (t?: string) => isFreeTemplateId(t);
/** Paket penceresinden "ATS Sade ile ücretsiz indir" seçilince App.tsx dinler. */
export const USE_FREE_TEMPLATE_EVENT = 'cvdoldur:use-free-template';

export const usePremiumState = () => useSyncExternalStore(subscribe, snap);

/**
 * Bu tarayıcının rastgele cihaz kimliği. Cihaz hakkında hiçbir bilgi içermez; yalnızca paketin aynı anda
 * en fazla MAX_DEVICES cihazda açık kalması için kullanılır (sunucuda şifreli özeti tutulur).
 */
let memDev = '';
export function deviceId(): string {
  try {
    const v = localStorage.getItem(DEV_KEY);
    if (v && /^[A-Za-z0-9-]{16,64}$/.test(v)) return v;
  } catch { /* depolama kapalı */ }
  if (!memDev) {
    const c = globalThis.crypto as Crypto | undefined;
    memDev = c && typeof c.randomUUID === 'function'
      ? c.randomUUID()
      : Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  }
  try { localStorage.setItem(DEV_KEY, memDev); } catch { /* yalnızca bu oturum */ }
  return memDev;
}

/** Sunucudan gelen kalan hakları kaydet (her AI yanıtında gelir). */
export function setLeft(left: Left | null | undefined) {
  if (left && typeof left === 'object' && typeof left.tailor === 'number') set({ left });
}

/** Ücretli paketteki bir hak bitti: bilgilendir ve daha büyük paket öner. */
export function openQuotaGate(kind: Kind, left?: Left | null) {
  if (left) setLeft(left);
  track('gate_quota');
  set({ gate: 'quota', quotaKind: kind });
}

/** Paket bu cihazda kapandı (sınır nedeniyle başka cihaz açıldı): anahtarı sil, geri yüklemeyi öner. */
export function deviceLost() {
  try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  const oid = state.oid;
  track('device_lost');
  set({
    plan: 'free', exp: 0, token: '', left: null, quota: null, gate: 'restore', restoreOid: oid,
    restoreNote: `Paketiniz aynı anda en fazla ${MAX_DEVICES} cihazda açık kalabilir; başka bir cihazda açıldığı için bu cihazda kapandı. Bu cihazda devam etmek için geri yükleyin (en uzun süredir kullanılmayan cihaz kapanır).`,
  });
}
export const kindLabel = (k: Kind) => KIND_LABEL[k];
export const isPremiumNow = () => state.plan !== 'free' && state.exp > Date.now();
export const getToken = () => (isPremiumNow() ? state.token : '');
export const getOid = () => state.oid;
export const profileLimit = () => PROFILE_LIMIT[state.plan !== 'free' && state.exp > Date.now() ? state.plan : 'free'];
export const openGate = (f: GateFeature) => {
  if (f === 'pdf' || f === 'ai' || f === 'tailor') track('gate_' + f);
  set({ gate: f });
};
export const closeGate = () => set({ gate: null, restoreNote: '' });
export const clearToast = () => set({ toast: '' });

export function activate(token: string, plan: PlanId, exp: number, toast?: string, left?: Left | null, quota?: Left | null) {
  try { localStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
  const oid = token.split('.')[0] || '';
  set({
    token, plan, exp, oid, gate: null, restoreNote: '', restoreOid: '',
    left: left ?? null, quota: quota ?? null,
    toast: toast ?? `Ödeme onaylandı, paketiniz ${new Date(exp).toLocaleDateString('tr-TR')} tarihine kadar aktif. Sipariş kodunuz: ${oid} — bir yere not edin; başka cihazdan devam etmek için "Satın alımı geri yükle" ile kullanırsınız.`,
  });
}

/** Ödeme başladı: sipariş kodunu sakla. Ödeme sonrası sekme kapanır ya da yenilenirse uygulama yoklamayı sürdürür. */
export function savePendingOrder(oid: string) {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify({ oid, at: Date.now() })); } catch { /* depolama kapalı */ }
}
function readPending(): { oid: string; at: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null');
    if (v && typeof v.oid === 'string' && /^[A-Za-z0-9]{10,80}$/.test(v.oid) && Date.now() - Number(v.at) < PENDING_MAX_MS) return v;
    if (v) localStorage.removeItem(PENDING_KEY);
  } catch { /* bozuk kayıt */ }
  return null;
}
function clearPending(oid: string) {
  try { const v = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null'); if (!v || v.oid === oid) localStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
}

/** Sipariş kodu + e-posta ile erişimi geri yükler. Başarılıysa null, değilse hata metni döner. */
export async function restoreAccess(oid: string, email: string): Promise<string | null> {
  try {
    const r = await fetch('/.netlify/functions/restore-access', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oid, email, dev: deviceId() }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return d.error || 'Geri yükleme başarısız';
    const until = new Date(d.exp).toLocaleDateString('tr-TR');
    const note = d.evicted ? ` Paket aynı anda en fazla ${d.maxDevices || MAX_DEVICES} cihazda açık kalabildiği için en uzun süredir kullanılmayan cihazdaki erişim kapandı.` : '';
    activate(d.token, d.plan, d.exp, `Erişiminiz geri yüklendi (${until} tarihine kadar).${note}`, d.left, d.quota);
    return null;
  } catch { return 'Sunucuya ulaşılamadı, internetinizi kontrol edin'; }
}

const isMobileLike = () =>
  /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024);

/** Telefonda PDF istenince uygulama önizleme sekmesine geçer (App.tsx dinler) */
export const PREVIEW_EVENT = 'cvdoldur:show-preview';

/** PDF dosya adı (uzantısız), ör. Ahmet-Yilmaz-Yazilim-Muhendisi-CV */
let pdfName = 'CV';
export const getPdfName = () => pdfName;

/**
 * Metinli (ATS uyumlu) PDF: tarayıcının yazdır penceresi → "PDF olarak kaydet".
 * Tarayıcılar kaydedilecek dosyaya sayfa başlığını (document.title) ad olarak verir;
 * bu yüzden yazdırma süresince başlık CV dosya adına çevrilir.
 */
export function printPdf() {
  track('pdf_print');
  closeGate();
  const prev = document.title;
  document.title = pdfName;
  const restore = () => { document.title = prev; window.removeEventListener('afterprint', restore); };
  window.addEventListener('afterprint', restore);
  const go = () => setTimeout(() => { window.print(); setTimeout(restore, 1500); }, 150);
  // v9.3: şablon yazı tipleri (Lora, Montserrat…) yüklenmeden yazdırılırsa PDF'e yedek yazı girer
  const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
  if (fonts?.ready) void Promise.race([fonts.ready, new Promise((r) => setTimeout(r, 2500))]).then(go);
  else go();
}

/** PDF butonları bunu çağırır: premium ise yazdır, değilse ödeme penceresini aç. */
export function requestPdf(d?: CVData, opts: { skipPlaceholderCheck?: boolean } = {}) {
  if (d) {
    pdfName = cvFileBase(d);
    const ph = opts.skipPlaceholderCheck ? [] : findPlaceholders(d);
    if (ph.length && !window.confirm(`CV'nizde doldurulmamış [X] yer tutucusu var:\n\n• ${ph.join('\n• ')}\n\n[X] yerine kendi gerçek rakamınızı yazmanız önerilir. Yine de devam edilsin mi?`)) return;
  }
  try { window.dispatchEvent(new Event(PREVIEW_EVENT)); } catch { /* önemsiz */ }
  if (!isPremiumNow() && !isFreeTemplate(d?.template)) { openGate('pdf'); return; }
  if (!isPremiumNow()) track('pdf_free_ats');
  if (isMobileLike()) openGate('pdfmenu');   // telefonda yazdır penceresi karışık: seçenek sun
  else printPdf();
}

/**
 * Kayıtlı anahtarı sunucuda doğrula. Sunucu açıkça "geçersiz" derse anahtar silinir; geçici sunucu/ağ hatasında
 * anahtar SİLİNMEZ ve birkaç kez yeniden denenir (premium yine de doğrulanmadan açılmaz).
 */
async function verify(token: string, attempt = 0): Promise<boolean> {
  let r: Response;
  try {
    r = await fetch('/.netlify/functions/premium-status', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, dev: deviceId() }),
    });
  } catch {
    if (attempt < 3) setTimeout(() => void verify(token, attempt + 1), 4000 * (attempt + 1));
    return false;
  }
  const d = await r.json().catch(() => ({}));
  if (r.ok && d.valid) {
    set({ token, plan: d.plan, exp: d.exp, oid: token.split('.')[0] || '', left: d.left ?? null, quota: d.quota ?? null });
    return true;
  }
  if (r.ok && d.valid === false) {
    if (d.reason === 'device') { set({ oid: token.split('.')[0] || '' }); deviceLost(); return false; }
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
    return false;
  }
  if (attempt < 3) setTimeout(() => void verify(token, attempt + 1), 4000 * (attempt + 1));
  return false;
}

/**
 * Ödeme sonrası sunucuyu yokla (ödeme bildirimi birkaç saniye gecikebilir). İlk 2 dakika 3 sn'de bir,
 * sonra seyrekleşir (sunucu çağrı kotası boşa harcanmasın).
 */
const activePolls = new Set<string>();
export async function pollOrder(oid: string, maxSeconds = 600): Promise<boolean> {
  if (activePolls.has(oid)) return false;   // aynı sipariş zaten yoklanıyor
  activePolls.add(oid);
  try { return await pollLoop(oid, maxSeconds); } finally { activePolls.delete(oid); }
}
async function pollLoop(oid: string, maxSeconds: number): Promise<boolean> {
  const start = Date.now();
  const end = start + maxSeconds * 1000;
  while (Date.now() < end) {
    try {
      const r = await fetch(`/.netlify/functions/premium-status?oid=${encodeURIComponent(oid)}&dev=${encodeURIComponent(deviceId())}`);
      const d = await r.json();
      if (d.status === 'paid' && d.token) { clearPending(oid); activate(d.token, d.plan, d.exp, undefined, d.left, d.quota); return true; }
      if (d.status === 'paid' && d.claim === 'restore') {
        // Sipariş başka bir tarayıcıda açılmış: bu cihaz ancak kod + e-posta ile eklenebilir
        clearPending(oid);
        set({ gate: 'restore', restoreOid: oid, restoreNote: 'Bu sipariş başka bir tarayıcıda açılmış. Bu cihazda kullanmak için ödemede kullandığınız e-postayı girin.' });
        return false;
      }
      // "failed": yoklama durur ama kayıt kalır (PayTR aynı siparişte sonradan başarı bildirebilir; açılışta tek kontrol yakalar)
      if (d.status === 'failed') return false;
      if (['amount_mismatch', 'expired', 'test_rejected'].includes(d.status)) { clearPending(oid); return false; }
    } catch { /* tekrar dene */ }
    const el = Date.now() - start;
    await new Promise((res) => setTimeout(res, el < 120e3 ? 3000 : el < 600e3 ? 10000 : 30000));
  }
  return false;
}

const OID_RE = /^[A-Za-z0-9]{10,80}$/;

/** Uygulama açılışında bir kez çağrılır. */
export function initPremium() {
  const params = new URLSearchParams(window.location.search);
  const oid = params.get('oid');
  const top = window.self === window.top;
  if (!top) {
    // PayTR ödeme sonucunda kendi çerçevesinde bu siteyi açar: sonucu ana pencereye bildir (yoklama hemen başlasın)
    if (params.get('odeme') === 'ok' && oid && OID_RE.test(oid)) {
      try { window.parent.postMessage({ cvdOdeme: 'ok', oid }, window.location.origin); } catch { /* önemsiz */ }
    }
  } else {
    window.addEventListener('message', (e) => {
      const d = e.data as { cvdOdeme?: string; oid?: string } | null;
      if (e.origin !== window.location.origin || !d || d.cvdOdeme !== 'ok' || typeof d.oid !== 'string' || !OID_RE.test(d.oid)) return;
      savePendingOrder(d.oid);
      void pollOrder(d.oid, 300);
    });
    const pending = readPending();
    if (params.get('odeme') === 'ok' && oid && OID_RE.test(oid)) {
      savePendingOrder(oid);
      void pollOrder(oid, 300);
    } else if (pending) {
      // Ödeme sırasında sekme kapandı/yenilendi: kaldığı yerden yokla. İlk 45 dk sık, sonra her açılışta tek kontrol.
      const age = Date.now() - pending.at;
      void pollOrder(pending.oid, age < PENDING_ACTIVE_MS ? Math.max(60, Math.round((PENDING_ACTIVE_MS - age) / 1000)) : 1);
    }
    // Geri yükleme bağlantısı ve başarısız ödeme bildirimi, bekleyen ödemeden bağımsız çalışır
    if (params.get('restore') === '1') openGate('restore');
    else if (params.get('odeme') === 'fail') set({ toast: 'Ödeme tamamlanmadı. Tekrar deneyebilirsiniz.' });
  }
  // Sipariş kodu adres çubuğunda ve tarayıcı geçmişinde kalmasın
  if ((params.has('oid') || params.has('odeme') || params.has('restore')) && window.self === window.top) {
    params.delete('oid'); params.delete('odeme'); params.delete('restore');
    const q = params.toString();
    try { window.history.replaceState(null, '', window.location.pathname + (q ? `?${q}` : '') + window.location.hash); } catch { /* önemsiz */ }
  }
  let saved = '';
  try { saved = localStorage.getItem(TOKEN_KEY) || ''; } catch { /* ignore */ }
  if (saved) void verify(saved);
}
