/**
 * Şablon kataloğu (v9.3): tek kaynak. Ad, açıklama, filtre etiketleri, ATS uyumu, varsayılan renk
 * ve ücretsiz olup olmadığı burada. React içermez; ana sayfa, ödeme ve kalite skoru da buradan okur.
 *
 * Yerleşik 5 şablon (ats, modern, classic, sidebar, minimal) kendi dosyalarında; diğer 20'si
 * ConfigTemplate motorunun stil tanımlarıyla (templateSpecs.ts) çizilir.
 */
export type TemplateTag = 'ats' | 'iki-sutun' | 'fotografli' | 'renkli' | 'sade';
export type AtsLevel = 'yuksek' | 'orta';

export interface TemplateMeta {
  id: string;
  name: string;
  desc: string;
  tags: TemplateTag[];
  ats: AtsLevel;
  /** Seçilince uygulanacak ana renk (yerleşik 5 şablonda yok: kullanıcının rengi korunur) */
  color?: string;
  free?: boolean;
}

export const TEMPLATES: TemplateMeta[] = [
  // Yerleşikler (sıraları ve adları sabit: testler ve eski kullanıcılar bunlara bağlı)
  { id: 'ats', name: 'ATS Sade', desc: 'Robotların en kolay okuduğu düzen', tags: ['ats', 'sade'], ats: 'yuksek', free: true },
  { id: 'modern', name: 'Modern', desc: 'Temiz, tek sütun, renkli vurgu', tags: ['ats'], ats: 'yuksek' },
  { id: 'classic', name: 'Klasik', desc: 'Geleneksel, ortalanmış başlık', tags: ['ats'], ats: 'yuksek' },
  { id: 'sidebar', name: 'Yan Sütun', desc: 'Renkli sol sütun, fotoğraflı', tags: ['iki-sutun', 'fotografli', 'renkli'], ats: 'orta' },
  { id: 'minimal', name: 'Minimal', desc: 'Az çizgi, bol boşluk', tags: ['ats', 'sade'], ats: 'yuksek' },
  // Tek sütun, ATS dostu
  { id: 'kurumsal', name: 'Kurumsal', desc: 'Sol vurgu çizgili başlıklar', tags: ['ats'], ats: 'yuksek', color: '#1e3a8a' },
  { id: 'yonetici', name: 'Yönetici', desc: 'Serif başlık, ortalanmış, ağırbaşlı', tags: ['ats'], ats: 'yuksek', color: '#334155' },
  { id: 'akademik', name: 'Akademik', desc: 'Serif gövde, öğretmen ve araştırmacılar için', tags: ['ats', 'sade'], ats: 'yuksek', color: '#7f1d1d' },
  { id: 'kompakt', name: 'Kompakt', desc: 'Uzun deneyimi tek sayfaya sığdırır', tags: ['ats', 'sade'], ats: 'yuksek', color: '#0f766e' },
  { id: 'zarif', name: 'Zarif', desc: 'İnce çizgiler, geniş harf aralığı', tags: ['ats', 'sade'], ats: 'yuksek', color: '#9a3412' },
  { id: 'net', name: 'Net', desc: 'Başlıklar solda, içerik sağda', tags: ['sade'], ats: 'orta', color: '#0f172a' },
  // Renkli başlık bandı
  { id: 'lacivert', name: 'Lacivert Bant', desc: 'Lacivert üst bant, yuvarlak fotoğraf', tags: ['renkli', 'fotografli'], ats: 'orta', color: '#1e3a8a' },
  { id: 'gece', name: 'Gece', desc: 'Koyu üst bant, turkuaz vurgu', tags: ['renkli', 'fotografli'], ats: 'orta', color: '#0d9488' },
  { id: 'bordo', name: 'Bordo', desc: 'Bordo bant, serif ad', tags: ['renkli', 'fotografli'], ats: 'orta', color: '#7f1d1d' },
  { id: 'okyanus', name: 'Okyanus', desc: 'Mavi-yeşil bant, ferah düzen', tags: ['renkli', 'fotografli'], ats: 'orta', color: '#0e7490' },
  // İki sütun
  { id: 'antrasit', name: 'Antrasit', desc: 'Koyu sol sütun, kehribar vurgu', tags: ['iki-sutun', 'fotografli', 'renkli'], ats: 'orta', color: '#b45309' },
  { id: 'orman', name: 'Orman', desc: 'Koyu yeşil sol sütun', tags: ['iki-sutun', 'fotografli', 'renkli'], ats: 'orta', color: '#14532d' },
  { id: 'acik', name: 'Açık Kenar', desc: 'Açık tonlu sol sütun, az mürekkep', tags: ['iki-sutun', 'fotografli'], ats: 'orta', color: '#0f766e' },
  { id: 'mor', name: 'Mor', desc: 'Mor sol sütun, geometrik yazı', tags: ['iki-sutun', 'fotografli', 'renkli'], ats: 'orta', color: '#5b21b6' },
  { id: 'sagpanel', name: 'Sağ Panel', desc: 'İçerik solda, bilgiler sağda', tags: ['iki-sutun', 'fotografli'], ats: 'orta', color: '#0f766e' },
  { id: 'danisman', name: 'Danışman', desc: 'Sağ panel, yetenek çubukları', tags: ['iki-sutun', 'fotografli'], ats: 'orta', color: '#334155' },
  // Zaman çizelgesi ve fotoğraflı
  { id: 'zaman', name: 'Zaman Çizgisi', desc: 'Deneyim ve eğitim zaman çizgisinde', tags: ['renkli'], ats: 'orta', color: '#0d9488' },
  { id: 'rota', name: 'Rota', desc: 'Tarihler solda, kariyer yolu', tags: ['sade'], ats: 'orta', color: '#1e3a8a' },
  { id: 'portre', name: 'Portre', desc: 'Ortada fotoğraf, ortalanmış düzen', tags: ['fotografli'], ats: 'orta', color: '#334155' },
  { id: 'geleneksel', name: 'Geleneksel', desc: 'Kişisel bilgiler tablosu, fotoğraf sağda', tags: ['fotografli'], ats: 'orta', color: '#0f172a' },
];

const MAP = new Map(TEMPLATES.map((t) => [t.id, t]));
export const TEMPLATE_COUNT = TEMPLATES.length;
export const templateMeta = (id?: string): TemplateMeta => MAP.get(id || '') || MAP.get('modern')!;
export const isKnownTemplate = (id?: string) => !!id && MAP.has(id);
export const isFreeTemplateId = (id?: string) => !!MAP.get(id || '')?.free;
export const isTwoColumn = (id?: string) => !!MAP.get(id || '')?.tags.includes('iki-sutun');

export const TEMPLATE_FILTERS: { id: 'all' | TemplateTag; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'ats', label: 'ATS uyumlu' },
  { id: 'fotografli', label: 'Fotoğraflı' },
  { id: 'iki-sutun', label: 'İki sütun' },
  { id: 'renkli', label: 'Renkli' },
  { id: 'sade', label: 'Sade' },
];
