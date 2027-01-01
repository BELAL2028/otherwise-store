/* ==================================================================
   otherwise — store backend (Cloudflare Worker + D1)

   Public
     GET  /api/catalog            products, stock and settings for the store
     POST /api/orders             place an order (cash on delivery)
     GET  /api/track?no=&phone=   order status for the customer
     POST /api/t                  anonymous visit/event beacon (no IPs kept)
     GET  /api/img/:id            product photos uploaded from the dashboard
   Admin (login with username + password, cookie session)
     /api/admin/*                 see admin() below; every route checks a role
   Everything else is served from ./public (the store and /admin).
   ================================================================== */

import { saveEdit, saveStock, undoRedo, restore, listEdits, getEdit, nav } from './history.js';

const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'];
const DEAD = ['cancelled', 'returned'];
const GOVS = ['Alexandria','Cairo','Giza','Qalyubia','Dakahlia','Sharqia','Gharbia','Monufia','Beheira','Kafr El Sheikh','Damietta','Port Said','Ismailia','Suez','Faiyum','Beni Suef','Minya','Asyut','Sohag','Qena','Luxor','Aswan','Red Sea','Matrouh','North Sinai','South Sinai','New Valley'];
const SESSION_HOURS = 12;
const PBKDF2_ITER = 20000;

/* What each role may do. owner > manager > orders */
const ROLES = {
  owner:   ['orders', 'customers', 'stats', 'catalog', 'team'],
  manager: ['orders', 'customers', 'stats', 'catalog'],
  orders:  ['orders', 'customers']
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, no TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', name TEXT NOT NULL, phone TEXT NOT NULL, gov TEXT NOT NULL, city TEXT NOT NULL, addr TEXT NOT NULL, notes TEXT, pay TEXT NOT NULL, items TEXT NOT NULL, item_count INTEGER NOT NULL, subtotal REAL, delivery_fee REAL, total REAL, admin_note TEXT, history TEXT NOT NULL DEFAULT '[]')`,
  `CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at)`,
  `CREATE INDEX IF NOT EXISTS orders_status ON orders(status)`,
  `CREATE INDEX IF NOT EXISTS orders_phone ON orders(phone)`,
  `CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS login_attempts_ip ON login_attempts(ip, at)`,
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, role TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, ver INTEGER NOT NULL DEFAULT 1, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, last_login TEXT)`,
  `CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, day TEXT NOT NULL, vid TEXT NOT NULL, sid TEXT NOT NULL, type TEXT NOT NULL, path TEXT, product TEXT, source TEXT, country TEXT, city TEXT, device TEXT)`,
  `CREATE INDEX IF NOT EXISTS events_day ON events(day, type)`,
  `CREATE TABLE IF NOT EXISTS stock (pid TEXT NOT NULL, colour TEXT NOT NULL, size TEXT NOT NULL, qty INTEGER NOT NULL, PRIMARY KEY (pid, colour, size))`,
  `CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS edits (id INTEGER PRIMARY KEY AUTOINCREMENT, parent INTEGER, at TEXT NOT NULL, by TEXT, kind TEXT NOT NULL, summary TEXT NOT NULL, catalog TEXT NOT NULL, stock TEXT NOT NULL DEFAULT '{}')`,
  `CREATE INDEX IF NOT EXISTS edits_parent ON edits(parent)`
];
/* columns added after the first version; adding twice just errors, which we ignore */
const MIGRATIONS = [
  `ALTER TABLE orders ADD COLUMN stock_applied INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE orders ADD COLUMN vid TEXT`,
  `ALTER TABLE orders ADD COLUMN source TEXT`,
  `ALTER TABLE orders ADD COLUMN device TEXT`
];

let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = (async () => {
      await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)));
      for (const m of MIGRATIONS) { try { await env.DB.prepare(m).run(); } catch (e) {} }
    })().catch(e => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

/* ---------- helpers ---------- */
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
});
const fail = (status, error, extra = {}) => json({ error, ...extra }, status);
const now = () => new Date().toISOString();
const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const daysAgo = n => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
function normPhone(v) {
  return String(v || '').replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0)
    .replace(/[\s\-().]/g, '').replace(/^(\+20|0020)/, '0');
}
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const randHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
async function pbkdf2(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: PBKDF2_ITER }, key, 256));
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function readJson(req, max = 200000) {
  const t = await req.text();
  if (t.length > max) throw { status: 413, error: 'too_large' };
  try { return JSON.parse(t); } catch { throw { status: 400, error: 'bad_json' }; }
}
async function kvGet(env, key) { const r = await env.DB.prepare('SELECT value FROM kv WHERE key = ?').bind(key).first(); return r ? r.value : null; }
async function kvSet(env, key, value) {
  await env.DB.prepare('INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at').bind(key, value, now()).run();
}
async function sessionSecret(env) {
  let s = await kvGet(env, 'session_secret');
  if (!s) { s = randHex(32); await env.DB.prepare('INSERT OR IGNORE INTO kv (key, value, updated_at) VALUES (?, ?, ?)').bind('session_secret', s, now()).run(); s = await kvGet(env, 'session_secret'); }
  return s;
}
function deviceOf(ua) { ua = ua || ''; return /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'mobile' : 'desktop'; }
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|curl|wget|python|monitor/i;
const SOURCES = ['instagram', 'facebook', 'tiktok', 'google', 'whatsapp', 'direct', 'other'];

/* ---------- catalog ---------- */
async function getCatalog(env, origin) {
  const v = await kvGet(env, 'catalog');
  if (v) { try { return JSON.parse(v); } catch {} }
  const r = await env.ASSETS.fetch(new Request(origin + '/catalog.json'));
  return r.ok ? r.json() : { settings: {}, categories: [], labels: [], products: [] };
}
const stockRows = rows => { const m = {}; for (const r of rows) (m[r.pid] = m[r.pid] || {})[r.colour + '|' + r.size] = r.qty; return m; };
async function stockMap(env) { return stockRows((await env.DB.prepare('SELECT pid, colour, size, qty FROM stock').all()).results); }
/* What a visitor gets: catalog and stock in one trip to the database, without anything hidden */
async function publicCatalog(env, origin) {
  const ask = () => env.DB.batch([env.DB.prepare("SELECT value FROM kv WHERE key = 'catalog'"), env.DB.prepare('SELECT pid, colour, size, qty FROM stock')]);
  let r;
  try { r = await ask(); } catch (e) { await ensureSchema(env); r = await ask(); } // first run: tables not there yet
  let c = null;
  try { c = JSON.parse(r[0].results[0].value); } catch {}
  if (!c) c = await getCatalog(env, origin);
  const seen = l => (l || []).filter(x => x && !x.hidden);
  const products = seen(c.products), ids = new Set(products.map(p => p.id)), stock = stockRows(r[1].results);
  for (const k of Object.keys(stock)) if (!ids.has(k)) delete stock[k];
  return { ...c, products, labels: seen(c.labels), categories: seen(c.categories).map(k => k.subs ? { ...k, subs: seen(k.subs) } : k), stock };
}
function validCatalog(c) {
  if (!c || typeof c !== 'object' || !Array.isArray(c.products) || !c.settings || typeof c.settings !== 'object') return false;
  if (!Array.isArray(c.categories) || !Array.isArray(c.labels)) return false;
  const cids = new Set();
  const okCat = (k, top) => k && typeof k.id === 'string' && /^[a-z0-9][a-z0-9-]{0,60}$/.test(k.id) && !cids.has(k.id) && cids.add(k.id)
    && typeof k.name === 'string' && k.name.trim() && (k.image == null || typeof k.image === 'string') && (k.items === undefined || Array.isArray(k.items))
    && (k.subs === undefined || (top && Array.isArray(k.subs) && k.subs.every(s => okCat(s, false))));
  if (!c.categories.every(k => okCat(k, true))) return false;
  const t = c.theme;
  if (t !== undefined && (!t || typeof t !== 'object' || Array.isArray(t) || Object.keys(t).length > 1500
    || !Object.entries(t).every(([k, v]) => /^[a-z]{1,8}\d{0,2}\.[a-z0-9]{1,12}(@m)?$/.test(k) && (typeof v === 'boolean' || (typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && v.length <= 1500))))) return false;
  /* pieces hung on each rail: { hero: [{ id, … }], hero2: … } */
  const r = c.rails;
  if (r !== undefined && (!r || typeof r !== 'object' || Array.isArray(r) || !Object.entries(r).every(([k, l]) => /^hero\d{0,2}$/.test(k) && Array.isArray(l) && l.length <= 200
    && l.every(o => o && typeof o === 'object' && typeof o.id === 'string' && /^[a-z0-9][a-z0-9-]{0,60}$/.test(o.id) && Object.entries(o).every(([, v]) => typeof v === 'boolean' || (typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && v.length <= 120)))))) return false;
  const ids = new Set();
  return c.products.every(p => p && typeof p.id === 'string' && /^[a-z0-9][a-z0-9-]{0,60}$/.test(p.id) && !ids.has(p.id) && ids.add(p.id)
    && typeof p.name === 'string' && p.name.trim() && Array.isArray(p.colours) && p.colours.length && Array.isArray(p.sizes) && p.sizes.length);
}

/* ---------- the shop page ----------
   index.html with the catalog already inside it, so the shop draws at once, in the owner's
   design, without a second request. Any trouble here and the plain page is served instead
   (it then fetches the catalog by itself). */
async function shopPage(req, env, url) {
  const [page, cat] = await Promise.all([
    env.ASSETS.fetch(new Request(url.origin + '/')),
    publicCatalog(env, url.origin).catch(e => { console.error('page', e); return null; })
  ]);
  if (!page.ok || !cat) return page;
  const json = JSON.stringify(cat).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const sum = hex(await crypto.subtle.digest('SHA-1', enc.encode((page.headers.get('etag') || '') + json))).slice(0, 20), etag = `W/"${sum}"`;
  const headers = new Headers(page.headers);
  headers.set('etag', etag); headers.set('cache-control', 'no-cache'); headers.delete('content-length');
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  return new HTMLRewriter().on('style#theme', { element(e) { e.after(`<script>window.__CAT=${json}</script>`, { html: true }); } }).transform(new Response(page.body, { status: 200, headers }));
}

/* ---------- stock ---------- */
/* Takes stock for an order. Lines without a stock row are unlimited. Returns the line that ran out, or null. */
async function takeStock(env, lines, force) {
  const done = [];
  for (const l of lines) {
    const row = await env.DB.prepare('SELECT qty FROM stock WHERE pid = ? AND colour = ? AND size = ?').bind(l.id, l.colour, l.size).first();
    if (!row) continue;
    const r = force
      ? await env.DB.prepare('UPDATE stock SET qty = MAX(0, qty - ?) WHERE pid = ? AND colour = ? AND size = ?').bind(l.qty, l.id, l.colour, l.size).run()
      : await env.DB.prepare('UPDATE stock SET qty = qty - ? WHERE pid = ? AND colour = ? AND size = ? AND qty >= ?').bind(l.qty, l.id, l.colour, l.size, l.qty).run();
    if (!r.meta.changes) { await giveStock(env, done); return { line: l, left: row.qty }; }
    done.push(l);
  }
  return null;
}
async function giveStock(env, lines) {
  for (const l of lines) await env.DB.prepare('UPDATE stock SET qty = qty + ? WHERE pid = ? AND colour = ? AND size = ?').bind(l.qty, l.id, l.colour, l.size).run();
}

/* ---------- orders ---------- */
async function newOrderNo(env) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let t = 0; t < 5; t++) {
    const no = 'OW-' + [...crypto.getRandomValues(new Uint8Array(6))].map(x => abc[x % abc.length]).join('');
    if (!(await env.DB.prepare('SELECT 1 FROM orders WHERE no = ?').bind(no).first())) return no;
  }
  throw new Error('no_number');
}

async function placeOrder(req, env, url) {
  const body = await readJson(req, 20000);
  if (body.website) return fail(400, 'rejected'); // honeypot: people never fill it
  const c = body.customer || {};
  const cust = { name: str(c.name, 80), phone: normPhone(c.phone), gov: str(c.gov, 40), city: str(c.city, 80), addr: str(c.addr, 200), notes: str(c.notes, 500), pay: str(c.pay, 40) || 'Cash on delivery' };
  const bad = [];
  if (!cust.name) bad.push('name');
  if (!/^01[0125]\d{8}$/.test(cust.phone)) bad.push('phone');
  if (!GOVS.includes(cust.gov)) bad.push('gov');
  if (!cust.city) bad.push('city');
  if (!cust.addr) bad.push('addr');
  if (bad.length) return fail(400, 'invalid_fields', { fields: bad });

  const catalog = await getCatalog(env, url.origin), s = catalog.settings || {};
  if (s.closed) return fail(409, 'store_closed');
  if (!['Cash on delivery'].concat(s.otherPayment ? [String(s.otherPayment)] : []).includes(cust.pay)) cust.pay = 'Cash on delivery';

  const items = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  if (!items.length) return fail(400, 'empty_bag');
  const lines = [];
  for (const it of items) {
    const p = catalog.products.find(x => x.id === it.id && !x.hidden);
    const qty = Number(it.qty);
    if (!p) return fail(409, 'unavailable', { id: it.id });
    if (p.soldOut) return fail(409, 'sold_out', { id: p.id, name: p.name });
    const colour = (p.colours || []).find(x => x.name === it.colour), size = (p.sizes || []).find(x => x === it.size);
    if (!colour || !size || !Number.isInteger(qty) || qty < 1 || qty > 10) return fail(400, 'invalid_item', { id: p.id });
    const same = lines.find(l => l.id === p.id && l.colour === colour.name && l.size === size);
    if (same) { same.qty = Math.min(10, same.qty + qty); continue; }
    lines.push({ id: p.id, name: p.name, colour: colour.name, size, qty, price: typeof p.price === 'number' ? p.price : null, img: colour.img || null });
  }
  const subtotal = lines.every(l => l.price != null) ? lines.reduce((a, l) => a + l.price * l.qty, 0) : null;
  const fee = typeof s.deliveryFee === 'number' ? (typeof s.freeDeliveryOver === 'number' && subtotal != null && subtotal >= s.freeDeliveryOver ? 0 : s.deliveryFee) : null;
  const total = subtotal != null && fee != null ? subtotal + fee : null;

  const since = new Date(Date.now() - 3600e3).toISOString();
  const recent = await env.DB.prepare('SELECT COUNT(*) n FROM orders WHERE phone = ? AND created_at > ?').bind(cust.phone, since).first();
  if (recent && recent.n >= 5) return fail(429, 'too_many_orders');

  const out = await takeStock(env, lines, false);
  if (out) return fail(409, 'out_of_stock', { id: out.line.id, name: out.line.name, colour: out.line.colour, size: out.line.size, left: out.left });

  const vid = /^[a-z0-9]{8,40}$/.test(body.vid || '') ? body.vid : null;
  const source = SOURCES.includes(body.src) ? body.src : 'direct';
  const device = deviceOf(req.headers.get('user-agent'));
  const no = await newOrderNo(env), at = now();
  try {
    await env.DB.prepare(`INSERT INTO orders (no, created_at, updated_at, status, name, phone, gov, city, addr, notes, pay, items, item_count, subtotal, delivery_fee, total, history, stock_applied, vid, source, device)
      VALUES (?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`)
      .bind(no, at, at, cust.name, cust.phone, cust.gov, cust.city, cust.addr, cust.notes || null, cust.pay, JSON.stringify(lines),
        lines.reduce((a, l) => a + l.qty, 0), subtotal, fee, total, JSON.stringify([{ status: 'new', at }]), vid, source, device).run();
  } catch (e) { await giveStock(env, lines); throw e; }
  if (vid) await logEvent(env, req, { vid, sid: str(body.sid, 40) || vid, type: 'order', path: '/done', source }).catch(() => {});
  return json({ no, subtotal, deliveryFee: fee, total }, 201);
}

async function trackOrder(env, url) {
  const no = str(url.searchParams.get('no'), 20).toUpperCase(), phone = normPhone(url.searchParams.get('phone'));
  if (!no || !phone) return fail(400, 'missing');
  const o = await env.DB.prepare('SELECT no, created_at, status, items, subtotal, delivery_fee, total, history, phone FROM orders WHERE no = ?').bind(no).first();
  if (!o || o.phone !== phone) return fail(404, 'not_found');
  return json({ no: o.no, createdAt: o.created_at, status: o.status, items: JSON.parse(o.items), subtotal: o.subtotal, deliveryFee: o.delivery_fee, total: o.total,
    history: JSON.parse(o.history).map(h => ({ status: h.status, at: h.at })) });
}

/* ---------- visitor analytics ---------- */
async function logEvent(env, req, e) {
  const cf = req.cf || {};
  const at = now();
  await env.DB.prepare('INSERT INTO events (at, day, vid, sid, type, path, product, source, country, city, device) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(at, at.slice(0, 10), e.vid, e.sid, e.type, e.path || null, e.product || null, e.source || null, cf.country || null, cf.city || null, deviceOf(req.headers.get('user-agent'))).run();
}
async function beacon(req, env) {
  if (BOT.test(req.headers.get('user-agent') || '')) return new Response(null, { status: 204 });
  const t = await req.text();
  if (t.length > 1500) return new Response(null, { status: 204 });
  let b; try { b = JSON.parse(t); } catch { return new Response(null, { status: 204 }); }
  const type = ['view', 'product', 'cart', 'checkout'].includes(b.type) ? b.type : null;
  if (!type || !/^[a-z0-9]{8,40}$/.test(b.vid || '') || !/^[a-z0-9]{8,40}$/.test(b.sid || '')) return new Response(null, { status: 204 });
  await logEvent(env, req, { vid: b.vid, sid: b.sid, type, path: str(b.path, 100), product: /^[a-z0-9-]{1,60}$/.test(b.product || '') ? b.product : null,
    source: SOURCES.includes(b.src) ? b.src : 'direct' });
  // keep the table small: now and then drop events older than 13 months
  if (Math.random() < 0.005) await env.DB.prepare('DELETE FROM events WHERE day < ?').bind(daysAgo(400)).run();
  return new Response(null, { status: 204 });
}

/* ---------- images ---------- */
async function serveImage(req, env, id, ctx) {
  if (!/^[a-f0-9]{24}$/.test(id)) return fail(404, 'not_found');
  /* photos never change under the same address, so Cloudflare's edge keeps them */
  const cache = caches.default, key = new Request(new URL('/api/img/' + id, req.url)), hit = await cache.match(key).catch(() => null);
  if (hit) return hit;
  const r = await env.DB.prepare('SELECT type, data FROM images WHERE id = ?').bind(id).first();
  if (!r) return fail(404, 'not_found');
  const bin = Uint8Array.from(atob(r.data), c => c.charCodeAt(0));
  const res = new Response(bin, { headers: { 'content-type': r.type, 'cache-control': 'public, max-age=31536000, immutable' } });
  ctx.waitUntil(cache.put(key, res.clone()).catch(() => {}));
  return res;
}

async function cutout(env, stream) {
  if (!env.IMAGES) throw new Error('no IMAGES binding');
  const r = (await env.IMAGES.input(stream).transform({ segment: 'foreground' }).output({ format: 'image/webp', quality: 90 })).response();
  return new Response(r.body, { headers: { 'content-type': 'image/webp', 'cache-control': 'no-store' } });
}

/* ---------- admin: users & sessions ---------- */
function cookie(req, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
async function currentUser(req, env) {
  const v = cookie(req, 'ow_admin'); if (!v) return null;
  const [uid, ver, exp, sig] = v.split('.');
  if (!uid || !ver || !exp || !sig || Number(exp) < Date.now()) return null;
  if (!safeEqual(sig, await hmac(await sessionSecret(env), [uid, ver, exp].join('.')))) return null;
  const u = await env.DB.prepare('SELECT id, username, name, role, ver, active FROM users WHERE id = ?').bind(Number(uid)).first();
  return u && u.active && String(u.ver) === ver && ROLES[u.role] ? u : null;
}
async function sessionCookie(env, u, req) {
  const exp = String(Date.now() + SESSION_HOURS * 3600e3), base = [u.id, u.ver, exp].join('.');
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `ow_admin=${base}.${await hmac(await sessionSecret(env), base)}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${secure}`;
}
const validUsername = u => /^[a-z0-9._@+-]{3,60}$/i.test(u);
const validPassword = p => typeof p === 'string' && p.length >= 10 && p.length <= 200;
async function createUser(env, { username, name, role, password }) {
  const salt = randHex(16);
  await env.DB.prepare('INSERT INTO users (username, name, role, salt, hash, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(username, name, role, salt, await pbkdf2(password, salt), now()).run();
}
async function login(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  const since = new Date(Date.now() - 15 * 60e3).toISOString();
  const tries = await env.DB.prepare('SELECT COUNT(*) n FROM login_attempts WHERE ip = ? AND at > ?').bind(ip, since).first();
  if (tries && tries.n >= 8) return fail(429, 'too_many_attempts');
  const body = await readJson(req, 2000);
  const username = str(body.username, 60), password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  const wrong = async () => { await env.DB.prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)').bind(ip, now()).run(); return fail(401, 'wrong_login'); };
  if (!username || !password) return wrong();

  // First run: while no owner exists, the ADMIN_USERNAME / ADMIN_PASSWORD secrets create the owner account.
  const owners = await env.DB.prepare("SELECT COUNT(*) n FROM users WHERE role = 'owner' AND active = 1").first();
  if (!owners.n) {
    if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD) return fail(503, 'no_owner_setup');
    const okU = safeEqual(await hmac('ow', username.toLowerCase()), await hmac('ow', String(env.ADMIN_USERNAME).toLowerCase()));
    const okP = safeEqual(await hmac('ow', password), await hmac('ow', String(env.ADMIN_PASSWORD)));
    if (!okU || !okP) return wrong();
    const existing = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
    if (existing) {
      const salt = randHex(16);
      await env.DB.prepare("UPDATE users SET role = 'owner', active = 1, salt = ?, hash = ?, ver = ver + 1 WHERE id = ?").bind(salt, await pbkdf2(password, salt), existing.id).run();
    } else await createUser(env, { username: String(env.ADMIN_USERNAME), name: String(env.ADMIN_NAME || env.ADMIN_USERNAME).slice(0, 60), role: 'owner', password });
  }

  const u = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
  if (!u || !u.active || !safeEqual(await pbkdf2(password, u.salt), u.hash)) return wrong();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM login_attempts WHERE ip = ? OR at < ?').bind(ip, since),
    env.DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(now(), u.id)
  ]);
  return json({ ok: true, user: { username: u.username, name: u.name, role: u.role } }, 200, { 'set-cookie': await sessionCookie(env, u, req) });
}

/* ---------- admin: orders ---------- */
function orderRow(o) {
  return { no: o.no, createdAt: o.created_at, updatedAt: o.updated_at, status: o.status, name: o.name, phone: o.phone, gov: o.gov, city: o.city,
    addr: o.addr, notes: o.notes, pay: o.pay, items: JSON.parse(o.items), itemCount: o.item_count, subtotal: o.subtotal,
    deliveryFee: o.delivery_fee, total: o.total, adminNote: o.admin_note, history: JSON.parse(o.history), source: o.source, device: o.device };
}
function orderFilter(url) {
  const where = [], args = [];
  const st = url.searchParams.get('status');
  if (st && STATUSES.includes(st)) { where.push('status = ?'); args.push(st); }
  const q = str(url.searchParams.get('q'), 60).replace(/[%_]/g, '');
  if (q) { where.push('(no LIKE ? OR name LIKE ? OR phone LIKE ?)'); args.push('%' + q.toUpperCase() + '%', '%' + q + '%', '%' + (normPhone(q) || q) + '%'); }
  const from = url.searchParams.get('from'), to = url.searchParams.get('to');
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) { where.push('created_at >= ?'); args.push(from); }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) { where.push('created_at < ?'); args.push(new Date(Date.parse(to) + 86400e3).toISOString().slice(0, 10)); }
  return { sql: where.length ? ' WHERE ' + where.join(' AND ') : '', args };
}
const csvCell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };

async function updateOrder(env, no, body, user) {
  const o = await env.DB.prepare('SELECT * FROM orders WHERE no = ?').bind(no).first();
  if (!o) return fail(404, 'not_found');
  const hist = JSON.parse(o.history);
  let status = o.status, note = o.admin_note, applied = o.stock_applied;
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return fail(400, 'bad_status');
    if (body.status !== status) {
      const lines = JSON.parse(o.items);
      if (DEAD.includes(body.status) && applied) { await giveStock(env, lines); applied = 0; }
      if (!DEAD.includes(body.status) && !applied && DEAD.includes(status)) { await takeStock(env, lines, true); applied = 1; }
      status = body.status; hist.push({ status, at: now(), by: user.name });
    }
  }
  if (body.adminNote !== undefined) note = str(body.adminNote, 1000) || null;
  await env.DB.prepare('UPDATE orders SET status = ?, admin_note = ?, history = ?, updated_at = ?, stock_applied = ? WHERE no = ?').bind(status, note, JSON.stringify(hist), now(), applied, o.no).run();
  return json(orderRow(await env.DB.prepare('SELECT * FROM orders WHERE no = ?').bind(o.no).first()));
}

/* ---------- admin: design history ---------- */
/* only how things look, never names, prices or stock */
function designOf(c) {
  const pick = (l, f) => { const o = {}; for (const x of l || []) { const v = f(x); if (v) o[x.id] = v; if (x.subs) Object.assign(o, pick(x.subs, f)); } return o; };
  const style = x => x.style && Object.keys(x.style).length ? x.style : null;
  return { theme: c.theme || {}, rails: c.rails || {}, products: pick(c.products, style), categories: pick(c.categories, style),
    labels: pick(c.labels, l => { const o = {}; for (const k of ['bg', 'color', 'shape', 'size', 'hidden']) if (l[k] != null && l[k] !== false) o[k] = l[k]; return Object.keys(o).length ? o : null; }) };
}
async function designHistory(env) { try { const h = JSON.parse(await kvGet(env, 'design_history')); return Array.isArray(h) ? h : []; } catch { return []; } }

/* ---------- admin: numbers ---------- */
async function stats(env, url) {
  const days = Math.min(3650, Math.max(1, Number(url.searchParams.get('days')) || 30));
  const since = days === 1 ? now().slice(0, 10) : daysAgo(days - 1);
  const prevSince = daysAgo(days * 2 - 1);
  const live = "status NOT IN ('cancelled','returned')";
  const DB = env.DB;
  const r = await DB.batch([
    /*0*/ DB.prepare('SELECT status, COUNT(*) n FROM orders WHERE created_at >= ? GROUP BY status').bind(since),
    /*1*/ DB.prepare(`SELECT COUNT(*) orders, COALESCE(SUM(total),0) revenue, COALESCE(SUM(item_count),0) pieces, COUNT(DISTINCT phone) customers, COUNT(total) priced FROM orders WHERE created_at >= ? AND ${live}`).bind(since),
    /*2*/ DB.prepare(`SELECT COUNT(*) orders, COALESCE(SUM(total),0) revenue FROM orders WHERE created_at >= ? AND created_at < ? AND ${live}`).bind(prevSince, since),
    /*3*/ DB.prepare(`SELECT substr(created_at,1,10) d, COUNT(*) n, COALESCE(SUM(total),0) revenue FROM orders WHERE created_at >= ? AND ${live} GROUP BY d`).bind(since),
    /*4*/ DB.prepare(`SELECT items, gov, source, device, created_at FROM orders WHERE created_at >= ? AND ${live}`).bind(since),
    /*5*/ DB.prepare(`SELECT COUNT(DISTINCT vid) visitors, COUNT(DISTINCT sid) sessions, SUM(type='view') views, SUM(type='product') productViews, SUM(type='cart') carts, SUM(type='checkout') checkouts FROM events WHERE day >= ?`).bind(since),
    /*6*/ DB.prepare(`SELECT COUNT(DISTINCT vid) visitors FROM events WHERE day >= ? AND day < ?`).bind(prevSince, since),
    /*7*/ DB.prepare(`SELECT day d, COUNT(DISTINCT vid) n FROM events WHERE day >= ? GROUP BY day`).bind(since),
    /*8*/ DB.prepare(`SELECT source k, COUNT(DISTINCT sid) n FROM events WHERE day >= ? AND type = 'view' GROUP BY source ORDER BY n DESC`).bind(since),
    /*9*/ DB.prepare(`SELECT device k, COUNT(DISTINCT vid) n FROM events WHERE day >= ? GROUP BY device ORDER BY n DESC`).bind(since),
    /*10*/ DB.prepare(`SELECT COALESCE(city, country, '?') k, country c, COUNT(DISTINCT vid) n FROM events WHERE day >= ? GROUP BY k ORDER BY n DESC LIMIT 10`).bind(since),
    /*11*/ DB.prepare(`SELECT product k, SUM(type='product') views, COUNT(DISTINCT CASE WHEN type='product' THEN vid END) viewers, SUM(type='cart') carts FROM events WHERE day >= ? AND product IS NOT NULL GROUP BY product`).bind(since),
    /*12*/ DB.prepare(`SELECT path k, COUNT(*) n FROM events WHERE day >= ? AND type = 'view' GROUP BY path ORDER BY n DESC LIMIT 10`).bind(since),
    /*13*/ DB.prepare(`SELECT COUNT(*) n FROM (SELECT phone FROM orders WHERE ${live} GROUP BY phone HAVING COUNT(*) > 1 AND MAX(created_at) >= ?)`).bind(since),
    /*14*/ DB.prepare(`SELECT COUNT(*) n FROM orders WHERE created_at >= ?`).bind(now().slice(0, 10)),
    /*15*/ DB.prepare(`SELECT COUNT(DISTINCT vid) n FROM events WHERE at >= ?`).bind(new Date(Date.now() - 5 * 60e3).toISOString())
  ]);
  const byStatus = Object.fromEntries(r[0].results.map(x => [x.status, x.n]));
  const allOrders = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const t = r[1].results[0], ev = r[5].results[0];
  const prod = {}, variants = {}, gov = {}, src = {}, dev = {}, hours = Array(24).fill(0);
  for (const o of r[4].results) {
    gov[o.gov] = (gov[o.gov] || 0) + 1;
    src[o.source || 'direct'] = (src[o.source || 'direct'] || 0) + 1;
    dev[o.device || 'unknown'] = (dev[o.device || 'unknown'] || 0) + 1;
    hours[Number(new Date(o.created_at).toLocaleString('en-US', { timeZone: 'Africa/Cairo', hour: 'numeric', hourCycle: 'h23' })) % 24]++;
    for (const l of JSON.parse(o.items)) {
      const p = prod[l.id] = prod[l.id] || { id: l.id, name: l.name, qty: 0, orders: 0, revenue: 0 };
      p.qty += l.qty; p.orders++; p.revenue += (l.price || 0) * l.qty;
      const k = l.name + ' · ' + l.colour + ' · ' + l.size;
      variants[k] = (variants[k] || 0) + l.qty;
    }
  }
  for (const e of r[11].results) {
    const p = prod[e.k] = prod[e.k] || { id: e.k, name: null, qty: 0, orders: 0, revenue: 0 };
    p.views = e.views; p.viewers = e.viewers; p.carts = e.carts;
  }
  const catalog = await getCatalog(env, url.origin);
  for (const p of Object.values(prod)) { if (!p.name) { const c = catalog.products.find(x => x.id === p.id); p.name = c ? c.name : p.id; } }
  const toList = o => Object.entries(o).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
  return json({
    days, since,
    orders: { count: t.orders, all: allOrders, revenue: t.revenue, pieces: t.pieces, customers: t.customers, aov: t.priced ? t.revenue / t.priced : null,
      today: r[14].results[0].n, returning: r[13].results[0].n, prevCount: r[2].results[0].orders, prevRevenue: r[2].results[0].revenue,
      cancelled: byStatus.cancelled || 0, returned: byStatus.returned || 0 },
    byStatus,
    visitors: { visitors: ev.visitors || 0, sessions: ev.sessions || 0, views: ev.views || 0, productViews: ev.productViews || 0, carts: ev.carts || 0,
      checkouts: ev.checkouts || 0, prevVisitors: r[6].results[0].visitors || 0, online: r[15].results[0].n },
    perDay: { orders: r[3].results, visitors: r[7].results },
    products: Object.values(prod).sort((a, b) => b.qty - a.qty || (b.views || 0) - (a.views || 0)),
    variants: toList(variants).slice(0, 10),
    govs: toList(gov).slice(0, 10), orderSources: toList(src), orderDevices: toList(dev), hours,
    sources: r[8].results, devices: r[9].results, places: r[10].results, pages: r[12].results
  });
}

/* ---------- admin router ---------- */
async function admin(req, env, url, path) {
  const m = req.method;
  if (path === 'login' && m === 'POST') return login(req, env);
  if (path === 'logout' && m === 'POST') return json({ ok: true }, 200, { 'set-cookie': 'ow_admin=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0' });
  const user = await currentUser(req, env);
  if (!user) return fail(401, 'login_required');
  if (m !== 'GET' && req.headers.get('x-ow') !== '1') return fail(403, 'forbidden'); // writes only from the dashboard page
  const can = perm => ROLES[user.role].includes(perm);
  const deny = () => fail(403, 'no_permission');

  if (path === 'me' && m === 'GET') return json({ username: user.username, name: user.name, role: user.role, perms: ROLES[user.role] });
  if (path === 'me/password' && m === 'POST') {
    const b = await readJson(req, 2000);
    const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first();
    if (!safeEqual(await pbkdf2(String(b.current || ''), u.salt), u.hash)) return fail(400, 'wrong_current');
    if (!validPassword(b.password)) return fail(400, 'weak_password');
    const salt = randHex(16);
    await env.DB.prepare('UPDATE users SET salt = ?, hash = ?, ver = ver + 1 WHERE id = ?').bind(salt, await pbkdf2(b.password, salt), user.id).run();
    const fresh = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first();
    return json({ ok: true }, 200, { 'set-cookie': await sessionCookie(env, fresh, req) });
  }

  /* orders */
  if (path === 'orders' && m === 'GET') {
    if (!can('orders')) return deny();
    const f = orderFilter(url);
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit')) || 50)), offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
    const [rows, cnt] = await env.DB.batch([
      env.DB.prepare(`SELECT * FROM orders${f.sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...f.args, limit, offset),
      env.DB.prepare(`SELECT COUNT(*) n FROM orders${f.sql}`).bind(...f.args)
    ]);
    const counts = await env.DB.prepare('SELECT status, COUNT(*) n FROM orders GROUP BY status').all();
    return json({ orders: rows.results.map(orderRow), total: cnt.results[0].n, counts: Object.fromEntries(counts.results.map(x => [x.status, x.n])) });
  }
  if (path === 'orders.csv' && m === 'GET') {
    if (!can('orders')) return deny();
    const f = orderFilter(url);
    const rows = await env.DB.prepare(`SELECT * FROM orders${f.sql} ORDER BY created_at DESC LIMIT 10000`).bind(...f.args).all();
    const head = ['Order', 'Date', 'Status', 'Name', 'Phone', 'Governorate', 'City', 'Address', 'Items', 'Qty', 'Subtotal', 'Delivery', 'Total', 'Payment', 'Source', 'Customer notes', 'Admin note'];
    const lines = rows.results.map(o => [o.no, o.created_at.replace('T', ' ').slice(0, 16), o.status, o.name, o.phone, o.gov, o.city, o.addr,
      JSON.parse(o.items).map(l => `${l.name} (${l.colour}, ${l.size}) x${l.qty}`).join(' | '), o.item_count, o.subtotal, o.delivery_fee, o.total, o.pay, o.source, o.notes, o.admin_note].map(csvCell).join(','));
    return new Response('﻿' + [head.join(','), ...lines].join('\r\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="otherwise-orders.csv"', 'cache-control': 'no-store' } });
  }
  const om = path.match(/^orders\/(OW-[A-Z0-9]{6})$/);
  if (om) {
    if (!can('orders')) return deny();
    if (m === 'GET') { const o = await env.DB.prepare('SELECT * FROM orders WHERE no = ?').bind(om[1]).first(); return o ? json(orderRow(o)) : fail(404, 'not_found'); }
    if (m === 'PATCH') return updateOrder(env, om[1], await readJson(req, 5000), user);
  }

  /* customers */
  if (path === 'customers' && m === 'GET') {
    if (!can('customers')) return deny();
    const q = str(url.searchParams.get('q'), 60).replace(/[%_]/g, '');
    const where = q ? ' WHERE name LIKE ? OR phone LIKE ?' : '';
    const rows = await env.DB.prepare(`SELECT phone, MAX(name) name, MAX(gov) gov, COUNT(*) orders,
      SUM(CASE WHEN status NOT IN ('cancelled','returned') THEN COALESCE(total,0) ELSE 0 END) spent,
      SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) returns, SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) cancels,
      MIN(created_at) first, MAX(created_at) last FROM orders${where} GROUP BY phone ORDER BY last DESC LIMIT 1000`).bind(...(q ? ['%' + q + '%', '%' + (normPhone(q) || q) + '%'] : [])).all();
    return json({ customers: rows.results });
  }

  /* numbers */
  if (path === 'stats' && m === 'GET') return can('stats') ? stats(env, url) : deny();

  /* catalog, stock, images */
  if (path === 'catalog' && m === 'GET') {
    if (!can('catalog')) return deny();
    const c = await getCatalog(env, url.origin);
    return json({ catalog: c, stock: await stockMap(env), history: await nav(env) });
  }
  if (path === 'catalog' && m === 'PUT') {
    if (!can('catalog')) return deny();
    const b = await readJson(req, 500000), c = b.catalog;
    if (!validCatalog(c)) return fail(400, 'bad_catalog');
    const cur = await getCatalog(env, url.origin);
    if (b.base && cur.updatedAt && b.base !== cur.updatedAt) return fail(409, 'changed_elsewhere');
    c.updatedAt = now();
    /* published from the design editor: keep the previous look, to go back to */
    if (b.design) {
      const was = JSON.stringify(designOf(cur));
      if (was !== JSON.stringify(designOf(c))) {
        const h = await designHistory(env);
        h.unshift({ at: cur.updatedAt || c.updatedAt, until: c.updatedAt, by: user.name, d: JSON.parse(was) });
        await kvSet(env, 'design_history', JSON.stringify(h.slice(0, 15)));
      }
    }
    const edit = await saveEdit(env, user, cur, c);
    return json({ ok: true, updatedAt: c.updatedAt, edit, history: await nav(env) });
  }
  /* edit history: list, one version, undo, redo, go back to a version */
  if (path === 'edits' && m === 'GET') return can('catalog') ? json(await listEdits(env, await getCatalog(env, url.origin), Number(url.searchParams.get('before')) || 0)) : deny();
  const em = path.match(/^edits\/(undo|redo|\d{1,12})(\/restore)?$/);
  if (em) {
    if (!can('catalog')) return deny();
    const id = Number(em[1]);
    if (m === 'GET' && id) return json(await getEdit(env, id));
    if (m === 'POST' && (id ? em[2] : !em[2])) {
      const b = await readJson(req, 2000), cur = await getCatalog(env, url.origin);
      const label = id ? await restore(env, user, cur, b.pos, id) : await undoRedo(env, cur, b.pos, em[1] === 'redo');
      return json({ ok: true, label, history: await nav(env) });
    }
  }
  if (path === 'designs' && m === 'GET') return can('catalog') ? json({ designs: await designHistory(env) }) : deny();
  const sm = path.match(/^stock\/([a-z0-9][a-z0-9-]{0,60})$/);
  if (sm && m === 'PUT') {
    if (!can('catalog')) return deny();
    const b = await readJson(req, 50000);
    const entries = Array.isArray(b.entries) ? b.entries.slice(0, 500) : [];
    const rows = entries.map(e => ({ colour: e.colour, size: e.size, qty: Number(e.qty) }))
      .filter(e => typeof e.colour === 'string' && typeof e.size === 'string' && Number.isInteger(e.qty) && e.qty >= 0 && e.qty <= 100000)
      .map(e => ({ ...e, colour: e.colour.slice(0, 40), size: e.size.slice(0, 12) }));
    await saveStock(env, user, await getCatalog(env, url.origin), sm[1], rows, Number(b.edit) || null);
    return json({ ok: true, stock: (await stockMap(env))[sm[1]] || {}, history: await nav(env) });
  }
  /* a photo in, the same photo without its background out (Cloudflare Images); nothing is stored */
  if (path === 'cutout' && m === 'POST') {
    if (!can('catalog')) return deny();
    if (!/^image\/(webp|jpeg|png)$/.test((req.headers.get('content-type') || '').split(';')[0])) return fail(415, 'bad_type');
    if (Number(req.headers.get('content-length')) > 5000000) return fail(413, 'too_large');
    try { return await cutout(env, req.body); } catch (e) { console.error('cutout', e); return fail(502, 'cutout_failed'); }
  }
  if (path === 'images' && m === 'POST') {
    if (!can('catalog')) return deny();
    const type = (req.headers.get('content-type') || '').split(';')[0];
    if (!['image/webp', 'image/jpeg', 'image/png'].includes(type)) return fail(415, 'bad_type');
    const buf = new Uint8Array(await req.arrayBuffer());
    if (!buf.length || buf.length > 1400000) return fail(413, 'too_large');
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    const id = randHex(12);
    await env.DB.prepare('INSERT INTO images (id, type, data, size, created_at) VALUES (?, ?, ?, ?, ?)').bind(id, type, btoa(s), buf.length, now()).run();
    return json({ url: '/api/img/' + id }, 201);
  }

  /* team */
  if (path === 'users') {
    if (!can('team')) return deny();
    if (m === 'GET') {
      const r = await env.DB.prepare('SELECT id, username, name, role, active, created_at, last_login FROM users ORDER BY id').all();
      return json({ users: r.results });
    }
    if (m === 'POST') {
      const b = await readJson(req, 2000);
      const username = str(b.username, 60), name = str(b.name, 60) || username;
      if (!validUsername(username)) return fail(400, 'bad_username');
      if (!ROLES[b.role]) return fail(400, 'bad_role');
      if (!validPassword(b.password)) return fail(400, 'weak_password');
      if (await env.DB.prepare('SELECT 1 FROM users WHERE username = ?').bind(username).first()) return fail(409, 'username_taken');
      await createUser(env, { username, name, role: b.role, password: b.password });
      return json({ ok: true }, 201);
    }
  }
  const um = path.match(/^users\/(\d+)$/);
  if (um && m === 'PATCH') {
    if (!can('team')) return deny();
    const b = await readJson(req, 2000), id = Number(um[1]);
    const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
    if (!u) return fail(404, 'not_found');
    const role = b.role !== undefined ? b.role : u.role, active = b.active !== undefined ? (b.active ? 1 : 0) : u.active;
    if (!ROLES[role]) return fail(400, 'bad_role');
    if (u.role === 'owner' && (role !== 'owner' || !active)) {
      const o = await env.DB.prepare("SELECT COUNT(*) n FROM users WHERE role = 'owner' AND active = 1 AND id != ?").bind(id).first();
      if (!o.n) return fail(400, 'last_owner');
    }
    let salt = u.salt, hash = u.hash, ver = u.ver;
    if (b.password !== undefined) { if (!validPassword(b.password)) return fail(400, 'weak_password'); salt = randHex(16); hash = await pbkdf2(b.password, salt); ver++; }
    if (role !== u.role || active !== u.active) ver++;
    const name = b.name !== undefined ? (str(b.name, 60) || u.username) : u.name;
    await env.DB.prepare('UPDATE users SET name = ?, role = ?, active = ?, salt = ?, hash = ?, ver = ? WHERE id = ?').bind(name, role, active, salt, hash, ver, id).run();
    return json({ ok: true });
  }

  return fail(404, 'not_found');
}

/* ---------- router ---------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/' && req.method === 'GET') { try { return await shopPage(req, env, url); } catch (e) { console.error(e); return env.ASSETS.fetch(req); } }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      const path = url.pathname.slice(5);
      if (path === 'catalog' && req.method === 'GET') return json(await publicCatalog(env, url.origin), 200, { 'cache-control': 'public, max-age=20' });
      if (path.startsWith('img/') && req.method === 'GET') return await serveImage(req, env, path.slice(4), ctx);
      await ensureSchema(env);
      if (path === 'orders' && req.method === 'POST') return await placeOrder(req, env, url);
      if (path === 'track' && req.method === 'GET') return await trackOrder(env, url);
      if (path === 't' && req.method === 'POST') return await beacon(req, env);
      if (path.startsWith('admin/')) return await admin(req, env, url, path.slice(6));
      return fail(404, 'not_found');
    } catch (e) {
      if (e && e.status) return fail(e.status, e.error);
      console.error(e);
      return fail(500, 'server_error');
    }
  }
};
