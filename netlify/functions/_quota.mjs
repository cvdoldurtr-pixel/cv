// Kota ve cihaz motoru (v9.4) — Upstash Redis + atomik Lua betikleri.
//
// İlkeler
// - Paket hakları paket süresi boyunca TOPLAMdır (günlük sıfırlanmaz). Satın alma anındaki haklar siparişe
//   kopyalanır ve sayaç ilk kullanımda bu değerlerle açılır; paket sonradan değişse de satılmış paket etkilenmez.
// - Hak, AI çağrısından ÖNCE tek bir atomik betikle ayrılır (rezerv). Çağrı başarısız olursa iade edilir.
//   Aynı anda gelen istekler hakkı aşamaz: betik çalışırken araya başka komut giremez.
// - Bir "ilan uyarlaması" = aynı ilan metni için core + bullets + extra (istemci üçünü paralel gönderir).
//   Hangi parça önce gelirse oturumu açar ve 1 hak düşer; diğerleri aynı oturuma katılır. Başarısız parça
//   aynı oturumda (24 saat) ücretsiz yeniden denenebilir. Aynı parça tekrar istenirse yeni uyarlama sayılır.
// - Her ayrılan hak bir "kira" (lease) taşır. AI yanıtı başarıyla dönünce kira kapatılır (commit). İşlev bir
//   nedenle yarıda kesilirse (zaman aşımı, çökme) kira süresi dolar ve sonraki istekte hak kendiliğinden iade
//   edilir: kullanıcı, kendisine hiçbir şey teslim edilmeyen bir iş için hak kaybetmez.
// - Paket aynı anda en fazla MAX_DEVICES cihazda açıktır. Cihaz kaydı yoksa ilk gelen cihaz sahiplenir
//   (ödemeyi yapan tarayıcı ödeme biter bitmez sorgular). Yeni cihaz yalnızca "geri yükle" ile eklenir;
//   sınır aşılırsa en uzun süredir kullanılmayan cihaz düşer.
import crypto from 'node:crypto';
import { FREE, FREE_CAPS, MAX_DEVICES, RESTORES_PER_DAY, BILLABLE_REFUNDS, keyedHash, trDay, aiTimeoutMs } from './_lib.mjs';
import { evalLua, redis } from './_redis.mjs';

export const JOB_TTL = 24 * 3600e3;
export const PART_MAX = 1;
// Faturalanan ama kullanılamayan AI yanıtında (ör. bozuk JSON) iade sınırı: paket başına BILLABLE_REFUNDS
// (paketler.json → okunamayanYanitIadesi; sözleşmede yazar). Aksi halde ilan metnine yazılan bir talimatla model bilerek
// bozuk yanıt ürettirilip, hak düşmeden sınırsız maliyet çıkarılabilirdi. Anthropic'in faturalamadığı hatalarda
// (sunucu hatası, zaman aşımı, yarıda kalan işlev) iade her zaman yapılır.
export { BILLABLE_REFUNDS };
export const TAILOR_PARTS = ['core', 'bullets', 'extra'];
const KEEP_AFTER_EXP = 7 * 86400e3;   // sayaç ve cihaz kayıtları paket bitiminden 7 gün sonra kendiliğinden silinir
// Kira süresi: bir AI işlevinin olabilecek en uzun çalışma süresinden (Netlify: 60 sn) uzun olmalı; aksi halde
// yavaş ama başarılı bir çağrının hakkı yanlışlıkla iade edilir. Canlıda değiştirilemez (en az 75 sn ve AI üst
// süresi + 25 sn); yalnızca testlerde (CVD_TEST=1) QUOTA_LEASE_MS ile kısaltılabilir.
export const leaseMs = () => {
  if (process.env.CVD_TEST === '1') {
    const v = Number(process.env.QUOTA_LEASE_MS);
    if (Number.isFinite(v) && v >= 50) return Math.floor(v);
  }
  return Math.max(75000, aiTimeoutMs() + 25000);
};

/* ---------------- Özetler (geri çevrilemez) ---------------- */
const DEV_RE = /^[A-Za-z0-9-]{16,64}$/;
export const devHash = (dev) => (typeof dev === 'string' && DEV_RE.test(dev) ? keyedHash('dev', dev, 20) : '');
export const ipHash = (ip) => keyedHash('ip', ip || '0', 20);
export const jobHash = (job) => keyedHash('job', String(job).replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr-TR'), 20);

/* ---------------- Anahtarlar (aynı siparişin anahtarları aynı yuvada: {o:...}) ---------------- */
const K = {
  usage: (oid) => `cvd:{o:${oid}}:u`,
  job: (oid, jh) => `cvd:{o:${oid}}:j:${jh || '_'}`,
  jobPrefix: (oid) => `cvd:{o:${oid}}:j:`,
  dev: (oid) => `cvd:{o:${oid}}:d`,
  lease: (oid) => `cvd:{o:${oid}}:p`,
  restores: (oid, day) => `cvd:{o:${oid}}:r:${day}`,
  freeIp: (day, ih) => `cvd:{f:${day}}:i:${ih}`,
  freeAll: (day) => `cvd:{f:${day}}:g`,
};
const keepUntil = (exp) => String(Math.max(Number(exp) || 0, Date.now()) + KEEP_AFTER_EXP);

/* ---------------- Lua betikleri ---------------- */
// Ortak Lua yardımcıları (tüm ücretli betiklerin başına eklenir).
// device: kayıtlıysa son kullanım güncellenir; hiç cihaz yoksa bu cihaz sahiplenir; aksi halde 0.
// backTailor / backSimple: bir rezervin hakkını geri verir. sweep: süresi dolmuş kiraları (işlev yarıda
// kesildi) bulur ve haklarını iade eder; her kira yalnızca bir kez işlenir (ZREM 1 döndürürse).
const LUA_COMMON = `
local function device(d, h, now, keep)
  if redis.call('ZSCORE', d, h) then
    redis.call('ZADD', d, now, h)
    return 1
  end
  if redis.call('ZCARD', d) == 0 then
    redis.call('ZADD', d, now, h)
    redis.call('PEXPIREAT', d, keep)
    return 2
  end
  return 0
end
local function initUsage(u, qt, qw, qi, keep)
  if redis.call('HEXISTS', u, 'qt') == 0 then
    redis.call('HSET', u, 'qt', qt, 'qw', qw, 'qi', qi, 'ut', 0, 'uw', 0, 'ui', 0)
  end
  redis.call('PEXPIREAT', u, keep)
end
local function left(u)
  local v = redis.call('HMGET', u, 'qt', 'qw', 'qi', 'ut', 'uw', 'ui')
  return { tonumber(v[1]) - tonumber(v[4]), tonumber(v[2]) - tonumber(v[5]), tonumber(v[3]) - tonumber(v[6]) }
end
local function backTailor(u, j, t, part, m)
  local st = redis.call('HGET', j, 't')
  if (not st) or (st ~= t) then return 0 end
  if tonumber(redis.call('HGET', j, part) or '0') > 0 then redis.call('HINCRBY', j, part, -1) end
  if m ~= '' and redis.call('HGET', j, 'L' .. part) == m then redis.call('HDEL', j, 'L' .. part) end
  local v = redis.call('HMGET', j, 'core', 'bullets', 'extra')
  if tonumber(v[1] or '0') == 0 and tonumber(v[2] or '0') == 0 and tonumber(v[3] or '0') == 0 then
    if tonumber(redis.call('HGET', u, 'ut') or '0') > 0 then redis.call('HINCRBY', u, 'ut', -1) end
    redis.call('DEL', j)
  end
  return 1
end
local function backSimple(u, kind)
  local f = 'uw'
  if kind == 'import' then f = 'ui' end
  if tonumber(redis.call('HGET', u, f) or '0') > 0 then redis.call('HINCRBY', u, f, -1) end
  return 1
end
local function sweep(u, p, prefix, now)
  local due = redis.call('ZRANGEBYSCORE', p, '-inf', now, 'LIMIT', 0, 25)
  for _, m in ipairs(due) do
    if redis.call('ZREM', p, m) == 1 and redis.call('EXISTS', u) == 1 then
      local tag = string.sub(m, 1, 1)
      if tag == 't' then
        local jh, t, part = string.match(m, '^t|([^|]+)|([^|]+)|([^|]+)|')
        if jh then backTailor(u, prefix .. jh, t, part, m) end
      elseif tag == 'w' then backSimple(u, 'write')
      elseif tag == 'i' then backSimple(u, 'import') end
    end
  end
end
`;

// KEYS: usage, job, devices, leases
// ARGV: 1 kind, 2 now, 3 qt, 4 qw, 5 qi, 6 keep, 7 part, 8 jobTtl, 9 partMax, 10 devHash, 11 leaseMs, 12 nonce, 13 jobPrefix, 14 jobHash,
//       15 retry ('1': "eksik bölümü ücretsiz tekrar dene" isteği — yeni uyarlama hakkı asla düşülmez)
// Döner: { durum, oturum_açıldı, oturum_zamanı, kalan_uyarlama, kalan_yazım, kalan_içe_aktarma, kira }
//   durum: 1 tamam, 0 hak yok, -3 cihaz kayıtlı değil, -4 aynı bölüm hâlâ hazırlanıyor (yeni hak düşülmez),
//          -5 ücretsiz yeniden deneme artık mümkün değil (24 saat geçti ya da bölüm hakkı kesinleşti)
const LUA_RESERVE = LUA_COMMON + `
local u, j, d, p = KEYS[1], KEYS[2], KEYS[3], KEYS[4]
local kind, now, keep = ARGV[1], ARGV[2], ARGV[6]
if device(d, ARGV[10], now, keep) == 0 then return { -3, 0, '0', 0, 0, 0, '' } end
initUsage(u, ARGV[3], ARGV[4], ARGV[5], keep)
sweep(u, p, ARGV[13], now)
local due = tonumber(now) + tonumber(ARGV[11])
if kind == 'tailor' then
  local part = ARGV[7]
  local ttl, pmax = tonumber(ARGV[8]), tonumber(ARGV[9])
  local t = redis.call('HGET', j, 't')
  local cnt = tonumber(redis.call('HGET', j, part) or '0')
  local live = t and (tonumber(now) - tonumber(t) <= ttl)
  if live and cnt >= pmax then
    local lm = redis.call('HGET', j, 'L' .. part)
    if lm and redis.call('ZSCORE', p, lm) then
      local l = left(u)
      return { -4, 0, '0', l[1], l[2], l[3], '' }
    end
  end
  local opened = 0
  if (not live) or (cnt >= pmax) then
    if ARGV[15] == '1' then
      local l = left(u)
      return { -5, 0, '0', l[1], l[2], l[3], '' }
    end
    local v = redis.call('HMGET', u, 'qt', 'ut')
    if tonumber(v[2]) >= tonumber(v[1]) then
      local l = left(u)
      return { 0, 0, '0', l[1], l[2], l[3], '' }
    end
    redis.call('HINCRBY', u, 'ut', 1)
    redis.call('DEL', j)
    redis.call('HSET', j, 't', now, 'core', 0, 'bullets', 0, 'extra', 0)
    redis.call('PEXPIRE', j, ttl * 2)
    t = now
    opened = 1
  end
  redis.call('HINCRBY', j, part, 1)
  local m = 't|' .. ARGV[14] .. '|' .. t .. '|' .. part .. '|' .. ARGV[12]
  redis.call('HSET', j, 'L' .. part, m)
  redis.call('ZADD', p, due, m)
  redis.call('PEXPIREAT', p, keep)
  local l = left(u)
  return { 1, opened, t, l[1], l[2], l[3], m }
end
local uf, qf, tag = 'uw', 'qw', 'w'
if kind == 'import' then uf, qf, tag = 'ui', 'qi', 'i' end
local v = redis.call('HMGET', u, qf, uf)
if tonumber(v[2]) >= tonumber(v[1]) then
  local l = left(u)
  return { 0, 0, '0', l[1], l[2], l[3], '' }
end
redis.call('HINCRBY', u, uf, 1)
local m = tag .. '|' .. ARGV[12]
redis.call('ZADD', p, due, m)
redis.call('PEXPIREAT', p, keep)
local l = left(u)
return { 1, 0, '0', l[1], l[2], l[3], m }
`;

// KEYS: usage, job, leases | ARGV: 1 kind, 2 sessionTime, 3 part, 4 billable(0/1), 5 kira, 6 iade sınırı
// Başarısız çağrının hakkını geri verir. Döner: 1 iade edildi, 0 edilmedi (kira zaten kapanmış/iade edilmiş ya da sınır)
const LUA_REFUND = LUA_COMMON + `
local u, j, p = KEYS[1], KEYS[2], KEYS[3]
local kind, part, m = ARGV[1], ARGV[3], ARGV[5]
if redis.call('ZREM', p, m) == 0 then return 0 end
if redis.call('EXISTS', u) == 0 then return 0 end
if kind == 'tailor' and redis.call('HGET', j, 't') ~= ARGV[2] then return 0 end
if ARGV[4] == '1' then
  if tonumber(redis.call('HGET', u, 'rb') or '0') >= tonumber(ARGV[6]) then
    if kind == 'tailor' and redis.call('HGET', j, 'L' .. part) == m then redis.call('HDEL', j, 'L' .. part) end
    return 0
  end
  redis.call('HINCRBY', u, 'rb', 1)
end
if kind == 'tailor' then return backTailor(u, j, ARGV[2], part, m) end
return backSimple(u, kind)
`;

// KEYS: job, leases | ARGV: kira, part — başarılı çağrının kirasını kapatır. Döner: 1 kapandı, 0 kira yoktu
const LUA_COMMIT = `
local r = redis.call('ZREM', KEYS[2], ARGV[1])
if ARGV[2] ~= '' and redis.call('HGET', KEYS[1], 'L' .. ARGV[2]) == ARGV[1] then
  redis.call('HDEL', KEYS[1], 'L' .. ARGV[2])
end
return r
`;

// KEYS: usage, devices, leases | ARGV: now, keep, qt, qw, qi, devHash, jobPrefix
// Uygulama açılışı: cihaz kontrolü + süresi dolmuş kiraların iadesi + kalan haklar.
// Döner: { cihaz(1/2/0), kalan_uyarlama, kalan_yazım, kalan_içe_aktarma }
const LUA_STATUS = LUA_COMMON + `
local u, d, p = KEYS[1], KEYS[2], KEYS[3]
local r = device(d, ARGV[6], ARGV[1], ARGV[2])
if r == 0 then return { 0, 0, 0, 0 } end
if redis.call('HEXISTS', u, 'qt') == 0 then
  return { r, tonumber(ARGV[3]), tonumber(ARGV[4]), tonumber(ARGV[5]) }
end
sweep(u, p, ARGV[7], ARGV[1])
local l = left(u)
return { r, l[1], l[2], l[3] }
`;

// KEYS: devices | ARGV: now, keep, devHash — ödeme sonrası ilk sahiplenme. Döner: 1 kayıtlı, 2 ilk, 0 başka cihaz
const LUA_CLAIM = LUA_COMMON + `
return device(KEYS[1], ARGV[3], ARGV[1], ARGV[2])
`;

// KEYS: devices, restores | ARGV: now, keep, devHash, maxDevices, perDay
// Geri yükleme. Döner: { 1 tamam / -1 günlük sınır, düşürülen cihaz sayısı }
const LUA_RESTORE = `
local d, r = KEYS[1], KEYS[2]
local n = tonumber(redis.call('GET', r) or '0')
if n >= tonumber(ARGV[5]) then return { -1, 0 } end
redis.call('INCR', r)
redis.call('EXPIRE', r, 172800)
redis.call('ZADD', d, ARGV[1], ARGV[3])
local ev = 0
while redis.call('ZCARD', d) > tonumber(ARGV[4]) do
  redis.call('ZPOPMIN', d)
  ev = ev + 1
end
redis.call('PEXPIREAT', d, ARGV[2])
return { 1, ev }
`;

// KEYS: ip, global | ARGV: field, ipLimit, globalCap, ttlSec. Döner: 1 tamam, -1 kişisel sınır, -2 genel tavan
const LUA_FREE = `
local f = ARGV[1]
if tonumber(redis.call('HGET', KEYS[1], f) or '0') >= tonumber(ARGV[2]) then return -1 end
if tonumber(redis.call('HGET', KEYS[2], f) or '0') >= tonumber(ARGV[3]) then return -2 end
redis.call('HINCRBY', KEYS[1], f, 1)
redis.call('EXPIRE', KEYS[1], ARGV[4])
redis.call('HINCRBY', KEYS[2], f, 1)
redis.call('EXPIRE', KEYS[2], ARGV[4])
return 1
`;

const LUA_FREE_REFUND = `
for i = 1, 2 do
  if tonumber(redis.call('HGET', KEYS[i], ARGV[1]) or '0') > 0 then redis.call('HINCRBY', KEYS[i], ARGV[1], -1) end
end
return 1
`;

// KEYS: sayaç | ARGV: limit, ttlSec. Döner: 1 izinli, 0 sınır aşıldı
const LUA_RATE = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[2]) end
if n > tonumber(ARGV[1]) then return 0 end
return 1
`;

/* ---------------- Ücretli ---------------- */
const KINDS = ['tailor', 'write', 'import'];
const toLeft = (a, i) => ({ tailor: Math.max(0, Number(a[i]) || 0), write: Math.max(0, Number(a[i + 1]) || 0), import: Math.max(0, Number(a[i + 2]) || 0) });

/**
 * Hak ayır. op: { kind:'write'|'import' } | { kind:'tailor', job:<özet>, part, retry?:boolean }
 * Döner: { code: 'OK'|'LIMIT'|'DEVICE'|'INFLIGHT'|'RETRY_CLOSED', left, ticket }
 */
export async function reservePaid({ oid, exp, quota, dev, op }) {
  if (!KINDS.includes(op.kind)) throw new Error('bad kind');
  const h = devHash(dev);
  if (!h) return { code: 'DEVICE', left: null, ticket: null };
  const isT = op.kind === 'tailor';
  if (isT && (!/^[0-9a-f]{8,64}$/.test(String(op.job || '')) || !TAILOR_PARTS.includes(op.part))) throw new Error('bad tailor op');
  const r = await evalLua(LUA_RESERVE,
    [K.usage(oid), K.job(oid, isT ? op.job : ''), K.dev(oid), K.lease(oid)],
    [op.kind, Date.now(), quota.tailor, quota.write, quota.import, keepUntil(exp),
      isT ? op.part : '', JOB_TTL, PART_MAX, h, leaseMs(), crypto.randomBytes(6).toString('hex'), K.jobPrefix(oid), isT ? op.job : '',
      isT && op.retry ? '1' : '0']);
  const status = Number(r[0]);
  if (status === -3) return { code: 'DEVICE', left: null, ticket: null };
  const left = toLeft(r, 3);
  if (status === -4) return { code: 'INFLIGHT', left, ticket: null };
  if (status === -5) return { code: 'RETRY_CLOSED', left, ticket: null };
  if (status !== 1) return { code: 'LIMIT', left, ticket: null };
  const lease = String(r[6] || '');
  return {
    code: 'OK', left,
    ticket: isT
      ? { kind: 'tailor', job: op.job, part: op.part, t: String(r[2]), opened: Number(r[1]) === 1, lease }
      : { kind: op.kind, lease },
  };
}

const jobKeyOf = (oid, ticket) => K.job(oid, ticket.kind === 'tailor' ? ticket.job : '');

/**
 * Başarısız AI çağrısının hakkını geri verir. billable: Anthropic yanıtı faturaladı ama kullanılamadı (paket başına sınırlı iade).
 * Döner: true iade edildi. Redis'e ulaşılamazsa kira süresi dolunca hak yine kendiliğinden iade edilir.
 */
export async function refundPaid({ oid, ticket, billable = false }) {
  if (!ticket || !ticket.lease) return false;
  try {
    const r = await evalLua(LUA_REFUND, [K.usage(oid), jobKeyOf(oid, ticket), K.lease(oid)],
      [ticket.kind, ticket.kind === 'tailor' ? ticket.t : '0', ticket.kind === 'tailor' ? ticket.part : '',
        billable ? '1' : '0', ticket.lease, BILLABLE_REFUNDS]);
    return Number(r) === 1;
  } catch { return false; }
}

/** Başarılı çağrının kirasını kapatır (hak kesinleşir). Hata olursa bir kez daha denenir. */
export async function commitPaid({ oid, ticket }) {
  if (!ticket || !ticket.lease) return false;
  const args = [[jobKeyOf(oid, ticket), K.lease(oid)], [ticket.lease, ticket.kind === 'tailor' ? ticket.part : '']];
  for (let i = 0; i < 2; i++) {
    try { return Number(await evalLua(LUA_COMMIT, ...args)) === 1; } catch { /* bir kez daha */ }
  }
  return false;
}

/** Uygulama açılışı: bu cihaz bu pakette açık mı, kalan haklar ne? Döner: { ok, first, left } */
export async function statusPaid({ oid, exp, quota, dev }) {
  const h = devHash(dev);
  if (!h) return { ok: false, first: false, left: null };
  const r = await evalLua(LUA_STATUS, [K.usage(oid), K.dev(oid), K.lease(oid)],
    [Date.now(), keepUntil(exp), quota.tailor, quota.write, quota.import, h, K.jobPrefix(oid)]);
  const st = Number(r[0]);
  return { ok: st > 0, first: st === 2, left: st > 0 ? toLeft(r, 1) : null };
}

/** Ödeme sonrası ilk sahiplenme (yalnızca hiç cihaz yoksa ya da bu cihaz zaten kayıtlıysa). */
export async function claimDevice({ oid, exp, dev }) {
  const h = devHash(dev);
  if (!h) return { ok: false, first: false };
  const st = Number(await evalLua(LUA_CLAIM, [K.dev(oid)], [Date.now(), keepUntil(exp), h]));
  return { ok: st > 0, first: st === 2 };
}

/** Geri yükleme ile cihaz ekleme. Döner: { ok, reason?: 'daily'|'device', evicted } */
export async function restoreDevice({ oid, exp, dev }) {
  const h = devHash(dev);
  if (!h) return { ok: false, reason: 'device', evicted: 0 };
  const r = await evalLua(LUA_RESTORE, [K.dev(oid), K.restores(oid, trDay())],
    [Date.now(), keepUntil(exp), h, MAX_DEVICES, RESTORES_PER_DAY]);
  return Number(r[0]) === 1 ? { ok: true, evicted: Number(r[1]) || 0 } : { ok: false, reason: 'daily', evicted: 0 };
}

/** Basit hız sınırı (ör. geri yükleme tahminine karşı IP başına saatlik). */
export async function rateLimit(key, limit, ttlSec) {
  return Number(await evalLua(LUA_RATE, [`cvd:rl:${key}`], [limit, ttlSec])) === 1;
}

/** Bir işi yalnızca bir kez yap (ör. ödeme e-postası). İlk çağıran true alır. */
export async function once(name, ttlSec = 30 * 86400) {
  return (await redis(['SET', `cvd:once:${name}`, '1', 'NX', 'EX', ttlSec])) === 'OK';
}

/* ---------------- Ücretsiz günlük haklar ---------------- */
const FREE_KINDS = ['write', 'import', 'analysis'];
const envNum = (name) => {
  const raw = process.env[name];
  if (raw == null || String(raw).trim() === '') return null;
  const v = Number(raw);
  return Number.isFinite(v) && v >= 0 ? Math.floor(v) : null;
};
export const freeLimit = (kind) =>
  envNum({ write: 'FREE_WRITE_PER_DAY', import: 'IMPORT_FREE_PER_DAY', analysis: 'FREE_ANALYSIS_PER_DAY' }[kind]) ?? FREE[kind];
export const freeCap = (kind) =>
  envNum({ write: 'FREE_WRITE_DAILY_CAP', import: 'FREE_IMPORT_DAILY_CAP', analysis: 'FREE_ANALYSIS_DAILY_CAP' }[kind])
  ?? (kind === 'write' ? envNum('FREE_AI_DAILY_CAP') : null)      // eski ayar adı geriye dönük çalışır
  ?? FREE_CAPS[kind];

/** Ücretsiz hak ayır. Döner: { ok, reason?: 'LIMIT'|'BUSY', ticket } */
export async function reserveFree(ip, kind) {
  if (!FREE_KINDS.includes(kind)) return { ok: false, reason: 'LIMIT' };
  const day = trDay();
  const keys = [K.freeIp(day, ipHash(ip)), K.freeAll(day)];
  const r = Number(await evalLua(LUA_FREE, keys, [kind, freeLimit(kind), freeCap(kind), 2 * 86400]));
  if (r === 1) return { ok: true, ticket: { keys, kind } };
  return { ok: false, reason: r === -2 ? 'BUSY' : 'LIMIT' };
}

export async function refundFree(ticket) {
  if (!ticket) return;
  try { await evalLua(LUA_FREE_REFUND, ticket.keys, [ticket.kind]); } catch { /* önemsiz */ }
}
