/* ==================================================================
   otherwise — dashboard
   Talks to /api/admin/*. Every edit saves straight away.
   ================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const fmt = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
const money = n => n == null ? '—' : fmt(n) + ' EGP';
const pct = (a, b) => b ? (a / b * 100) : null;
const pctTxt = v => v == null ? '—' : (v < 10 ? v.toFixed(1) : Math.round(v)) + '%';
const ST = { new: 'جديد', confirmed: 'اتأكد', shipped: 'اتشحن', delivered: 'اتسلّم', cancelled: 'اتلغى', returned: 'مرتجع' };
const ST_ORDER = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'];
const ROLE = { owner: 'المالك', manager: 'مدير', orders: 'موظف طلبات' };
const ROLE_HELP = { owner: 'كل حاجة، ومعاها إضافة وإدارة الفريق', manager: 'كل حاجة ما عدا الفريق', orders: 'الطلبات والعملاء بس' };
const SRC = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', google: 'Google', whatsapp: 'WhatsApp', direct: 'مباشر / رابط', other: 'مواقع تانية' };
const DEV = { mobile: 'موبايل', desktop: 'كمبيوتر', tablet: 'تابلت', unknown: 'غير معروف' };
const PRESETS = [['Navy Blue', '#1B2951'], ['Light Pink', '#F4C2D0'], ['Black', '#111111']];
const SIZE_SET = ['S–M', 'L–XL', 'One size'];
const pill = s => `<span class="pill s-${esc(s)}">${esc(ST[s] || s)}</span>`;
const dt = (iso, time = true) => { const d = new Date(iso); return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + (time ? ' · ' + d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }) : ''); };
const imgUrl = v => !v ? '' : /^(assets|images)\//.test(v) ? '/' + v : v;
const toNum = s => { s = String(s ?? '').trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[,،\s]/g, ''); if (!s) return null; const n = Number(s); return isFinite(n) && n >= 0 ? n : NaN; };
const slugify = s => String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').replace(/[_\s]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'item';
const ICON = {
  close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  up: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  edit: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>'
};
const NAV = [
  ['home', 'الأرقام', 'stats', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
  ['orders', 'الطلبات', 'orders', '<path d="M5 8h14l-1 13H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'],
  ['customers', 'العملاء', 'customers', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.4 3.5 5.2"/>'],
  ['products', 'المنتجات', 'catalog', '<path d="M8 3l4 2 4-2 5 4-3 4-2-1v11H8V10l-2 1-3-4z"/>'],
  ['site', 'الموقع', 'catalog', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 13h6M7 16h10"/>'],
  ['team', 'الفريق', 'team', '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-3.8 3.7-5.8 7-5.8s6 2 7 5.8"/>'],
  ['account', 'حسابي', null, '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.3-2.2 3.2-3.3 5.5-3.3s4.2 1.1 5.5 3.3"/>']
];
const TITLES = {
  home: ['الأرقام', 'المبيعات والزوار وأكتر المنتجات طلبًا'], orders: ['الطلبات', 'كل الطلبات اللي جت من الموقع'],
  customers: ['العملاء', 'كل اللي طلبوا من المتجر'], products: ['المنتجات', 'كل تعديل بيتحفظ ويظهر في المتجر على طول'],
  site: ['الموقع', 'الشحن، والتواصل، ونصوص الصفحات'], team: ['الفريق', 'مين يقدر يدخل اللوحة، وصلاحياته'], account: ['حسابي', 'بياناتك وكلمة السر']
};
const S = { me: null, view: null, catalog: null, stock: {}, period: 30, metric: 'visitors', orders: { status: '', q: '', list: [], total: 0 }, seenNew: null, prodTab: 'list' };

/* ---------- small UI ---------- */
let toastT;
function toast(m, bad){ const t = $('#toast'); t.textContent = m; t.classList.toggle('bad', !!bad); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), bad ? 5000 : 2600); }
const can = p => !p || (S.me && S.me.perms.includes(p));

async function api(path, opts = {}){
  const headers = { 'x-ow': '1', ...(opts.body && !(opts.body instanceof Blob) ? { 'content-type': 'application/json' } : {}), ...(opts.headers || {}) };
  let r;
  try { r = await fetch('/api/admin/' + path, { ...opts, headers, credentials: 'same-origin' }); }
  catch (e) { throw { status: 0, error: 'offline' }; }
  if (r.status === 401 && path !== 'login'){ showLogin(); throw { status: 401 }; }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw { status: r.status, ...data };
  return data;
}
const errText = e => !e ? 'حصلت مشكلة. جرّب تاني.' : e.error === 'offline' ? 'مفيش اتصال بالنت.' : e.error === 'no_permission' ? 'مش من صلاحياتك.' : 'حصلت مشكلة. جرّب تاني.';

/* ---------- login ---------- */
function showLogin(){ $('#shell').hidden = true; $('#layer').innerHTML = ''; $('#login').hidden = false; ($('#lu').value ? $('#lp') : $('#lu')).focus(); }
$('#lf').addEventListener('submit', async e => {
  e.preventDefault();
  const u = $('#lu').value.trim(), p = $('#lp').value, err = $('#lerr');
  if (!u || !p){ err.textContent = 'اكتب اسم المستخدم وكلمة السر'; return; }
  err.textContent = ''; $('#lbtn').disabled = true;
  try { await api('login', { method: 'POST', body: JSON.stringify({ username: u, password: p }) }); $('#lp').value = ''; await start(); }
  catch (x) {
    err.textContent = x.error === 'too_many_attempts' ? 'محاولات غلط كتير. استنى ربع ساعة وجرّب تاني.'
      : x.error === 'no_owner_setup' ? 'لسه مفيش حساب مالك. ضيف ADMIN_USERNAME و ADMIN_PASSWORD في إعدادات الـ Worker على Cloudflare.'
      : x.error === 'wrong_login' ? 'اسم المستخدم أو كلمة السر غلط' : 'مقدرناش نوصل للسيرفر. جرّب تاني.';
  } finally { $('#lbtn').disabled = false; }
});
$('#logout').onclick = async () => { await api('logout', { method: 'POST' }).catch(() => {}); S.me = null; S.catalog = null; showLogin(); };

/* ---------- routing ---------- */
function buildNav(){
  $('#nav').innerHTML = NAV.filter(n => can(n[2])).map(([v, l, , path]) =>
    `<button type="button" data-v="${v}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg><span>${l}</span>${v === 'orders' ? '<em class="badge" id="newcount" hidden></em>' : ''}</button>`).join('');
  $('#who').textContent = S.me.name + ' · ' + ROLE[S.me.role];
}
$('#nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) location.hash = '#/' + b.dataset.v; };
addEventListener('hashchange', () => { if (S.me) render(); });
const allowedView = v => { const n = NAV.find(x => x[0] === v); return n && can(n[2]); };
function render(){
  let v = (location.hash.replace('#/', '') || '').split('/')[0];
  if (!allowedView(v)) v = can('stats') ? 'home' : 'orders';
  S.view = v; $('#layer').innerHTML = '';
  $$('#nav [data-v]').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('#title').textContent = TITLES[v][0]; $('#sub').textContent = TITLES[v][1]; $('#topact').innerHTML = '';
  document.title = TITLES[v][0] + ' — otherwise';
  const view = $('#view'); view.innerHTML = '<div class="loading"><span class="spin"></span>بيحمّل…</div>';
  ({ home: vHome, orders: vOrders, customers: vCustomers, products: vProducts, site: vSite, team: vTeam, account: vAccount })[v](view).catch(err => {
    if (err && err.status === 401) return;
    console.error(err);
    view.innerHTML = `<div class="card empty"><b>حصلت مشكلة في التحميل</b>${esc(errText(err))}<br><br><button class="btn ghost" type="button" onclick="render()">جرّب تاني</button></div>`;
  });
  view.focus({ preventScroll: true });
}

/* ---------- drawer helper ---------- */
function drawer(title, body, foot, { onClose } = {}){
  const layer = $('#layer'), back = document.activeElement;
  layer.innerHTML = `<div class="scrim" data-close></div><div class="drawer" role="dialog" aria-modal="true" aria-labelledby="dtitle">
    <div class="dh"><h2 id="dtitle">${title}</h2><button class="icon-btn" type="button" data-close aria-label="إغلاق">${ICON.close}</button></div>
    <div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ''}</div>`;
  const d = $('.drawer', layer);
  const close = async (force) => {
    if (!force && onClose && (await onClose()) === false) return;
    layer.innerHTML = ''; document.removeEventListener('keydown', key);
    if (back && document.contains(back)) back.focus();
  };
  const key = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab'){
      const f = $$('button:not([disabled]),input,select,textarea,a[href]', d).filter(x => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]){ e.preventDefault(); f[0].focus(); }
    }
  };
  document.addEventListener('keydown', key);
  $$('[data-close]', layer).forEach(b => b.onclick = () => close());
  return { el: d, close };
}

/* ================================================================
   NUMBERS
   ================================================================ */
const PERIODS = [[1, 'النهارده'], [7, '7 أيام'], [30, '30 يوم'], [90, '3 شهور'], [365, 'سنة']];
function delta(cur, prev){
  if (!prev) return '';
  const d = (cur - prev) / prev * 100;
  if (!isFinite(d) || Math.abs(d) < 0.5) return '<span class="delta">0%</span>';
  return `<span class="delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${Math.abs(Math.round(d))}%</span>`;
}
const rankList = (items, label, val = x => x.n, fmtVal = fmt) => {
  if (!items.length) return '<p class="muted" style="margin:0">لسه مفيش بيانات.</p>';
  const max = Math.max(1, ...items.map(val));
  return `<ul class="rank">${items.map(x => `<li><span>${label(x)}</span><b class="num">${fmtVal(val(x))}</b><span class="bar" aria-hidden="true"><i style="width:${val(x) / max * 100}%"></i></span></li>`).join('')}</ul>`;
};

async function vHome(v){
  $('#topact').innerHTML = `<div class="seg" role="group" aria-label="الفترة">${PERIODS.map(([d, l]) => `<button type="button" data-d="${d}" aria-pressed="${S.period === d}">${l}</button>`).join('')}</div>`;
  $$('#topact [data-d]').forEach(b => b.onclick = () => { S.period = +b.dataset.d; render(); });
  const s = await api('stats?days=' + S.period);
  const o = s.orders, vi = s.visitors;
  const conv = pct(o.count, vi.sessions);
  const cancelRate = pct(o.cancelled + o.returned, o.all);
  const vsTxt = S.period === 1 ? 'مقارنة بإمبارح' : 'مقارنة بالفترة اللي قبلها';
  v.innerHTML = `
  <div class="kpis">
    <div class="card kpi"><span>المبيعات</span><b>${money(o.revenue)}</b><small>${delta(o.revenue, o.prevRevenue)} ${o.prevRevenue ? vsTxt : ''}</small></div>
    <div class="card kpi"><span>الطلبات</span><b>${fmt(o.count)}</b><small>${delta(o.count, o.prevCount)} ${o.prevCount ? vsTxt : 'من غير الملغي والمرتجع'}</small></div>
    <div class="card kpi"><span>الزوار</span><b>${fmt(vi.visitors)}</b><small>${delta(vi.visitors, vi.prevVisitors)} <span class="live">${fmt(vi.online)} موجودين دلوقتي</span></small></div>
    <div class="card kpi"><span>نسبة الشراء</span><b>${pctTxt(conv)}</b><small>من كل 100 زيارة كام طلب</small></div>
    <div class="card kpi"><span>متوسط قيمة الطلب</span><b>${money(o.aov)}</b><small>${fmt(o.pieces)} قطعة اتباعت</small></div>
    <div class="card kpi"><span>عملاء</span><b>${fmt(o.customers)}</b><small>${fmt(o.returning)} منهم طلبوا أكتر من مرة</small></div>
    <div class="card kpi"><span>الإلغاء والمرتجع</span><b>${pctTxt(cancelRate)}</b><small>${fmt(o.cancelled)} ملغي · ${fmt(o.returned)} مرتجع</small></div>
    <div class="card kpi"><span>طلبات النهارده</span><b>${fmt(o.today)}</b><small>${fmt((s.byStatus.new || 0))} لسه جديدة في الفترة دي</small></div>
  </div>

  <div class="row2">
    <section class="card panel"><h2><span>${{ visitors: 'الزوار', orders: 'الطلبات', revenue: 'المبيعات' }[S.metric]} في اليوم</span>
      <div class="seg" role="group" aria-label="الرقم المعروض">${[['visitors', 'الزوار'], ['orders', 'الطلبات'], ['revenue', 'المبيعات']].map(([k, l]) => `<button type="button" data-m="${k}" aria-pressed="${S.metric === k}">${l}</button>`).join('')}</div></h2>
      <div id="chartbox">${chart(s)}</div></section>
    <section class="card panel"><h2>رحلة الزائر <small>من الدخول لحد الطلب</small></h2>
      <div class="funnel">${[['زيارات', vi.sessions], ['شافوا منتج', vi.productViews], ['ضافوا للسلة', vi.carts], ['فتحوا صفحة الطلب', vi.checkouts], ['طلبوا', o.count]].map(([l, n], i, a) =>
        `<div><span>${l}</span><span class="track" aria-hidden="true"><i style="width:${Math.min(100, (n || 0) / Math.max(1, a[0][1]) * 100)}%"></i></span><b>${fmt(n)}${i ? `<small>${pctTxt(pct(n, a[0][1]))}</small>` : ''}</b></div>`).join('')}</div>
      <p class="note" style="margin:12px 0 0">الزيارة = مرة دخول للموقع. "شافوا منتج" و"ضافوا للسلة" بتتعد كل مرة.</p></section>
  </div>

  <section class="card panel" style="margin-bottom:12px"><h2>المنتجات <small>مين اتشاف أكتر، ومين اتطلب أكتر</small></h2>
    ${s.products.length ? `<div class="tbl-scroll"><table class="tbl" id="ptbl"><thead><tr>
      <th>المنتج</th><th class="r sort" data-k="views">مشاهدات</th><th class="r sort hide-m" data-k="carts">ضافوه للسلة</th><th class="r sort" data-k="qty" aria-sort="descending">قطع اتباعت</th><th class="r sort hide-m" data-k="orders">طلبات</th><th class="r sort" data-k="revenue">المبيعات</th><th class="r hide-m">نسبة الشراء</th></tr></thead>
      <tbody></tbody></table></div><p class="note" style="margin:10px 0 0">نسبة الشراء = الطلبات ÷ عدد اللي شافوا المنتج.</p>` : '<p class="muted" style="margin:0">لسه مفيش مشاهدات أو طلبات في الفترة دي.</p>'}
  </section>

  <div class="row3">
    <section class="card panel"><h2>أكتر مقاس ولون اتطلب</h2>${rankList(s.variants, x => `<span class="ltr">${esc(x.k)}</span>`)}</section>
    <section class="card panel"><h2>الزوار جايين منين <small>زيارات</small></h2>${rankList(s.sources, x => esc(SRC[x.k] || x.k || 'مباشر'))}</section>
    <section class="card panel"><h2>الطلبات جاية منين</h2>${rankList(s.orderSources, x => esc(SRC[x.k] || x.k))}</section>
  </div>
  <div class="row3">
    <section class="card panel"><h2>المحافظات <small>طلبات</small></h2>${rankList(s.govs, x => `<span class="ltr">${esc(x.k)}</span>`)}</section>
    <section class="card panel"><h2>مدن الزوار</h2>${rankList(s.places, x => `<span class="ltr">${esc(x.k)}${x.c && x.c !== 'EG' ? ' · ' + esc(x.c) : ''}</span>`)}</section>
    <section class="card panel"><h2>الأجهزة <small>زوار</small></h2>${rankList(s.devices, x => esc(DEV[x.k] || x.k))}
      <h2 style="margin-top:18px">حالة الطلبات</h2><ul class="rank">${ST_ORDER.map(k => `<li><span>${pill(k)}</span><b class="num">${fmt(s.byStatus[k] || 0)}</b></li>`).join('')}</ul></section>
  </div>
  <div class="row2">
    <section class="card panel"><h2>الطلبات حسب الساعة <small>بتوقيت مصر</small></h2>${hoursChart(s.hours)}</section>
    <section class="card panel"><h2>أكتر الصفحات زيارة</h2>${rankList(s.pages, x => `<span class="ltr">${esc(pageName(x.k))}</span>`)}</section>
  </div>`;
  $$('[data-m]', v).forEach(b => b.onclick = () => { S.metric = b.dataset.m; $$('[data-m]', v).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#chartbox', v).innerHTML = chart(s); mountChart(v); $('h2 span', b.closest('.panel')).textContent = { visitors: 'الزوار', orders: 'الطلبات', revenue: 'المبيعات' }[S.metric] + ' في اليوم'; });
  mountChart(v);
  const tbl = $('#ptbl', v);
  if (tbl){
    let key = 'qty';
    const draw = () => {
      const rows = [...s.products].sort((a, b) => (b[key] || 0) - (a[key] || 0));
      $('tbody', tbl).innerHTML = rows.map(p => `<tr><td class="ltr" style="text-align:right">${esc(p.name)}</td><td class="r num">${fmt(p.views)}</td><td class="r num hide-m">${fmt(p.carts)}</td><td class="r num"><b>${fmt(p.qty)}</b></td><td class="r num hide-m">${fmt(p.orders)}</td><td class="r num">${money(p.revenue)}</td><td class="r num hide-m">${pctTxt(pct(p.orders, p.viewers))}</td></tr>`).join('');
      $$('th.sort', tbl).forEach(th => th.dataset.k === key ? th.setAttribute('aria-sort', 'descending') : th.removeAttribute('aria-sort'));
    };
    $$('th.sort', tbl).forEach(th => { th.tabIndex = 0; th.onclick = th.onkeydown = e => { if (e.type === 'keydown' && e.key !== 'Enter') return; key = th.dataset.k; draw(); }; });
    draw();
  }
}
const pageName = p => ({ '/product': 'Product pages', '/': 'Home', '/checkout': 'Checkout', '/done': 'Thank you', '/track': 'Track order', '/help': 'Help', '/about': 'About', '/shop': 'Shop' })[p] || p;

/* one measure per chart, single navy hue, hover tooltip per bar, table fallback */
function chart(s){
  const days = S.period === 1 ? 1 : S.period;
  const src = S.metric === 'visitors' ? s.perDay.visitors : s.perDay.orders;
  const map = Object.fromEntries(src.map(d => [d.d, d]));
  const pts = [];
  for (let i = days - 1; i >= 0; i--){
    const d = new Date(Date.now() - i * 86400e3).toISOString().slice(0, 10), r = map[d];
    pts.push({ d, v: !r ? 0 : S.metric === 'revenue' ? r.revenue : r.n });
  }
  if (days === 1) return `<p class="muted" style="margin:20px 0">اختار فترة أطول علشان تشوف الرسم. النهارده: <b class="num">${S.metric === 'revenue' ? money(pts[0].v) : fmt(pts[0].v)}</b></p>`;
  const W = 640, H = 210, B = 22, max = Math.max(1, ...pts.map(p => p.v)), bw = W / pts.length;
  const y = n => H - B - (n / max) * (H - B - 12);
  const ticks = [...new Set([0, Math.round(max / 2), max])];
  const bars = pts.map((p, i) => {
    const x = W - (i + 1) * bw, w = Math.max(1.5, Math.min(28, bw - (bw > 8 ? 3 : 1))), bx = x + (bw - w) / 2, top = y(p.v), h = H - B - top, r = Math.min(4, w / 2, h);
    const d = h > 0.5 ? `M${bx},${H - B}V${top + r}Q${bx},${top} ${bx + r},${top}H${bx + w - r}Q${bx + w},${top} ${bx + w},${top + r}V${H - B}Z` : '';
    return `<path class="bar" data-i="${i}" d="${d}"/><rect class="hit" data-i="${i}" x="${x}" y="0" width="${bw}" height="${H - B}"/>`;
  }).join('');
  const val = n => S.metric === 'revenue' ? (n >= 1000 ? Math.round(n / 1000) + 'k' : fmt(n)) : fmt(n);
  const grid = ticks.map(t => `<line x1="0" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="#E6E7EC"/><text x="${W + 6}" y="${y(t) + 4}" font-size="11" fill="#5A6485" font-family="Inter">${val(t)}</text>`).join('');
  const idx = [...new Set([0, Math.floor((pts.length - 1) / 2), pts.length - 1])];
  const labels = idx.map(i => `<text x="${W - (i + .5) * bw}" y="${H - 5}" font-size="11" fill="#5A6485" text-anchor="middle">${esc(new Date(pts[i].d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }))}</text>`).join('');
  chart.pts = pts;
  const rows = pts.filter(p => p.v).reverse();
  return `<div class="chart" id="chart"><svg viewBox="0 0 ${W + 30} ${H}" role="img" aria-label="رسم بياني لـ ${{ visitors: 'الزوار', orders: 'الطلبات', revenue: 'المبيعات' }[S.metric]} في اليوم">${grid}${bars}${labels}</svg><div class="tip" id="tip"></div></div>
    <details class="tbl-wrap"><summary>اعرض الأرقام كجدول</summary><table class="tbl"><thead><tr><th>اليوم</th><th class="r">${{ visitors: 'الزوار', orders: 'الطلبات', revenue: 'المبيعات' }[S.metric]}</th></tr></thead><tbody>${rows.map(p => `<tr><td>${esc(dt(p.d, false))}</td><td class="r num">${S.metric === 'revenue' ? money(p.v) : fmt(p.v)}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">مفيش أرقام</td></tr>'}</tbody></table></details>`;
}
function mountChart(v){
  const c = $('#chart', v); if (!c) return;
  const tip = $('#tip', c);
  const show = h => {
    $$('.bar.on', c).forEach(b => b.classList.remove('on'));
    if (!h){ tip.classList.remove('show'); return; }
    const i = +h.dataset.i, p = chart.pts[i];
    $(`.bar[data-i="${i}"]`, c).classList.add('on');
    tip.innerHTML = `${esc(dt(p.d, false))} · <b class="num">${S.metric === 'revenue' ? money(p.v) : fmt(p.v)}</b>`;
    const br = h.getBoundingClientRect(), cr = c.getBoundingClientRect();
    tip.style.left = Math.min(cr.width - 60, Math.max(60, br.left - cr.left + br.width / 2)) + 'px'; tip.style.top = '4px';
    tip.classList.add('show');
  };
  c.addEventListener('pointermove', e => show(e.target.closest('.hit')));
  c.addEventListener('pointerleave', () => show(null));
}
function hoursChart(h){
  const total = h.reduce((a, b) => a + b, 0);
  if (!total) return '<p class="muted" style="margin:0">لسه مفيش طلبات في الفترة دي.</p>';
  const W = 480, H = 120, max = Math.max(1, ...h), bw = W / 24;
  const bars = h.map((n, i) => { const hh = n / max * (H - 26), x = W - (i + 1) * bw + 2; return n ? `<rect class="bar" x="${x}" y="${H - 18 - hh}" width="${bw - 4}" height="${hh}" rx="3"><title>الساعة ${i}: ${n} طلب</title></rect>` : ''; }).join('');
  const labels = [0, 6, 12, 18, 23].map(i => `<text x="${W - (i + .5) * bw}" y="${H - 3}" font-size="10.5" fill="#5A6485" text-anchor="middle" font-family="Inter">${i}</text>`).join('');
  const peak = h.indexOf(max);
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="عدد الطلبات في كل ساعة">${bars}${labels}</svg></div><p class="note" style="margin:8px 0 0">أكتر ساعة فيها طلبات: <b class="num">${peak}:00</b> (${fmt(max)} طلب)</p>`;
}

/* ================================================================
   ORDERS
   ================================================================ */
const orow = o => `<button class="card orow${o.status === 'new' ? ' fresh' : ''}" type="button" data-no="${esc(o.no)}">
  <span class="no">${esc(o.no)}<small>${esc(dt(o.createdAt))}</small></span>
  <span class="who">${esc(o.name)}<small class="num" style="text-align:right">${esc(o.phone)}</small></span>
  <span class="where"><span class="ltr">${esc(o.gov)}</span><small>${o.itemCount} قطعة</small></span>
  <span class="st">${pill(o.status)}</span>
  <span class="tot">${o.total == null ? '<span class="muted" style="font:500 13px var(--font)">بالتليفون</span>' : money(o.total)}</span></button>`;

async function vOrders(v){
  const O = S.orders;
  const qs = () => new URLSearchParams({ ...(O.status ? { status: O.status } : {}), ...(O.q ? { q: O.q } : {}) }).toString();
  $('#topact').innerHTML = '<a class="btn ghost" id="csv" href="#">تنزيل Excel</a>';
  $('#csv').onclick = e => { e.preventDefault(); location.href = '/api/admin/orders.csv?' + qs(); };
  v.innerHTML = `<div class="chips" id="ochips" role="group" aria-label="فلتر بالحالة"></div>
    <div class="toolbar"><label class="grow"><span class="sr">بحث</span><input class="in" id="oq" type="search" placeholder="دوّر برقم الطلب أو الاسم أو الموبايل" value="${esc(O.q)}"></label></div>
    <div id="olist"></div>`;
  let t; $('#oq', v).oninput = e => { clearTimeout(t); t = setTimeout(() => { O.q = e.target.value.trim(); load(); }, 300); };
  $('#olist', v).addEventListener('click', e => { const b = e.target.closest('[data-no]'); if (b) openOrder(b.dataset.no); });
  async function load(more){
    const r = await api('orders?limit=50&offset=' + (more ? O.list.length : 0) + '&' + qs());
    O.list = more ? O.list.concat(r.orders) : r.orders; O.total = r.total;
    const all = Object.values(r.counts).reduce((a, b) => a + b, 0);
    $('#ochips', v).innerHTML = `<button type="button" data-s="" aria-pressed="${!O.status}">الكل<span class="n">${all}</span></button>` +
      ST_ORDER.map(k => `<button type="button" data-s="${k}" aria-pressed="${O.status === k}">${ST[k]}<span class="n">${r.counts[k] || 0}</span></button>`).join('');
    $$('#ochips [data-s]', v).forEach(b => b.onclick = () => { O.status = b.dataset.s; load(); });
    $('#olist', v).innerHTML = O.list.length ? `<div class="olist">${O.list.map(orow).join('')}</div>${O.list.length < O.total ? '<div class="more"><button class="btn ghost" type="button" id="omore">اعرض أكتر</button></div>' : ''}`
      : `<div class="card empty"><b>${O.q || O.status ? 'مفيش طلبات بالشروط دي' : 'لسه مفيش طلبات'}</b>${O.q || O.status ? '' : 'أول ما حد يطلب من الموقع هيظهر هنا.'}</div>`;
    const m = $('#omore', v); if (m) m.onclick = () => load(true);
  }
  await load();
}

async function openOrder(no){
  let o;
  try { o = await api('orders/' + encodeURIComponent(no)); } catch (e) { if (e.status !== 401) toast(errText(e), true); return; }
  const body = `
    <section class="sec"><h3>الحالة</h3>
      <div class="statusbtns" id="sb">${ST_ORDER.map(k => `<button type="button" data-st="${k}" aria-pressed="${o.status === k}">${ST[k]}</button>`).join('')}</div>
      <ol class="timeline">${o.history.map(h => `<li>${pill(h.status)}<span class="muted">${esc(dt(h.at))}${h.by ? ' · ' + esc(h.by) : ''}</span></li>`).join('')}</ol>
    </section>
    <section class="sec"><h3>العميل</h3>
      <dl class="kv"><dt>الاسم</dt><dd>${esc(o.name)}</dd><dt>الموبايل</dt><dd class="num" style="text-align:right">${esc(o.phone)}</dd>
        <dt>العنوان</dt><dd class="ltr" style="text-align:right;unicode-bidi:plaintext">${esc(o.addr)}, ${esc(o.city)}, ${esc(o.gov)}</dd>
        ${o.notes ? `<dt>ملاحظات العميل</dt><dd style="unicode-bidi:plaintext">${esc(o.notes)}</dd>` : ''}
        <dt>الدفع</dt><dd class="ltr" style="text-align:right">${esc(o.pay)}</dd><dt>وقت الطلب</dt><dd>${esc(dt(o.createdAt))}</dd>
        ${o.source ? `<dt>جه من</dt><dd>${esc(SRC[o.source] || o.source)}${o.device ? ' · ' + esc(DEV[o.device] || o.device) : ''}</dd>` : ''}</dl>
      <div class="contact"><a class="btn small ghost" href="tel:${esc(o.phone)}">اتصل</a><a class="btn small ghost" href="https://wa.me/2${esc(o.phone)}?text=${encodeURIComponent('Hi ' + o.name + ', this is otherwise about your order ' + o.no + '.')}" target="_blank" rel="noopener">واتساب</a><button class="btn small ghost" type="button" id="copyaddr">انسخ العنوان للشحن</button></div>
    </section>
    <section class="sec"><h3>المنتجات</h3>
      ${o.items.map(l => `<div class="line"><span class="thumb">${l.img ? `<img src="${esc(imgUrl(l.img))}" alt="">` : ''}</span><span class="d"><b>${esc(l.name)}</b><span class="muted ltr">${esc(l.colour)} · ${esc(l.size)} × ${l.qty}</span></span><span class="num">${l.price == null ? '—' : money(l.price * l.qty)}</span></div>`).join('')}
      <dl class="kv" style="border-top:1px solid #EEF0F3;padding-top:12px"><dt>المنتجات</dt><dd class="num" style="text-align:right">${money(o.subtotal)}</dd><dt>الشحن</dt><dd class="num" style="text-align:right">${o.deliveryFee === 0 ? 'مجاني' : money(o.deliveryFee)}</dd><dt><b>الإجمالي</b></dt><dd class="num" style="text-align:right"><b>${money(o.total)}</b></dd></dl>
    </section>
    <section class="sec"><h3>ملاحظة داخلية <small>العميل مش بيشوفها</small></h3>
      <label class="sr" for="an">ملاحظة داخلية</label><textarea class="in" id="an" maxlength="1000" placeholder="مثلاً: اتصلت ومردش، هكلمه بكرة">${esc(o.adminNote || '')}</textarea>
      <span class="savestate" id="anstate" aria-live="polite"></span>
    </section>`;
  const d = drawer(`<span class="num">${esc(o.no)}</span>`, body, '');
  const el = d.el;
  $('[data-close].icon-btn', el).focus();
  $('#copyaddr', el).onclick = async () => {
    const t = `${o.name}\n${o.phone}\n${o.addr}, ${o.city}, ${o.gov}\n${o.items.map(l => `${l.name} (${l.colour}, ${l.size}) x${l.qty}`).join('\n')}\nTotal: ${o.total == null ? '-' : o.total + ' EGP'} (${o.pay})\nOrder ${o.no}`;
    try { await navigator.clipboard.writeText(t); toast('العنوان والتفاصيل اتنسخت'); } catch (e) { toast('النسخ مش متاح في المتصفح ده', true); }
  };
  $('#sb', el).onclick = async e => {
    const b = e.target.closest('[data-st]'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
    if (['cancelled', 'returned'].includes(b.dataset.st) && !confirm(`تغيّر حالة الطلب لـ "${ST[b.dataset.st]}"؟ القطع هترجع للمخزون.`)) return;
    try {
      const n = await api('orders/' + encodeURIComponent(o.no), { method: 'PATCH', body: JSON.stringify({ status: b.dataset.st }) });
      Object.assign(o, n);
      $$('#sb [data-st]', el).forEach(x => x.setAttribute('aria-pressed', x.dataset.st === n.status));
      $('.timeline', el).innerHTML = n.history.map(h => `<li>${pill(h.status)}<span class="muted">${esc(dt(h.at))}${h.by ? ' · ' + esc(h.by) : ''}</span></li>`).join('');
      toast('الطلب بقى: ' + ST[n.status]);
      const row = $(`#olist [data-no="${o.no}"]`); if (row) row.outerHTML = orow(n);
      pollNew();
    } catch (err) { toast(errText(err), true); }
  };
  let nt; $('#an', el).oninput = () => {
    $('#anstate', el).textContent = 'بيكتب…'; clearTimeout(nt);
    nt = setTimeout(async () => {
      try { await api('orders/' + encodeURIComponent(o.no), { method: 'PATCH', body: JSON.stringify({ adminNote: $('#an', el).value }) }); $('#anstate', el).textContent = 'اتحفظت'; }
      catch (err) { $('#anstate', el).textContent = 'الحفظ فشل'; }
    }, 700);
  };
}

/* ================================================================
   CUSTOMERS
   ================================================================ */
async function vCustomers(v){
  v.innerHTML = `<div class="toolbar"><label class="grow"><span class="sr">بحث</span><input class="in" id="cq" type="search" placeholder="دوّر بالاسم أو الموبايل"></label></div><div id="clist"></div>`;
  async function load(q){
    const r = await api('customers' + (q ? '?q=' + encodeURIComponent(q) : ''));
    const c = r.customers;
    $('#clist', v).innerHTML = c.length ? `<p class="note">${fmt(c.length)} عميل · ${fmt(c.filter(x => x.orders > 1).length)} طلبوا أكتر من مرة</p>
      <div class="card tbl-scroll"><table class="tbl"><thead><tr><th>العميل</th><th class="hide-m">المحافظة</th><th class="r">طلبات</th><th class="r">اشترى بـ</th><th class="r hide-m">أول طلب</th><th class="r hide-m">آخر طلب</th></tr></thead><tbody>
      ${c.map(x => `<tr><td>${esc(x.name)}<br><a class="num muted" href="#" data-ph="${esc(x.phone)}" style="font-size:13px">${esc(x.phone)}</a>${x.returns ? ` <span class="tag bad">${x.returns} مرتجع</span>` : ''}${x.cancels ? ` <span class="tag">${x.cancels} ملغي</span>` : ''}</td>
        <td class="hide-m ltr" style="text-align:right">${esc(x.gov)}</td><td class="r num">${x.orders}</td><td class="r num">${money(x.spent)}</td><td class="r hide-m">${esc(dt(x.first, false))}</td><td class="r hide-m">${esc(dt(x.last, false))}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="card empty"><b>${q ? 'مفيش عميل بالاسم أو الرقم ده' : 'لسه مفيش عملاء'}</b>${q ? '' : 'أول ما حد يطلب هيظهر هنا.'}</div>`;
    $$('[data-ph]', v).forEach(a => a.onclick = e => { e.preventDefault(); S.orders.q = a.dataset.ph; S.orders.status = ''; location.hash = '#/orders'; });
  }
  let t; $('#cq', v).oninput = e => { clearTimeout(t); t = setTimeout(() => load(e.target.value.trim()), 300); };
  await load('');
}

/* ================================================================
   CATALOG (products, categories, labels, site settings)
   ================================================================ */
async function loadCatalog(force){
  if (!S.catalog || force){ const r = await api('catalog'); S.catalog = r.catalog; S.stock = r.stock || {}; normalizeCatalog(S.catalog); }
  return S.catalog;
}
function normalizeCatalog(c){
  c.settings = c.settings || {}; c.settings.content = c.settings.content || {};
  c.categories = c.categories || []; c.labels = c.labels || []; c.products = c.products || [];
}
let saving = Promise.resolve();
/* Saves the whole catalog. Queued so two quick edits never overwrite each other. */
function saveCatalog(msg){
  saving = saving.then(async () => {
    try {
      const r = await api('catalog', { method: 'PUT', body: JSON.stringify({ catalog: S.catalog, base: S.catalog.updatedAt || null }) });
      S.catalog.updatedAt = r.updatedAt; if (msg) toast(msg); return true;
    } catch (e) {
      if (e.error === 'changed_elsewhere'){ toast('حد تاني عدّل في نفس الوقت. حمّلنا آخر نسخة، اعمل تعديلك تاني.', true); await loadCatalog(true); render(); }
      else if (e.error === 'bad_catalog') toast('فيه منتج بيانات ناقصة (اسم أو لون أو مقاس). مااتحفظش.', true);
      else if (e.status !== 401) toast('الحفظ فشل. ' + errText(e), true);
      return false;
    }
  });
  return saving;
}
const stockTotal = pid => { const m = S.stock[pid]; if (!m) return null; return Object.values(m).reduce((a, b) => a + b, 0); };
const stockTag = p => {
  const m = S.stock[p.id]; if (!m) return '<span class="tag">مخزون مفتوح</span>';
  const t = stockTotal(p.id), zero = Object.values(m).filter(x => x === 0).length;
  return t === 0 ? '<span class="tag bad">المخزون خلص</span>' : `<span class="tag${t <= 5 ? ' warn' : ''}">${fmt(t)} قطعة${zero ? ' · ' + zero + ' مقاس خلص' : ''}</span>`;
};

async function vProducts(v){
  const c = await loadCatalog(true);
  $('#topact').innerHTML = '<button class="btn primary" type="button" id="padd">+ منتج جديد</button>';
  $('#padd').onclick = () => editProduct(null);
  v.innerHTML = `<div class="tabs" role="tablist">
      <button type="button" role="tab" data-t="list" aria-selected="${S.prodTab === 'list'}">المنتجات <span class="num muted">${c.products.length}</span></button>
      <button type="button" role="tab" data-t="categories" aria-selected="${S.prodTab === 'categories'}">الفئات</button>
      <button type="button" role="tab" data-t="labels" aria-selected="${S.prodTab === 'labels'}">الشارات</button></div><div id="pt"></div>`;
  $$('.tabs [data-t]', v).forEach(b => b.onclick = () => { S.prodTab = b.dataset.t; $$('.tabs [data-t]', v).forEach(x => x.setAttribute('aria-selected', x === b)); drawTab(); });
  function drawTab(){ const box = $('#pt', v); if (S.prodTab === 'list') productList(box); else listEditor(box, S.prodTab); }
  drawTab();
}
function productList(box){
  const c = S.catalog, n = c.products.length;
  const catName = id => (c.categories.find(k => k.id === id) || {}).name;
  const label = id => (c.labels.find(l => l.id === id) || {}).text;
  box.innerHTML = n ? `<div class="olist" id="plist">${c.products.map((p, i) => { const img = (p.colours || []).find(x => x.img); return `
    <div class="card prow${p.hidden ? ' off' : ''}" data-id="${esc(p.id)}">
      <span class="ord"><button class="icon-btn" type="button" data-a="up" aria-label="حرّك ${esc(p.name)} لفوق"${i === 0 ? ' disabled' : ''}>${ICON.up}</button><button class="icon-btn" type="button" data-a="down" aria-label="حرّك ${esc(p.name)} لتحت"${i === n - 1 ? ' disabled' : ''}>${ICON.down}</button></span>
      <button class="thumb" type="button" data-a="edit" aria-label="عدّل ${esc(p.name)}">${img ? `<img src="${esc(imgUrl(img.img))}" alt="">` : '<span class="no">من غير صورة</span>'}</button>
      <span class="pinfo"><b>${esc(p.name)}</b><span class="meta">${catName(p.categoryId) ? `<span class="ltr">${esc(catName(p.categoryId))}</span>` : '<span>من غير فئة</span>'}${label(p.labelId) ? `<span class="tag brand">${esc(label(p.labelId))}</span>` : ''}${stockTag(p)}${p.soldOut ? '<span class="tag bad">Sold out</span>' : ''}${p.hidden ? '<span class="tag">مخفي</span>' : ''}${p.price == null ? '<span class="tag warn">من غير سعر</span>' : ''}</span></span>
      <label class="priceedit"><span class="sr">سعر ${esc(p.name)}</span><input class="in" data-a="price" inputmode="decimal" value="${p.price ?? ''}" placeholder="السعر"><i>EGP</i></label>
      <span class="toggles">
        <button class="switch" type="button" role="switch" data-a="hidden" aria-checked="${!p.hidden}"><span>ظاهر</span><span class="sw"></span></button>
        <button class="switch" type="button" role="switch" data-a="soldOut" aria-checked="${!!p.soldOut}"><span>خلصان</span><span class="sw"></span></button>
      </span>
      <span style="display:flex"><button class="icon-btn" type="button" data-a="edit" aria-label="عدّل ${esc(p.name)}">${ICON.edit}</button><button class="icon-btn" type="button" data-a="dup" aria-label="نسخة من ${esc(p.name)}">${ICON.copy}</button></span>
    </div>`; }).join('')}</div>` : '<div class="card empty"><b>مفيش منتجات</b>اضغط "منتج جديد" علشان تضيف أول منتج.</div>';
  const list = $('#plist', box); if (!list) return;
  list.addEventListener('click', async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const id = b.closest('[data-id]').dataset.id, i = c.products.findIndex(p => p.id === id), p = c.products[i], a = b.dataset.a;
    if (a === 'edit') return editProduct(i);
    if (a === 'dup'){
      const copy = clone(p); copy.name = p.name + ' copy'; copy.hidden = true; let s = slugify(copy.name), k = 2; while (c.products.some(x => x.id === s)) s = slugify(copy.name) + '-' + k++; copy.id = s;
      c.products.splice(i + 1, 0, copy); await saveCatalog('اتعملت نسخة مخفية. عدّلها وبعدين اظهرها.'); return productList(box);
    }
    if (a === 'up' || a === 'down'){
      const j = i + (a === 'up' ? -1 : 1); if (j < 0 || j >= c.products.length) return;
      [c.products[i], c.products[j]] = [c.products[j], c.products[i]];
      productList(box); requestAnimationFrame(() => { const r = $(`[data-id="${CSS.escape(id)}"]`, box); const want = $(`[data-a="${a}"]`, r); (want && !want.disabled ? want : $(`[data-a="${a === 'up' ? 'down' : 'up'}"]`, r)).focus(); });
      await saveCatalog('اتغيّر الترتيب'); return;
    }
    if (a === 'hidden' || a === 'soldOut'){
      p[a] = !p[a]; b.setAttribute('aria-checked', a === 'hidden' ? !p.hidden : p.soldOut);
      b.closest('.prow').classList.toggle('off', !!p.hidden);
      await saveCatalog(a === 'hidden' ? (p.hidden ? `${p.name} اتخفى من المتجر` : `${p.name} ظاهر في المتجر`) : (p.soldOut ? `${p.name}: Sold out` : `${p.name} متاح للطلب`));
    }
  });
  list.addEventListener('change', async e => {
    const inp = e.target.closest('[data-a="price"]'); if (!inp) return;
    const p = c.products.find(x => x.id === inp.closest('[data-id]').dataset.id), n = toNum(inp.value);
    if (Number.isNaN(n)){ inp.setAttribute('aria-invalid', 'true'); toast('السعر لازم يبقى رقم', true); return; }
    inp.removeAttribute('aria-invalid');
    if (n === p.price) return;
    p.price = n; if (p.oldPrice != null && (n == null || p.oldPrice <= n)) p.oldPrice = null;
    await saveCatalog(`سعر ${p.name} اتحفظ`);
  });
  list.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-a="price"]')) e.target.blur(); });
}

function listEditor(box, kind){
  const c = S.catalog, isCat = kind === 'categories', items = c[kind], field = isCat ? 'name' : 'text', ref = isCat ? 'categoryId' : 'labelId';
  const count = id => c.products.filter(p => p[ref] === id).length;
  box.innerHTML = `<p class="note">${isCat ? 'الفئات بتظهر في قائمة الموقع وفي "shop by piece". اكتبها بالإنجليزي.' : 'الشارة الصغيرة اللي بتظهر على صورة المنتج، زي NEW أو ‎-20%‎. تختارها من صفحة تعديل المنتج.'}</p>
  <div class="card"><div id="rows">${items.length ? items.map((x, i) => `<div class="crow" data-id="${esc(x.id)}">
      <span class="ordc" style="display:flex;flex-direction:column"><button class="icon-btn" type="button" data-a="up" aria-label="لفوق" style="height:22px"${i === 0 ? ' disabled' : ''}>${ICON.up}</button><button class="icon-btn" type="button" data-a="down" aria-label="لتحت" style="height:22px"${i === items.length - 1 ? ' disabled' : ''}>${ICON.down}</button></span>
      <label><span class="sr">الاسم</span><input class="in" data-a="rename" maxlength="${isCat ? 30 : 16}" value="${esc(x[field])}"></label>
      <span class="n muted" style="font-size:13px;white-space:nowrap">${count(x.id)} منتج</span>
      ${isCat ? `<button class="switch" type="button" role="switch" data-a="vis" aria-checked="${!x.hidden}" style="width:auto"><span class="muted" style="font-size:13px">ظاهرة</span><span class="sw"></span></button>` : '<span></span>'}
      <button class="icon-btn bad" type="button" data-a="del" aria-label="احذف ${esc(x[field])}">${ICON.trash}</button></div>`).join('') : `<div class="empty"><b>لسه مفيش ${isCat ? 'فئات' : 'شارات'}</b>ضيف من تحت.</div>`}</div>
    <form class="addrow" id="addf" novalidate><label class="sr" for="addn">جديد</label><input class="in" id="addn" maxlength="${isCat ? 30 : 16}" placeholder="${isCat ? 'مثلاً T-shirts' : 'مثلاً BEST SELLER'}"><button class="btn primary" type="submit">+ إضافة</button><p class="err" id="adderr" style="flex-basis:100%"></p></form></div>`;
  $('#rows', box).onclick = async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const id = b.closest('[data-id]').dataset.id, i = items.findIndex(x => x.id === id), x = items[i];
    if (b.dataset.a === 'up' || b.dataset.a === 'down'){ const j = i + (b.dataset.a === 'up' ? -1 : 1); [items[i], items[j]] = [items[j], items[i]]; listEditor(box, kind); await saveCatalog('اتغيّر الترتيب'); }
    else if (b.dataset.a === 'vis'){ x.hidden = !x.hidden; b.setAttribute('aria-checked', !x.hidden); await saveCatalog(x.hidden ? `${x.name} اتخفت` : `${x.name} ظاهرة`); }
    else if (b.dataset.a === 'del'){
      const n = count(id);
      if (!confirm(`تحذف "${x[field]}"؟${n ? ` ${n} منتج ${isCat ? 'هيبقى من غير فئة' : 'هيتشال منه الشارة'}، والمنتجات نفسها مش هتتحذف.` : ''}`)) return;
      items.splice(i, 1); c.products.forEach(p => { if (p[ref] === id) p[ref] = null; });
      listEditor(box, kind); await saveCatalog(`اتحذف ${x[field]}`);
    }
  };
  $('#rows', box).addEventListener('change', async e => {
    const inp = e.target.closest('[data-a="rename"]'); if (!inp) return;
    const x = items.find(y => y.id === inp.closest('[data-id]').dataset.id), val = inp.value.trim();
    const dup = items.some(y => y !== x && y[field].toLowerCase() === val.toLowerCase());
    if (!val || dup || !/[a-z0-9]/i.test(val)){ inp.value = x[field]; toast(!val ? 'الاسم مينفعش يبقى فاضي' : dup ? 'الاسم ده موجود قبل كده' : 'اكتبه بالإنجليزي', true); return; }
    x[field] = isCat ? val : val.toUpperCase(); if (!isCat) inp.value = x[field];
    await saveCatalog('اتحفظ');
  });
  $('#addf', box).onsubmit = async e => {
    e.preventDefault();
    const inp = $('#addn', box), val = inp.value.trim(), err = $('#adderr', box);
    if (!val || !/[a-z0-9]/i.test(val)){ err.textContent = 'اكتب الاسم بالإنجليزي'; inp.focus(); return; }
    if (items.some(y => y[field].toLowerCase() === val.toLowerCase())){ err.textContent = 'الاسم ده موجود قبل كده'; inp.focus(); return; }
    let id = slugify(val), k = 2; while (items.some(y => y.id === id)) id = slugify(val) + '-' + k++;
    items.push(isCat ? { id, name: val, hidden: false } : { id, text: val.toUpperCase() });
    listEditor(box, kind); $('#addn', box).focus();
    await saveCatalog(`اتضاف ${val}`);
  };
}

/* ---------- product editor ---------- */
function editProduct(i){
  const c = S.catalog, isNew = i == null;
  const p = isNew ? { id: '', name: '', categoryId: c.categories[0]?.id || null, labelId: null, price: null, oldPrice: null, sizes: ['S–M', 'L–XL'], length: 1.1,
    colours: [{ name: 'Navy Blue', hex: '#1B2951', img: null }], desc: '', fabric: '', care: '', hidden: false, inBanner: true, soldOut: false } : clone(c.products[i]);
  const stock = clone((S.stock[p.id]) || {});
  let tracked = !isNew && !!S.stock[p.id], dirty = false;
  const colourRow = (x, k) => `<div class="colour" data-k="${k}">
    <button class="photo${x.img ? ' has' : ''}" type="button" data-c="pick" aria-label="${x.img ? 'غيّر' : 'ارفع'} صورة ${esc(x.name || 'اللون')}">${x.img ? `<img src="${esc(imgUrl(x.img))}" alt="">` : '<span>اضغط أو اسحب<br>صورة هنا</span>'}</button>
    <div class="cfields">
      <label class="field"><span>اسم اللون <small>بالإنجليزي</small></span><input class="in ltr" data-c="name" maxlength="30" value="${esc(x.name)}" placeholder="Navy Blue"></label>
      <div class="swrow" role="group" aria-label="لون العيّنة">${PRESETS.map(([nm, hx]) => `<button class="pre" type="button" data-c="preset" data-hex="${hx}" data-nm="${nm}" style="background:${hx}" aria-label="${nm}" aria-pressed="${(x.hex || '').toLowerCase() === hx.toLowerCase()}"></button>`).join('')}
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--mute)">لون تاني<input class="hexin" type="color" data-c="hex" value="${esc(x.hex || '#1B2951')}"></label></div>
      ${x.img ? '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn small ghost" type="button" data-c="pick">غيّر الصورة</button><button class="btn small ghost" type="button" data-c="clear">شيل الصورة</button></div>' : ''}
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="photo mini${x.img2 ? ' has' : ''}" type="button" data-c="pick2" data-f="img2" aria-label="${x.img2 ? 'غيّر' : 'ارفع'} الصورة الجانبية">${x.img2 ? `<img src="${esc(imgUrl(x.img2))}" alt="">` : '<span>+</span>'}</button>
        <span class="note" style="margin:0">صورة جانبية (اختياري): العميل يقدر يلف القطعة ويشوفها من الجنب</span>${x.img2 ? '<button class="btn small ghost" type="button" data-c="clear2">شيلها</button>' : ''}</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="photo mini${x.img3 ? ' has' : ''}" type="button" data-c="pick3" data-f="img3" aria-label="${x.img3 ? 'غيّر' : 'ارفع'} صورة الضهر">${x.img3 ? `<img src="${esc(imgUrl(x.img3))}" alt="">` : '<span>+</span>'}</button>
        <span class="note" style="margin:0">صورة من ورا (اختياري): لما تكون موجودة العميل يقدر يلف القطعة لفة كاملة ويشوف ضهرها. من غيرها بتلف من قدام للجناب بس</span>${x.img3 ? '<button class="btn small ghost" type="button" data-c="clear3">شيلها</button>' : ''}</div>
    </div>
    <button class="icon-btn bad" type="button" data-c="remove" aria-label="احذف اللون ${esc(x.name)}"${p.colours.length < 2 ? ' disabled' : ''}>${ICON.trash}</button></div>`;
  const stockGrid = () => !tracked ? '<p class="note" style="margin:0">المخزون مفتوح: العميل يقدر يطلب أي كمية. شغّل "تتبع المخزون" علشان تحدد عدد القطع لكل لون ومقاس، والمتجر يقفل المقاس لوحده لما يخلص.</p>'
    : `<div class="tbl-scroll"><table class="stockgrid"><thead><tr><th>اللون \\ المقاس</th>${p.sizes.map(z => `<th>${esc(z)}</th>`).join('')}</tr></thead><tbody>${p.colours.map(x => `<tr><th class="ltr" style="text-align:right">${esc(x.name || '—')}</th>${p.sizes.map(z => { const q = stock[x.name + '|' + z]; return `<td><input inputmode="numeric" data-st="${esc(x.name + '|' + z)}" value="${q ?? ''}" placeholder="0" aria-label="${esc(x.name)} ${esc(z)}" class="${q === 0 ? 'zero' : ''}"></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="note" style="margin:0">المخزون بيقل لوحده مع كل طلب، وبيرجع لو الطلب اتلغى أو رجع.</p>`;
  const body = `<form id="pf" novalidate>
    <section class="sec"><h3>الأساسيات</h3>
      <label class="field"><span>اسم المنتج <small>بالإنجليزي، زي ما هيظهر في الموقع</small></span><input class="in ltr" name="name" maxlength="60" value="${esc(p.name)}" placeholder="Oversized Hoodie"></label>
      <div class="grid2">
        <label class="field"><span>الفئة</span><select class="in" name="categoryId"><option value="">من غير فئة</option>${c.categories.map(k => `<option value="${esc(k.id)}"${p.categoryId === k.id ? ' selected' : ''}>${esc(k.name)}</option>`).join('')}</select></label>
        <label class="field"><span>الشارة</span><select class="in" name="labelId"><option value="">من غير شارة</option>${c.labels.map(l => `<option value="${esc(l.id)}"${p.labelId === l.id ? ' selected' : ''}>${esc(l.text)}</option>`).join('')}</select></label>
        <label class="field"><span>السعر <small>بالجنيه</small></span><input class="in num" name="price" inputmode="decimal" value="${p.price ?? ''}" placeholder="1200"></label>
        <label class="field"><span>السعر قبل الخصم <small>اختياري</small></span><input class="in num" name="oldPrice" inputmode="decimal" value="${p.oldPrice ?? ''}" placeholder="1500"></label>
      </div>
    </section>
    <section class="sec"><h3>الألوان والصور <small>صورة لكل لون، ويفضّل خلفيتها سادة</small></h3>
      <div id="cols" style="display:flex;flex-direction:column;gap:10px">${p.colours.map(colourRow).join('')}</div>
      <button class="btn small ghost" type="button" id="addc" style="align-self:flex-start">+ لون</button></section>
    <section class="sec"><h3>المقاسات</h3>
      <div class="sizes" id="sizes">${[...new Set([...SIZE_SET, ...p.sizes])].map(z => `<button class="sz" type="button" data-z="${esc(z)}" aria-pressed="${p.sizes.includes(z)}">${esc(z)}</button>`).join('')}
        <span style="display:inline-flex;gap:6px"><label class="sr" for="zin">مقاس تاني</label><input class="in ltr" id="zin" maxlength="12" placeholder="مقاس تاني" style="width:110px;min-height:40px"><button class="btn small ghost" type="button" id="zadd">إضافة</button></span></div></section>
    <section class="sec"><h3>المخزون</h3>
      <button class="switch" type="button" role="switch" id="trk" aria-checked="${tracked}"><span class="t"><b>تتبع المخزون</b><small>حدد عدد القطع لكل لون ومقاس</small></span><span class="sw"></span></button>
      <div id="sgrid">${stockGrid()}</div></section>
    <section class="sec"><h3>التفاصيل <small>بالإنجليزي</small></h3>
      <label class="field"><span>الوصف</span><textarea class="in ltr" name="desc" maxlength="400" placeholder="Heavyweight fleece, relaxed fit.">${esc(p.desc)}</textarea></label>
      <div class="grid2"><label class="field"><span>الخامة <small>اختياري</small></span><input class="in ltr" name="fabric" maxlength="80" value="${esc(p.fabric)}" placeholder="100% cotton fleece, 400 gsm"></label>
      <label class="field"><span>العناية <small>اختياري</small></span><input class="in ltr" name="care" maxlength="80" value="${esc(p.care)}" placeholder="Machine wash cold"></label></div></section>
    <section class="sec"><h3>الظهور</h3>
      <button class="switch" type="button" role="switch" data-flag="show" aria-checked="${!p.hidden}"><span class="t"><b>ظاهر في المتجر</b><small>لو قفلته يستخبى من غير ما يتحذف</small></span><span class="sw"></span></button>
      <button class="switch" type="button" role="switch" data-flag="inBanner" aria-checked="${p.inBanner !== false}"><span class="t"><b>يتعلّق في البانر</b><small>يظهر على العلاقات في أول الصفحة</small></span><span class="sw"></span></button>
      <button class="switch" type="button" role="switch" data-flag="soldOut" aria-checked="${!!p.soldOut}"><span class="t"><b>خلصان (Sold out)</b><small>يفضل ظاهر بس محدش يقدر يطلبه</small></span><span class="sw"></span></button>
    </section>
    <p class="err" id="perr" role="alert"></p></form>`;
  const foot = `<button class="btn primary" type="button" id="psave">${isNew ? 'إضافة المنتج' : 'حفظ'}</button><button class="btn ghost" type="button" data-close>إلغاء</button><span class="sp"></span>${isNew ? '' : '<button class="btn danger" type="button" id="pdel">حذف</button>'}`;
  const d = drawer(isNew ? 'منتج جديد' : 'تعديل المنتج', body, foot, { onClose: () => !dirty || confirm('تقفل من غير ما تحفظ؟ التعديلات هتضيع.') });
  const el = d.el, f = $('#pf', el);
  $('[name="name"]', el).focus();
  const mark = () => { dirty = true; };
  f.addEventListener('input', mark); f.addEventListener('change', mark);
  const readCols = () => { $$('#cols .colour', el).forEach(r => { p.colours[+r.dataset.k].name = $('[data-c="name"]', r).value.trim(); }); };
  const readSizes = () => { p.sizes = $$('#sizes [data-z]', el).filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.z); };
  const readStock = () => { $$('#sgrid [data-st]', el).forEach(i => { const n = toNum(i.value); if (n == null) delete stock[i.dataset.st]; else if (!Number.isNaN(n)) stock[i.dataset.st] = Math.floor(n); }); };
  const redrawCols = () => { $('#cols', el).innerHTML = p.colours.map(colourRow).join(''); };
  const redrawStock = () => { readStock(); readCols(); readSizes(); $('#sgrid', el).innerHTML = stockGrid(); };
  $('#addc', el).onclick = () => { readCols(); const used = p.colours.map(x => (x.hex || '').toLowerCase()); const pr = PRESETS.find(([, h]) => !used.includes(h.toLowerCase())) || ['', '#888888']; p.colours.push({ name: pr[0], hex: pr[1], img: null }); mark(); redrawCols(); redrawStock(); $$('#cols [data-c="name"]', el).pop().focus(); };
  $('#cols', el).addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b || b.tagName === 'INPUT') return;
    const k = +b.closest('[data-k]').dataset.k, x = p.colours[k];
    if (b.dataset.c === 'pick') return pickPhoto(k);
    if (b.dataset.c === 'pick2') return pickPhoto(k, 'img2');
    if (b.dataset.c === 'pick3') return pickPhoto(k, 'img3');
    readCols();
    if (b.dataset.c === 'clear') x.img = null;
    if (b.dataset.c === 'clear2') x.img2 = null;
    if (b.dataset.c === 'clear3') x.img3 = null;
    if (b.dataset.c === 'remove'){ p.colours.splice(k, 1); Object.keys(stock).forEach(s => { if (s.startsWith(x.name + '|')) delete stock[s]; }); }
    if (b.dataset.c === 'preset'){ x.hex = b.dataset.hex; if (!x.name || PRESETS.some(([nm]) => nm === x.name)) x.name = b.dataset.nm; }
    mark(); redrawCols(); redrawStock();
  });
  $('#cols', el).addEventListener('input', e => { if (e.target.dataset.c === 'hex'){ p.colours[+e.target.closest('[data-k]').dataset.k].hex = e.target.value; } });
  $('#cols', el).addEventListener('change', e => { if (e.target.dataset.c === 'name'){ const k = +e.target.closest('[data-k]').dataset.k, old = p.colours[k].name, nw = e.target.value.trim(); Object.keys(stock).forEach(s => { if (s.startsWith(old + '|')){ stock[nw + s.slice(old.length)] = stock[s]; delete stock[s]; } }); readCols(); redrawStock(); } });
  $('#cols', el).addEventListener('dragover', e => { const ph = e.target.closest('.photo'); if (ph){ e.preventDefault(); ph.classList.add('drag'); } });
  $('#cols', el).addEventListener('dragleave', e => { const ph = e.target.closest('.photo'); if (ph) ph.classList.remove('drag'); });
  $('#cols', el).addEventListener('drop', e => { const ph = e.target.closest('.photo'); if (!ph) return; e.preventDefault(); ph.classList.remove('drag'); const fl = e.dataTransfer.files[0]; if (fl) upload(+ph.closest('[data-k]').dataset.k, fl, ph.dataset.f || 'img'); });
  function pickPhoto(k, field = 'img'){ const inp = $('#file'); inp.value = ''; inp.onchange = () => { if (inp.files[0]) upload(k, inp.files[0], field); }; inp.click(); }
  async function upload(k, file, field = 'img'){
    if (!/^image\//.test(file.type)){ toast('ده مش ملف صورة. استخدم JPG أو PNG أو WEBP.', true); return; }
    if (file.size > 30 * 1024 * 1024){ toast('الصورة أكبر من 30 ميجا. صغّرها الأول.', true); return; }
    readCols();
    const ph = $(`#cols [data-k="${k}"] .photo${field === 'img' ? ':not(.mini)' : `[data-f="${field}"]`}`, el); if (ph) ph.insertAdjacentHTML('beforeend', '<span class="busy">بيرفع…</span>');
    try {
      const blob = await compress(file, 1400);
      const r = await api('images', { method: 'POST', body: blob, headers: { 'content-type': blob.type } });
      p.colours[k][field] = r.url; mark(); redrawCols(); toast('الصورة اترفعت. اضغط حفظ.');
    } catch (e) { $(`#cols [data-k="${k}"] .busy`, el)?.remove(); toast(e.error === 'too_large' ? 'الصورة كبيرة أوي حتى بعد الضغط. جرّب صورة أصغر.' : 'رفع الصورة فشل. ' + errText(e), true); }
  }
  $('#sizes', el).addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); mark(); redrawStock(); });
  const addSize = () => { const i = $('#zin', el), z = i.value.trim(); if (!z) return; const ex = $(`#sizes [data-z="${CSS.escape(z)}"]`, el); if (ex) ex.setAttribute('aria-pressed', 'true'); else i.parentElement.insertAdjacentHTML('beforebegin', `<button class="sz" type="button" data-z="${esc(z)}" aria-pressed="true">${esc(z)}</button>`); i.value = ''; mark(); redrawStock(); };
  $('#zadd', el).onclick = addSize; $('#zin', el).onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); addSize(); } };
  $('#trk', el).onclick = e => { readStock(); tracked = !tracked; e.currentTarget.setAttribute('aria-checked', tracked); mark(); redrawStock(); };
  $$('[data-flag]', el).forEach(b => b.onclick = () => { b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); mark(); });
  const del = $('#pdel', el);
  if (del) del.onclick = async () => { if (!confirm(`تحذف "${p.name}" من المتجر نهائيًا؟ الطلبات القديمة مش هتتأثر.`)) return; c.products.splice(i, 1); if (await saveCatalog(`اتحذف ${p.name}`)){ dirty = false; d.close(true); render(); } };
  $('#psave', el).onclick = async () => {
    readCols(); readSizes(); readStock();
    const g = n => f.elements[n].value.trim(), err = $('#perr', el);
    const name = g('name'), price = toNum(g('price')), old = toNum(g('oldPrice'));
    const problem = !name || !/[a-z0-9]/i.test(name) ? 'اكتب اسم المنتج بالإنجليزي'
      : c.products.some((x, k) => k !== i && x.name.toLowerCase() === name.toLowerCase()) ? 'فيه منتج تاني بنفس الاسم'
      : Number.isNaN(price) || Number.isNaN(old) ? 'السعر لازم يبقى رقم'
      : old != null && (price == null || old <= price) ? 'السعر قبل الخصم لازم يبقى أكبر من السعر الحالي'
      : !p.sizes.length ? 'اختار مقاس واحد على الأقل'
      : p.colours.some(x => !x.name) ? 'كل لون محتاج اسم'
      : new Set(p.colours.map(x => x.name.toLowerCase())).size !== p.colours.length ? 'فيه لونين بنفس الاسم'
      : $$('#sgrid [data-st]', el).some(i => Number.isNaN(toNum(i.value))) ? 'المخزون لازم يبقى أرقام' : '';
    if (problem){ err.textContent = problem; return; }
    err.textContent = '';
    const flag = k => $(`[data-flag="${k}"]`, el).getAttribute('aria-checked') === 'true';
    Object.assign(p, { name, price, oldPrice: old, categoryId: g('categoryId') || null, labelId: g('labelId') || null, desc: g('desc'), fabric: g('fabric'), care: g('care'),
      hidden: !flag('show'), inBanner: flag('inBanner'), soldOut: flag('soldOut') });
    if (isNew){ let id = slugify(name), k = 2; while (c.products.some(x => x.id === id)) id = slugify(name) + '-' + k++; p.id = id; c.products.unshift(p); }
    else c.products[i] = p;
    $('#psave', el).disabled = true;
    const ok = await saveCatalog();
    if (ok){
      try {
        const entries = tracked ? p.colours.flatMap(x => p.sizes.map(z => ({ colour: x.name, size: z, qty: stock[x.name + '|' + z] ?? 0 }))) : [];
        const r = await api('stock/' + p.id, { method: 'PUT', body: JSON.stringify({ entries }) });
        if (tracked) S.stock[p.id] = r.stock; else delete S.stock[p.id];
      } catch (e) { toast('المنتج اتحفظ بس المخزون لأ. افتحه وجرّب تاني.', true); }
      toast(isNew ? `اتضاف ${p.name}` : `اتحفظ ${p.name}`);
      dirty = false; d.close(true); render();
    } else { if (isNew) c.products.shift(); $('#psave', el).disabled = false; }
  };
}
/* shrink phone photos and convert to WebP (keeps transparency) */
async function compress(file, max){
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    for (const [m, q] of [[max, .85], [1100, .8], [900, .75]]){
      const k = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight));
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      let b = await new Promise(r => cv.toBlob(r, 'image/webp', q));
      if (!b || b.type !== 'image/webp') b = await new Promise(r => cv.toBlob(r, 'image/jpeg', q));
      if (b && b.size <= 1300000) return b;
    }
    throw { error: 'too_large' };
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- site settings & texts ---------- */
async function vSite(v){
  const c = await loadCatalog(true), s = c.settings, t = s.content;
  const T = (k, l, ph, rows) => `<label class="field"><span>${l}</span><textarea class="in ltr" data-t="${k}" rows="${rows || 4}" maxlength="1500" placeholder="${esc(ph)}">${esc(t[k] || '')}</textarea></label>`;
  v.innerHTML = `<form id="sf" novalidate style="display:flex;flex-direction:column;gap:12px;max-width:820px">
  <section class="card panel"><h2>حالة المتجر</h2>
    <button class="switch" type="button" role="switch" id="closed" aria-checked="${!!s.closed}"><span class="t"><b>إيقاف الطلبات مؤقتًا</b><small>الموقع يفضل شغال، بس محدش يقدر يطلب (مثلاً قبل دروب جديد)</small></span><span class="sw"></span></button>
    <label class="field" style="margin-top:8px"><span>الرسالة اللي تظهر للزوار وقت الإيقاف <small>بالإنجليزي</small></span><input class="in ltr" name="closedMessage" maxlength="120" value="${esc(s.closedMessage || '')}" placeholder="New drop on Friday. Orders open at 8 PM."></label>
  </section>
  <section class="card panel"><h2>الشحن والدفع</h2>
    <div class="grid3">
      <label class="field"><span>مصاريف الشحن <small>جنيه</small></span><input class="in num" name="deliveryFee" inputmode="decimal" value="${s.deliveryFee ?? ''}" placeholder="فاضي = بالتليفون"></label>
      <label class="field"><span>شحن مجاني لو الطلب فوق <small>اختياري</small></span><input class="in num" name="freeDeliveryOver" inputmode="decimal" value="${s.freeDeliveryOver ?? ''}" placeholder="1500"></label>
      <label class="field"><span>طريقة دفع تانية <small>بالإنجليزي</small></span><input class="in ltr" name="otherPayment" maxlength="40" value="${esc(s.otherPayment || '')}" placeholder="Card on delivery"></label>
    </div>
    <label class="field" style="margin-top:12px"><span>شريط الإعلان فوق الموقع <small>بالإنجليزي، سيبه فاضي علشان يستخبى</small></span><input class="in ltr" name="announcement" maxlength="90" value="${esc(s.announcement || '')}" placeholder="Free delivery on orders over 1,500 EGP"></label>
  </section>
  <section class="card panel"><h2>التواصل</h2>
    <div class="grid3">
      <label class="field"><span>الإيميل</span><input class="in ltr" name="email" type="email" value="${esc(s.email || '')}"></label>
      <label class="field"><span>إنستجرام</span><input class="in ltr" name="instagram" type="url" value="${esc(s.instagram || '')}" placeholder="https://www.instagram.com/…"></label>
      <label class="field"><span>تيك توك</span><input class="in ltr" name="tiktok" type="url" value="${esc(s.tiktok || '')}" placeholder="https://www.tiktok.com/@…"></label>
    </div>
  </section>
  <section class="card panel"><h2>نصوص الموقع <small>بالإنجليزي. سطر فاضي بين الفقرات. فاضي = النص الافتراضي</small></h2>
    <div style="display:flex;flex-direction:column;gap:12px">
      <label class="field"><span>عنوان قسم About</span><input class="in ltr" data-t="aboutTitle" maxlength="80" value="${esc(t.aboutTitle || '')}" placeholder="simple pieces you reach for every day."></label>
      ${T('aboutText', 'نص About', 'Heavy fleece, a relaxed cut and three colours…', 3)}
      ${T('sizeGuide', 'دليل المقاسات', 'S: chest 104 cm, length 68 cm…')}
      ${T('delivery', 'الشحن', 'We deliver across Egypt in 2–4 days…')}
      ${T('exchanges', 'الاستبدال والاسترجاع', 'You can exchange within 14 days…')}
      <label class="field"><span>جملة البراند في الفوتر</span><input class="in ltr" data-t="tagline" maxlength="140" value="${esc(t.tagline || '')}" placeholder="Simple pieces you reach for every day. Wear your difference."></label>
      ${T('privacy', 'سياسة الخصوصية (Privacy)', 'We only ask for what we need to deliver your order…')}
      ${T('terms', 'الشروط (Terms)', 'Prices are in Egyptian pounds. Payment is cash on delivery…')}
    </div>
  </section>
  <div class="card panel" style="position:sticky;bottom:12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;z-index:2"><button class="btn primary" type="submit">حفظ</button><span class="savestate" id="sstate" aria-live="polite">التعديلات بتظهر في الموقع بعد الحفظ بثواني</span><p class="err" id="serr" role="alert"></p></div>
  </form>`;
  const f = $('#sf', v);
  let dirty = false; f.addEventListener('input', () => { dirty = true; $('#sstate', v).textContent = 'فيه تعديلات ما اتحفظتش'; });
  $('#closed', v).onclick = async e => { s.closed = !s.closed; e.currentTarget.setAttribute('aria-checked', s.closed); await saveCatalog(s.closed ? 'الطلبات اتوقفت مؤقتًا' : 'الطلبات رجعت شغالة'); };
  f.onsubmit = async e => {
    e.preventDefault();
    const g = n => f.elements[n].value.trim(), err = $('#serr', v);
    const fee = toNum(g('deliveryFee')), free = toNum(g('freeDeliveryOver')), email = g('email'), ig = g('instagram'), tt = g('tiktok');
    const problem = Number.isNaN(fee) || Number.isNaN(free) ? 'مصاريف الشحن لازم تبقى أرقام'
      : email && !/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(email) ? 'الإيميل مش مظبوط'
      : ig && !/^https:\/\/(www\.)?instagram\.com\/\S+$/i.test(ig) ? 'لينك إنستجرام لازم يبدأ بـ https://www.instagram.com/'
      : tt && !/^https:\/\/(www\.)?tiktok\.com\/\S+$/i.test(tt) ? 'لينك تيك توك لازم يبدأ بـ https://www.tiktok.com/' : '';
    if (problem){ err.textContent = problem; return; }
    err.textContent = '';
    Object.assign(s, { deliveryFee: fee, freeDeliveryOver: free, otherPayment: g('otherPayment') || null, announcement: g('announcement') || null,
      closedMessage: g('closedMessage') || null, email: email || null, instagram: ig || null, tiktok: tt || null });
    $$('[data-t]', f).forEach(i => { const val = i.value.trim(); if (val) t[i.dataset.t] = val; else delete t[i.dataset.t]; });
    if (await saveCatalog('اتحفظ وظهر في الموقع')){ dirty = false; $('#sstate', v).textContent = 'اتحفظ'; }
  };
}

/* ================================================================
   TEAM & ACCOUNT
   ================================================================ */
const genPass = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(14))].map(b => a[b % a.length]).join(''); };
async function vTeam(v){
  const r = await api('users');
  $('#topact').innerHTML = '<button class="btn primary" type="button" id="uadd">+ إضافة شخص</button>';
  $('#uadd').onclick = () => editUser(null);
  v.innerHTML = `<p class="note">${Object.entries(ROLE).map(([k, l]) => `<b>${l}:</b> ${ROLE_HELP[k]}`).join(' · ')}</p>
  <div class="card tbl-scroll"><table class="tbl"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الصلاحية</th><th class="hide-m">آخر دخول</th><th></th></tr></thead><tbody>
  ${r.users.map(u => `<tr${u.active ? '' : ' style="opacity:.55"'}><td>${esc(u.name)}${u.username === S.me.username ? ' <span class="tag">إنت</span>' : ''}${u.active ? '' : ' <span class="tag bad">موقوف</span>'}</td><td class="num" style="text-align:right">${esc(u.username)}</td><td>${esc(ROLE[u.role] || u.role)}</td><td class="hide-m">${u.last_login ? esc(dt(u.last_login)) : '<span class="muted">لسه مدخلش</span>'}</td><td class="r"><button class="btn small ghost" type="button" data-u="${u.id}">تعديل</button></td></tr>`).join('')}</tbody></table></div>`;
  $$('[data-u]', v).forEach(b => b.onclick = () => editUser(r.users.find(u => u.id === +b.dataset.u)));
}
function editUser(u){
  const isNew = !u;
  const body = `<form id="uf" novalidate>
    <section class="sec">
      <label class="field"><span>الاسم</span><input class="in" name="name" maxlength="60" value="${esc(u?.name || '')}" placeholder="مثلاً: أحمد"></label>
      <label class="field"><span>اسم المستخدم <small>إيميل، أو حروف إنجليزي وأرقام من غير مسافات</small></span><input class="in ltr" name="username" maxlength="60" value="${esc(u?.username || '')}"${isNew ? '' : ' disabled'} autocapitalize="none" spellcheck="false"></label>
      <fieldset style="border:0;padding:0;margin:0"><legend style="font-size:13px;font-weight:600;color:var(--ink2);margin-bottom:8px">الصلاحية</legend>
        ${Object.entries(ROLE).map(([k, l]) => `<label style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;cursor:pointer"><input type="radio" name="role" value="${k}"${(u?.role || 'orders') === k ? ' checked' : ''} style="width:18px;height:18px;margin-top:3px;accent-color:var(--navy)"><span><b>${l}</b><br><small class="muted">${ROLE_HELP[k]}</small></span></label>`).join('')}
      </fieldset>
    </section>
    <section class="sec"><h3>${isNew ? 'كلمة السر' : 'تغيير كلمة السر'} <small>${isNew ? '10 حروف على الأقل' : 'سيبها فاضية لو مش عايز تغيّرها'}</small></h3>
      <div class="pwrow"><label class="sr" for="upw">كلمة السر</label><input class="in ltr" id="upw" name="password" autocomplete="new-password" maxlength="200"><button class="btn ghost" type="button" id="gen">اعمل واحدة</button></div>
      <p class="note" style="margin:0">ابعت كلمة السر للشخص بنفسك، وقوله يغيّرها من "حسابي" أول ما يدخل.</p>
    </section>
    ${isNew || u.username === S.me.username ? '' : `<section class="sec"><button class="switch" type="button" role="switch" id="uact" aria-checked="${!!u.active}"><span class="t"><b>الحساب شغال</b><small>اقفله علشان توقف دخوله من غير ما تمسحه</small></span><span class="sw"></span></button></section>`}
    <p class="err" id="uerr" role="alert"></p></form>`;
  const d = drawer(isNew ? 'إضافة شخص للفريق' : 'تعديل ' + esc(u.name), body, `<button class="btn primary" type="button" id="usave">${isNew ? 'إضافة' : 'حفظ'}</button><button class="btn ghost" type="button" data-close>إلغاء</button>`);
  const el = d.el, f = $('#uf', el);
  $('[name="name"]', el).focus();
  $('#gen', el).onclick = () => { $('#upw', el).value = genPass(); $('#upw', el).select(); };
  const act = $('#uact', el); if (act) act.onclick = () => act.setAttribute('aria-checked', act.getAttribute('aria-checked') !== 'true');
  $('#usave', el).onclick = async () => {
    const g = n => f.elements[n].value.trim(), err = $('#uerr', el), pw = $('#upw', el).value;
    const body = { name: g('name'), role: f.elements.role.value };
    if (isNew){ body.username = g('username'); body.password = pw; }
    else { if (pw) body.password = pw; if (act) body.active = act.getAttribute('aria-checked') === 'true'; }
    if (isNew && !/^[a-z0-9._@+-]{3,60}$/i.test(body.username)){ err.textContent = 'اسم المستخدم: إيميل، أو من 3 لـ 60 حرف إنجليزي أو رقم من غير مسافات'; return; }
    if ((isNew || pw) && pw.length < 10){ err.textContent = 'كلمة السر لازم تبقى 10 حروف على الأقل'; return; }
    try {
      await api(isNew ? 'users' : 'users/' + u.id, { method: isNew ? 'POST' : 'PATCH', body: JSON.stringify(body) });
      d.close(true); toast(isNew ? 'اتضاف للفريق' : 'اتحفظ');
      if (!isNew && u.username === S.me.username) await refreshMe(); else render();
    } catch (x) {
      err.textContent = { username_taken: 'اسم المستخدم ده موجود قبل كده', weak_password: 'كلمة السر لازم تبقى 10 حروف على الأقل', bad_username: 'اسم المستخدم مش مظبوط', last_owner: 'لازم يفضل فيه مالك واحد على الأقل' }[x.error] || errText(x);
    }
  };
}
async function vAccount(v){
  v.innerHTML = `<div class="card panel" style="max-width:560px">
    <dl class="kv" style="margin-bottom:18px"><dt>الاسم</dt><dd>${esc(S.me.name)}</dd><dt>اسم المستخدم</dt><dd class="num" style="text-align:right">${esc(S.me.username)}</dd><dt>الصلاحية</dt><dd>${esc(ROLE[S.me.role])} · <span class="muted">${esc(ROLE_HELP[S.me.role])}</span></dd></dl>
    <form id="pwf" novalidate style="display:flex;flex-direction:column;gap:12px">
      <h2 style="margin:0">تغيير كلمة السر</h2>
      <label class="field"><span>كلمة السر الحالية</span><input class="in ltr" name="current" type="password" autocomplete="current-password"></label>
      <label class="field"><span>كلمة السر الجديدة <small>10 حروف على الأقل</small></span><input class="in ltr" name="password" type="password" autocomplete="new-password"></label>
      <label class="field"><span>اكتبها تاني</span><input class="in ltr" name="again" type="password" autocomplete="new-password"></label>
      <p class="err" id="pwerr" role="alert"></p>
      <div><button class="btn primary" type="submit">غيّر كلمة السر</button></div>
    </form></div>`;
  $('#pwf', v).onsubmit = async e => {
    e.preventDefault();
    const f = e.target, err = $('#pwerr', v), cur = f.elements.current.value, pw = f.elements.password.value;
    if (!cur){ err.textContent = 'اكتب كلمة السر الحالية'; return; }
    if (pw.length < 10){ err.textContent = 'كلمة السر الجديدة لازم تبقى 10 حروف على الأقل'; return; }
    if (pw !== f.elements.again.value){ err.textContent = 'كلمتين السر مش زي بعض'; return; }
    try { await api('me/password', { method: 'POST', body: JSON.stringify({ current: cur, password: pw }) }); f.reset(); err.textContent = ''; toast('كلمة السر اتغيرت'); }
    catch (x) { err.textContent = x.error === 'wrong_current' ? 'كلمة السر الحالية غلط' : x.error === 'weak_password' ? 'كلمة السر الجديدة ضعيفة' : errText(x); }
  };
}

/* ---------- new-order badge ---------- */
async function pollNew(){
  if (!S.me || !can('orders')) return;
  try {
    const r = await api('orders?status=new&limit=1');
    const b = $('#newcount'); if (b){ b.textContent = r.total; b.hidden = !r.total; }
    if (S.seenNew != null && r.total > S.seenNew){ toast('وصل طلب جديد'); if (S.view === 'orders' && !$('#layer').innerHTML) render(); }
    S.seenNew = r.total;
  } catch (e) {}
}
let pollT;
async function refreshMe(){ S.me = await api('me'); buildNav(); render(); }
async function start(){
  S.me = await api('me');
  $('#login').hidden = true; $('#shell').hidden = false;
  buildNav(); render(); pollNew();
  clearInterval(pollT); pollT = setInterval(pollNew, 45000);
}
(async () => { try { await start(); } catch (e) { if (!e || e.status !== 401) showLogin(); } })();
