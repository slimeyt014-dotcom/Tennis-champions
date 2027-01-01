/* Сервер игры по сети. Запуск: node server.js (нужен Node.js 18 или новее, устанавливать больше ничего не надо).
   Раздаёт файлы игры и пересылает сообщения между игроками одной комнаты.
   Считает, сколько людей в игре (страница /online). Цифры живут в памяти: перезапуск сервера начинает счёт заново. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), zlib = require('zlib');
const PORT = +process.env.PORT || 8080, ROOT = __dirname, MAX_MSG = 16384, MAX_ROOM = 8, MAX_ALL = 2000, RATE = 120;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };
const lan = () => Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);

/* Сжатые копии файлов: каждый файл сжимается один раз и хранится в памяти (вся игра — около 15 МБ) */
const packs = new Map();
const pack = (f, tag) => { const c = packs.get(f); if (c && c.tag === tag) return c.z; const z = fs.promises.readFile(f).then(b => new Promise((ok, no) => zlib.gzip(b, { level: 6 }, (e, d) => e ? no(e) : ok(d)))); packs.set(f, { tag, z }); z.catch(() => packs.delete(f)); return z; };

/* --- Кто сейчас в игре. Только числа: ни имён, ни адресов --- */
const ZONE = process.env.TZ_NAME || 'Europe/Chisinau', HERE = 70000, seen = new Map(), log = [], days = {}, T0 = Date.now(), sum = { visits: 0, fresh: 0, phone: 0, pc: 0, peak: 0 };
const day = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: ZONE }), clock = t => t ? new Date(t).toLocaleString('ru-RU', { timeZone: ZONE, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const nowIn = () => { let n = 0; for (const v of seen.values()) if (v.on) n++; return n; };
/* Сообщение на телефон владельца через ntfy.sh. Работает, только если в настройках сервера задан секретный канал NTFY_TOPIC */
const NT = { topic: process.env.NTFY_TOPIC || '', url: process.env.NTFY_URL || 'https://ntfy.sh/', gap: +process.env.NTFY_GAP || 60000, away: +process.env.NTFY_AWAY || 180000, came: [], was: 0, at: 0, tm: null, day: '', n: 0 };
const people = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'игрок' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'игрока' : 'игроков'; };
function note() {
  if (!NT.topic || NT.tm) return; const wait = Math.max(1500, NT.at + NT.gap - Date.now()); // короткие заходы и выходы собираются в одно сообщение
  NT.tm = setTimeout(() => {
    NT.tm = null; let n = 0; for (const v of seen.values()) if (v.live) n++; const c = NT.came.splice(0), d = day(Date.now()); if (!c.length && n === NT.was) return; if (NT.day !== d) { NT.day = d; NT.n = 0; } if (++NT.n > 200) return; NT.was = n; NT.at = Date.now();
    fetch(NT.url, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(10000), body: JSON.stringify({ topic: NT.topic, title: n ? `В сети ${n} ${people(n)}` : 'В игре никого нет', message: (c.length > 1 ? `Зашли: ${c.length}. ` : c.length ? `Кто-то зашёл ${c[0].fresh ? 'впервые' : 'снова'}, ${c[0].phone ? 'телефон' : 'компьютер'}. ` : 'Кто-то вышел из игры. ') + 'Посещений сегодня: ' + (days[d] ? days[d].visits : 0), tags: ['tennis'] }) }).then(r => { if (!r.ok) console.error('ntfy: ' + r.status); }, e => console.error('ntfy: ' + e.message));
  }, wait); NT.tm.unref();
}
const sweep = () => { const t = Date.now(); for (const [k, v] of seen) { if (v.on && t - v.at > HERE) { v.on = false; v.row.out = v.at; } if (v.live && !v.on && t - v.at > NT.away) { v.live = false; note(); } if (!v.on && t - v.at > 6 * 3600000) seen.delete(k); } };
setInterval(sweep, +process.env.SWEEP || 10000).unref();
function hit(url) {
  const q = new URLSearchParams(url.split('?')[1] || ''), id = q.get('i') || '', t = Date.now(); if (!/^[a-f0-9]{16}$/.test(id)) return false; let v = seen.get(id);
  if (q.get('e')) { if (v && v.on) { v.on = false; v.at = t; v.row.out = t; } return true; }
  if (!v) {
    if (seen.size >= 5000) return false; const phone = q.get('d') === 'p', fresh = q.get('n') === '1', D = days[day(t)] = days[day(t)] || { visits: 0, fresh: 0 };
    v = { row: { in: t, out: 0, phone, fresh } }; seen.set(id, v); log.unshift(v.row); if (log.length > 40) log.pop(); sum.visits++; sum[phone ? 'phone' : 'pc']++; D.visits++; if (fresh) { sum.fresh++; D.fresh++; }
  }
  if (!v.live) { v.live = true; NT.came.push(v.row); note(); } v.on = true; v.at = t; v.row.out = 0; sum.peak = Math.max(sum.peak, nowIn()); return true;
}
const stat = () => { sweep(); return { now: nowIn(), today: days[day(Date.now())] || { visits: 0, fresh: 0 }, since: clock(T0), all: sum, days, last: log.map(r => ({ came: clock(r.in), left: clock(r.out), device: r.phone ? 'телефон' : 'компьютер', first: r.fresh })) }; };
const statPage = () => { const s = stat(), c = (n, t) => `<div><b>${n}</b>${t}</div>`; return `<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="15"><title>Сейчас в игре: ${s.now}</title><style>body{margin:0;background:#0e3d2f;color:#fff;font:17px/1.4 system-ui,sans-serif;padding:24px 16px}main{max-width:640px;margin:auto}h1{font-size:22px;margin:0 0 16px}.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}.g div{background:#0a2c20;border-radius:12px;padding:14px;color:#cfe6dc}.g b{display:block;font-size:38px;line-height:1.1;color:#fff}.g div:first-child{background:#dcf047;color:#0c211a}.g div:first-child b{color:#0c211a}h2{font-size:18px;margin:26px 0 8px}table{width:100%;border-collapse:collapse;font-size:15px}td,th{text-align:left;padding:7px 6px;border-bottom:1px solid #ffffff24;font-variant-numeric:tabular-nums}p{color:#cfe6dc;font-size:14px}</style><main><h1>Tennis Champions 3D</h1><div class="g">${c(s.now, 'сейчас в игре') + c(s.today.visits, 'посещений сегодня') + c(s.today.fresh, 'новых сегодня') + c(s.all.visits, 'всего') + c(s.all.peak, 'рекорд онлайн') + c(s.all.phone + ' / ' + s.all.pc, 'телефон / компьютер')}</div><h2>Кто заходил</h2>${s.last.length ? '<table><tr><th>Зашёл<th>Вышел<th>Устройство<th></tr>' + s.last.map(r => `<tr><td>${r.came}<td>${r.left || 'сейчас в игре'}<td>${r.device}<td>${r.first ? 'впервые' : ''}</tr>`).join('') + '</table>' : '<p>Пока никого не было.</p>'}<p>Счёт идёт с ${s.since}. После сна или обновления сервера он начинается заново. Страница обновляется сама.</p></main></html>`; };

/* Ключ автора игры хранится только в настройках сервера (ADMIN_KEY). Без него режим автора выключен. Десять ошибок за минуту — пауза */
const ADM = { key: (process.env.ADMIN_KEY || '').trim(), t: 0, bad: 0, dev: (process.env.ADMIN_DEVICES || '').toUpperCase().split(/[\s,;]+/).map(x => x.replace(/[^0-9A-F]/g, '')).filter(x => x.length === 16) }; if (ADM.key.length < 12) ADM.key = '';
/* Телефон автора: секрет лежит только на телефоне, в настройках сервера (ADMIN_DEVICES) — его короткий отпечаток, по которому секрет не узнать */
const devCode = s => crypto.createHash('sha256').update('tc3d:' + s).digest('hex').slice(0, 16).toUpperCase();

/* --- Подарки и ивенты автора. Отправить их может только тот, кого впустил /admin --- */
const GMAX = { c: 5000, m: 50000, x: 20000 }, EVK = ['cups', 'coins', 'xp', 'all', 'gift'], DAYS3 = 3 * 86400000 - 60000;
const str = (v, n) => typeof v === 'string' ? v.replace(/[<>\u0000-\u001f]/g, ' ').trim().slice(0, n) : '';
const giftOf = g => { if (!isObj(g)) return null; const o = {}; for (const k in GMAX) { const v = Math.floor(+g[k]); if (v > 0) o[k] = Math.min(v, GMAX[k]); } if (typeof g.it === 'string' && /^(set:[a-z]{1,12}|[a-z]{2,8}:\d{1,3})$/.test(g.it)) o.it = g.it; const t = str(g.t, 80); if (t) o.t = t; return Object.keys(o).length ? o : null; };
const Ev = {
  cur: null, at: 0, topic: ADM.key ? 'tc3d' + crypto.createHmac('sha256', ADM.key).update('events').digest('hex').slice(0, 40) : '',
  sign: s => crypto.createHmac('sha256', ADM.key).update(s).digest('hex').slice(0, 32),
  get now() { if (this.cur && this.cur.to <= Date.now()) this.cur = null; return this.cur; },
  msg() { const e = this.now; return { t: 'e', e: e ? { id: e.id, k: e.k, x: e.x, h: e.h, g: e.g, left: e.to - Date.now() } : null }; },
  tell() { const R = rooms.get('lobby'); if (R) cast(R, null, this.msg()); },
  /* Бесплатный сервер засыпает и всё забывает, поэтому подписанная запись об ивенте ждёт в ntfy.sh до его конца */
  async put(to) { if (!this.topic || !NT.topic) return; const s = JSON.stringify({ at: this.at, e: this.cur }); const r = await fetch(NT.url, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(10000), body: JSON.stringify({ topic: this.topic, message: this.sign(s) + s, delay: Math.max(15, Math.ceil((to - Date.now()) / 1000)) + 's' }) }).catch(e => ({ status: e.message })); if (!r.ok) console.error('ntfy ивент: ' + r.status); },
  async load(n = 0) {
    if (!this.topic || !NT.topic) return; try {
      const r = await fetch(NT.url.replace(/\/$/, '') + '/' + this.topic + '/json?poll=1&sched=1&since=all', { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(r.status); let b = null;
      for (const l of (await r.text()).split('\n')) { try { const m = JSON.parse(l).message, s = m.slice(32); if (this.sign(s) !== m.slice(0, 32)) continue; const o = JSON.parse(s); if (!b || o.at > b.at) b = o; } catch (e) { } }
      if (b && b.at > this.at) { this.at = b.at; this.cur = b.e; this.tell(); }
    } catch (e) { console.error('ntfy ивент: ' + e.message); if (n < 4) setTimeout(() => this.load(n + 1), 15000).unref(); }
  }
};
function admDo(B) {
  if (B.a === 'gift') { const g = giftOf(B.g), R = rooms.get('lobby'); if (!g) return { n: 0 }; g.id = crypto.randomBytes(8).toString('hex'); let n = 0; if (R) for (const x of R.values()) if (x.c && x.d.gv === 1 && (B.to === 'all' ? x.id !== B.no : x.id === B.to)) { x.c.send({ t: 'g', g }); n++; } return { n }; }
  if (B.a === 'event') { const k = EVK.includes(B.k) ? B.k : '', left = Math.min(DAYS3, Math.floor(+B.left)), g = k === 'gift' ? giftOf(B.g) : null; if (!k || !(left >= 60000) || (k === 'gift' && !g)) return { n: 0 }; Ev.at = Date.now(); Ev.cur = { id: /^[a-f0-9]{16}$/.test(B.id) ? B.id : crypto.randomBytes(8).toString('hex'), k, x: B.x === 3 ? 3 : 2, h: str(B.h, 40), g, to: Ev.at + left }; Ev.tell(); Ev.put(Ev.cur.to); return { n: 1 }; }
  if (B.a === 'stop') { const e = Ev.now; if (e) { Ev.at = Date.now(); Ev.cur = null; Ev.tell(); Ev.put(e.to + 60000); } return { n: 1 }; } return {};
}

const server = http.createServer((q, r) => {
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch (e) { r.writeHead(400); return r.end(); }
  if (p === '/net.json') { r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return r.end(JSON.stringify({ tennis: 1, lan: lan().map(a => `http://${a}:${PORT}`) })); }
  if (p === '/hit') { if (q.method !== 'POST') { r.writeHead(405, { allow: 'POST' }); return r.end(); } q.resume(); r.writeHead(sameHost(q) && hit(q.url) ? 204 : 400, { 'cache-control': 'no-store' }); return r.end(); }
  if (p === '/admin') {
    if (q.method !== 'POST') { r.writeHead(405, { allow: 'POST' }); return r.end(); } const out = (c, o) => { r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); r.end(JSON.stringify(o)); };
    if (!sameHost(q)) return out(403, {}); let b = ''; q.on('data', d => { if (b.length < 2000) b += d; }); q.on('end', () => {
      const yes = () => out(200, Object.assign({ ok: 1 }, admDo(B), { ev: Ev.msg().e, s: stat() })), t = Date.now(); if (t - ADM.t > 60000) { ADM.t = t; ADM.bad = 0; } let B = {}; try { B = JSON.parse(b) || {}; } catch (e) { } if (typeof B.dev === 'string') { if (!/^[a-f0-9]{48}$/.test(B.dev)) return out(400, {}); const c = devCode(B.dev); return ADM.dev.includes(c) ? yes() : out(403, { e: 'dev', code: c.match(/.{4}/g).join('-') }); } if (!ADM.key) return out(404, { e: 'off' }); if (ADM.bad >= 10) return out(429, { e: 'wait' }); const k = String(B.key || '');
      const h = s => crypto.createHash('sha256').update(s).digest(); if (!crypto.timingSafeEqual(h(k), h(ADM.key))) { ADM.bad++; return out(403, { e: 'key' }); } yes();
    }); return;
  }
  if (p === '/online' || p === '/online.json') { const j = p !== '/online'; r.writeHead(200, { 'content-type': j ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); return r.end(j ? JSON.stringify(stat()) : statPage()); }
  const f = path.normalize(path.join(ROOT, p === '/' ? 'index.html' : p)), rel = path.relative(ROOT, f), type = TYPES[path.extname(f)];
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(s => s.startsWith('.') || s === 'node_modules') || !type || rel === 'server.js') { r.writeHead(404); return r.end('Не найдено'); }
  fs.stat(f, (e, s) => {
    if (e || !s.isFile()) { r.writeHead(404); return r.end('Не найдено'); }
    if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405, { allow: 'GET, HEAD' }); return r.end(); }
    // метка файла: при повторном заходе браузер берёт свою копию, если файл не менялся
    const tag = `W/"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`, h = { 'content-type': type, 'cache-control': 'no-cache', etag: tag, 'x-content-type-options': 'nosniff', vary: 'Accept-Encoding' };
    if (String(q.headers['if-none-match'] || '').split(/,\s*/).includes(tag)) { r.writeHead(304, h); return r.end(); }
    const send = z => {
      if (z) h['content-encoding'] = 'gzip'; h['content-length'] = z ? z.length : s.size; r.writeHead(200, h);
      if (q.method === 'HEAD') return r.end(); if (z) return r.end(z); fs.createReadStream(f).on('error', () => r.destroy()).pipe(r);
    };
    if (!/^(text|application)\//.test(type) || s.size < 1024 || !/\bgzip\b/.test(q.headers['accept-encoding'] || '')) return send(null);
    pack(f, tag).then(z => send(z), () => send(null));
  });
});

/* --- WebSocket без сторонних библиотек (RFC 6455) --- */
const AWAY = 60000, BUF = 1 << 20, utf = () => new TextDecoder('utf-8', { fatal: true });
const frame = (s, op = 1) => { const d = Buffer.isBuffer(s) ? s : Buffer.from(s), n = d.length; let h; if (n < 126) h = Buffer.from([0x80 | op, n]); else if (n < 65536) h = Buffer.from([0x80 | op, 126, n >> 8, n & 255]); else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); } return Buffer.concat([h, d]); };
const all = new Set(), rooms = new Map(); // комната: Map(id → место). Место переживает короткий обрыв связи
class Conn {
  constructor(s, onMsg, onEnd) { this.s = s; this.onMsg = onMsg; this.onEnd = onEnd; this.buf = Buffer.alloc(0); this.parts = null; this.size = 0; this.live = Date.now(); this.rt = 0; this.rn = 0; this.dead = false; s.setNoDelay(true); s.on('data', b => this.read(b)); s.on('error', () => this.end()); s.on('end', () => this.end()); s.on('close', () => this.end()); all.add(this); }
  raw(b) { if (!this.dead && this.s.writable) this.s.write(b); }
  /* Кто не успевает читать, теряет соединение и при возврате получает полное состояние, а не обрывки */
  send(o) { if (this.dead) return; if (this.s.writableLength > BUF) return this.close(1013); this.raw(frame(JSON.stringify(o))); }
  close(code = 1000) { if (this.dead) return; const b = Buffer.alloc(2); b.writeUInt16BE(code); try { this.s.write(frame(b, 8)); this.s.end(); } catch (e) { } const s = this.s; setTimeout(() => s.destroy(), 1500).unref(); this.end(code); }
  end(code = 1006) { if (this.dead) return; this.dead = true; this.code = code; all.delete(this); this.buf = null; this.parts = null; this.onEnd(this); if (code === 1006) this.s.destroy(); }
  read(b) {
    if (this.dead) return; this.buf = this.buf.length ? Buffer.concat([this.buf, b]) : b;
    while (!this.dead && this.buf.length >= 2) {
      const B = this.buf, fin = !!(B[0] & 128), op = B[0] & 15, ctl = op >= 8; let n = B[1] & 127, o = 2; if (B[0] & 0x70 || !(B[1] & 128)) return this.close(1002); // клиент обязан маскировать кадры, расширений нет
      if (![0, 1, 2, 8, 9, 10].includes(op) || (ctl && (!fin || n > 125))) return this.close(1002); if (op === 2) return this.close(1003); if (n === 127) return this.close(1009); if (n === 126) { if (B.length < 4) return; n = B.readUInt16BE(2); o = 4; if (n < 126) return this.close(1002); } if (n + this.size > MAX_MSG) return this.close(1009); if (B.length < o + 4 + n) return;
      const k = B.subarray(o, o + 4), d = Buffer.from(B.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) d[i] ^= k[i & 3]; this.buf = B.subarray(o + 4 + n); this.live = Date.now();
      if (op === 8) { const c = d.length >= 2 ? d.readUInt16BE(0) : 1005; this.raw(frame(d.subarray(0, 2), 8)); this.s.end(); return this.end(c === 1006 ? 1002 : c); } if (op === 9) { this.raw(frame(d, 10)); continue; } if (op === 10) continue;
      if (op === 1 ? this.parts : !this.parts) return this.close(1002); this.parts = this.parts || []; this.parts.push(d); this.size += n; if (!fin) { if (this.parts.length > 64) return this.close(1009); continue; }
      let t; try { t = utf().decode(this.parts.length > 1 ? Buffer.concat(this.parts) : d); } catch (e) { return this.close(1007); } this.parts = null; this.size = 0; const now = Date.now(); if (now - this.rt > 1000) { this.rt = now; this.rn = 0; } if (++this.rn > RATE * 4) return this.close(1008); if (this.rn > RATE) continue; this.onMsg(this, t);
    }
  }
}
/* Проверка содержимого: только простые данные ограниченной глубины и размера */
const okVal = (v, d = 0, c = { n: 0 }) => { if (++c.n > 1500 || d > 7) return false; if (v === null || typeof v === 'boolean') return true; if (typeof v === 'number') return Number.isFinite(v); if (typeof v === 'string') return v.length <= 400; if (Array.isArray(v)) return v.every(x => okVal(x, d + 1, c)); if (typeof v !== 'object') return false; return Object.keys(v).every(k => /^[A-Za-z][A-Za-z0-9]{0,11}$/.test(k) && k !== 'constructor' && okVal(v[k], d + 1, c)); };
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const toOne = (R, m, id, o) => { const x = R.get(id); if (x && x !== m && x.c) x.c.send(o); };
const cast = (R, m, o) => { for (const x of R.values()) if (x !== m && x.c) x.c.send(o); };
function leave(m) { const R = rooms.get(m.room); clearTimeout(m.tm); if (R && R.get(m.id) === m) { R.delete(m.id); cast(R, m, { t: 'l', id: m.id }); if (!R.size) rooms.delete(m.room); } if (m.c && m.c.m === m) m.c.m = null; m.c = null; }
function onEnd(c) { const m = c.m; if (!m || m.c !== c) return; m.c = null; const R = rooms.get(m.room); if (!R) return; if (m.room === 'lobby' || c.code === 1000) return leave(m); cast(R, m, { t: 'a', id: m.id, on: 0 }); m.tm = setTimeout(() => leave(m), AWAY); }
function onMsg(c, txt) {
  let m; try { m = JSON.parse(txt); } catch (e) { return c.close(1007); } if (!isObj(m) || typeof m.t !== 'string') return c.close(1008);
  if (m.t === 'i') return c.send({ t: 'o', n: Number.isFinite(m.n) ? m.n : 0 });
  if (m.t === 'join') {
    if (typeof m.room !== 'string' || !/^[a-z0-9-]{1,40}$/.test(m.room)) return c.close(1008); if (c.m) leave(c.m); let R = rooms.get(m.room), me = null; const back = typeof m.k === 'string' && /^[a-f0-9]{32}$/.test(m.k);
    if (back && R) for (const x of R.values()) if (x.key === m.k) me = x; if (back && !me) return c.send({ t: 'gone' }); if (!R) rooms.set(m.room, R = new Map());
    if (me) { clearTimeout(me.tm); const old = me.c; me.c = c; c.m = me; if (old && old !== c) { old.m = null; old.close(1000); } } else { if (R.size >= (m.room === 'lobby' ? 200 : MAX_ROOM)) return c.send({ t: 'full' }); me = { id: crypto.randomBytes(8).toString('hex'), key: crypto.randomBytes(16).toString('hex'), room: m.room, d: {}, c, tm: 0 }; R.set(me.id, me); c.m = me; }
    c.send({ t: 'all', id: me.id, k: me.key, room: m.room, back: back ? 1 : 0, peers: [...R.values()].filter(x => x !== me).map(x => [x.id, x.d, x.c ? 1 : 0]) }); cast(R, me, back ? { t: 'a', id: me.id, on: 1 } : { t: 'j', id: me.id }); if (m.room === 'lobby') c.send(Ev.msg()); return;
  }
  if (m.t === 'p') { const x = c.m; if (!x || !isObj(m.d) || Object.keys(m.d).length > 40 || !okVal(m.d)) return; const d = Object.assign(Object.create(null), x.d); for (const k of Object.keys(m.d)) if (m.d[k] === null) delete d[k]; else d[k] = m.d[k]; if (JSON.stringify(d).length > MAX_MSG) return; x.d = d; const o = { t: 'p', id: x.id, d: m.d }; /* «to»: положение гостя нужно только хозяину комнаты */ typeof m.to === 'string' ? toOne(rooms.get(x.room), x, m.to, o) : cast(rooms.get(x.room), x, o); return; }
  if (m.t === 'leave') { if (c.m) leave(c.m); return; } c.close(1008);
}
const sameHost = q => { const o = q.headers.origin; if (!o) return true; try { return new URL(o).host === q.headers.host; } catch (e) { return false; } };
server.on('upgrade', (q, s, head) => {
  s.on('error', () => { }); const no = (c, t) => { s.end(`HTTP/1.1 ${c} ${t}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); }, H = q.headers, key = H['sec-websocket-key'] || '';
  if (q.url.split('?')[0] !== '/ws') return no(404, 'Not Found'); if (q.method !== 'GET' || !/websocket/i.test(H.upgrade || '') || Buffer.from(key, 'base64').length !== 16) return no(400, 'Bad Request'); if (H['sec-websocket-version'] !== '13') { s.end('HTTP/1.1 426 Upgrade Required\r\nSec-WebSocket-Version: 13\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'); return; } if (!sameHost(q)) return no(403, 'Forbidden'); if (all.size >= MAX_ALL) return no(503, 'Service Unavailable');
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); s.setTimeout(0); const c = new Conn(s, onMsg, onEnd); if (head && head.length) c.read(head);
});
setInterval(() => { const now = Date.now(); for (const c of [...all]) now - c.live > 16000 ? c.end(1006) : c.raw(frame('', 9)); }, 5000);
for (const g of ['SIGINT', 'SIGTERM']) process.on(g, () => { for (const c of [...all]) c.close(1001); setTimeout(() => process.exit(0), 200); });
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Порт ${PORT} занят. Запустите так: PORT=8090 node server.js` : e.message); process.exit(1); });
server.listen(PORT, () => { Ev.load(); console.log('Tennis Champions 3D запущен.\n\n  На этом компьютере:  http://localhost:' + PORT); lan().forEach(a => console.log(`  Для друга в вашей сети Wi-Fi:  http://${a}:${PORT}`)); console.log('\nЧтобы остановить, нажмите Ctrl+C.'); });
