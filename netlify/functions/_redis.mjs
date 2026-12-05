// Upstash Redis (REST API) istemcisi — paket hakları, cihazlar ve ücretsiz günlük haklar için.
// Neden Redis: Netlify Blobs sayaç/bakiye/oku-değiştir-yaz için uygun değil (Netlify'ın kendi kuralı).
// Tüm kritik işlemler tek bir Lua betiğinde çalışır; Redis betikleri atomik yürütür (araya başka komut giremez).
// Gerekli Netlify ortam değişkenleri: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN

const base = () => (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
const token = () => (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
export const redisReady = () => /^https?:\/\//.test(base()) && token().length > 10;

export class RedisError extends Error {
  constructor(code) { super(code); this.code = code; }
}

/** Tek komut: ['EVAL', betik, ...] gibi. Hata durumunda RedisError fırlatır (fail-closed). */
export async function redis(cmd, { timeoutMs = 5000 } = {}) {
  if (!redisReady()) throw new RedisError('NOT_CONFIGURED');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  let r;
  try {
    r = await fetch(base(), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmd.map((x) => String(x))),
      signal: ctl.signal,
    });
  } catch {
    throw new RedisError('UNREACHABLE');
  } finally {
    clearTimeout(timer);
  }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || d.error) throw new RedisError(`ERROR ${r.status} ${d && d.error ? String(d.error).slice(0, 120) : ''}`.trim());
  return d.result;
}

export const evalLua = (script, keys, args) => redis(['EVAL', script, keys.length, ...keys, ...args]);
