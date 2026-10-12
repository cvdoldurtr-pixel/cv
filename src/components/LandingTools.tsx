/**
 * Ana sayfa: kayıt olmadan kullanılan üç ücretsiz araç. Hepsi tarayıcıda çalışır, AI kullanmaz,
 * yazılan metin hiçbir yere gönderilmez (yalnızca "araç kullanıldı" olay adı sayılır).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScanSearch, Sparkles, AtSign, Check, X, AlertTriangle, ArrowRight } from 'lucide-react';
import { analyzeJobAd, XRAY_SAMPLE } from '../utils/jobAdXray';
import { coachBullet, COACH_EXAMPLES } from '../utils/bulletCoach';
import { checkEmail } from '../utils/emailCheck';
import { track } from '../utils/track';

type Tab = 'ilan' | 'madde' | 'eposta';
const TABS: { id: Tab; label: string; icon: typeof ScanSearch; desc: string }[] = [
  { id: 'ilan', label: 'İlan Röntgeni', icon: ScanSearch, desc: 'İlanı yapıştırın; ehliyet, askerlik, deneyim yılı, program ve anahtar kelimeleri ayıklayalım.' },
  { id: 'madde', label: 'Madde Güçlendirici', icon: Sparkles, desc: 'Bir başarı maddenizi yazın; neyin eksik olduğunu ve nasıl güçleneceğini görün.' },
  { id: 'eposta', label: 'E-posta Kontrolü', icon: AtSign, desc: 'CV’deki e-posta adresiniz işverene nasıl görünüyor?' },
];

function useOnce(event: string) {
  const done = useRef(false);
  const fire = useRef(() => { if (!done.current) { done.current = true; track(event); } });
  return fire.current;
}

export default function LandingTools({ onUseJobAd }: { onUseJobAd: (text: string) => void }) {
  const [tab, setTab] = useState<Tab>('ilan');

  return (
    <div className="tools-shell">
      <div role="tablist" aria-label="Ücretsiz araçlar" className="tools-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={tab === t.id ? 'is-on' : ''}
          >
            <t.icon size={17} aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>
      {/* Paneller açık kalır (yalnızca gizlenir): sekme değişince yazılanlar kaybolmasın */}
      {TABS.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={tab !== t.id} className="tools-panel">
          <p className="text-sm text-slate-600 mb-4">{t.desc}</p>
          {t.id === 'ilan' && <JobXray onUseJobAd={onUseJobAd} />}
          {t.id === 'madde' && <BulletCoach />}
          {t.id === 'eposta' && <EmailCheck />}
        </div>
      ))}
    </div>
  );
}

/* ---------------- İlan Röntgeni ---------------- */
function JobXray({ onUseJobAd }: { onUseJobAd: (text: string) => void }) {
  const [text, setText] = useState('');
  const used = useOnce('tool_ilan');
  const res = useMemo(() => (text.trim().length >= 60 ? analyzeJobAd(text) : null), [text]);
  useEffect(() => { if (res) used(); }, [res, used]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <label htmlFor="xray-text" className="block text-sm font-semibold text-slate-800 mb-1.5">İlan metni</label>
        <textarea
          id="xray-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          placeholder="Kariyer.net, LinkedIn, İŞKUR veya şirket sitesindeki ilanı buraya yapıştırın"
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 resize-y"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
          <button type="button" onClick={() => setText(XRAY_SAMPLE)} className="text-sm font-semibold text-teal-700 hover:underline">
            Örnek ilanla dene
          </button>
          <span className="text-xs text-slate-500">Metin tarayıcınızda okunur, gönderilmez.</span>
        </div>
      </div>

      <div aria-live="polite">
        {!res ? (
          <div className="tools-empty">
            <ScanSearch size={28} className="text-teal-600" aria-hidden="true" />
            <p className="font-semibold text-slate-800">Sonuçlar burada görünecek</p>
            <p className="text-sm text-slate-500">En az birkaç cümlelik bir ilan yapıştırın.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {res.groups.length === 0 && (
              <p className="text-sm text-slate-600">Belirgin bir şart bulunamadı. Aşağıdaki anahtar kelimelere bakın.</p>
            )}
            {res.groups.map((g) => (
              <div key={g.key} className="xray-row">
                <span className="xray-key">{g.title}</span>
                <span className="flex flex-wrap gap-1.5">
                  {g.items.map((i) => <span key={i} className="xray-chip">{i}</span>)}
                </span>
              </div>
            ))}
            {res.keywords.length > 0 && (
              <div className="xray-row">
                <span className="xray-key">CV’de geçmesi gereken kelimeler</span>
                <span className="flex flex-wrap gap-1.5">
                  {res.keywords.map((k) => <span key={k} className="xray-chip is-kw">{k}</span>)}
                </span>
              </div>
            )}
            {res.tips.length > 0 && (
              <ul className="text-sm text-slate-700 space-y-1.5 pt-1">
                {res.tips.map((t) => (
                  <li key={t} className="flex gap-2"><Check size={15} className="text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />{t}</li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => { track('tool_ilan_cv'); onUseJobAd(text); }}
              className="mt-2 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Bu ilana göre CV’mi hazırla <ArrowRight size={16} aria-hidden="true" />
            </button>
            <p className="text-xs text-slate-500">İlan, editördeki “İlan” adımına aktarılır; CV’nizle uyum yüzdesi orada hesaplanır.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Madde Güçlendirici ---------------- */
const LEVEL_UI = {
  strong: { label: 'Güçlü', bar: '#059669' },
  ok: { label: 'İyi, geliştirilebilir', bar: '#d97706' },
  weak: { label: 'Zayıf', bar: '#dc2626' },
  placeholder: { label: '[X] doldurulmamış', bar: '#d97706' },
} as const;

function BulletCoach() {
  const [text, setText] = useState('');
  const [ex, setEx] = useState(0);
  const used = useOnce('tool_madde');
  const res = useMemo(() => (text.trim().length >= 3 ? coachBullet(text) : null), [text]);
  useEffect(() => { if (res) used(); }, [res, used]);
  const sample = COACH_EXAMPLES[ex % COACH_EXAMPLES.length];

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <label htmlFor="coach-text" className="block text-sm font-semibold text-slate-800 mb-1.5">Başarı maddeniz</label>
        <input
          id="coach-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ör. Müşteri şikâyetleriyle ilgilendim"
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <button type="button" onClick={() => { setText(sample.weak); setEx((n) => n + 1); }} className="mt-2 text-sm font-semibold text-teal-700 hover:underline">
          Zayıf bir örnekle dene
        </button>
        <div className="coach-formula">
          <span className="text-xs text-slate-500">İyi bir madde</span>
          <p className="text-sm text-slate-800"><b>Ne yaptınız</b> + <b>nasıl</b> + <b>sonuç (rakamla)</b></p>
          <p className="text-sm text-slate-500 mt-2 line-through decoration-red-400/70">{sample.weak}</p>
          <p className="text-sm text-emerald-800 font-medium">{sample.strong}</p>
        </div>
      </div>

      <div aria-live="polite">
        {!res ? (
          <div className="tools-empty">
            <Sparkles size={28} className="text-teal-600" aria-hidden="true" />
            <p className="font-semibold text-slate-800">Yazdıkça puanlanır</p>
            <p className="text-sm text-slate-500">Editördeki renkli noktayla aynı ölçüt kullanılır.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="font-semibold text-slate-900">{LEVEL_UI[res.level].label}</span>
                <span className="text-sm text-slate-500">{res.score}/100</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden mt-1.5">
                <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${res.score}%`, background: LEVEL_UI[res.level].bar }} />
              </div>
            </div>
            <ul className="space-y-1.5">
              {res.checks.map((c) => (
                <li key={c.text} className="flex gap-2 text-sm">
                  {c.ok
                    ? <Check size={16} className="text-emerald-600 shrink-0 mt-0.5" aria-label="Tamam" />
                    : <X size={16} className="text-red-500 shrink-0 mt-0.5" aria-label="Eksik" />}
                  <span className={c.ok ? 'text-slate-600' : 'text-slate-900 font-medium'}>{c.text}</span>
                </li>
              ))}
            </ul>
            <div>
              <span className="text-xs text-slate-500">Bu konuya uygun güçlü fiiller</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {res.verbs.map((v) => <span key={v} className="xray-chip">{v}</span>)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- E-posta Kontrolü ---------------- */
const VERDICT = {
  iyi: { label: 'Profesyonel görünüyor', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  idare: { label: 'İdare eder, daha iyisi olabilir', cls: 'bg-amber-50 text-amber-900 border-amber-200' },
  degistir: { label: 'CV için değiştirmenizi öneririz', cls: 'bg-red-50 text-red-800 border-red-200' },
  gecersiz: { label: 'Adres eksik veya hatalı', cls: 'bg-slate-50 text-slate-700 border-slate-200' },
} as const;

function EmailCheck() {
  const [mail, setMail] = useState('');
  const used = useOnce('tool_eposta');
  const res = useMemo(() => (mail.includes('@') ? checkEmail(mail) : null), [mail]);
  useEffect(() => { if (res) used(); }, [res, used]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <label htmlFor="mail-text" className="block text-sm font-semibold text-slate-800 mb-1.5">E-posta adresiniz</label>
        <input
          id="mail-text"
          type="email"
          inputMode="email"
          autoComplete="off"
          value={mail}
          onChange={(e) => setMail(e.target.value)}
          placeholder="ad.soyad@gmail.com"
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <p className="text-xs text-slate-500 mt-2">Adresiniz hiçbir yere gönderilmez ve kaydedilmez.</p>
      </div>
      <div aria-live="polite">
        {!res ? (
          <div className="tools-empty">
            <AtSign size={28} className="text-teal-600" aria-hidden="true" />
            <p className="font-semibold text-slate-800">İlk izlenim adresle başlar</p>
            <p className="text-sm text-slate-500">Takma ad, takım yılı veya doğum yılı içeren adresler işverende soru işareti bırakır.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className={`rounded-xl border px-4 py-3 font-semibold ${VERDICT[res.verdict].cls}`}>{VERDICT[res.verdict].label}</div>
            {res.flags.length > 0 && (
              <ul className="space-y-1.5">
                {res.flags.map((f) => (
                  <li key={f.text} className="flex gap-2 text-sm text-slate-800">
                    <AlertTriangle size={15} className={`${f.level === 'bad' ? 'text-red-500' : 'text-amber-500'} shrink-0 mt-0.5`} aria-hidden="true" />
                    {f.text}
                  </li>
                ))}
              </ul>
            )}
            {res.suggestion && <p className="text-sm text-slate-600">{res.suggestion}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
