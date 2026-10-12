/**
 * ConfigTemplate stil tanımları (v9.3). Her şablon bir düzen ailesi + yazı + başlık + madde + yetenek stili.
 * Yeni şablon eklemek: buraya bir tanım, utils/templates.ts'e bir katalog satırı.
 */
export type FontKey = 'inter' | 'lora' | 'montserrat' | 'source' | 'arial' | 'georgia';

export const FONT_STACK: Record<FontKey, string> = {
  inter: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
  lora: 'Lora, Georgia, "Times New Roman", serif',
  montserrat: 'Montserrat, Inter, system-ui, sans-serif',
  source: '"Source Sans 3", "Segoe UI", Arial, sans-serif',
  arial: 'Arial, Helvetica, sans-serif',
  georgia: 'Georgia, "Times New Roman", serif',
};

/** Yalnızca bu yazı aileleri Google Fonts'tan istenir (Türkçe karakterleri destekler) */
export const WEB_FONTS: FontKey[] = ['lora', 'montserrat', 'source'];

export type Layout = 'single' | 'labels' | 'band' | 'sidebar' | 'timeline' | 'gutter' | 'portrait' | 'tr';
export type HeadingStyle = 'bar' | 'rule' | 'center-rule' | 'short' | 'caps' | 'tint' | 'side' | 'double';

export interface TemplateSpec {
  layout: Layout;
  body: FontKey;
  head: FontKey;
  /** Ad için ayrı yazı (verilmezse head) */
  name?: FontKey;
  align?: 'left' | 'center';
  heading: HeadingStyle;
  bullet: 'dot' | 'dash' | 'square' | 'disc' | 'arrow';
  skills: 'text' | 'tags' | 'bars' | 'dots' | 'cols';
  photo?: 'circle' | 'rounded' | 'portrait';
  side?: 'left' | 'right';
  sideTone?: 'solid' | 'dark' | 'tint';
  band?: 'solid' | 'dark';
  dates?: 'right' | 'pill';
  /** Sayfanın en üstünde ince renk şeridi */
  topRule?: boolean;
  nameUpper?: boolean;
  /** Küçük yazı, sıkı aralık (uzun CV'ler) */
  compact?: boolean;
  /** Yazı boyu aynı, bölüm aralıkları biraz daha dar (başlığı yüksek düzenler tek sayfaya sığsın) */
  snug?: boolean;
}

export const SPECS: Record<string, TemplateSpec> = {
  kurumsal: { layout: 'single', body: 'inter', head: 'inter', heading: 'bar', bullet: 'dot', skills: 'tags', photo: 'rounded', topRule: true },
  yonetici: { layout: 'single', body: 'source', head: 'lora', align: 'center', heading: 'center-rule', bullet: 'dash', skills: 'cols', photo: 'circle' },
  akademik: { layout: 'single', body: 'lora', head: 'lora', heading: 'double', bullet: 'disc', skills: 'text', photo: 'rounded' },
  kompakt: { layout: 'single', body: 'inter', head: 'inter', heading: 'caps', bullet: 'dot', skills: 'text', photo: 'rounded', compact: true, topRule: true },
  zarif: { layout: 'single', body: 'source', head: 'montserrat', align: 'center', heading: 'short', bullet: 'dash', skills: 'tags', photo: 'circle', nameUpper: true, snug: true },
  net: { layout: 'labels', body: 'inter', head: 'inter', heading: 'side', bullet: 'dash', skills: 'cols', photo: 'rounded' },

  lacivert: { layout: 'band', band: 'solid', body: 'inter', head: 'inter', heading: 'rule', bullet: 'dot', skills: 'tags', photo: 'circle' },
  gece: { layout: 'band', band: 'dark', body: 'source', head: 'montserrat', heading: 'bar', bullet: 'square', skills: 'dots', photo: 'circle' },
  bordo: { layout: 'band', band: 'solid', body: 'source', head: 'lora', heading: 'double', bullet: 'dash', skills: 'cols', photo: 'circle' },
  okyanus: { layout: 'band', band: 'solid', body: 'source', head: 'montserrat', heading: 'tint', bullet: 'arrow', skills: 'tags', photo: 'circle', dates: 'pill' },

  antrasit: { layout: 'sidebar', side: 'left', sideTone: 'dark', body: 'inter', head: 'montserrat', heading: 'short', bullet: 'square', skills: 'bars', photo: 'circle' },
  orman: { layout: 'sidebar', side: 'left', sideTone: 'solid', body: 'source', head: 'lora', heading: 'rule', bullet: 'dash', skills: 'dots', photo: 'circle' },
  acik: { layout: 'sidebar', side: 'left', sideTone: 'tint', body: 'inter', head: 'inter', heading: 'bar', bullet: 'dot', skills: 'tags', photo: 'rounded' },
  mor: { layout: 'sidebar', side: 'left', sideTone: 'solid', body: 'inter', head: 'montserrat', heading: 'caps', bullet: 'arrow', skills: 'bars', photo: 'circle' },
  sagpanel: { layout: 'sidebar', side: 'right', sideTone: 'tint', body: 'inter', head: 'inter', heading: 'rule', bullet: 'dot', skills: 'tags', photo: 'rounded' },
  danisman: { layout: 'sidebar', side: 'right', sideTone: 'tint', body: 'source', head: 'lora', heading: 'short', bullet: 'dash', skills: 'bars', photo: 'circle' },

  zaman: { layout: 'timeline', body: 'inter', head: 'montserrat', heading: 'bar', bullet: 'dot', skills: 'tags', photo: 'circle', dates: 'pill' },
  rota: { layout: 'gutter', body: 'source', head: 'source', heading: 'rule', bullet: 'dash', skills: 'cols', photo: 'rounded' },
  portre: { layout: 'portrait', body: 'source', head: 'lora', align: 'center', heading: 'center-rule', bullet: 'dot', skills: 'tags', photo: 'circle' },
  geleneksel: { layout: 'tr', body: 'arial', head: 'arial', heading: 'tint', bullet: 'disc', skills: 'cols', photo: 'portrait', snug: true },
};
