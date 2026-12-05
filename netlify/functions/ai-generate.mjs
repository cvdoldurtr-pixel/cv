// AI yazım: CV özeti, başarı maddeleri, ön yazı. API anahtarı sunucuda kalır.
// Ücretsiz: IP başına günde FREE.write hak (+ site geneli günlük tavan). Ücretli: paket boyunca toplam "AI yazım" hakkı.
import { json, aiModel, callClaude } from './_lib.mjs';
import { acquire, aiFail, badOutput } from './_aigate.mjs';

const clean = (s, n = 400) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);

function buildPrompt(type, context) {
  const lang = context.lang === 'en' ? 'English' : 'Türkçe';
  if (type === 'summary') {
    return `Sen uzman bir kariyer danışmanısın. ${lang} dilinde, ATS uyumlu profesyonel CV özeti yaz.
Ünvan: ${clean(context.title) || 'belirtilmedi'}
Deneyim: ${clean(context.experience, 700) || 'belirtilmedi'}
Beceriler: ${clean(context.skills) || 'belirtilmedi'}
Kurallar: 3-4 cümle; eylem fiilleriyle başla; kişinin verdiği bilgi dışında rakam, şirket veya unvan UYDURMA; klişe sıfatlardan kaçın; ilk tekil şahıs zamiri kullanma. Sadece özet metnini yaz.`;
  }
  if (type === 'achievement') {
    return `"${clean(context.position, 100)}" pozisyonu${context.company ? ` (${clean(context.company, 100)})` : ''} için CV'ye yazılabilecek 4 başarı maddesi öner. ${lang}. Her madde tek satır, eylem fiiliyle başlasın. Kesin rakam uydurma; rakam gereken yere [X] yaz ki kullanıcı kendi gerçek değerini yazsın. Sadece maddeleri yaz, satır başına bir madde, numara veya tire koyma.`;
  }
  if (type === 'cover') {
    return `${lang} dilinde 3 kısa paragraflık profesyonel bir ön yazı yaz.
Ad: ${clean(context.name, 80) || 'Aday'}
Pozisyon: ${clean(context.position, 100)}
Şirket: ${clean(context.company, 100) || 'ilgili şirket'}
Özet: ${clean(context.summary, 500)}
"Sayın Yetkili," ile başla, "Saygılarımla," ile bitir (ad yazma). Bilgi uydurma. Sadece mektubu yaz.`;
  }
  return null;
}

const MAX_TOKENS = { summary: 400, achievement: 400, cover: 700 };

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const { type, context = {}, token, dev } = await req.json().catch(() => ({}));
  const prompt = buildPrompt(type, context && typeof context === 'object' ? context : {});
  if (!prompt) return json({ error: 'Geçersiz istek' }, 400);

  const g = await acquire({ req, token, dev, paidOp: { kind: 'write' }, freeKind: 'write' });
  if (g.res) return g.res;

  const r = await callClaude({ model: aiModel('GENERATE_MODEL'), maxTokens: MAX_TOKENS[type], prompt });
  if (!r.ok) return aiFail(g, r);
  if (!r.text) { const refunded = await g.release(false, true); return json({ error: badOutput(refunded, r.stop === 'max_tokens' ? 'truncated' : 'unreadable', g.paid) }, 502); }
  await g.release(true);
  return json({ text: r.text, left: g.left });
};
