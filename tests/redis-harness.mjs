// Testler için GERÇEK bir redis-server başlatır ve önüne Upstash REST API'sini taklit eden küçük bir sunucu koyar.
// Böylece Lua betikleri gerçek Redis'te, gerçek eşzamanlılıkla çalışır. Gerekli: redis-server (apt install redis-server).
import { spawn } from 'node:child_process';
import net from 'node:net';
import http from 'node:http';

const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });

/** Asgari RESP2 istemcisi: istekleri sıraya koyar, yanıtları sırayla çözer. */
function respClient(port) {
  const sock = net.createConnection({ port, host: '127.0.0.1' });
  let buf = Buffer.alloc(0);
  const queue = [];
  const parse = (b, i) => {
    if (i >= b.length) return null;
    const type = String.fromCharCode(b[i]);
    const eol = b.indexOf('\r\n', i);
    if (eol < 0) return null;
    const line = b.toString('utf8', i + 1, eol);
    if (type === '+') return [line, eol + 2];
    if (type === '-') return [{ __err: line }, eol + 2];
    if (type === ':') return [Number(line), eol + 2];
    if (type === '$') {
      const n = Number(line);
      if (n < 0) return [null, eol + 2];
      if (b.length < eol + 2 + n + 2) return null;
      return [b.toString('utf8', eol + 2, eol + 2 + n), eol + 2 + n + 2];
    }
    if (type === '*') {
      const n = Number(line);
      if (n < 0) return [null, eol + 2];
      const out = []; let j = eol + 2;
      for (let k = 0; k < n; k++) { const r = parse(b, j); if (!r) return null; out.push(r[0]); j = r[1]; }
      return [out, j];
    }
    throw new Error('RESP türü bilinmiyor: ' + type);
  };
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      const r = parse(buf, 0);
      if (!r) break;
      buf = buf.subarray(r[1]);
      const q = queue.shift();
      if (q) q(r[0]);
    }
  });
  return {
    send(args) {
      return new Promise((resolve) => {
        queue.push(resolve);
        let s = `*${args.length}\r\n`;
        for (const a of args) { const x = Buffer.from(String(a)); s += `$${x.length}\r\n${x.toString('utf8')}\r\n`; }
        sock.write(s);
      });
    },
    close() { sock.destroy(); },
  };
}

export async function startRedis() {
  const rport = await freePort();
  const proc = spawn('redis-server', ['--port', String(rport), '--save', '', '--appendonly', 'no', '--bind', '127.0.0.1'], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    const ok = await new Promise((res) => { const s = net.createConnection({ port: rport }, () => { s.destroy(); res(true); }); s.on('error', () => res(false)); });
    if (ok) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  const TOKEN = 'test-upstash-token-123456';
  // Her HTTP isteği kendi bağlantısını kullanır: gerçek Upstash'teki gibi istekler birbirinden bağımsız ve paralel gelir.
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      if (req.headers.authorization !== `Bearer ${TOKEN}`) { res.writeHead(401); res.end(JSON.stringify({ error: 'Unauthorized' })); return; }
      let cmd;
      try { cmd = JSON.parse(body); } catch { res.writeHead(400); res.end(JSON.stringify({ error: 'bad json' })); return; }
      const c = respClient(rport);
      const r = await c.send(cmd);
      c.close();
      const err = r && typeof r === 'object' && !Array.isArray(r) && r.__err;
      res.writeHead(err ? 400 : 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(err ? { error: err } : { result: r }));
    });
  });
  const hport = await freePort();
  await new Promise((r) => server.listen(hport, '127.0.0.1', r));
  const url = `http://127.0.0.1:${hport}`;
  return {
    url, token: TOKEN,
    async raw(args) { const c = respClient(rport); const r = await c.send(args); c.close(); return r; },
    async stop() { server.close(); proc.kill('SIGKILL'); },
  };
}
