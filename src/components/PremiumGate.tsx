import { useEffect, useState } from 'react';
import { X, Check, CreditCard, Shield, RefreshCw, Smartphone, FileText, KeyRound, Clock } from 'lucide-react';
import { PLAN_PRICES, closeGate, pollOrder, savePendingOrder, usePremiumState, clearToast, openGate, restoreAccess, printPdf, USE_FREE_TEMPLATE_EVENT, getPdfName, kindLabel, isPremiumNow, type PlanId } from '../utils/premium';
import { PLAN_IDS, PLANS, FREE, MAX_DEVICES, cardItems } from '../utils/plans';
import { downloadImagePdf } from '../utils/pdfExport';
import { TEMPLATE_COUNT } from '../utils/templates';
import { track } from '../utils/track';

const MSG = {
  pdf: { title: 'Bu şablon paketle indirilir', desc: `ATS Sade şablonu her zaman ücretsiz ve filigransız. Diğer ${TEMPLATE_COUNT - 1} şablon için tek seferlik paket; abonelik yok.` },
  ai: { title: 'Bugünkü ücretsiz AI hakkınız doldu', desc: `Ücretsiz: günde ${FREE.yazim} AI yazım ve ${FREE.iceAktarma} CV içe aktarma; yarın yenilenir. Bir paketle hemen devam edebilirsiniz.` },
  quota: { title: 'Paketinizdeki hak bitti', desc: 'Daha fazla hakkı olan bir paketle devam edebilirsiniz.' },
  tailor: { title: 'İlana özel CV uyarlama', desc: 'İlanı yapıştırın; özet, başarı maddeleri, ön yazı ve mülakat soruları o ilana göre hazırlansın.' },
  profiles: { title: 'Her ilana ayrı CV kaydedin', desc: 'Ücretsizde 1 CV kaydedebilirsiniz. Paketlerle daha fazlasını saklayın.' },
  restore: { title: 'Satın alımı geri yükle', desc: 'Sipariş kodunuz ve ödemede kullandığınız e-posta ile erişiminizi geri getirin.' },
  pdfmenu: { title: 'PDF nasıl indirilsin?', desc: 'Telefon için iki seçenek' },
} as const;

const FEATURES: Record<PlanId, string[]> = Object.fromEntries(PLAN_IDS.map((k) => [k, [
  ...cardItems(k),
  `${PLANS[k].gun} gün geçerli; haklar her gün sıfırlanmaz`,
  'Tek seferlik; abonelik ve otomatik yenileme yok',
]])) as Record<PlanId, string[]>;

/** Ödeme ayarları tamam mı? Sunucuya bir kez sorulur (v9.2). Bilinmiyorsa (ağ hatası) engellenmez. */
let payStatus: Promise<boolean | null> | null = null;
function paymentsEnabled(): Promise<boolean | null> {
  if (!payStatus) {
    payStatus = fetch('/.netlify/functions/paytr-token', { method: 'GET' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d && typeof d.enabled === 'boolean' ? d.enabled : null))
      .catch(() => null);
  }
  return payStatus;
}
const SALE_GATES = new Set(['pdf', 'ai', 'tailor', 'profiles', 'quota']);

export default function PremiumGate() {
  const { gate, toast, quotaKind, left, plan: curPlan, exp: curExp, restoreOid, restoreNote } = usePremiumState();
  const [plan, setPlan] = useState<PlanId>('pro');
  const [waiver, setWaiver] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [frame, setFrame] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [agree, setAgree] = useState(false);
  const [payOid, setPayOid] = useState('');
  const [rOid, setROid] = useState('');
  // Her yeni satış penceresi temiz açılır: eski ödeme çerçevesi görünmez, onay kutuları her satın almada yeniden işaretlenir
  useEffect(() => {
    if (!gate || !SALE_GATES.has(gate)) return;
    setFrame(''); setWaiting(false); setPayOid(''); setAgree(false); setWaiver(false); setErr(''); setBusy(false);
  }, [gate]);
  useEffect(() => { if (gate === 'restore' && restoreOid) setROid(restoreOid); }, [gate, restoreOid]);
  useEffect(() => {
    // Hak bitti penceresi: bir üst paketi öner
    if (gate === 'quota') setPlan(curPlan === 'week' ? 'pro' : 'proplus');
  }, [gate, curPlan]);
  const [rMail, setRMail] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [payReady, setPayReady] = useState<boolean | null>(null);

  useEffect(() => {
    if (!gate || !SALE_GATES.has(gate)) return;
    let alive = true;
    void paymentsEnabled().then((v) => {
      if (!alive) return;
      setPayReady(v);
      if (v === false) track('pay_unavailable');
    });
    return () => { alive = false; };
  }, [gate]);

  if (toast && !gate) {
    return (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] max-w-[92vw] bg-slate-900 text-white text-sm px-4 py-3 rounded-xl shadow-xl flex items-start gap-3 no-print">
        <Check size={16} className="text-teal-400 mt-0.5 shrink-0" /> <span className="break-words select-text">{toast}</span>
        <button onClick={clearToast} aria-label="Kapat"><X size={14} /></button>
      </div>
    );
  }
  if (!gate) return null;
  const msg = gate === 'quota' && quotaKind
    ? { title: `Paketinizdeki ${kindLabel(quotaKind)} hakkı bitti`, desc: 'Daha fazla hakkı olan bir paketle hemen devam edebilirsiniz.' }
    : MSG[gate];

  async function pay() {
    if (!/^\S+@\S+\.\S+$/.test(email)) { setErr('Geçerli bir e-posta girin'); return; }
    if (!agree || !waiver) { setErr('Devam etmek için iki onay kutusunu da işaretleyin'); return; }
    setBusy(true); setErr('');
    try {
      track('checkout');
      const r = await fetch('/.netlify/functions/paytr-token', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan, email, name: email.split('@')[0], consent: agree, waiver }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 503) { setPayReady(false); track('pay_unavailable'); setBusy(false); return; }
      if (!r.ok) throw new Error(d.error || 'Ödeme başlatılamadı');
      savePendingOrder(d.oid);
      setPayOid(d.oid); setFrame(d.iframeUrl); setWaiting(true);
      pollOrder(d.oid).then((ok) => { if (!ok) { setWaiting(false); } });
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  async function doRestore() {
    setErr('');
    if (!rOid.trim() || !/^\S+@\S+\.\S+$/.test(rMail)) { setErr('Sipariş kodu ve geçerli bir e-posta girin'); return; }
    setBusy(true);
    const e = await restoreAccess(rOid.trim(), rMail.trim());
    if (e) setErr(e);
    setBusy(false);
  }

  async function doImagePdf() {
    setPdfBusy(true); setErr('');
    try {
      track('pdf_image');
      closeGate();
      await new Promise((res) => setTimeout(res, 150));
      await downloadImagePdf(`${getPdfName()}.pdf`);
    } catch (e) { setErr((e as Error).message || 'PDF oluşturulamadı'); openGate('pdfmenu'); }
    setPdfBusy(false);
  }

  const wide = !!frame;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3 no-print">
      <div role="dialog" aria-modal="true" aria-labelledby="gate-title" className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-xl' : 'max-w-md'} max-h-[95vh] overflow-y-auto`}>
        <div className="bg-gradient-to-r from-slate-900 to-teal-900 p-5 text-white relative">
          <button onClick={closeGate} className="absolute top-4 right-4 opacity-70 hover:opacity-100" aria-label="Kapat"><X size={18} /></button>
          <h2 id="gate-title" className="text-lg font-bold pr-6">{msg.title}</h2>
          <p className="text-sm opacity-80 mt-1">{msg.desc}</p>
        </div>

        {gate === 'restore' ? (
          <div className="p-5">
            {restoreNote && <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 mb-3 leading-relaxed">{restoreNote}</p>}
            <label className="text-xs font-semibold text-slate-600 block mb-1">Sipariş kodu</label>
            <input value={rOid} onChange={(e) => setROid(e.target.value)} placeholder="CV17…"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm mb-3 font-mono focus:outline-none focus:border-teal-500" />
            <label className="text-xs font-semibold text-slate-600 block mb-1">Ödemede kullandığınız e-posta</label>
            <input type="email" value={rMail} onChange={(e) => setRMail(e.target.value)} placeholder="ornek@email.com"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:border-teal-500" />
            {err && <p className="text-red-600 text-xs mb-3">{err}</p>}
            <button onClick={doRestore} disabled={busy}
              className="w-full py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400">
              {busy ? <RefreshCw size={15} className="animate-spin" /> : <KeyRound size={15} />} Erişimi geri yükle
            </button>
            <p className="text-[11px] text-slate-500 mt-3">Sipariş kodu, ödeme sonrası ekranda ve e-postada gösterilen koddur (CV… ile başlar). Süre, satın alma anından itibaren işler; geri yükleme süreyi uzatmaz. Paketiniz aynı anda en fazla {MAX_DEVICES} cihazda açık kalır; yeni cihazda geri yüklediğinizde en uzun süredir kullanılmayan cihaz kapanır.</p>
            <button onClick={closeGate} className="w-full text-xs text-slate-400 hover:text-slate-600 mt-2 py-1">Kapat</button>
          </div>
        ) : gate === 'pdfmenu' ? (
          <div className="p-5 space-y-3">
            <button onClick={doImagePdf} disabled={pdfBusy}
              className="w-full text-left border-2 border-teal-500 bg-teal-50 rounded-xl p-4 hover:bg-teal-100 disabled:opacity-60">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm"><Smartphone size={16} className="text-teal-700" /> Hızlı PDF (tek dokunuş)</div>
              <p className="text-xs text-slate-600 mt-1">Doğrudan telefona iner. Sayfa görüntü olarak kaydedilir; metin seçilemez. E-posta ile göndermek için uygundur.</p>
            </button>
            <button onClick={printPdf}
              className="w-full text-left border-2 border-slate-200 rounded-xl p-4 hover:bg-slate-50">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm"><FileText size={16} className="text-slate-700" /> Metinli PDF (ATS için önerilir)</div>
              <p className="text-xs text-slate-600 mt-1">Yazdır penceresi açılır → “PDF olarak kaydet” seçin. Metin seçilebilir olduğundan iş başvuru sistemleri okuyabilir.</p>
            </button>
            {err && <p className="text-red-600 text-xs">{err}</p>}
            <button onClick={closeGate} className="w-full text-xs text-slate-400 hover:text-slate-600 py-1">Vazgeç</button>
          </div>
        ) : frame ? (
          <div>
            {payOid && (
              <p className="text-[11px] text-slate-600 bg-slate-50 border-b border-slate-100 px-3 py-2">
                Sipariş kodunuz: <strong className="font-mono select-all">{payOid}</strong> — not alın; başka cihazda erişim için gerekir.
              </p>
            )}
            <iframe src={frame} title="PayTR güvenli ödeme" style={{ width: '100%', height: 560, border: 'none' }} />
            <p className="text-center text-xs text-slate-500 p-3 flex items-center justify-center gap-1">
              <Shield size={12} /> PayTR güvencesiyle · Ödeme bitince bu pencere otomatik kapanır
              {waiting && <RefreshCw size={12} className="animate-spin ml-1" />}
            </p>
          </div>
        ) : (
          <div className="p-5">
            {gate === 'pdf' && (
              <button onClick={() => { track('gate_free_ats'); closeGate(); window.dispatchEvent(new Event(USE_FREE_TEMPLATE_EVENT)); }}
                className="w-full text-left border-2 border-emerald-500 bg-emerald-50 rounded-xl p-3 mb-4 hover:bg-emerald-100">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm"><FileText size={15} className="text-emerald-700" /> ATS Sade ile ücretsiz indir</div>
                <p className="text-[11px] text-slate-600 mt-1">Şablon ATS Sade'ye geçer, PDF filigransız iner. Bilgileriniz aynen korunur; istediğiniz an şablonu geri değiştirebilirsiniz.</p>
              </button>
            )}
            {gate === 'quota' && left && (
              <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 mb-3">
                Kalan hakkınız: {left.tailor} ilan uyarlaması · {left.write} AI yazım · {left.import} CV içe aktarma.
              </p>
            )}
            {isPremiumNow() && (
              <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 mb-3 leading-relaxed">
                Aktif paketiniz var ({PLAN_PRICES[curPlan as PlanId]?.label}, {new Date(curExp).toLocaleDateString('tr-TR')} tarihine kadar). Yeni paket alırsanız bu cihazda yeni paketin hakları ve süresi geçerli olur; iki paketin hakları birleşmez.
              </p>
            )}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {PLAN_IDS.map((k) => (
                <button key={k} onClick={() => setPlan(k)}
                  className={`relative border-2 rounded-xl p-2.5 text-left transition ${plan === k ? 'border-teal-500 bg-teal-50' : 'border-slate-200'}`}>
                  {k === 'pro' && <span className="absolute -top-2 left-2 bg-teal-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">POPÜLER</span>}
                  <div className="font-bold text-slate-900 text-base">{PLAN_PRICES[k].price}</div>
                  <div className="text-[9px] text-slate-400 -mt-0.5">KDV dâhil</div>
                  <div className="text-[11px] font-semibold text-teal-700 leading-tight">{PLAN_PRICES[k].label}</div>
                  <div className="text-[10px] text-slate-500 mt-1 leading-tight">{PLAN_PRICES[k].desc}</div>
                </button>
              ))}
            </div>
            <ul className="bg-slate-50 rounded-xl p-3 mb-4 space-y-1.5">
              {FEATURES[plan].map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs text-slate-700"><Check size={12} className="text-teal-600 shrink-0 mt-0.5" />{f}</li>
              ))}
            </ul>
            {payReady === false ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 mb-2" role="status">
                <div className="flex items-center gap-2 font-semibold text-amber-900 text-sm"><Clock size={15} /> Paket satışı çok yakında açılıyor</div>
                <p className="text-xs text-amber-900/80 mt-1 leading-relaxed">
                  Ödeme altyapımızın son ayarlarını yapıyoruz; paketler şu an satın alınamıyor.
                  {gate === 'pdf' ? ' Bu sırada yukarıdaki seçenekle ATS Sade şablonunda CV’nizi ücretsiz ve filigransız indirebilirsiniz.' : ' Ücretsiz özellikleri kullanmaya devam edebilirsiniz.'}
                </p>
                <button onClick={closeGate} className="mt-3 w-full rounded-lg bg-white border border-amber-200 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100">Tamam</button>
              </div>
            ) : (<>
            <label className="text-xs font-semibold text-slate-600 block mb-1">E-posta (makbuz ve erişim kodu için)</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ornek@email.com"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:border-teal-500" />
            <label className="flex items-start gap-2 text-[11px] text-slate-600 mb-2 leading-snug cursor-pointer">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />
              <span>
                <a href="/mesafeli-satis-sozlesmesi" target="_blank" rel="noopener" className="underline">Ön Bilgilendirme ve Mesafeli Satış Sözleşmesi</a>,{' '}
                <a href="/kullanim-sartlari" target="_blank" rel="noopener" className="underline">Kullanım Şartları</a> ve{' '}
                <a href="/iptal-ve-iade" target="_blank" rel="noopener" className="underline">İptal ve İade Koşulları</a>'nı okudum, kabul ediyorum.
              </span>
            </label>
            <label className="flex items-start gap-2 text-[11px] text-slate-600 mb-3 leading-snug cursor-pointer">
              <input type="checkbox" checked={waiver} onChange={(e) => setWaiver(e.target.checked)} className="mt-0.5" />
              <span>Satın aldığım paketin elektronik ortamda anında ifa edilen bir hizmet olduğunu, ifasına onayımla hemen başlanacağını ve bu nedenle Mesafeli Sözleşmeler Yönetmeliği m.15/1-(ğ) uyarınca cayma hakkımın bulunmadığını kabul ediyorum.</span>
            </label>
            {err && <p className="text-red-600 text-xs mb-3">{err}</p>}
            <button onClick={pay} disabled={busy || !agree || !waiver}
              className="w-full py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400">
              {busy ? <><RefreshCw size={15} className="animate-spin" /> Hazırlanıyor…</> : <><CreditCard size={15} /> {PLAN_PRICES[plan].price} ile güvenle öde</>}
            </button>
            <p className="text-center text-[11px] text-slate-500 mt-3">Fiyatlar KDV dâhildir. Süre ödeme onaylandığı anda başlar; haklar paket süresi boyunca geçerlidir. Ödeme PayTR güvenli ödeme ekranında alınır; kart bilgisi bizde saklanmaz. Abonelik ve otomatik yenileme yok.</p>
            <div className="flex items-center justify-between mt-2">
              <button onClick={closeGate} className="text-xs text-slate-400 hover:text-slate-600 py-1">Şimdi değil</button>
              <button onClick={() => { setErr(''); openGate('restore'); }} className="text-xs text-teal-700 hover:underline py-1">Daha önce satın aldım</button>
            </div>
            </>)}
          </div>
        )}
      </div>
    </div>
  );
}
