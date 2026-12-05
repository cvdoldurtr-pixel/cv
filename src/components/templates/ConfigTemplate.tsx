/**
 * Şablon motoru (v9.3): 20 şablon, templateSpecs.ts'teki stil tanımlarıyla bu tek bileşenden çizilir.
 * İçerik kuralları yerleşik şablonlarla aynıdır: gizlilik anahtarları (personalLine/personalPairs),
 * İngilizce başlıklar (labelsFor), bölüm sırası (bodyOrder), yoğunluk, sayfa bölünmesinde kopmama (avoid-break).
 * Metin her zaman gerçek metindir (resim yok); PDF'te ATS okuyabilir.
 */
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { CVData, SectionKey, Skill } from '../../types/cv';
import { densityClasses } from '../../utils/density';
import {
  labelsFor, tv, dateRange, personalLine, personalPairs, contactLine, bodyOrder, hasReferences, visibleRefs,
} from '../../utils/cvView';
import { FONT_STACK, WEB_FONTS, type TemplateSpec } from './templateSpecs';

/* ---------- Yazı tipleri: yalnızca gerekince, bir kez ---------- */
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Montserrat:wght@400;500;600;700&family=Source+Sans+3:wght@400;500;600;700&display=swap';
let fontsRequested = false;
export function ensureTemplateFonts() {
  if (fontsRequested || typeof document === 'undefined') return;
  fontsRequested = true;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = FONT_URL;
  document.head.appendChild(l);
}

/* ---------- Renk yardımcıları (baskıda saydamlık sorunu olmasın diye düz renk üretir) ---------- */
function rgbOf(c: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec((c || '').trim());
  const h = m ? m[1] : '0f766e';
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
/** w: 0 = renk, 1 = beyaz */
const tint = (c: string, w: number) => {
  const [r, g, b] = rgbOf(c);
  const f = (x: number) => Math.round(x + (255 - x) * w);
  return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
};
const safeColor = (c: string) => (/^#?[0-9a-f]{6}$/i.test((c || '').trim()) ? c : '#0f766e');

const BULLET: Record<TemplateSpec['bullet'], string> = { dot: '•', dash: '–', square: '▪', arrow: '›', disc: '•' };

export default function ConfigTemplate({ data, spec }: { data: CVData; spec: TemplateSpec }) {
  useEffect(() => {
    if ([spec.body, spec.head, spec.name].some((f) => f && WEB_FONTS.includes(f))) ensureTemplateFonts();
  }, [spec]);

  const { personal: p, experiences, educations, skills, languages, certificates, projects, sections } = data;
  const L = labelsFor(data);
  const color = safeColor(data.color);
  const density = data.density || 'comfortable';
  const dens = densityClasses(density);
  const compact = !!spec.compact;
  const T = compact ? (density === 'tight' ? 'text-[11px]' : 'text-[11.5px]') : dens.text;
  const snug = !!spec.snug;
  const GAP = compact ? (density === 'comfortable' ? 'mb-3.5' : 'mb-2.5') : snug && density === 'comfortable' ? 'mb-[14px]' : dens.gap;
  const PAD = compact
    ? density === 'comfortable' ? 'px-8 py-7' : 'px-6 py-5'
    : density === 'tight' ? 'px-6 py-5' : density === 'compact' || snug ? 'px-9 py-7' : 'px-10 py-8';
  const bodyFont: CSSProperties = { fontFamily: FONT_STACK[spec.body] };
  const headFont: CSSProperties = { fontFamily: FONT_STACK[spec.head] };
  const nameFont: CSSProperties = { fontFamily: FONT_STACK[spec.name || spec.head] };
  const soft = tint(color, 0.9);
  const line = tint(color, 0.6);
  const name = p.fullName.trim() || L.namePlaceholder;
  const contact = contactLine(data);
  const extra = personalLine(data);
  const pairs = personalPairs(data);
  const range = (s: string, e: string, c?: boolean) => dateRange(data, s, e, c);
  const skillList = skills.filter((s) => s.name.trim());
  const langList = languages.filter((l) => l.name.trim());
  const titleSize = compact ? 'text-[12.5px]' : 'text-[13.5px]';
  const isSide = spec.layout === 'sidebar';
  const sideKeys: SectionKey[] = isSide ? ['skills', 'languages'] : [];

  /* ---------- Başlıklar ---------- */
  const H = ({ children }: { children: ReactNode }) => {
    const base = 'leading-tight';
    switch (spec.heading) {
      case 'bar':
        return (
          <h2 className={`${base} flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[0.08em] text-slate-900 mb-2`} style={headFont}>
            <span aria-hidden="true" className="inline-block w-[4px] h-[14px] rounded-[1px] shrink-0" style={{ background: color }} />
            {children}
          </h2>
        );
      case 'rule':
        return <h2 className={`${base} text-[12.5px] font-bold uppercase tracking-[0.08em] pb-1 mb-2 border-b`} style={{ ...headFont, color, borderColor: line }}>{children}</h2>;
      case 'double':
        return <h2 className={`${base} text-[14px] font-semibold pb-1 mb-2`} style={{ ...headFont, color, borderBottom: `3px double ${line}` }}>{children}</h2>;
      case 'center-rule':
        return (
          <h2 className={`${base} flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] mb-2`} style={{ ...headFont, color }}>
            <span aria-hidden="true" className="flex-1 h-px" style={{ background: line }} />
            <span className="shrink-0">{children}</span>
            <span aria-hidden="true" className="flex-1 h-px" style={{ background: line }} />
          </h2>
        );
      case 'short':
        return (
          <h2 className={`${base} text-[12.5px] font-semibold uppercase tracking-[0.16em] text-slate-800 mb-2`} style={headFont}>
            {children}
            <span aria-hidden="true" className="block w-9 h-[2px] mt-1" style={{ background: color }} />
          </h2>
        );
      case 'caps':
        return <h2 className={`${base} text-[11.5px] font-bold uppercase tracking-[0.12em] mb-1.5`} style={{ ...headFont, color }}>{children}</h2>;
      case 'tint':
        return <h2 className={`${base} text-[12.5px] font-bold uppercase tracking-[0.06em] px-2.5 py-[3px] mb-2 rounded-[3px]`} style={{ ...headFont, background: soft, color }}>{children}</h2>;
      case 'side':
      default:
        return <h2 className={`${base} text-[11.5px] font-bold uppercase tracking-[0.12em] pt-[3px]`} style={{ ...headFont, color }}>{children}</h2>;
    }
  };

  /* Bölüm kabı: "Net" düzeninde başlık solda, içerik sağda */
  const Section = ({ id, title, children, keep }: { id: string; title: string; children: ReactNode; keep?: boolean }) =>
    spec.layout === 'labels' ? (
      <section key={id} className={`grid grid-cols-[150px_1fr] gap-6 py-3 border-t border-slate-200 ${keep ? 'avoid-break' : ''}`}>
        <H>{title}</H>
        <div className="min-w-0">{children}</div>
      </section>
    ) : (
      <section key={id} className={`${GAP} ${keep ? 'avoid-break' : ''}`}>
        <H>{title}</H>
        {children}
      </section>
    );

  const Bullets = ({ items }: { items: string[] }) =>
    spec.bullet === 'disc' ? (
      <ul className={`${T} text-slate-700 list-disc ml-5 mt-1 space-y-0.5`}>{items.map((a, i) => <li key={i}>{a}</li>)}</ul>
    ) : (
      <ul className="mt-1 space-y-0.5">
        {items.map((a, i) => (
          <li key={i} className={`${T} text-slate-700 flex gap-2`}>
            <span aria-hidden="true" className="shrink-0" style={{ color }}>{BULLET[spec.bullet]}</span>
            <span className="min-w-0">{a}</span>
          </li>
        ))}
      </ul>
    );

  const DatePill = ({ text }: { text: string }) =>
    text ? <span className="inline-block shrink-0 whitespace-nowrap text-[10.5px] font-semibold px-2 py-[1px] rounded-full" style={{ background: soft, color }}>{text}</span> : null;

  /* ---------- Deneyim / eğitim maddesi ---------- */
  const rightDates = spec.dates !== 'pill' && spec.layout !== 'gutter';
  const ExpBody = ({ e }: { e: CVData['experiences'][number] }) => {
    const r = range(e.startDate, e.endDate, e.current);
    const items = e.achievements.filter((a) => a.trim());
    return (
      <>
        <div className="flex justify-between items-baseline gap-3">
          <h3 className={`${titleSize} font-semibold text-slate-900 leading-snug`}>{e.position || L.positionPlaceholder}</h3>
          {rightDates && r && <span className="text-[11.5px] text-slate-500 whitespace-nowrap">{r}</span>}
        </div>
        {spec.dates === 'pill' ? (
          (e.company || r) && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12.5px] font-medium min-w-0" style={{ color }}>{e.company}</p>
              <DatePill text={r} />
            </div>
          )
        ) : (
          e.company && <p className="text-[12.5px] font-medium" style={{ color }}>{e.company}</p>
        )}
        {e.description && <p className={`${T} text-slate-600 mt-1`}>{e.description}</p>}
        {items.length > 0 && <Bullets items={items} />}
      </>
    );
  };
  const EduBody = ({ e }: { e: CVData['educations'][number] }) => {
    const r = range(e.startDate, e.endDate);
    const sub = [tv(data, e.degree), e.department, e.gpa && `${L.gpa}: ${e.gpa}`].filter(Boolean).join(' · ');
    return (
      <>
        <div className="flex justify-between items-baseline gap-3">
          <h3 className={`${titleSize} font-semibold text-slate-900 leading-snug`}>{e.school}</h3>
          {rightDates && r && <span className="text-[11.5px] text-slate-500 whitespace-nowrap">{r}</span>}
        </div>
        {spec.dates === 'pill' ? (
          (sub || r) && (
            <div className="flex items-center justify-between gap-3">
              <p className={`${T} text-slate-600 min-w-0`}>{sub}</p>
              <DatePill text={r} />
            </div>
          )
        ) : (
          sub && <p className={`${T} text-slate-600`}>{sub}</p>
        )}
        {e.description && <p className={`${T} text-slate-600`}>{e.description}</p>}
      </>
    );
  };

  /* Zaman çizgisi: sol çizgi + nokta */
  const TimelineItem = ({ children }: { children: ReactNode }) => (
    <div className="relative pl-5 pb-3 avoid-break" style={{ borderLeft: `2px solid ${line}` }}>
      <span aria-hidden="true" className="absolute left-[-7px] top-[3px] w-3 h-3 rounded-full" style={{ background: color, boxShadow: '0 0 0 2px #fff' }} />
      {children}
    </div>
  );
  /* Rota: tarih solda ayrı sütunda */
  const GutterItem = ({ date, children }: { date: string; children: ReactNode }) => (
    <div className="grid grid-cols-[92px_1fr] gap-4 avoid-break">
      <div className="text-[11.5px] font-semibold text-right pt-[2px] leading-snug" style={{ color }}>{date}</div>
      <div className="relative pl-4 pb-3 min-w-0" style={{ borderLeft: `1.5px solid ${line}` }}>
        <span aria-hidden="true" className="absolute left-[-5px] top-[5px] w-2 h-2 rounded-full" style={{ background: color }} />
        {children}
      </div>
    </div>
  );

  const Experience = () =>
    spec.layout === 'timeline' ? (
      <div className="ml-1.5">{experiences.map((e) => <TimelineItem key={e.id}><ExpBody e={e} /></TimelineItem>)}</div>
    ) : spec.layout === 'gutter' ? (
      <div>{experiences.map((e) => <GutterItem key={e.id} date={range(e.startDate, e.endDate, e.current)}><ExpBody e={e} /></GutterItem>)}</div>
    ) : (
      <div className={compact ? 'space-y-2' : density === 'tight' ? 'space-y-2' : 'space-y-3'}>
        {experiences.map((e) => <div key={e.id} className="avoid-break"><ExpBody e={e} /></div>)}
      </div>
    );
  const Education = () =>
    spec.layout === 'timeline' ? (
      <div className="ml-1.5">{educations.map((e) => <TimelineItem key={e.id}><EduBody e={e} /></TimelineItem>)}</div>
    ) : spec.layout === 'gutter' ? (
      <div>{educations.map((e) => <GutterItem key={e.id} date={range(e.startDate, e.endDate)}><EduBody e={e} /></GutterItem>)}</div>
    ) : (
      <div className="space-y-2">{educations.map((e) => <div key={e.id} className="avoid-break"><EduBody e={e} /></div>)}</div>
    );

  /* ---------- Yetenekler ---------- */
  const Dots = ({ level, on, off }: { level: number; on: string; off: string }) => (
    <span aria-hidden="true" className="inline-flex gap-[3px] shrink-0">
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className="w-[7px] h-[7px] rounded-full" style={{ background: i <= level ? on : off }} />)}
    </span>
  );
  const Bar = ({ level, on, off }: { level: number; on: string; off: string }) => (
    <span aria-hidden="true" className="block h-[5px] rounded-full overflow-hidden mt-0.5" style={{ background: off }}>
      <span className="block h-full rounded-full" style={{ width: `${Math.max(1, Math.min(5, level)) * 20}%`, background: on }} />
    </span>
  );
  const SkillsMain = ({ list }: { list: Skill[] }) => {
    switch (spec.skills) {
      case 'tags':
        return (
          <div className="flex flex-wrap gap-1.5">
            {list.map((s) => <span key={s.id} className="px-2 py-[2px] rounded text-[11.5px] text-slate-800" style={{ background: soft }}>{s.name}</span>)}
          </div>
        );
      case 'bars':
        return (
          <div className="grid grid-cols-2 gap-x-8 gap-y-1.5">
            {list.map((s) => <div key={s.id} className={T}><span className="text-slate-800">{s.name}</span><Bar level={s.level} on={color} off={tint(color, 0.85)} /></div>)}
          </div>
        );
      case 'dots':
        return (
          <div className="grid grid-cols-2 gap-x-8 gap-y-1">
            {list.map((s) => <div key={s.id} className={`${T} flex items-center justify-between gap-3`}><span className="text-slate-800 min-w-0">{s.name}</span><Dots level={s.level} on={color} off={tint(color, 0.8)} /></div>)}
          </div>
        );
      case 'cols':
        return (
          <ul className={`${T} columns-3 gap-6 text-slate-700`}>
            {list.map((s) => <li key={s.id} className="break-inside-avoid flex gap-1.5"><span aria-hidden="true" style={{ color }}>{BULLET[spec.bullet === 'disc' ? 'dot' : spec.bullet]}</span><span>{s.name}</span></li>)}
          </ul>
        );
      case 'text':
      default:
        return <p className={`${T} text-slate-700`}>{list.map((s) => s.name).join(', ')}</p>;
    }
  };

  /* ---------- Ana gövde bölümleri ---------- */
  const renderSection = (key: SectionKey): ReactNode => {
    if (sideKeys.includes(key)) return null;
    switch (key) {
      case 'summary':
        if (!sections.summary || !p.summary.trim()) return null;
        return (
          <Section key={key} id={key} title={spec.layout === 'portrait' ? L.profile : L.summary} keep>
            <p className={`${T} text-slate-700 leading-relaxed whitespace-pre-line`}>{p.summary}</p>
          </Section>
        );
      case 'experience':
        if (!sections.experience || experiences.length === 0) return null;
        return <Section key={key} id={key} title={L.experience}><Experience /></Section>;
      case 'education':
        if (!sections.education || educations.length === 0) return null;
        return <Section key={key} id={key} title={L.education}><Education /></Section>;
      case 'skills':
        if (!sections.skills || skillList.length === 0) return null;
        return <Section key={key} id={key} title={L.skills} keep><SkillsMain list={skillList} /></Section>;
      case 'languages':
        if (!sections.languages || langList.length === 0) return null;
        return (
          <Section key={key} id={key} title={L.languages} keep>
            <div className={`${T} flex flex-wrap gap-x-6 gap-y-1`}>
              {langList.map((l) => <span key={l.id}><span className="font-medium text-slate-800">{l.name}</span><span className="text-slate-500"> — {tv(data, l.level)}</span></span>)}
            </div>
          </Section>
        );
      case 'certificates':
        if (!sections.certificates || certificates.length === 0) return null;
        return (
          <Section key={key} id={key} title={L.certificates} keep>
            <div className="space-y-1">
              {certificates.map((c) => (
                <div key={c.id} className={`flex justify-between gap-3 ${T}`}>
                  <span className="text-slate-800">{c.name}{c.issuer && <span className="text-slate-500"> — {c.issuer}</span>}</span>
                  {c.date && <span className="text-slate-500 whitespace-nowrap">{c.date}</span>}
                </div>
              ))}
            </div>
          </Section>
        );
      case 'projects':
        if (!sections.projects || projects.length === 0) return null;
        return (
          <Section key={key} id={key} title={L.projects}>
            <div className="space-y-2">
              {projects.map((pr) => (
                <div key={pr.id} className="avoid-break">
                  <h3 className={`font-semibold text-slate-900 ${T}`}>{pr.name}{pr.link && <span className="font-normal text-slate-500 break-all"> · {pr.link}</span>}</h3>
                  {pr.description && <p className={`${T} text-slate-600`}>{pr.description}</p>}
                  {pr.technologies && <p className="text-[11px] text-slate-500 mt-0.5">{pr.technologies}</p>}
                </div>
              ))}
            </div>
          </Section>
        );
      case 'references':
        if (!hasReferences(data)) return null;
        return (
          <Section key={key} id={key} title={L.references} keep>
            {visibleRefs(data).length > 0 ? (
              <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                {visibleRefs(data).map((r) => (
                  <div key={r.id} className={T}>
                    <p className="font-semibold text-slate-900">{r.name}</p>
                    {r.title && <p className="text-slate-600">{r.title}</p>}
                    {(r.phone || r.email) && <p className="text-[11px] text-slate-500 break-all">{[r.phone, r.email].filter(Boolean).join(' · ')}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className={`${T} text-slate-600`}>{L.onRequest}</p>
            )}
          </Section>
        );
      default:
        return null;
    }
  };
  const body = bodyOrder(data).map((k) => renderSection(k));

  /* ---------- Başlık parçaları ---------- */
  // Harf aralığı 0.08em ile sınırlı: daha genişi PDF metninde adı "E L İ F" diye harf harf böldürüyor (ATS adı okuyamaz)
  const nameClass = spec.nameUpper ? 'uppercase tracking-[0.08em] font-semibold' : 'font-bold tracking-tight';
  const Photo = ({ className = '', style }: { className?: string; style?: CSSProperties }) => {
    if (!p.photo) return null;
    const shape = spec.photo === 'circle' ? 'rounded-full' : spec.photo === 'portrait' ? 'rounded-[2px]' : 'rounded-lg';
    const size = spec.photo === 'portrait' ? 'w-[90px] h-[115px]' : 'w-[92px] h-[92px]';
    return <img src={p.photo} alt="" className={`${size} ${shape} object-cover shrink-0 ${className}`} style={style} />;
  };
  const ContactRow = ({ center, muted = 'text-slate-600' }: { center?: boolean; muted?: string }) =>
    contact.length > 0 ? (
      <div className={`flex flex-wrap gap-x-4 gap-y-0.5 mt-2 text-[12px] ${muted} ${center ? 'justify-center' : ''}`}>
        {contact.map((c) => <span key={c} className="break-all">{c}</span>)}
      </div>
    ) : null;
  const ExtraRow = ({ center, muted = 'text-slate-500' }: { center?: boolean; muted?: string }) =>
    extra.length > 0 ? (
      <div className={`flex flex-wrap gap-x-4 gap-y-0.5 mt-1 text-[11.5px] ${muted} ${center ? 'justify-center' : ''}`}>
        {extra.map((c) => <span key={c}>{c}</span>)}
      </div>
    ) : null;
  const headerRule =
    spec.heading === 'double' ? `3px double ${line}` : spec.heading === 'caps' ? `2px solid ${color}` : spec.heading === 'bar' ? '1px solid #e2e8f0' : undefined;
  const TopRule = () => (spec.topRule ? <div aria-hidden="true" style={{ height: 6, background: color }} /> : null);

  /* ================= Düzenler ================= */

  /* Renkli üst bant */
  if (spec.layout === 'band') {
    const dark = spec.band === 'dark';
    const bandPad = density === 'tight' ? 'px-6 py-5' : density === 'compact' ? 'px-8 py-6' : 'px-10 py-8';
    return (
      <div className="text-sm leading-normal text-slate-800" style={bodyFont}>
        <header className={`${bandPad} text-white`} style={{ background: dark ? '#0f172a' : color }}>
          <div className="flex items-center gap-6">
            <div className="flex-1 min-w-0">
              <h1 lang="tr" className={`text-[30px] leading-tight break-words ${nameClass}`} style={nameFont}>{name}</h1>
              {p.title && <p className="text-[15px] mt-1 font-medium" style={{ color: dark ? tint(color, 0.35) : 'rgba(255,255,255,.9)' }}>{p.title}</p>}
              <ContactRow muted="text-white/85" />
              <ExtraRow muted="text-white/70" />
            </div>
            <Photo style={{ boxShadow: '0 0 0 4px rgba(255,255,255,.3)' }} />
          </div>
        </header>
        {dark && <div aria-hidden="true" style={{ height: 4, background: color }} />}
        <div className={PAD}>{body}</div>
      </div>
    );
  }

  /* İki sütun (sol veya sağ panel) */
  if (isSide) {
    const tone = spec.sideTone || 'solid';
    const left = spec.side !== 'right';
    const bg = tone === 'dark' ? '#1f2937' : tone === 'tint' ? tint(color, 0.92) : color;
    const onDark = tone !== 'tint';
    const txt = onDark ? 'text-white' : 'text-slate-800';
    const sub = onDark ? 'text-white/80' : 'text-slate-600';
    const accentSide = tone === 'dark' ? tint(color, 0.35) : tone === 'tint' ? color : '#ffffff';
    const offSide = onDark ? 'rgba(255,255,255,.22)' : tint(color, 0.75);
    const sidePad = density === 'tight' ? 'px-4 py-5' : density === 'compact' ? 'px-5 py-6' : 'px-6 py-8';
    const SideH = ({ children }: { children: ReactNode }) => (
      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] mb-2" style={{ ...headFont, color: tone === 'solid' ? 'rgba(255,255,255,.88)' : accentSide }}>{children}</h3>
    );
    const sideSkills =
      spec.skills === 'bars' ? (
        <div className="space-y-1.5">{skillList.map((s) => <div key={s.id} className="text-[12px]"><span>{s.name}</span><Bar level={s.level} on={accentSide} off={offSide} /></div>)}</div>
      ) : spec.skills === 'dots' ? (
        <div className="space-y-1">{skillList.map((s) => <div key={s.id} className="text-[12px] flex items-center justify-between gap-2"><span className="min-w-0">{s.name}</span><Dots level={s.level} on={accentSide} off={offSide} /></div>)}</div>
      ) : spec.skills === 'tags' ? (
        <div className="flex flex-wrap gap-1.5">{skillList.map((s) => <span key={s.id} className="text-[11.5px] px-2 py-[2px] rounded" style={{ background: onDark ? 'rgba(255,255,255,.14)' : '#ffffff', border: onDark ? 'none' : `1px solid ${tint(color, 0.7)}` }}>{s.name}</span>)}</div>
      ) : (
        <ul className="space-y-0.5 text-[12px]">{skillList.map((s) => <li key={s.id}>{s.name}</li>)}</ul>
      );
    const side = (
      <aside className={`w-[33%] shrink-0 ${sidePad} ${txt}`} style={{ background: bg }}>
        {left && (
          <div className="text-center mb-6">
            <Photo className="mx-auto mb-4" style={{ boxShadow: onDark ? '0 0 0 4px rgba(255,255,255,.25)' : `0 0 0 3px #fff, 0 0 0 5px ${tint(color, 0.6)}` }} />
            <h1 lang="tr" className={`text-[22px] leading-tight break-words ${nameClass}`} style={nameFont}>{name}</h1>
            {p.title && <p className={`text-[13px] mt-1 ${sub}`}>{p.title}</p>}
          </div>
        )}
        {!left && p.photo && <Photo className="mx-auto mb-5 block" style={{ boxShadow: `0 0 0 3px #fff, 0 0 0 5px ${tint(color, 0.6)}` }} />}
        <div className="space-y-5">
          {contact.length > 0 && (
            <div className="avoid-break"><SideH>{L.contact}</SideH><div className={`space-y-1 text-[12px] ${onDark ? 'text-white/90' : 'text-slate-700'}`}>{contact.map((c) => <p key={c} className="break-all">{c}</p>)}</div></div>
          )}
          {pairs.length > 0 && (
            <div className="avoid-break">
              <SideH>{L.personalDetails}</SideH>
              <div className="space-y-1.5 text-[12px]">
                {pairs.map(([k, v]) => <p key={k}><span className={`block text-[10.5px] ${sub}`}>{k}</span><span>{v}</span></p>)}
              </div>
            </div>
          )}
          {sections.skills && skillList.length > 0 && <div className="avoid-break"><SideH>{L.skills}</SideH>{sideSkills}</div>}
          {sections.languages && langList.length > 0 && (
            <div className="avoid-break">
              <SideH>{L.languages}</SideH>
              <div className="space-y-1 text-[12px]">{langList.map((l) => <div key={l.id} className="flex justify-between gap-2"><span>{l.name}</span><span className={sub}>{tv(data, l.level)}</span></div>)}</div>
            </div>
          )}
        </div>
      </aside>
    );
    const mainCol = (
      <div className={`flex-1 min-w-0 ${PAD}`}>
        {!left && (
          <header className={`${GAP} pb-3`} style={{ borderBottom: `2px solid ${tint(color, 0.6)}` }}>
            <h1 lang="tr" className={`text-[28px] leading-tight break-words text-slate-900 ${nameClass}`} style={nameFont}>{name}</h1>
            {p.title && <p className="text-[14px] font-medium mt-0.5" style={{ color }}>{p.title}</p>}
          </header>
        )}
        {body}
      </div>
    );
    return (
      <div className="flex min-h-[297mm] text-sm leading-normal text-slate-800" style={bodyFont}>
        {left ? <>{side}{mainCol}</> : <>{mainCol}{side}</>}
      </div>
    );
  }

  /* Ortada fotoğraf */
  if (spec.layout === 'portrait') {
    return (
      <div className={`${PAD} text-sm leading-normal text-slate-800`} style={bodyFont}>
        <header className="text-center mb-6">
          <Photo className="mx-auto mb-3 block" style={{ width: 104, height: 104, boxShadow: `0 0 0 3px #fff, 0 0 0 5px ${tint(color, 0.55)}` }} />
          <h1 lang="tr" className={`text-[30px] leading-tight break-words text-slate-900 ${nameClass}`} style={nameFont}>{name}</h1>
          {p.title && <p className="text-[13px] uppercase tracking-[0.16em] mt-1.5 font-semibold" style={{ color }}>{p.title}</p>}
          <ContactRow center />
          <ExtraRow center />
        </header>
        {body}
      </div>
    );
  }

  /* Türkiye'de yaygın geleneksel düzen: kişisel bilgiler tablosu, fotoğraf sağda */
  if (spec.layout === 'tr') {
    return (
      <div className={`${PAD} text-sm leading-normal text-slate-800`} style={bodyFont}>
        <header className={`flex gap-6 items-start pb-4 ${GAP}`} style={{ borderBottom: `2px solid ${color}` }}>
          <div className="flex-1 min-w-0">
            <h1 lang="tr" className="text-[26px] font-bold uppercase tracking-[0.04em] leading-tight break-words text-slate-900" style={nameFont}>{name}</h1>
            {p.title && <p className="text-[14px] font-semibold mt-0.5" style={{ color }}>{p.title}</p>}
            <ContactRow muted="text-slate-700" />
          </div>
          <Photo className="border border-slate-300" />
        </header>
        {pairs.length > 0 && (
          <section className={`${GAP} avoid-break`}>
            <H>{L.personalDetails}</H>
            <div className={`grid grid-cols-2 gap-x-8 gap-y-0.5 ${T}`}>
              {pairs.map(([k, v]) => (
                <div key={k} className="flex gap-2 min-w-0">
                  <span className="w-[112px] shrink-0 text-slate-500">{k}</span>
                  <span className="text-slate-900 min-w-0">: {v}</span>
                </div>
              ))}
            </div>
          </section>
        )}
        {body}
      </div>
    );
  }

  /* Başlıklar solda (Net) */
  if (spec.layout === 'labels') {
    const head = (
      <div className="min-w-0">
        <h1 lang="tr" className={`text-[30px] leading-tight break-words text-slate-900 ${nameClass}`} style={nameFont}>{name}</h1>
        {p.title && <p className="text-[14px] font-medium mt-0.5" style={{ color }}>{p.title}</p>}
        <ContactRow />
        <ExtraRow />
      </div>
    );
    return (
      <div className={`${PAD} text-sm leading-normal text-slate-800`} style={bodyFont}>
        <header className="pb-5">
          {p.photo ? (
            <div className="grid grid-cols-[150px_1fr] gap-6 items-center"><Photo /> {head}</div>
          ) : (
            <div className="pl-[174px]">{head}</div>
          )}
        </header>
        {body}
      </div>
    );
  }

  /* Tek sütun (single, timeline, gutter) */
  const center = spec.align === 'center';
  return (
    <div className="text-sm leading-normal text-slate-800" style={bodyFont}>
      <TopRule />
      <div className={PAD}>
        {center ? (
          <header className={`text-center ${GAP} pb-4`} style={{ borderBottom: headerRule }}>
            <Photo className="mx-auto mb-2.5 block" style={{ width: 80, height: 80 }} />
            <h1 lang="tr" className={`text-[30px] leading-tight break-words text-slate-900 ${nameClass}`} style={nameFont}>{name}</h1>
            {p.title && <p className="text-[14px] font-medium mt-1" style={{ color }}>{p.title}</p>}
            <ContactRow center />
            <ExtraRow center />
          </header>
        ) : (
          <header className={`flex items-start gap-5 ${GAP} pb-4`} style={{ borderBottom: headerRule }}>
            <div className="flex-1 min-w-0">
              <h1 lang="tr" className={`${compact ? 'text-[23px]' : 'text-[28px]'} leading-tight break-words text-slate-900 ${nameClass}`} style={nameFont}>{name}</h1>
              {p.title && <p className={`${compact ? 'text-[13px]' : 'text-[14.5px]'} font-medium mt-0.5`} style={{ color }}>{p.title}</p>}
              <ContactRow />
              <ExtraRow />
            </div>
            <Photo />
          </header>
        )}
        {body}
      </div>
    </div>
  );
}
