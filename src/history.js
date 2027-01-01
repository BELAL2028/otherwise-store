/* Edit history: every saved change to the catalog, design, texts or stock is one row in `edits`
   holding the whole catalog as it was AFTER that change, and the stock numbers the change touched.
   kv.edit_pos says which row the shop is on. Undo and redo move along parent links and delete nothing;
   going back to an old row adds a new row, so that can be undone too. */
const KEEP = 1000;
const now = () => new Date().toISOString();
const N = s => '\u2068' + String(s) + '\u2069'; // keeps English names in place inside Arabic lines
const SECTIONS = { g: 'الشكل العام', home: 'ترتيب الأقسام', ann: 'شريط الإعلان', head: 'الهيدر', shot: 'بانر الصورة', hero: 'بانر العلاقات', cats: 'كروت الفئات', grid: 'كروت المنتجات', bd: 'الشارات', about: 'قسم About', pp: 'صفحة المنتج', btn: 'الأزرار', perks: 'شريط المميزات', foot: 'الفوتر' };

/* ---------- comparing two catalogs ---------- */
const OFF = new Set(['hidden', 'soldOut', 'closed', 'plain', 'noHang']); // missing and false mean the same
function tidy(v, key) {
  if (v === '' || v == null || (v === false && OFF.has(key))) return undefined;
  if (Array.isArray(v)) return v.length ? v.map(x => tidy(x) ?? null) : undefined;
  if (typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) { const x = tidy(v[k], k); if (x !== undefined) o[k] = x; }
    return Object.keys(o).length ? o : undefined;
  }
  return v;
}
const same = (a, b) => JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));
const nodes = c => (c.categories || []).flatMap(k => [k, ...(k.subs || [])]);
/* the same completion the dashboard does when it opens the catalog, so that opening is never an edit */
function norm(c) {
  c = JSON.parse(JSON.stringify(c)); delete c.updatedAt; delete c.version;
  const ids = new Set(c.products.map(p => p.id)), ns = nodes(c);
  for (const k of ns) k.items = [...new Set((k.items || []).filter(i => ids.has(i)).concat(c.products.filter(p => p.categoryId === k.id).map(p => p.id)))];
  for (const p of c.products) { const inn = ns.filter(k => k.items.includes(p.id)); if (!inn.some(k => k.id === p.categoryId)) p.categoryId = inn.length ? inn[0].id : null; }
  return c;
}
const sameCatalog = (a, b) => same(norm(a), norm(b));
const egp = v => v == null ? 'من غير سعر' : N(v + ' EGP');

/* what changed from a to b, in short Arabic lines */
export function describe(a, b) {
  a = norm(a); b = norm(b);
  const out = [], add = s => out.push(s);
  const list = (x, y, name, word, each) => {
    const was = new Map(x.map(i => [i.id, i])), is = new Map(y.map(i => [i.id, i]));
    y.filter(i => !was.has(i.id)).forEach(i => add(`${word} جديد: ${N(name(i))}`));
    x.filter(i => !is.has(i.id)).forEach(i => add(`اتحذف ${word}: ${N(name(i))}`));
    y.forEach(i => { const o = was.get(i.id); if (o && !same(o, i)) each(o, i, N(name(i))); });
    const left = l => l.filter(i => was.has(i.id) && is.has(i.id)).map(i => i.id).join();
    return left(x) !== left(y);
  };
  const before = new Set(a.products.map(p => p.id)), after = new Set(b.products.map(p => p.id));
  if (list(a.products, b.products, p => p.name, 'منتج', (o, p, n) => {
    if (o.name !== p.name) add(`اسم المنتج من ${N(o.name)} لـ ${n}`);
    if (!same(o.price, p.price)) add(p.price == null ? `سعر ${n} اتشال` : o.price == null ? `سعر ${n} بقى ${egp(p.price)}` : `سعر ${n} من ${egp(o.price)} لـ ${egp(p.price)}`);
    if (!same(o.oldPrice, p.oldPrice)) add(`السعر قبل الخصم لـ ${n}${p.oldPrice == null ? ' اتشال' : ' بقى ' + egp(p.oldPrice)}`);
    if (!!o.hidden !== !!p.hidden) add(p.hidden ? `${n} اتخفى` : `${n} بقى ظاهر`);
    if (!!o.soldOut !== !!p.soldOut) add(p.soldOut ? `${n} بقى Sold out` : `${n} رجع متاح للطلب`);
    if ((o.inBanner !== false) !== (p.inBanner !== false)) add(p.inBanner === false ? `${n} اتشال من بانر العلاقات` : `${n} اتحط في بانر العلاقات`);
    const pics = x => x.colours.map(c => [c.img, c.img2]), cols = x => x.colours.map(c => [c.name, c.hex]);
    if (!same(cols(o), cols(p))) add(`ألوان ${n}`); else if (!same(pics(o), pics(p))) add(`صور ${n}`);
    if (!same(o.sizes, p.sizes)) add(`مقاسات ${n}`);
    if (!same([o.desc, o.fabric, o.care], [p.desc, p.fabric, p.care])) add(`وصف ${n}`);
    if (!same(o.labelId, p.labelId)) add(`شارة ${n}`);
    if (!same([o.style, o.noHang], [p.style, p.noHang])) add(`شكل كارت ${n}`);
  })) add('ترتيب المنتجات');
  const cat = (word, where) => (o, k, n) => {
    if (o.name !== k.name) add(`اسم ${word} من ${N(o.name)} لـ ${n}`);
    if (!!o.hidden !== !!k.hidden) add(k.hidden ? `${n} اتخفى من الموقع` : `${n} بقى ظاهر في الموقع`);
    if (!same([o.image, o.plain, o.pos], [k.image, k.plain, k.pos])) add(`صورة ${n}`);
    if (!same(o.style, k.style)) add(`شكل كارت ${n}`);
    const both = l => (l || []).filter(i => before.has(i) && after.has(i));
    if (!same(both(o.items), both(k.items))) add(both(o.items).slice().sort().join() === both(k.items).slice().sort().join() ? `ترتيب منتجات ${n}` : `منتجات ${n}`);
    if (!where && list(o.subs || [], k.subs || [], s => s.name, 'قسم', cat('القسم', true))) add(`ترتيب أقسام ${n}`);
  };
  if (list(a.categories, b.categories, k => k.name, 'فئة', cat('الفئة'))) add('ترتيب الفئات');
  if (list(a.labels, b.labels, l => l.text, 'شارة', (o, l, n) => add(o.text !== l.text ? `اسم الشارة من ${N(o.text)} لـ ${n}` : `شكل شارة ${n}`))) add('ترتيب الشارات');

  const s = a.settings || {}, t = b.settings || {}, ch = k => !same(s[k], t[k]);
  if (!!s.closed !== !!t.closed) add(t.closed ? 'استقبال الطلبات اتوقف' : 'استقبال الطلبات رجع');
  if (ch('deliveryFee')) add(t.deliveryFee == null ? 'مصاريف الشحن اتشالت' : `مصاريف الشحن بقت ${egp(t.deliveryFee)}`);
  if (ch('freeDeliveryOver')) add('حد الشحن المجاني');
  if (ch('announcement')) add(t.announcement ? 'كلام شريط الإعلان' : 'شريط الإعلان اتشال');
  if (['email', 'whatsapp', 'instagram', 'tiktok'].some(ch)) add('بيانات التواصل');
  if (ch('content')) add('نصوص الموقع');
  const known = ['closed', 'deliveryFee', 'freeDeliveryOver', 'announcement', 'email', 'whatsapp', 'instagram', 'tiktok', 'content'];
  if ([...new Set([...Object.keys(s), ...Object.keys(t)])].some(k => !known.includes(k) && ch(k))) add('إعدادات الموقع');
  const th = a.theme || {}, ti = b.theme || {};
  const keys = [...new Set([...Object.keys(th), ...Object.keys(ti)])].filter(k => !same(th[k], ti[k]));
  const name = id => { const m = /^([a-z]+)(\d*)$/.exec(id); return m ? (SECTIONS[m[1]] || m[1]) + (m[2] ? ' ' + m[2] : '') : id; };
  const secs = new Set(keys.filter(k => !k.endsWith('.order')).map(k => k.split('.')[0]));
  if (secs.size) add('تصميم: ' + [...secs].map(name).join('، '));
  if (keys.some(k => k.endsWith('.order'))) add('أقسام الصفحات: إضافة أو نقل أو شيل');
  const ra = a.rails || {}, rb = b.rails || {};
  for (const k of new Set([...Object.keys(ra), ...Object.keys(rb)])) if (!same(ra[k], rb[k])) add(`القطع المتعلقة في ${name(k)}`);
  if (!out.length) add('تعديل بسيط');
  return out.length > 30 ? [...out.slice(0, 30), `و${out.length - 30} تعديل كمان`] : out;
}

/* ---------- stock: { "pid|colour|size": qty } and changes { key: [before, after] } ---------- */
const split = k => { const p = k.split('|'); return [p[0], p.slice(1, -1).join('|'), p[p.length - 1]]; };
export async function stockFlat(env) {
  const o = {};
  for (const r of (await env.DB.prepare('SELECT pid, colour, size, qty FROM stock').all()).results) o[r.pid + '|' + r.colour + '|' + r.size] = r.qty;
  return o;
}
export function stockDiff(a, b) {
  const d = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if ((a[k] ?? null) !== (b[k] ?? null)) d[k] = [a[k] ?? null, b[k] ?? null];
  return d;
}
/* Replays a change, or takes it back. Numbers move by the difference, so pieces sold since then stay sold. */
function applyStock(map, change, back) {
  for (const [k, v] of Object.entries(change)) {
    const from = back ? v[1] : v[0], to = back ? v[0] : v[1];
    if (to == null) delete map[k];
    else if (from == null || map[k] == null) map[k] = to;
    else map[k] = Math.max(0, map[k] + to - from);
  }
  return map;
}
function stockStatements(env, diff) {
  return Object.entries(diff).map(([k, [from, to]]) => {
    const id = split(k);
    if (to == null) return env.DB.prepare('DELETE FROM stock WHERE pid = ? AND colour = ? AND size = ?').bind(...id);
    if (from == null) return env.DB.prepare('INSERT INTO stock (pid, colour, size, qty) VALUES (?, ?, ?, ?) ON CONFLICT(pid, colour, size) DO UPDATE SET qty = excluded.qty').bind(...id, to);
    return env.DB.prepare('UPDATE stock SET qty = MAX(0, qty + ?) WHERE pid = ? AND colour = ? AND size = ?').bind(to - from, ...id);
  });
}
const stockLine = (pid, c) => `مخزون ${N((c.products.find(p => p.id === pid) || { name: pid }).name)}`;

/* ---------- rows ---------- */
const COLS = 'id, parent, at, by, kind, summary';
const row = (env, id) => env.DB.prepare('SELECT * FROM edits WHERE id = ?').bind(id).first();
async function position(env) {
  const r = await env.DB.prepare("SELECT value FROM kv WHERE key = 'edit_pos'").first();
  return r ? Number(r.value) : null;
}
const setKv = (env, key, value) => env.DB.prepare('INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at').bind(key, value, now());
const insert = (env, e) => [
  env.DB.prepare('INSERT INTO edits (parent, at, by, kind, summary, catalog, stock) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(e.parent ?? null, e.at || now(), e.by || null, e.kind, JSON.stringify(e.summary), JSON.stringify(e.catalog), JSON.stringify(e.stock || {})),
  env.DB.prepare("INSERT INTO kv (key, value, updated_at) VALUES ('edit_pos', (SELECT MAX(id) FROM edits), ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(now()),
  env.DB.prepare(`DELETE FROM edits WHERE id <= (SELECT MAX(id) FROM edits) - ${KEEP}`)
];
/* the row the shop is on. The first time, today's catalog becomes the starting row;
   a catalog changed outside the dashboard gets a row of its own, so nothing is lost. */
async function current(env, cur) {
  const pos = await position(env), r = pos && await row(env, pos);
  if (r && sameCatalog(JSON.parse(r.catalog), cur)) return r;
  await env.DB.batch(insert(env, r
    ? { parent: r.id, at: cur.updatedAt, kind: 'edit', summary: describe(JSON.parse(r.catalog), cur), catalog: cur }
    : { at: cur.updatedAt, kind: 'start', summary: ['بداية السجل'], catalog: cur }));
  return row(env, await position(env));
}
/* what undo and redo would do now */
export async function nav(env) {
  const pos = await position(env); if (!pos) return { pos: null, undo: null, redo: null };
  const [me, up, down] = (await env.DB.batch([
    env.DB.prepare('SELECT parent, kind, summary FROM edits WHERE id = ?').bind(pos),
    env.DB.prepare('SELECT p.id FROM edits p JOIN edits e ON e.parent = p.id WHERE e.id = ?').bind(pos),
    env.DB.prepare('SELECT summary FROM edits WHERE parent = ? ORDER BY id DESC LIMIT 1').bind(pos)
  ])).map(r => r.results[0]);
  return { pos, undo: me && up ? title(me) : null, redo: down ? title(down) : null };
}
const title = r => { const l = JSON.parse(r.summary); return l[0] + (l.length > 1 ? ` (+${l.length - 1})` : ''); };

/* ---------- saving ---------- */
/* Saves the catalog and its history row together. Returns the row's id, or null when nothing really changed. */
export async function saveEdit(env, user, cur, next) {
  const at = await current(env, cur), have = await stockFlat(env), changed = !sameCatalog(cur, next);
  // forget stock rows for products, colours or sizes that no longer exist
  const keep = new Set(); next.products.forEach(p => p.colours.forEach(x => p.sizes.forEach(s => keep.add(p.id + '|' + x.name + '|' + s))));
  const stock = {}; for (const [k, q] of Object.entries(have)) if (!keep.has(k)) stock[k] = [q, null];
  await env.DB.batch([setKv(env, 'catalog', JSON.stringify(next)), ...stockStatements(env, stock),
    ...(changed ? insert(env, { parent: at.id, by: user.name, kind: 'edit', summary: describe(cur, next), catalog: next, stock }) : [])]);
  return changed ? position(env) : null;
}
/* Stock saved from a product's page. `edit` is the catalog save it belongs to, so both are one step. */
export async function saveStock(env, user, cur, pid, rows, edit) {
  const at = await current(env, cur), have = await stockFlat(env), next = { ...have };
  for (const k of Object.keys(next)) if (split(k)[0] === pid) delete next[k];
  for (const e of rows) next[pid + '|' + e.colour + '|' + e.size] = e.qty;
  const diff = stockDiff(have, next); if (!Object.keys(diff).length) return;
  const line = stockLine(pid, cur), st = stockStatements(env, diff);
  if (edit && at.id === edit) {
    const s = JSON.parse(at.stock), sum = JSON.parse(at.summary);
    for (const [k, [a, b]] of Object.entries(diff)) s[k] = [k in s ? s[k][0] : a, b];
    await env.DB.batch([...st, env.DB.prepare('UPDATE edits SET stock = ?, summary = ? WHERE id = ?').bind(JSON.stringify(s), JSON.stringify(sum.includes(line) ? sum : [...sum, line]), at.id)]);
  } else await env.DB.batch([...st, ...insert(env, { parent: at.id, by: user.name, kind: 'edit', summary: [line], catalog: cur, stock: diff })]);
}

/* ---------- moving ---------- */
const stale = () => { throw { status: 409, error: 'changed_elsewhere' }; };
export async function undoRedo(env, cur, pos, redo) {
  const at = await current(env, cur); if (at.id !== pos) stale();
  const to = redo ? await env.DB.prepare('SELECT * FROM edits WHERE parent = ? ORDER BY id DESC LIMIT 1').bind(at.id).first() : at.parent && await row(env, at.parent);
  if (!to) throw { status: 409, error: redo ? 'nothing_to_redo' : 'nothing_to_undo' };
  const step = redo ? to : at, have = await stockFlat(env), change = JSON.parse(step.stock), want = applyStock({ ...have }, change, !redo);
  /* a number about to disappear is remembered as it is today, after sales, for the way back */
  for (const [k, v] of Object.entries(change)) { const gone = redo ? 1 : 0; if (v[gone] == null && have[k] != null) v[1 - gone] = have[k]; }
  const c = { ...JSON.parse(to.catalog), updatedAt: now() };
  await env.DB.batch([setKv(env, 'catalog', JSON.stringify(c)), ...stockStatements(env, stockDiff(have, want)), env.DB.prepare('UPDATE edits SET stock = ? WHERE id = ?').bind(JSON.stringify(change), step.id), setKv(env, 'edit_pos', String(to.id))]);
  return title(step);
}
export async function restore(env, user, cur, pos, id) {
  const at = await current(env, cur); if (at.id !== pos) stale();
  const to = await row(env, id); if (!to) throw { status: 404, error: 'not_found' };
  /* walk back to where the two rows meet, then forward, replaying only the stock edits on the way */
  const all = new Map((await env.DB.prepare('SELECT id, parent, stock FROM edits').all()).results.map(r => [r.id, r]));
  const line = i => { const l = []; for (let r = all.get(i); r; r = all.get(r.parent)) l.push(r); return l; };
  const from = line(at.id), dest = line(id), on = new Set(dest.map(r => r.id)), meet = from.find(r => on.has(r.id));
  const have = await stockFlat(env), want = { ...have };
  if (meet) {
    for (const r of from) { if (r === meet) break; applyStock(want, JSON.parse(r.stock), true); }
    for (const r of dest.slice(0, dest.indexOf(meet)).reverse()) applyStock(want, JSON.parse(r.stock), false);
  }
  const c = { ...JSON.parse(to.catalog), updatedAt: now() }, diff = stockDiff(have, want);
  await env.DB.batch([setKv(env, 'catalog', JSON.stringify(c)), ...stockStatements(env, diff),
    ...insert(env, { parent: at.id, by: user.name, kind: 'restore', summary: ['رجوع لنسخة: ' + title(to)], catalog: c, stock: diff })]);
}

/* ---------- reading ---------- */
export async function listEdits(env, cur, before) {
  await current(env, cur);
  const n = await nav(env), links = new Map((await env.DB.prepare('SELECT id, parent FROM edits').all()).results.map(r => [r.id, r.parent]));
  const live = new Set(); for (let i = n.pos; i != null && links.has(i) && !live.has(i); i = links.get(i)) live.add(i);
  const rows = (await env.DB.prepare(`SELECT ${COLS} FROM edits WHERE id < ? ORDER BY id DESC LIMIT 41`).bind(before || 1e15).all()).results;
  return { history: n, total: links.size, more: rows.length > 40,
    edits: rows.slice(0, 40).map(r => ({ id: r.id, at: r.at, by: r.by, kind: r.kind, lines: JSON.parse(r.summary), state: r.id === n.pos ? 'now' : live.has(r.id) ? 'past' : 'off' })) };
}
export async function getEdit(env, id) {
  const r = await row(env, id); if (!r) throw { status: 404, error: 'not_found' };
  return { id: r.id, at: r.at, catalog: JSON.parse(r.catalog) };
}
