/**
 * Ana sayfa vitrini: gerçek şablonlarla çizilmiş örnek CV destesi.
 * - Fareyle üzerine gelince deste yelpaze gibi açılır, öndeki CV düzelir; imleci 3B eğimle ve ışık yansımasıyla izler.
 * - Birkaç saniyede bir sıradaki şablon öne gelir (fare üstündeyken, sekme arkadayken ve "hareketi azalt" açıkken durur).
 * - Kalite skoru ve ilan uyumu örnek CV üzerinde gerçekten hesaplanır.
 * Ana sayfanın ilk yüklemesini ağırlaştırmamak için Landing.tsx bu bileşeni tembel (lazy) yükler.
 */
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { HERO_SAMPLE, HERO_JOB_AD, HERO_TEMPLATES } from '../utils/heroSample';
import { calculateQuality } from '../utils/quality';
import { atsCompare, cvToPlainText } from '../utils/atsMatch';
import { track } from '../utils/track';
import TemplateView from './templates/TemplateView';

const A4_W = 794;
const A4_H = 1123;
const ROTATE_MS = 4800;

/** CV kağıdı yalnız şablon/renk değişince yeniden çizilir (döndürme ve sayaç onu tekrar çizdirmez) */
const HeroPaper = memo(function HeroPaper({ id, color }: { id: string; color: string }) {
  return <TemplateView data={{ ...HERO_SAMPLE, template: id, color }} />;
});

/** Skor halkası: sayaç kendi durumunu tutar, her karede yalnız bu küçük SVG güncellenir */
function ScoreRing({ quality, active, reduced }: { quality: number; active: boolean; reduced: boolean }) {
  const [score, setScore] = useState(0);
  useEffect(() => {
    if (!active || score === quality) return;
    if (reduced) { setScore(quality); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1300);
      setScore(Math.round(quality * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, quality, reduced]);
  const R = 22;
  const C = 2 * Math.PI * R;
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" className="shrink-0">
      <circle cx="27" cy="27" r={R} fill="none" stroke="#e2e8f0" strokeWidth="5" />
      <circle cx="27" cy="27" r={R} fill="none" stroke="#059669" strokeWidth="5" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - score / 100)} transform="rotate(-90 27 27)" />
      <text x="27" y="32" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0f172a">{score}</text>
    </svg>
  );
}


/** Destedeki sıraya göre kartın duruşu. pos 0 = en önde. */
function pose(pos: number, fanned: boolean, compact: boolean): { t: string; z: number; dim: number } {
  const k = compact ? 0.55 : 1;
  const rest = [
    { x: 0, y: 0, z: 40, r: -3, s: 1 },
    { x: 26, y: -14, z: 0, r: 4, s: 0.97 },
    { x: 48, y: -26, z: -40, r: 9, s: 0.94 },
    { x: 66, y: -36, z: -80, r: 13, s: 0.91 },
  ];
  const fan = [
    { x: -8, y: -10, z: 70, r: 0, s: 1.02 },
    { x: 62, y: -4, z: 0, r: 7, s: 0.96 },
    { x: 112, y: 6, z: -40, r: 12, s: 0.92 },
    { x: 152, y: 18, z: -80, r: 17, s: 0.88 },
  ];
  const p = (fanned ? fan : rest)[Math.min(pos, 3)];
  return {
    t: `translate3d(${p.x * k}px, ${p.y * k}px, ${p.z}px) rotate(${p.r}deg) scale(${p.s})`,
    z: 10 - pos,
    dim: pos === 0 ? 1 : 1 - pos * 0.07,
  };
}

export default function HeroShowcase({ onPick }: { onPick?: (templateId: string) => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState<number[]>(() => HERO_TEMPLATES.map((_, i) => i));
  const [leaving, setLeaving] = useState<number | null>(null);
  const [hover, setHover] = useState(false);
  const [inView, setInView] = useState(true);
  const [cardW, setCardW] = useState(340);
  const reduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  // Kartlardaki sayılar uydurma değil: örnek CV ve örnek ilan üzerinde hesaplanır
  const quality = useMemo(() => calculateQuality(HERO_SAMPLE).score, []);
  const match = useMemo(() => atsCompare(cvToPlainText(HERO_SAMPLE), HERO_JOB_AD), []);

  const compact = cardW < 300;
  const front = order[0];
  const frontTpl = HERO_TEMPLATES[front];

  /* Kart genişliği sütuna göre (telefonda daha küçük) */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const calc = () => setCardW(Math.round(Math.min(340, Math.max(220, el.clientWidth * 0.74))));
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Ekranda değilken döndürme ve sayaç çalışmasın */
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Öndeki kart sola kayıp destenin arkasına geçer */
  const advance = () => {
    const f = order[0];
    setLeaving(f);
    window.setTimeout(() => {
      setOrder((o) => [...o.slice(1), o[0]]);
      setLeaving(null);
    }, reduced ? 0 : 360);
  };

  useEffect(() => {
    if (reduced || hover || !inView) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') advance();
    }, ROTATE_MS);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, hover, inView, order]);

  const start = (id: string) => { track('hero_start'); onPick?.(id); };

  const bringFront = (idx: number) => {
    if (idx === order[0]) return;
    setOrder((o) => [idx, ...o.filter((x) => x !== idx)]);
    track('hero_template');
  };

  /* 3B eğim + ışık yansıması: yeniden çizim yok, CSS değişkenleri doğrudan güncellenir */
  const onMove = (e: RPointerEvent) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const el = stageRef.current;
    const deck = deckRef.current;
    if (!el || !deck) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    deck.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(2)}deg`);
    deck.style.setProperty('--rx', `${(-(y - 0.5) * 10).toFixed(2)}deg`);
    deck.style.setProperty('--gx', `${Math.round(x * 100)}%`);
    deck.style.setProperty('--gy', `${Math.round(y * 100)}%`);
  };
  const onLeave = () => {
    setHover(false);
    const deck = deckRef.current;
    if (!deck) return;
    deck.style.setProperty('--ry', '0deg');
    deck.style.setProperty('--rx', '0deg');
  };

  const scale = cardW / A4_W;
  const cardH = Math.round(A4_H * scale);
  const missing = match.missing.slice(0, 2);

  return (
    <div className="hero-showcase select-none" aria-label="Örnek CV şablonları">
      <div
        ref={stageRef}
        className="hero-stage"
        style={{ height: cardH + (compact ? 40 : 70) }}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !compact) setHover(true); }}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <div ref={deckRef} className={`hero-deck ${hover ? 'is-hover' : ''}`} style={{ width: cardW, height: cardH }}>
          {HERO_TEMPLATES.map((tpl, idx) => {
            const pos = order.indexOf(idx);
            const isLeaving = leaving === idx;
            const p = pose(pos, hover, compact);
            const style: CSSProperties = isLeaving
              ? { transform: `translate3d(${compact ? -45 : -62}%, 12px, 80px) rotate(-14deg) scale(.97)`, zIndex: 20, filter: 'none' }
              : { transform: p.t, zIndex: p.z, filter: p.dim < 1 ? `brightness(${p.dim})` : 'none' };
            return (
              <div
                key={tpl.id}
                className={`hero-card ${pos === 0 ? 'is-front' : ''}`}
                style={{ ...style, width: cardW, height: cardH }}
                onClick={() => (pos === 0 ? start(tpl.id) : bringFront(idx))}
                aria-hidden="true"
                data-template={tpl.id}
              >
                <div className="hero-card-paper" style={{ width: A4_W, height: A4_H, transform: `scale(${scale})` }}>
                  <HeroPaper id={tpl.id} color={tpl.color} />
                </div>
                {pos === 0 && <div className="hero-glare" />}
                {pos === 0 && (
                  <span className={`hero-badge ${tpl.free ? 'is-free' : ''}`}>
                    {tpl.free ? 'Ücretsiz, filigransız PDF' : 'Paketle filigransız'}
                  </span>
                )}
              </div>
            );
          })}

          {/* Örnek CV üzerinde hesaplanan sonuçlar */}
          <div className="hero-chip hero-chip-score" aria-hidden="true">
            <ScoreRing quality={quality} active={inView} reduced={!!reduced} />
            <span className="leading-tight">
              <span className="block text-[11px] text-slate-500">CV kalite skoru</span>
              <span className="block text-[13px] font-semibold text-slate-900">{quality >= 90 ? 'Çok güçlü' : quality >= 75 ? 'Güçlü' : 'Gelişiyor'}</span>
            </span>
          </div>
          <div className="hero-chip hero-chip-match" aria-hidden="true">
            <span className="block text-[11px] text-slate-500">Örnek ilana uyum</span>
            <span className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-teal-700 leading-none">%{match.coverage}</span>
              <span className="h-1.5 w-20 rounded-full bg-slate-200 overflow-hidden">
                <span className="block h-full bg-teal-600 rounded-full transition-[width] duration-1000" style={{ width: inView ? `${match.coverage}%` : 0 }} />
              </span>
            </span>
            {missing.length > 0 && (
              <span className="block text-[11px] text-slate-500 mt-1">Eksik: {missing.join(', ')}</span>
            )}
          </div>
        </div>
      </div>

      {/* Şablon seçici: klavyeyle de kullanılabilir */}
      <div className="hero-switch" role="group" aria-label="Şablon seç">
        {HERO_TEMPLATES.map((tpl, idx) => (
          <button
            key={tpl.id}
            type="button"
            aria-pressed={front === idx}
            onClick={() => bringFront(idx)}
            className={front === idx ? 'is-on' : ''}
          >
            {tpl.label}
            {tpl.free && <span className="hero-switch-free">ücretsiz</span>}
          </button>
        ))}
      </div>
      <div className="hero-under">
        <button type="button" onClick={() => start(frontTpl.id)} className="hero-start">
          {frontTpl.label} şablonuyla başla
        </button>
        <span className="hero-note">Kurgusal örnek CV. Skor ve uyum bu örnek üzerinde hesaplandı.</span>
      </div>
    </div>
  );
}
