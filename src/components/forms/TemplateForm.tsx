import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { CVData, SectionVisibility, SectionKey, defaultSectionOrder } from '../../types/cv';
import { ChevronUp, ChevronDown, Check } from 'lucide-react';
import TemplateView from '../templates/TemplateView';
import { TEMPLATES, TEMPLATE_FILTERS, TEMPLATE_COUNT, templateMeta, type TemplateMeta, type TemplateTag } from '../../utils/templates';
import { HERO_SAMPLE } from '../../utils/heroSample';
import { SAMPLE_AVATAR } from '../../utils/sampleAvatar';

interface Props {
  data: CVData;
  setData: React.Dispatch<React.SetStateAction<CVData>>;
}

const colors = [
  { id: '#0f766e', name: 'Turkuaz' },
  { id: '#0e7490', name: 'Petrol' },
  { id: '#1e40af', name: 'Mavi' },
  { id: '#1e3a8a', name: 'Lacivert' },
  { id: '#7c3aed', name: 'Mor' },
  { id: '#5b21b6', name: 'Koyu mor' },
  { id: '#be123c', name: 'Kırmızı' },
  { id: '#7f1d1d', name: 'Bordo' },
  { id: '#b45309', name: 'Kehribar' },
  { id: '#9a3412', name: 'Kiremit' },
  { id: '#059669', name: 'Yeşil' },
  { id: '#14532d', name: 'Orman' },
  { id: '#334155', name: 'Antrasit' },
  { id: '#0f172a', name: 'Siyah' },
];

/* ---------- Şablon galerisi: her şablon kullanıcının kendi bilgileriyle küçük resim olarak çizilir ---------- */
const A4_W = 794;
const Thumb = memo(function Thumb({ data, scale, height }: { data: CVData; scale: number; height: number }) {
  return (
    <div className="relative overflow-hidden bg-white" style={{ height }}>
      <div style={{ width: A4_W, transform: `scale(${scale})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
        <TemplateView data={data} />
      </div>
    </div>
  );
});

function TemplateGallery({ data, setData }: { data: CVData; setData: Props['setData'] }) {
  const [filter, setFilter] = useState<'all' | TemplateTag>('all');
  const gridRef = useRef<HTMLDivElement>(null);
  const [colW, setColW] = useState(200);
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const calc = () => setColW(Math.max(120, Math.floor((el.clientWidth - 12) / 2)));
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = colW / A4_W;
  const thumbH = Math.round(colW * 1.22);

  // Kullanıcının bilgileri varsa küçük resimler onunla, yoksa örnek CV ile çizilir
  const own = !!data.personal.fullName.trim();
  const base = useMemo<CVData>(
    () => (own
      ? { ...data, sections: { ...data.sections, coverLetter: false } }
      : { ...HERO_SAMPLE, personal: { ...HERO_SAMPLE.personal, photo: SAMPLE_AVATAR }, language: data.language }),
    // Küçük resimler yalnızca içerik değişince yeniden çizilir
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [own, data.personal, data.experiences, data.educations, data.skills, data.languages, data.certificates, data.projects, data.references, data.referencesOnRequest, data.sections, data.sectionOrder, data.language, data.density],
  );
  const list = filter === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.tags.includes(filter));
  const pick = (t: TemplateMeta) => setData((p) => ({ ...p, template: t.id, color: t.color || p.color }));
  const current = templateMeta(data.template);

  return (
    <section>
      <div className="flex items-baseline justify-between gap-3 mb-1">
        <h3 className="font-semibold text-slate-800">Şablon seçin</h3>
        <span className="text-xs text-slate-500">{TEMPLATE_COUNT} şablon</span>
      </div>
      <p className="text-xs text-slate-500 mb-3">
        {own ? 'Küçük resimler sizin bilgilerinizle çizildi.' : 'Bilgilerinizi girdikçe küçük resimler sizin CV’nizi gösterir.'} ATS Sade ücretsiz ve filigransızdır.
      </p>
      <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label="Şablon filtresi">
        {TEMPLATE_FILTERS.map((f) => {
          const n = f.id === 'all' ? TEMPLATE_COUNT : TEMPLATES.filter((t) => t.tags.includes(f.id as TemplateTag)).length;
          return (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${filter === f.id ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
              {f.label} <span className={filter === f.id ? 'text-teal-100' : 'text-slate-400'}>{n}</span>
            </button>
          );
        })}
      </div>
      <div ref={gridRef} className="grid grid-cols-2 gap-3">
        {list.map((t) => {
          const on = data.template === t.id;
          return (
            <div key={t.id} className={`rounded-xl border-2 overflow-hidden bg-white transition ${on ? 'border-teal-600 ring-2 ring-teal-200' : 'border-slate-200 hover:border-slate-300'}`}
              style={{ contentVisibility: 'auto', containIntrinsicSize: `auto ${thumbH + 64}px` }}>
              <div className="relative cursor-pointer" onClick={() => pick(t)} aria-hidden="true">
                <Thumb data={{ ...base, template: t.id, color: t.color || (own ? data.color : '#0f766e') }} scale={scale} height={thumbH} />
                {t.free && <span className="absolute bottom-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">Ücretsiz</span>}
                {on && <span className="absolute top-2 right-2 w-6 h-6 bg-teal-600 text-white rounded-full flex items-center justify-center shadow"><Check size={14} strokeWidth={3} /></span>}
              </div>
              <button type="button" aria-pressed={on} onClick={() => pick(t)} className="w-full text-left px-2.5 py-2 border-t border-slate-100 hover:bg-slate-50">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-900 text-sm">{t.name}</span>
                  <span className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded ${t.ats === 'yuksek' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>ATS {t.ats === 'yuksek' ? 'yüksek' : 'orta'}</span>
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">{t.desc}</span>
              </button>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-slate-500 mt-3">
        Seçili: <b className="text-slate-700">{current.name}</b>. {current.ats === 'yuksek'
          ? 'Tek sütunlu; Kariyer.net, LinkedIn ve büyük şirketlerin ATS sistemleri sorunsuz okur.'
          : 'Tasarımlı düzen; elden, e-postayla veya küçük firmalara başvuruda öne çıkar. Büyük şirket ilanlarında “ATS uyumlu” filtresindeki şablonları tercih edin.'}
      </p>
    </section>
  );
}

const sectionLabels: { key: SectionKey; label: string }[] = [
  { key: 'summary', label: 'Profesyonel Özet' },
  { key: 'experience', label: 'İş Deneyimi' },
  { key: 'education', label: 'Eğitim' },
  { key: 'skills', label: 'Yetenekler' },
  { key: 'languages', label: 'Diller' },
  { key: 'certificates', label: 'Sertifikalar' },
  { key: 'projects', label: 'Projeler' },
  { key: 'references', label: 'Referanslar' },
  { key: 'coverLetter', label: 'Ön Yazı' },
];

const densityOptions = [
  { id: 'comfortable' as const, label: 'Rahat', desc: 'Geniş boşluk' },
  { id: 'compact' as const, label: 'Kompakt', desc: 'Dengeli' },
  { id: 'tight' as const, label: 'Sıkı', desc: 'Tek sayfa' },
];

export default function TemplateForm({ data, setData }: Props) {
  const order = data.sectionOrder?.length ? data.sectionOrder : defaultSectionOrder;

  const toggleSection = (key: keyof SectionVisibility) => {
    setData((p) => ({
      ...p,
      sections: { ...p.sections, [key]: !p.sections[key] },
    }));
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const next = [...order];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setData((p) => ({ ...p, sectionOrder: next }));
  };

  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-semibold text-slate-800 mb-1">CV dili</h3>
        <p className="text-xs text-slate-500 mb-3">Başlıklar ve sabit ifadeler seçilen dilde yazılır. İçeriği o dilde yazmayı unutmayın; AI da bu dilde yazar.</p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="CV dili">
          {([['tr', 'Türkçe'], ['en', 'English']] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={data.language === id}
              onClick={() => setData((p) => ({ ...p, language: id }))}
              className={`p-3 rounded-xl border-2 text-sm font-medium transition ${
                data.language === id ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 hover:border-slate-300 text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <TemplateGallery data={data} setData={setData} />

      <section>
        <h3 className="font-semibold text-slate-800 mb-1">Ana renk</h3>
        <p className="text-xs text-slate-500 mb-3">Her şablon kendi rengiyle gelir; buradan istediğiniz gibi değiştirin.</p>
        <div className="flex flex-wrap gap-2.5">
          {colors.map((c) => (
            <button
              key={c.id}
              onClick={() => setData((p) => ({ ...p, color: c.id }))}
              className={`w-9 h-9 rounded-full border-2 transition ${
                data.color === c.id ? 'border-slate-900 scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: c.id }}
              title={c.name}
              aria-label={`Renk: ${c.name}`}
              aria-pressed={data.color === c.id}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-slate-800 mb-1">Yoğunluk</h3>
        <p className="text-xs text-slate-500 mb-3">Tek sayfaya sığdırmak için sıkı modu deneyin</p>
        <div className="grid grid-cols-3 gap-2">
          {densityOptions.map((d) => (
            <button
              key={d.id}
              onClick={() => setData((p) => ({ ...p, density: d.id }))}
              className={`p-3 rounded-xl border-2 text-center transition ${
                data.density === d.id ? 'border-teal-600 bg-teal-50' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-sm font-medium text-slate-900">{d.label}</div>
              <div className="text-[10px] text-slate-500">{d.desc}</div>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-slate-800 mb-1">Bölüm sırası</h3>
        <p className="text-xs text-slate-500 mb-3">Yukarı / aşağı ile sırayı değiştirin. İki sütunlu şablonlarda yetenek ve diller yan sütunda kalır.</p>
        <div className="space-y-1.5">
          {order.filter((k) => k !== 'coverLetter').map((key, index) => {
            const label = sectionLabels.find((s) => s.key === key)?.label || key;
            return (
              <div
                key={key}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <span className="flex-1 text-sm text-slate-700">{label}</span>
                <button
                  type="button"
                  onClick={() => moveSection(index, -1)}
                  disabled={index === 0}
                  aria-label={`${label} yukarı`}
                  className="p-1 rounded hover:bg-slate-100 disabled:opacity-30"
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(index, 1)}
                  aria-label={`${label} aşağı`}
                  disabled={index === order.filter((k) => k !== 'coverLetter').length - 1}
                  className="p-1 rounded hover:bg-slate-100 disabled:opacity-30"
                >
                  <ChevronDown size={16} />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-slate-800 mb-1">Bölüm görünürlüğü</h3>
        <p className="text-xs text-slate-500 mb-3">Gizlenen bölümler önizleme ve PDF'de çıkmaz</p>
        <div className="space-y-2">
          {sectionLabels.map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-slate-150 hover:bg-slate-50 cursor-pointer transition"
            >
              <span className="text-sm text-slate-700">{label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={data.sections[key]}
                onClick={() => toggleSection(key)}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  data.sections[key] ? 'bg-teal-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    data.sections[key] ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </label>
          ))}
        </div>
      </section>

      <div className="bg-teal-50 rounded-xl p-4 text-sm text-teal-800">
        <p className="font-medium mb-1">ATS İpucu</p>
        <p>
          Büyük şirketler ve kurumsal ilanlar için “ATS uyumlu” filtresindeki tek sütunlu şablonlar (ATS Sade, Modern,
          Kurumsal, Yönetici…) en güvenli seçeneklerdir. İki sütunlu ve renkli bantlı şablonlar elden, e-postayla veya
          küçük firmalara verilen başvurularda öne çıkar.
        </p>
      </div>
    </div>
  );
}
