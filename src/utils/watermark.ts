/**
 * Ücretsiz önizleme filigranı (v9.2): yazı yerine resim olarak basılır.
 * Eski sürümde filigran metni PDF'in metin katmanına karışıyor, ATS'nin okuduğu metne
 * "C V D o l d u r …" gibi dağınık harfler ekliyordu. Resim, metin katmanına hiç girmez
 * ve <img> olduğu için "arka plan grafikleri" kapalıyken de yazdırılır.
 */
let cache = '';
export const WATERMARK_TEXT = 'CVDoldur · Ücretsiz Önizleme';

export function watermarkDataUrl(): string {
  if (cache || typeof document === 'undefined') return cache;
  try {
    const c = document.createElement('canvas');
    c.width = 1400;
    c.height = 760;
    const x = c.getContext('2d');
    if (!x) return '';
    x.translate(700, 380);
    x.rotate((-32 * Math.PI) / 180);
    x.font = '800 86px Inter, "Segoe UI", Roboto, Arial, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = 'rgba(15, 118, 110, 0.15)';
    x.fillText(WATERMARK_TEXT, 0, 0);
    cache = c.toDataURL('image/png');
  } catch {
    cache = '';
  }
  return cache;
}
