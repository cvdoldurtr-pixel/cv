// AI isteklerinin ortak kapısı: yapılandırma, erişim anahtarı, cihaz ve hak kontrolü.
// Hak AI çağrısından ÖNCE ayrılır. Başarılı yanıtta release(true) kirayı kapatır (hak kesinleşir);
// başarısız çağrıda release(false) hakkı iade eder. İşlev yarıda kesilirse kira süresi dolunca iade kendiliğinden olur.
import { json, getIp, verifyAccess, loadPaidOrder, memThrottle, SLOW_DOWN } from './_lib.mjs';
import { redisReady } from './_redis.mjs';
import { reserveFree, refundFree, reservePaid, refundPaid, commitPaid } from './_quota.mjs';

export const TEMP_ERROR = 'Geçici bir sorun oluştu; hakkınız düşmedi. Biraz sonra tekrar deneyin.';
export const AI_DOWN = 'AI şu an yanıt vermedi; hakkınız düşmedi. Biraz sonra tekrar deneyin.';
export const INFLIGHT = 'Bu bölüm hâlâ hazırlanıyor ya da yanıtı gelmedi. 1-2 dakika sonra tekrar deneyin; hakkınız düşmez.';
export const RETRY_CLOSED = 'Bu bölüm artık ücretsiz yeniden denenemiyor (24 saat geçti ya da bu pakette çok sayıda başarısız deneme oldu). “İlana göre uyarla” ile yeniden başlatırsanız 1 ilan uyarlaması kullanılır.';

/**
 * Faturalanan ama kullanılamayan AI yanıtı (okunamadı, yarım kaldı, süre sınırını aştı) için mesaj.
 * refunded: hak iade edildi mi; paid: paketli kullanıcı mı.
 */
export const badOutput = (refunded, reason, paid = true) =>
  ({ slow: 'AI yanıtı çok uzun sürdü', truncated: 'AI yanıtı yarım kaldı', unreadable: 'AI yanıtı okunamadı' }[reason] || 'AI yanıtı okunamadı') +
  (refunded
    ? '; hakkınız düşmedi, tekrar deneyin.'
    : paid
      ? '; bu pakette çok sayıda başarısız deneme olduğu için bu işlem hakkınızdan düşüldü.'
      : '; bu deneme bugünkü ücretsiz hakkınızdan sayıldı. Biraz sonra tekrar deneyin.');

/**
 * AI yanıt vermedi. Sunucu/ağ hatasında (Anthropic faturalamaz) hak her zaman iade edilir. Süre sınırı aşılırsa
 * Anthropic çağrıyı faturalamış olabilir: paketlide sınırlı iade (okunamayan yanıtlarla aynı sınır), ücretsizde iade yok.
 */
export async function aiFail(g, r) {
  if (!r.timeout) { await g.release(false); return json({ error: AI_DOWN }, 502); }
  const refunded = await g.release(false, true);
  return json({ error: badOutput(refunded, 'slow', g.paid) }, 504);
}

/**
 * @param {{ req: Request, token?: string, dev?: string, paidOp: object, freeKind: 'write'|'import'|'analysis'|null }} o
 * @returns {Promise<{ res: Response } | { paid: boolean, oid: string|null, left: object|null, release: (ok: boolean, billable?: boolean) => Promise<boolean> }>}
 */
export async function acquire({ req, token, dev, paidOp, freeKind }) {
  if (!process.env.ANTHROPIC_API_KEY) return { res: json({ error: 'AI henüz yapılandırılmadı' }, 503) };
  if (!process.env.TOKEN_SECRET || !redisReady()) return { res: json({ error: 'AI geçici olarak kapalı (sunucu yapılandırması eksik)' }, 503) };
  let access = null;
  try { access = verifyAccess(token); } catch { return { res: json({ error: 'Sunucu yapılandırması eksik' }, 503) }; }
  // Seri isteklere karşı bellek içi kısma (Redis komutu harcamaz; gerçek kullanımı etkilemez)
  if (!memThrottle(access ? `ai:o:${access.oid}` : `ai:i:${getIp(req)}`, access ? 60 : 20)) return { res: json({ error: SLOW_DOWN }, 503) };
  try {
    if (access) {
      const order = await loadPaidOrder(access.oid);
      if (!order) return { res: json({ error: 'PREMIUM' }, 402) };
      const r = await reservePaid({ oid: access.oid, exp: access.exp, quota: order.quota, dev, op: paidOp });
      if (r.code === 'DEVICE') return { res: json({ error: 'DEVICE' }, 401) };
      if (r.code === 'INFLIGHT') return { res: json({ error: INFLIGHT, code: 'INFLIGHT', left: r.left }, 409) };
      if (r.code === 'RETRY_CLOSED') return { res: json({ error: RETRY_CLOSED, code: 'RETRY_CLOSED', left: r.left }, 409) };
      if (r.code === 'LIMIT') return { res: json({ error: 'LIMIT', kind: paidOp.kind, left: r.left }, 429) };
      return {
        paid: true, oid: access.oid, left: r.left, opened: !!(r.ticket && r.ticket.opened),
        // release(true) → başarılı: kira kapanır, hak kesinleşir
        // release(false) → Anthropic faturalamadı (sunucu hatası): her zaman iade
        // release(false, true) → faturalandı ama kullanılamadı ya da süre aşıldı: paket başına sınırlı iade. Döner: iade edildi mi
        release: async (ok, billable = false) => {
          if (ok) { await commitPaid({ oid: access.oid, ticket: r.ticket }); return false; }
          return refundPaid({ oid: access.oid, ticket: r.ticket, billable });
        },
      };
    }
    if (!freeKind) return { res: json({ error: 'PREMIUM' }, 402) };
    const f = await reserveFree(getIp(req), freeKind);
    if (!f.ok) return { res: json({ error: f.reason, kind: freeKind }, 429) };
    return {
      paid: false, oid: null, left: null, opened: false,
      // Ücretsiz: yalnızca faturalanmayan hatada iade (aksi halde bozuk yanıt döngüsüyle sınırsız maliyet çıkarılabilirdi)
      release: async (ok, billable = false) => { if (ok || billable) return false; await refundFree(f.ticket); return true; },
    };
  } catch {
    return { res: json({ error: TEMP_ERROR }, 503) };
  }
}
