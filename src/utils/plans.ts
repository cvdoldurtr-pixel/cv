/**
 * Paket bilgisi — TEK KAYNAK: /paketler.json. Fiyat, süre ve hakları burada yazmayın;
 * paketler.json'u değiştirip `python3 build.py` çalıştırın (sunucu, sözleşme ve SEO sayfaları da güncellenir).
 */
import data from '../../paketler.json';
import { TEMPLATE_COUNT } from './templates';

export type PlanId = 'week' | 'pro' | 'proplus';
export const PLAN_IDS: PlanId[] = ['week', 'pro', 'proplus'];
export type Kind = 'tailor' | 'write' | 'import';
export interface Left { tailor: number; write: number; import: number }

interface Plan { ad: string; fiyat: number; gun: number; uyarlama: number; yazim: number; iceAktarma: number; profil: number; kime: string; ticari: boolean }
export const PLANS = data.paketler as Record<PlanId, Plan>;
export const FREE = data.ucretsiz as { yazim: number; iceAktarma: number; uyumAnalizi: number; profil: number };
export const MAX_DEVICES: number = data.ayniAndaCihaz;
/** Okunamayan/süre aşan AI yanıtında paket başına iade sınırı (sözleşme 2.1 ile aynı kaynak) */
export const FAIR_REFUNDS: number = data.okunamayanYanitIadesi;

export const price = (k: PlanId) => `₺${PLANS[k].fiyat}`;
export const planLabel = (k: PlanId) => `${PLANS[k].ad} · ${PLANS[k].gun} gün`;
export const planQuota = (k: PlanId): Left => ({ tailor: PLANS[k].uyarlama, write: PLANS[k].yazim, import: PLANS[k].iceAktarma });

export const KIND_LABEL: Record<Kind, string> = { tailor: 'ilan uyarlaması', write: 'AI yazım', import: 'CV içe aktarma' };

/** Fiyat kartındaki maddeler (SEO sayfalarıyla aynı sıra: plans.py > card_items) */
export function cardItems(k: PlanId): string[] {
  const p = PLANS[k];
  const items = [
    `${p.uyarlama} ilana özel CV uyarlaması`,
    `${p.yazim} AI yazım (özet, madde, ön yazı)`,
    `${p.iceAktarma} CV içe aktarma`,
    `${TEMPLATE_COUNT} şablonda filigransız PDF`,
    `${p.profil} CV profili`,
  ];
  if (p.ticari) items.unshift('Başkaları için CV hazırlama izni');
  return items;
}

export const freeItems = () => [
  'ATS Sade şablonuyla filigransız PDF (sınırsız)',
  `Diğer ${TEMPLATE_COUNT - 1} şablonda canlı önizleme`,
  `Günde ${FREE.uyumAnalizi} AI ilan uyum analizi`,
  `Günde ${FREE.yazim} AI yazım, ${FREE.iceAktarma} CV içe aktarma`,
  'CV kalite skoru, başvuru takibi, 1 CV profili',
];
