/* ==================================================================
   otherwise — design editor (محرر التصميم)
   The real shop in the middle, its settings beside it. Click anything in
   the shop to edit it. Nothing reaches visitors until "نشر".
   While it is open, S.catalog is the draft and saveCatalog() only updates
   the draft (see admin.js), so products and categories are edited here too.
   What each key does is defined in the shop page (OW.TH in public/index.html).
   ================================================================== */

/* ---------- controls ---------- */
const dzC = (k, l, d, o) => ({ t: 'c', k, l, d, ...o });                               // colour; d may be '@other.key'
const dzR = (k, l, a, b, d, o) => ({ t: 'r', k, l, a, b, d, u: 'px', ...o });          // slider; m = separate phone value; d null = automatic
const dzB = (k, l, d, o) => ({ t: 'b', k, l, d, ...o });
const dzT = (k, l, d, o) => ({ t: 't', k, l, d, ...o });
const dzS = (k, l, opts, d, o) => ({ t: 's', k, l, opts, d, ...o });
const dzF = (k, l, d, o) => ({ t: 'f', k, l, d, ...o });
const dzI = (k, l, d, o) => ({ t: 'i', k, l, d, ...o });
const PCT = { u: '%' };
const ALIGN = [['left', 'شمال'], ['center', 'نص'], ['right', 'يمين']], TALIGN = [['space-between', 'شمال'], ['center', 'نص'], ['flex-end', 'يمين']];
const SHADOW = [['none', 'من غير'], ['soft', 'خفيف'], ['strong', 'واضح']];
const SHAPES = [['soft', 'ناعمة'], ['sharp', 'حادة'], ['pill', 'بيضاوي'], ['circle', 'دايرة'], ['ribbon', 'شريط مايل'], ['bar', 'شريط كامل']];
const DZ_FONTS = [['inter', 'Inter'], ['bernoru', 'Bernoru'], ['spartan', 'League Spartan'], ['dm', 'DM Sans'], ['poppins', 'Poppins'], ['montserrat', 'Montserrat'], ['oswald', 'Oswald'], ['bebas', 'Bebas Neue'], ['anton', 'Anton'], ['playfair', 'Playfair Display'], ['caveat', 'Caveat']];
const DZ_COLOURS = ['#1B2951', '#F5F2AC', '#E2E2E3', '#FFFFFF', '#111111', '#F4C2D0', '#7B1E2A'];

const HKINDS = [['photo', 'زي الصورة'], ['wood', 'خشب بخطاف'], ['ring', 'حلقة'], ['rope', 'حبل'], ['clip', 'مشابك'], ['none', 'من غير']];
const CUTS = [['', 'مستطيل'], ['arch', 'قوس فوق'], ['bowl', 'قوس تحت'], ['pill', 'كبسولة'], ['oval', 'بيضاوي'], ['slant', 'مايل'], ['slant2', 'مايل عكسي'], ['hex', 'سداسي'], ['cut', 'زوايا مقصوصة']];
/* every section: title and groups of controls */
const DZ = {
  g: { t: 'الشكل العام', s: 'الألوان والخطوط والحواف للموقع كله', g: [
    ['الحواف', [{ t: 'corners' }, dzR('btn.r', 'حواف الأزرار', 0, 60, 60), dzR('field.r', 'حواف الخانات والمقاسات', 0, 40, 12), dzR('box.r', 'حواف ملخص الطلب', 0, 80, 24)]],
    ['الألوان', [dzC('g.brand', 'اللون الأساسي', '#1B2951'), dzC('g.accent', 'اللون التاني', '#F5F2AC'), dzC('g.surface', 'خلفية الكروت', '#E2E2E3'), dzC('g.page', 'خلفية الصفحة', '#FFFFFF'), dzC('g.text', 'لون الكلام', '@g.brand'), dzC('g.mute', 'لون الكلام الثانوي', '#4A5577')]],
    ['الخطوط', [dzF('g.hfont', 'خط العناوين', 'bernoru'), dzF('g.font', 'خط الكلام', 'inter'), dzS('g.hcase', 'حروف العناوين', [['lowercase', 'abc'], ['none', 'Abc'], ['uppercase', 'ABC']], 'lowercase'), dzR('g.hsize', 'حجم كل العناوين', 50, 200, 100, PCT)]],
    ['الأبعاد', [dzR('g.wrap', 'عرض محتوى الصفحة', 800, 1800, 1280, { step: 20 }), dzR('g.space', 'المسافة بين الأقسام', 0, 240, 96, { m: { d: 72 } })]]
  ] },
  btn: { t: 'الأزرار', s: 'شكل ولون وحجم الأزرار', g: [['شكل الزرار', [dzC('btn.bg', 'لون الزرار', '@g.brand'), dzC('btn.color', 'لون الكلام', '@g.accent'), dzR('btn.r', 'الحواف', 0, 60, 60), dzR('btn.h', 'الارتفاع', 32, 90, 54), dzR('btn.size', 'حجم الكلام', 10, 26, 15)]]] },
  ann: { t: 'شريط الإعلان', s: 'السطر اللي فوق الموقع', g: [['الشريط', [dzT('announcement', 'الكلام', '', { h: 'set', ph: 'فاضي = الشريط مخفي', max: 90 }), dzC('ann.bg', 'الخلفية', '@g.accent'), dzC('ann.color', 'لون الكلام', '@g.brand'), dzR('ann.size', 'حجم الكلام', 9, 28, 13)]]] },
  head: { t: 'الهيدر', s: 'اللوجو والقائمة', g: [
    ['الألوان والأبعاد', [dzC('head.bg', 'الخلفية', '@g.brand'), dzC('head.color', 'لون القائمة', '#FFFFFF'), dzR('head.h', 'الارتفاع', 50, 200, 104, { m: { d: 80 } }), dzR('head.logo', 'حجم اللوجو', 60, 360, 190, { m: { d: 140 } })]],
    ['القائمة', [dzR('head.size', 'حجم الكلام', 10, 28, 15), dzR('head.gap', 'المسافة بين الكلمات', 6, 80, 34), dzB('head.about', 'إظهار About في القائمة', true), dzB('head.sticky', 'الهيدر ثابت مع النزول', true)]]
  ] },
  shot: { t: 'بانر الصورة', s: 'الصورة الكبيرة أول الموقع', show: 1, g: [
    ['الصورة', [dzI('shot.img', 'صورة الكمبيوتر', 'assets/banner-scene.webp'), dzI('shot.imgm', 'صورة الموبايل', 'assets/banner.webp'), dzR('shot.dark', 'درجة الغمقان', 0, 90, 40, PCT), dzR('shot.h', 'ارتفاع البانر', 200, 1200, null, { start: 700, step: 10, m: { d: null, start: 560 } }), dzR('shot.fx', 'تحريك الصورة شمال ويمين', 0, 100, 50, { ...PCT, hint: ['شمال', 'يمين'], m: { d: 50 } }), dzR('shot.focus', 'تحريك الصورة فوق وتحت', 0, 100, 50, { ...PCT, hint: ['فوق', 'تحت'], m: { d: 50 }, note: 'بيبان لما الصورة تبقى أكبر من مساحة البانر.' })]],
    ['الكلام', [dzB('shot.tshow', 'إظهار الكلام', true), dzT('shot.text', 'الكلام', 'wear your difference'), dzF('shot.font', 'الخط', 'inter'), dzR('shot.size', 'الحجم', 8, 96, 14, { m: { d: 11 } }), dzC('shot.color', 'لون الكلام والزرار', '#FFFFFF'), dzR('shot.space', 'المسافة بين الحروف', 0, 80, 42, PCT), dzS('shot.case', 'الحروف', [['uppercase', 'ABC'], ['none', 'Abc'], ['lowercase', 'abc']], 'uppercase'), dzR('shot.y', 'مكان الكلام والزرار', 5, 95, 60, { ...PCT, hint: ['فوق', 'تحت'], m: { d: 64 } }), dzS('shot.align', 'المحاذاة', ALIGN, 'center')]],
    ['الزرار', [dzB('shot.bshow', 'إظهار الزرار', true), dzT('shot.btn', 'كلام الزرار', 'Shop now'), { t: 'link', k: 'shot.link', l: 'بيودّي على فين', d: '#/shop' }, dzS('shot.look', 'الشكل', [['line', 'إطار'], ['solid', 'مليان']], 'line'), dzC('shot.bcolor', 'لون كلام الزرار المليان', '@g.brand'), dzR('shot.bsize', 'الحجم', 9, 32, 14, { m: { d: 12 } }), dzR('shot.r', 'الحواف', 0, 60, 0)]]
  ] },
  hero: { t: 'بانر العلاقات', s: 'القطع المتعلقة على الشماعات', show: 1, g: [
    ['الشماعة', [dzS('hero.hkind', 'الشكل', HKINDS, 'photo'), dzR('hero.hsize', 'الحجم', 40, 200, 100, PCT), dzC('hero.hcolor', 'اللون', null, { ph: 'لونها الأصلي', note: 'من غير لون = لون الشماعة الأصلي.' })]],
    ['القضيب', [dzB('hero.rshow', 'إظهار القضيب', true), dzS('hero.rlook', 'الشكل', [['metal', 'معدن'], ['flat', 'سادة'], ['wood', 'خشب'], ['rope', 'حبل']], 'metal'), dzC('hero.rcolor', 'اللون', null, { ph: 'لونه الأصلي' }), dzR('hero.rh', 'السُمك', 1, 60, null, { start: 9 }), dzR('hero.rw', 'الطول', 10, 100, 100, PCT), dzR('hero.rr', 'الحواف', 0, 30, null, { start: 30 }), dzB('hero.rends', 'كورة في كل طرف', false)]],
    ['شكل القطع', [dzR('hero.size', 'حجم كل القطع', 50, 170, 100, { ...PCT, m: { d: 100 } }), dzR('hero.gap', 'المسافة بين القطع', -150, 200, 0), dzS('hero.face', 'واقفة إزاي', [['side', 'بالجنب وتلف'], ['front', 'بوشها']], 'side'), dzR('hero.pop', 'تكبير القطعة المختارة', 100, 140, 110, PCT), dzR('hero.psh', 'الظل', 0, 250, 100, PCT), dzB('hero.swing', 'القطع بتتهز', true)]],
    ['الخلفية', [dzB('hero.bgshow', 'إظهار الخلفية', true), dzC('hero.bg', 'اللون', '@g.brand'), dzI('hero.bgi', 'صورة خلفية', '', { none: 1 }), dzS('hero.bgs', 'الشكل', CUTS, '', { any: 1 }), dzR('hero.bgr', 'الحواف', 0, 300, 0, { note: 'مع الشكل المستطيل.' }), dzR('hero.bgw', 'العرض', 10, 100, 100, PCT), dzR('hero.bgh', 'الارتفاع', 10, 100, 100, PCT), dzR('hero.bgy', 'مكانها فوق وتحت', 0, 100, 50, { ...PCT, hint: ['فوق', 'تحت'], note: 'بيبان لما ارتفاعها يبقى أقل من 100%.' }), dzR('hero.space', 'المسافة فوق وتحت القطع', 0, 250, 100, PCT)]],
    ['الكلام', [dzC('hero.color', 'لون الكلام والأزرار', '@g.accent'), dzB('hero.kshow', 'السطر اللي فوق', true), dzT('hero.kick', 'كلام السطر', '', { ph: 'New collection + أسماء الفئات' }), dzB('hero.names', 'اسم القطعة وسعرها', true), dzB('hero.hint', 'سطر الإرشاد', true)]],
    ['الأزرار', [dzB('hero.btns', 'إظهار الأزرار', true), dzT('hero.btn1', 'الزرار الأول', 'View this piece'), dzT('hero.btn2', 'الزرار التاني', 'Shop the collection'), dzC('hero.btc', 'لون كلام الزرار المليان', '@hero.bg')]]
  ], more: [['rail', 'القطع المتعلقة: اختارها ورتبها وعدّل كل واحدة']] },
  cats: { t: 'كروت الفئات', s: 'قسم shop by piece', show: 1, g: [
    ['الكارت', [dzR('cats.cols', 'عدد الكروت في الصف', 1, 6, 3, { u: '', m: { b: 3, d: 1 } }), dzR('cats.r', 'الحواف', 0, 120, 24, { corner: 1 }), dzC('cats.bg', 'لون الكارت', '@g.surface'), dzR('cats.gap', 'المسافة بين الكروت', 0, 80, 24, { m: { d: 24 } }), dzR('cats.pad', 'المسافة جوه الكارت', 0, 80, 32, { m: { d: 24 } }), dzR('cats.border', 'سُمك الإطار', 0, 12, 0), dzC('cats.bcolor', 'لون الإطار', '@g.brand'), dzS('cats.shadow', 'الظل', SHADOW, 'none'), dzB('cats.hover', 'حركة عند المرور بالماوس', true)]],
    ['الصورة', [dzR('cats.h', 'ارتفاع مساحة الصورة', 80, 700, 300, { step: 5, m: { d: 300 } }), dzR('cats.photo', 'حجم الصورة', 40, 170, 100, PCT)]],
    ['اسم الفئة', [dzF('cats.font', 'الخط', '@g.hfont'), dzR('cats.size', 'الحجم', 10, 80, null, { start: 28, m: { d: null, start: 28 }, note: 'أقصى حجم هو اللي أطول اسم يدخل بيه في الكارت.' }), dzC('cats.color', 'اللون', '@g.text'), dzS('cats.npos', 'المكان', [['0', 'فوق الصورة'], ['1', 'تحت الصورة']], '0'), dzS('cats.align', 'المحاذاة', ALIGN, 'left')]],
    ['سطر "Shop"', [dzB('cats.goshow', 'إظهاره', true), dzT('cats.go', 'الكلام', 'Shop {name} →', { note: '{name} بتتبدل باسم الفئة' }), dzR('cats.gosize', 'الحجم', 9, 28, 15)]],
    ['عنوان القسم', [dzB('cats.tshow', 'إظهار العنوان', true), dzT('cats.title', 'العنوان', 'shop by piece'), dzR('cats.tsize', 'الحجم', 12, 110, 34, { m: { d: null, start: 25 } }), dzC('cats.tcolor', 'اللون', '@g.text'), dzS('cats.talign', 'المكان', TALIGN, 'space-between')]]
  ], more: [['categories', 'الفئات: ترتيبها وشكل كل واحدة']] },
  grid: { t: 'كروت المنتجات', s: 'قسم new in وصفحات الفئات', show: 1, g: [
    ['الكارت', [dzR('grid.cols', 'عدد الكروت في الصف', 1, 6, 4, { u: '', m: { b: 3, d: 1 } }), dzR('grid.r', 'الحواف', 0, 120, 20, { corner: 1 }), dzC('grid.bg', 'لون الكارت', '@g.surface'), dzB('grid.frame', 'الكلام جوه الكارت كمان', false), dzR('grid.gap', 'المسافة بين الكروت', 0, 80, 24, { m: { d: 24 } }), dzR('grid.border', 'سُمك الإطار', 0, 12, 0), dzC('grid.bcolor', 'لون الإطار', '@g.brand'), dzS('grid.shadow', 'الظل', SHADOW, 'none'), dzB('grid.hover', 'حركة عند المرور بالماوس', true)]],
    ['الصورة', [dzR('grid.h', 'ارتفاع مساحة الصورة', 100, 700, 340, { step: 5, m: { d: 280 } }), dzR('grid.photo', 'حجم الصورة', 40, 126, 100, PCT)]],
    ['اسم المنتج', [dzF('grid.font', 'الخط', '@g.font'), dzR('grid.size', 'الحجم', 10, 40, 15, { m: { d: 15 } }), dzS('grid.weight', 'السُمك', [['400', 'رفيع'], ['500', 'عادي'], ['600', 'تقيل'], ['700', 'أتقل']], '600'), dzC('grid.color', 'اللون', '@g.text'), dzS('grid.align', 'المحاذاة', ALIGN, 'left')]],
    ['السعر واللون', [dzB('grid.price', 'إظهار السعر', true), dzR('grid.psize', 'حجم السعر', 9, 32, 14), dzC('grid.pcolor', 'لون السعر', '@g.text'), dzT('grid.soon', 'الكلام لو مفيش سعر', 'Price coming soon'), dzB('grid.cnames', 'إظهار اسم لون القطعة', true)]],
    ['عنوان القسم', [dzB('grid.tshow', 'إظهار العنوان', true), dzT('grid.title', 'العنوان', 'new in'), dzR('grid.tsize', 'الحجم', 12, 110, 34, { m: { d: null, start: 25 } }), dzC('grid.tcolor', 'اللون', '@g.text'), dzS('grid.talign', 'المكان', TALIGN, 'space-between')]]
  ], more: [['products', 'المنتجات: ترتيبها وشكل كل كارت']] },
  bd: { t: 'الشارات', s: 'NEW و ‎-20%‎ وغيرهم', g: [
    ['كل الشارات', [dzB('bd.show', 'إظهار الشارات', true), dzS('bd.shape', 'الشكل', SHAPES, 'soft'), dzS('bd.pos', 'المكان على الكارت', [['tl', 'فوق شمال'], ['tr', 'فوق يمين'], ['bl', 'تحت شمال'], ['br', 'تحت يمين']], 'tl'), dzS('bd.look', 'طريقة العرض', [['fill', 'مليان'], ['line', 'إطار'], ['soft', 'خفيف']], 'fill'), dzR('bd.size', 'الحجم', 50, 300, 100, { ...PCT, step: 5 }), dzC('bd.bg', 'اللون', '@g.brand'), dzC('bd.color', 'لون الكلام', '@g.accent'), dzB('bd.hang', 'تظهر على القطع المتعلقة', true), dzT('bd.sold', 'كلام شارة Sold out', 'Sold out')]]
  ] },
  about: { t: 'قسم About', s: 'الجملة والنص تحت المنتجات', show: 1, g: [
    ['الكلام', [dzT('aboutTitle', 'العنوان', '', { h: 'content', ph: 'simple pieces you reach for every day.', max: 80 }), dzT('aboutText', 'النص', '', { h: 'content', ph: 'Heavy fleece, a relaxed cut and three colours…', area: 1, max: 1500 }), dzB('about.bshow', 'إظهار الزرار', true), dzT('about.btn', 'كلام الزرار', 'Help and delivery')]],
    ['الشكل', [dzC('about.bg', 'الخلفية', '@g.accent'), dzC('about.color', 'لون الكلام', '@g.brand'), dzR('about.tsize', 'حجم العنوان', 14, 120, 46, { m: { d: 30 } }), dzR('about.size', 'حجم النص', 11, 32, 18)]]
  ] },
  pp: { t: 'صفحة المنتج', s: 'لما العميل يفتح منتج', g: [
    ['مساحة الصورة', [dzC('pp.bg', 'الخلفية', '@g.surface'), dzR('pp.r', 'الحواف', 0, 120, 28, { corner: 1 }), dzR('pp.h', 'الارتفاع', 260, 1000, null, { start: 600, step: 10, m: { d: null, start: 460 } }), dzB('pp.hang', 'القطعة متعلقة على شماعة', true, { note: 'اقفله لو صورك فيها أشخاص. وتقدر تقفله لمنتج واحد بس من شكل المنتج.' })]],
    ['الاسم والسعر', [dzF('pp.font', 'خط الاسم', '@g.font'), dzR('pp.size', 'حجم الاسم', 14, 96, 40, { m: { d: 30 } }), dzC('pp.color', 'لون الاسم', '@g.text'), dzR('pp.psize', 'حجم السعر', 12, 48, 20)]],
    ['الأزرار', [dzT('pp.add', 'زرار السلة', 'Add to bag'), dzT('pp.now', 'زرار الطلب', 'Order now')]],
    ['منتجات تانية', [dzB('pp.more', 'إظهار القسم', true), dzT('pp.moret', 'العنوان', 'you may also like')]]
  ], more: [['btn', 'شكل الأزرار']] },
  perks: { t: 'شريط المميزات', s: 'الدفع عند الاستلام، التوصيل…', show: 1, g: [
    ['الشكل', [dzC('perks.bg', 'الخلفية', '@g.accent'), dzC('perks.color', 'لون الكلام', '@g.brand')]],
    ['الكلام', [['Cash on delivery', 'Pay when your order arrives'], ['Delivery across Egypt', 'To every governorate'], ['We call to confirm', 'Every order, before it ships'], ['Track your order', 'Any time, with your order number']].flatMap(([a, b], i) => [dzT(`perks.${i + 1}t`, `الميزة ${i + 1}`, a), dzT(`perks.${i + 1}s`, 'السطر اللي تحتها', b)])]
  ] },
  foot: { t: 'الفوتر', s: 'آخر الموقع', g: [['الفوتر', [dzC('foot.bg', 'الخلفية', '@g.brand'), dzC('foot.color', 'لون الكلام', '#E2E2E3'), dzC('foot.head', 'لون العناوين', '@g.accent'), dzR('foot.logo', 'حجم اللوجو', 80, 460, 220), dzT('tagline', 'جملة البراند', '', { h: 'content', ph: 'Simple pieces you reach for every day. Wear your difference.', max: 140 }), dzT('foot.copy', 'سطر الحقوق', 'otherwise. All rights reserved.')]]] }
};
const DZ_HOME = ['shot', 'hero', 'cats', 'grid', 'about'];
/* size and place: the same for every one of these sections */
DZ_HOME.forEach(id => DZ[id].g.push(['حجم السكشن ومكانه', [
  dzR(id + '.sz', 'حجم السكشن كله', 40, 160, 100, { ...PCT, m: { d: 100 } }), dzR(id + '.sw', 'العرض', 20, 100, 100, { ...PCT, m: { d: 100 } }), dzS(id + '.sx', 'لو أضيق من الصفحة', ALIGN, 'center'),
  ...(id === 'shot' ? [] : [dzR(id + '.sh', 'أقل ارتفاع', 0, 1600, 0, { step: 10, m: { d: 0 } })]), dzR(id + '.st', 'مسافة قبله', 0, 400, 0, { m: { d: 0 } }), dzR(id + '.sb', 'مسافة بعده', 0, 400, 0, { m: { d: 0 } }),
  ...(id === 'hero' ? [] : [...(id === 'cats' || id === 'grid' ? [dzC(id + '.bgc', 'لون الخلفية', '@g.page')] : []), dzS(id + '.ss', 'شكل السكشن', CUTS, '', { any: 1 }), dzR(id + '.sr', 'حواف السكشن', 0, 300, 0)])
]]));

/* ---------- sections on pages ----------
   theme['home.order'] = "shot,hero,hero2,…". A copied section is called hero2, hero3… and keeps its
   choices under that name. Same rules as orderOf() in the shop page. */
const DZ_PAGES = { home: 'الصفحة الرئيسية', shop: 'صفحات الفئات', pp: 'صفحات المنتجات', bag: 'السلة والطلب', track: 'متابعة الطلب', help: 'المساعدة' };
const dzBase = id => id.replace(/\d+$/, '');
const dzIsSec = id => DZ_HOME.includes(dzBase(id));
const dzName = id => (DZ[dzBase(id)] || {}).t + (id === dzBase(id) ? '' : ' ' + id.slice(dzBase(id).length));
const dzPage = () => { const [r, a] = dz.hash.replace(/^#\/?/, '').split('/'); return r === 'product' ? 'pp' : r === 'checkout' || r === 'done' ? 'bag' : r === 'track' ? 'track' : ['help', 'privacy', 'terms'].includes(r) ? 'help' : r === 'shop' && a ? 'shop' : 'home'; };
const dzFixed = page => page === 'home' ? '' : page === 'shop' ? 'grid' : 'main';
function dzOrder(page){
  const v = (S.catalog.theme || {})[page + '.order'], own = dzFixed(page);
  if (!v){
    if (page === 'home') return [...DZ_HOME];
    if (page !== 'shop') return ['main'];
    const l = dzOrder('home').filter(x => x === 'grid' || !['shot', 'grid'].includes(dzBase(x))); return l.includes('grid') ? l : ['grid', ...l];
  }
  const l = v.split(',').filter(x => x && x !== 'none'); return own && !l.includes(own) ? [own, ...l] : l;
}
function dzPutOrder(page, l){ const th = S.catalog.theme = S.catalog.theme || {}, k = page + '.order'; if (page !== 'shop' && l.join() === (page === 'home' ? DZ_HOME.join() : 'main')) delete th[k]; else th[k] = l.join() || 'none'; }
const dzUsed = () => new Set(Object.keys(DZ_PAGES).filter(p => p === 'home' || (S.catalog.theme || {})[p + '.order']).flatMap(dzOrder));
function dzFree(base, want){ const u = dzUsed(); if (want && !u.has(want)) return want; if (!u.has(base)) return base; for (let n = 2; n < 100; n++) if (!u.has(base + n)) return base + n; return null; }

/* the pieces on a rail. The first rail goes with each product's own "hang in the banner" switch */
function dzRail(sec){
  const ps = S.catalog.products, raw = ((S.catalog.rails || {})[sec] || []).filter(o => ps.some(p => p.id === o.id)), on = id => ps.find(p => p.id === id).inBanner !== false;
  return sec !== 'hero' ? raw : raw.filter(o => on(o.id)).concat(ps.filter(p => p.inBanner !== false && !raw.some(o => o.id === p.id)).map(p => ({ id: p.id })));
}
function dzPutRail(sec, l){ (S.catalog.rails = S.catalog.rails || {})[sec] = l; if (sec === 'hero') S.catalog.products.forEach(p => { const on = l.some(o => o.id === p.id); if (on !== (p.inBanner !== false)) p.inBanner = on; }); }
/* one piece on one rail */
const railCtl = (sec, id) => {
  const h = `r:${sec}:${id}`, p = S.catalog.products.find(x => x.id === id), o = dzRail(sec).find(x => x.id === id) || {}, c = p.colours.find(x => x.name === o.col) || p.colours[0];
  return [...(p.colours.length > 1 ? [dzS('col', 'اللون المعروض', p.colours.map(x => [x.name, esc(x.name)]), p.colours[0].name, { h })] : []),
    dzR('s', 'حجم القطعة', 40, 200, 100, { ...PCT, h }), dzR('g', 'مسافة زيادة حواليها', -150, 300, 0, { h }),
    dzS('h', 'شكل شماعتها', [['', 'زي الباقي'], ...HKINDS], '', { h, any: 1 }), dzR('hs', 'حجم شماعتها', 40, 200, 100, { ...PCT, h }), dzB('tag', 'إظهار الشارة عليها', true, { h }),
    dzI('img', 'صورة الوش هنا بس', c.img || '', { h, cut: 1 }), dzI('img2', 'صورة الجنب هنا بس', o.img || c.img2 || c.img || '', { h, cut: 1 })];
};

/* ---------- copy, cut, paste ---------- */
const dzClip = { get(){ try { return JSON.parse(localStorage.getItem('ow-clip')) || this.v; } catch (e) { return this.v; } }, set(v){ this.v = v; try { localStorage.setItem('ow-clip', JSON.stringify(v)); } catch (e) {} }, v: null };
const dzOwn = id => Object.fromEntries(Object.entries(S.catalog.theme || {}).filter(([k]) => k.startsWith(id + '.') && !k.endsWith('.order')).map(([k, v]) => [k.slice(id.length + 1), v]));
function dzTake(id){
  const base = dzBase(id), t = dzOwn(id), x = S.catalog.settings.content || {};
  if (id === 'about'){ if (x.aboutTitle && !t.title) t.title = x.aboutTitle; if (x.aboutText && !t.text) t.text = x.aboutText; }
  return { id, base, t, rail: base === 'hero' ? clone(dzRail(id)) : null };
}
/* puts a taken section on a page, after another one (or last), and returns its name */
function dzPlace(clip, page, after){
  const c = S.catalog, th = c.theme = c.theme || {}, l = dzOrder(page);
  if (l.length >= 20){ toast('الصفحة فيها 20 قسم، وده أقصى عدد.', true); return null; }
  /* on other pages "grid" stands for the page's own products */
  const want = clip.id === 'grid' && page !== 'home' ? null : clip.id;
  let id = dzFree(clip.base, want); if (id === 'grid' && page !== 'home'){ for (let n = 2; n < 100 && id === 'grid'; n++) if (!dzUsed().has('grid' + n)) id = 'grid' + n; }
  if (!id) return null;
  Object.keys(th).forEach(k => { if (k.startsWith(id + '.') && !k.endsWith('.order')) delete th[k]; });
  const t = { ...clip.t }; delete t.show;
  if (id === 'about'){ const x = c.settings.content = c.settings.content || {}; for (const [a, b] of [['title', 'aboutTitle'], ['text', 'aboutText']]){ if (t[a]) x[b] = t[a]; else delete x[b]; delete t[a]; } }
  Object.entries(t).forEach(([k, v]) => { th[id + '.' + k] = v; });
  if (clip.rail) dzPutRail(id, clone(clip.rail).filter(o => c.products.some(p => p.id === o.id)));
  const i = after == null ? -1 : l.indexOf(after); i < 0 ? l.push(id) : l.splice(i + 1, 0, id);
  dzPutOrder(page, l); return id;
}
function dzDrop(id, page){
  dzPutOrder(page, dzOrder(page).filter(x => x !== id));
  /* the first section of each kind also styles the cards on other pages, so its look stays */
  if (!dzUsed().has(id) && id !== dzBase(id)){ const th = S.catalog.theme; Object.keys(th).forEach(k => { if (k.startsWith(id + '.')) delete th[k]; }); if (S.catalog.rails) delete S.catalog.rails[id]; }
}
function dzAct(act, id, to){
  const page = dzPage(), l = dzOrder(page), i = l.indexOf(id), done = (sel, msg) => { dz.touch(); dz.refresh(); if (sel) dzGo({ t: 'sec', id: sel }); else dzGo({ t: 'root' }); if (msg) toast(msg); };
  if (act === 'paste'){
    const clip = dzClip.get(); if (!clip || !DZ_HOME.includes(clip.base)) return toast('انسخ أو قص سكشن الأول', true);
    const n = dzPlace(clip, page, i < 0 ? null : id); return n && done(n, `${dzName(n)} اتلصق`);
  }
  if (act === 'add'){ const b = id === 'grid' && page !== 'home' ? 'grid' : id, n = dzPlace({ id: null, base: b, t: {}, rail: b === 'hero' ? clone(dzRail('hero')) : null }, page, null); return n && done(n, 'القسم اتضاف في آخر الصفحة'); }
  if (!id || !dzIsSec(id) || i < 0) return toast('القسم ده مش في الصفحة المفتوحة', true);
  if (act === 'copy'){ dzClip.set(dzTake(id)); dzPanel(); return toast(`${dzName(id)} اتنسخ. افتح أي صفحة والصقه.`); }
  if (act === 'up' || act === 'down' || act === 'move'){
    l.splice(i, 1);
    const j = act === 'move' ? (to ? l.indexOf(to) : l.length) : i + (act === 'up' ? -1 : 1); if (j < 0 || j > l.length){ if (act === 'move') return dz.refresh(); return; }
    if (j === i) return; l.splice(j, 0, id); dzPutOrder(page, l); return done(id);
  }
  if (act === 'dup'){ const n = dzPlace({ ...dzTake(id), id: null }, page, id); return n && done(n, 'اتعملت نسخة تحته'); }
  if (id === dzFixed(page)) return toast('ده المحتوى الأساسي للصفحة، بيتنقل بس مش بيتشال.', true);
  if (act === 'cut'){ dzClip.set(dzTake(id)); dzDrop(id, page); return done(null, `${dzName(id)} اتقص. الصقه في أي مكان.`); }
  if (act === 'del'){ dzDrop(id, page); return done(null, 'القسم اتشال. Ctrl+Z يرجّعه.'); }
  if (act === 'send'){ const clip = dzTake(id); dzDrop(id, page); dz.hash = { home: '#/', shop: '#/shop/' + ((S.catalog.categories.find(k => !k.hidden) || {}).id || ''), pp: '#/product/' + ((S.catalog.products.find(p => !p.hidden) || {}).id || ''), bag: '#/checkout', track: '#/track', help: '#/help' }[to]; const n = dzPlace(clip, to, null); dz.goto(dz.hash); return n && done(n, `اتنقل لـ ${DZ_PAGES[to]}`); }
}
/* the look of one card; same keys for products and categories */
const lookCtl = (sec, h) => [dzR('r', 'الحواف', 0, 120, null, { h, corner: 1, start: () => dzDef(dzFind(sec + '.r')) }), dzC('bg', 'لون الكارت', '@' + sec + '.bg', { h }), dzR('photo', 'حجم الصورة', 40, 170, 100, { ...PCT, h }), dzF('font', 'خط الاسم', '@' + sec + '.font', { h }), dzR('size', 'حجم الاسم', 50, 200, 100, { ...PCT, h }), dzC('color', 'لون الاسم', '@' + sec + '.color', { h })];

let dz = null; // the open editor

/* ---------- values ---------- */
/* a copied section has the controls of the first one, under its own name */
const DZC = {};
function dzSec(id){
  if (DZ[id]) return DZ[id];
  const b = dzBase(id), d = DZ[b]; if (!d || !dzIsSec(id)) return null;
  const re = v => typeof v === 'string' && v.startsWith('@' + b + '.') ? '@' + id + v.slice(b.length + 1) : v;
  return DZC[id] = DZC[id] || { ...d, t: dzName(id), g: d.g.map(([t, l]) => [t, l.map(c => c.h === 'content' ? { ...c, h: undefined, k: id + (c.k === 'aboutTitle' ? '.title' : '.text') } : c.k ? { ...c, k: id + c.k.slice(b.length), d: re(c.d) } : c)]) };
}
const dzFind = k => { const m = /^([a-z]+\d+)\./.exec(k), d = m && dzSec(m[1]); if (d) for (const [, l] of d.g){ const c = l.find(x => x.k === k); if (c) return c; } for (const s of Object.values(DZ)) for (const [, l] of s.g) { const c = l.find(x => x.k === k); if (c) return c; } return null; };
/* the object a control writes to: theme, settings, texts, one card's style or a label */
function dzHolder(h, make){
  const c = S.catalog; let o;
  if (!h || h === 'theme') return c.theme = c.theme || {};
  if (h === 'set') return c.settings;
  if (h === 'content') return c.settings.content;
  const [kind, id, pid] = h.split(':');
  if (kind === 'r'){ const l = dzRail(id), x = l.find(y => y.id === pid); if (make && x) dzPutRail(id, l); return x || {}; }
  o = kind === 'p' ? c.products.find(x => x.id === id) : kind === 'c' ? (nodeOf(c, id) || {}).k : c.labels.find(x => x.id === id);
  if (!o) return {};
  if (kind === 'l') return o;
  return make ? (o.style = o.style || {}) : (o.style || {});
}
const dzPhone = c => !!(c.m && dz.device === 'mobile');
const dzKey = c => c.k + (dzPhone(c) ? '@m' : '');
const dzGet = c => dzHolder(c.h)[dzKey(c)];
/* what the shop shows when nothing is chosen */
function dzDef(c){
  let d = dzPhone(c) ? c.m.d : c.d;
  if (typeof d === 'string' && d[0] === '@'){ const o = dzFind(d.slice(1)); return o ? dzVal(o) : null; }
  return d;
}
const dzVal = c => { const v = dzGet(c); return v == null ? dzDef(c) : v; };
function dzSet(c, v){
  const o = dzHolder(c.h, true), k = dzKey(c), d = dzDef(c);
  if (v == null || v === '' || (d != null && String(v).toLowerCase() === String(d).toLowerCase())) delete o[k]; else o[k] = v;
}

/* ---------- opening and leaving ---------- */
async function vDesign(v){
  const c = await loadCatalog(true); c.theme = c.theme || {};
  if (!$('#dzfonts')) document.head.insertAdjacentHTML('beforeend', '<link id="dzfonts" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=League+Spartan:wght@600&family=DM+Sans:wght@600&family=Poppins:wght@600&family=Montserrat:wght@600&family=Oswald:wght@600&family=Bebas+Neue&family=Anton&family=Playfair+Display:wght@600&family=Caveat:wght@700&display=swap">');
  v.innerHTML = `<div class="dz" id="dz">
    <div class="dzbar">
      <button class="btn small ghost" type="button" id="dzout">→ اللوحة</button>
      <label class="sr" for="dzpage">الصفحة المعروضة</label><select class="in" id="dzpage"></select>
      <div class="seg" role="group" aria-label="المعاينة على"><button type="button" data-dev="desktop" aria-pressed="true">كمبيوتر</button><button type="button" data-dev="mobile" aria-pressed="false">موبايل</button></div>
      <button class="switch dzmode" type="button" role="switch" id="dzedit" aria-checked="true"><span>دوس وعدّل</span><span class="sw"></span></button>
      <span class="sp"></span>
      <button class="icon-btn" type="button" id="dzundo" aria-label="تراجع" title="تراجع (Ctrl+Z)" disabled><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg></button>
      <button class="icon-btn" type="button" id="dzredo" aria-label="إعادة" title="إعادة (Ctrl+Shift+Z)" disabled><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg></button>
      <span class="savestate" id="dzst" role="status"></span>
      <button class="btn primary" type="button" id="dzpub" disabled>نشر</button>
    </div>
    <aside class="dzpanel" id="dzp" aria-label="الإعدادات"></aside>
    <div class="dzstage" id="dzs"><div class="dzfit"><iframe id="dzf" title="معاينة الموقع" src="/?preview"></iframe></div></div>
  </div>`;
  const plain = () => JSON.stringify({ ...S.catalog, updatedAt: 0 });
  dz = S.design = { base: c.updatedAt, saved: '', hist: [], pos: 0, tag: '', at: 0, device: innerWidth < 700 ? 'mobile' : 'desktop', scr: { t: 'root' }, hash: '#/', edit: true, ready: false, open: {} };
  dz.saved = plain(); dz.hist = [JSON.stringify(c)];
  const f = $('#dzf'), P = $('#dzp'), dirty = () => plain() !== dz.saved;
  dz.dirty = dirty;

  /* ---------- to the preview ---------- */
  let raf = 0;
  const post = m => { if (dz && dz.ready) f.contentWindow.postMessage(m, location.origin); };
  const send = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; post({ type: 'ow-catalog', catalog: { ...S.catalog, stock: S.stock } }); }); };
  /* show in the preview the thing being edited */
  const HOMEISH = h => /^#\/(shop.*|about)?$/.test(h);
  function show(sel, scroll = true){
    let hash = null; const k = sel && sel.kind;
    if (k === 'sec' && sel.id === 'pp'){ if (!dz.hash.startsWith('#/product/')) hash = '#/product/' + ((S.catalog.products.find(p => !p.hidden) || {}).id || ''); }
    else if (k === 'rail' || (k === 'sec' && dzIsSec(sel.id))){ if (!dzOrder(dzPage()).includes(k === 'rail' ? sel.sec : sel.id)) hash = '#/'; }
    else if (k === 'product'){ if (!HOMEISH(dz.hash) && dz.hash !== '#/product/' + sel.id) hash = '#/'; }
    else if (k === 'category' || k === 'label'){ if (!HOMEISH(dz.hash)) hash = '#/'; }
    post({ type: 'ow-goto', sel, hash, scroll });
  }
  function fit(){
    const s = $('#dzs'); if (!s) return;
    const W = s.clientWidth - 24, H = s.clientHeight - 24, w = dz.device === 'mobile' ? 390 : Math.max(1280, W), h0 = dz.device === 'mobile' ? 800 : 0;
    const k = Math.min(1, W / w, h0 ? H / h0 : 1), box = $('.dzfit', s);
    Object.assign(f.style, { width: w + 'px', height: (h0 || H / k) + 'px', transform: `scale(${k})` });
    Object.assign(box.style, { width: w * k + 'px', height: (h0 ? h0 * k : H) + 'px' });
    $('#dz').dataset.dev = dz.device;
  }

  /* ---------- draft, undo, publish ---------- */
  let draftT = 0;
  const store = fn => { try { fn(); } catch (e) {} };
  function bar(){
    const d = dirty();
    $('#dzundo').disabled = dz.pos <= 0; $('#dzredo').disabled = dz.pos >= dz.hist.length - 1; $('#dzpub').disabled = !d;
    $('#dzst').textContent = d ? 'فيه تعديلات متنشرتش' : 'كله منشور';
    clearTimeout(draftT); draftT = setTimeout(() => store(() => d ? localStorage.setItem('ow-draft', JSON.stringify({ base: dz.base, at: Date.now(), c: S.catalog })) : localStorage.removeItem('ow-draft')), 500);
  }
  /* call after every change; the same control moved again within a second is one undo step */
  dz.touch = tag => {
    const s = JSON.stringify(S.catalog), now = Date.now();
    if (s === dz.hist[dz.pos]) return;
    if (tag && tag === dz.tag && now - dz.at < 1000 && dz.pos > 0) dz.hist[dz.pos] = s;
    else { dz.hist = dz.hist.slice(Math.max(0, dz.pos - 80), dz.pos + 1); dz.hist.push(s); dz.pos = dz.hist.length - 1; }
    dz.tag = tag || ''; dz.at = now; dz.hist.length = dz.pos + 1;
    send(); bar();
  };
  function step(n){
    const to = dz.pos + n; if (to < 0 || to >= dz.hist.length) return;
    dz.pos = to; dz.tag = ''; S.catalog = JSON.parse(dz.hist[to]); S.catalog.updatedAt = dz.base; normalizeCatalog(S.catalog);
    send(); bar(); dzPanel();
  }
  async function publish(){
    const b = $('#dzpub'); b.disabled = true; $('#dzst').textContent = 'بينشر…';
    const c = S.catalog;
    [...c.products, ...catNodes(c).map(n => n.k)].forEach(x => { if (x.style && !Object.keys(x.style).length) delete x.style; });
    try {
      const r = await api('catalog', { method: 'PUT', body: JSON.stringify({ catalog: c, base: dz.base, design: true }) });
      dz.base = c.updatedAt = r.updatedAt; dz.saved = plain(); store(() => localStorage.removeItem('ow-draft')); toast('اتنشر على الموقع');
    } catch (e) {
      if (e.error === 'changed_elsewhere'){
        if (confirm('حد عدّل من مكان تاني في اللوحة بعد ما فتحت المحرر. تنشر نسختك إنت مكان تعديله؟')){ const r = await api('catalog').catch(() => null); if (r){ dz.base = r.catalog.updatedAt; return publish(); } }
      } else if (e.status !== 401) toast(e.error === 'bad_catalog' ? 'فيه بيانات ناقصة في منتج أو فئة. مااتنشرش.' : 'النشر فشل. ' + errText(e), true);
    }
    if (dz) bar();
  }
  /* true when it is fine to leave */
  dz.leave = () => !dirty() || confirm('فيه تعديلات متنشرتش. تخرج؟ هتلاقيها محفوظة على الجهاز ده لما ترجع.');
  dz.close = () => { removeEventListener('message', onMsg); removeEventListener('beforeunload', onUnload); document.removeEventListener('keydown', onKey); ro.disconnect(); dz = S.design = null; S.catalog = null; };
  dz.refresh = () => { send(); bar(); dzPanel(); pages(); };
  dz.show = show; dz.send = send; dz.goto = hash => post({ type: 'ow-goto', hash });

  /* ---------- from the preview ---------- */
  function onMsg(e){
    if (!dz || e.source !== f.contentWindow || e.origin !== location.origin) return;
    const d = e.data || {};
    if (d.type === 'ow-ready'){ dz.ready = true; f.contentWindow.addEventListener('keydown', onKey); send(); post({ type: 'ow-mode', edit: dz.edit }); if (dz.hash !== '#/') post({ type: 'ow-goto', hash: dz.hash }); }
    if (d.type === 'ow-hash'){ const was = dzPage(); dz.hash = d.hash || '#/'; pages(); if (dzPage() !== was && dz.scr.t === 'root') dzPanel(); }
    if (d.type === 'ow-act') dzAct(d.act, d.id);
    if (d.type === 'ow-move') dzAct('move', d.id, d.before);
    if (d.type === 'ow-size' && dzIsSec(d.id)){ const c = dzFind(d.id + '.' + d.k) || (d.k === 'sh' && dzFind(d.id + '.h')); if (c && isFinite(d.n)){ const m = dzPhone(c) ? c.m : {}; dzSet(c, Math.max(m.a ?? c.a, Math.min(m.b ?? c.b, Math.round(d.n)))); dz.touch('size|' + c.k); const row = $(`#dzp .dc[data-k="${c.k}"]`); if (row){ const v = dzVal(c); $('[data-in]', row).value = v; $('[data-num]', row).value = v; } } }
    if (d.type === 'ow-pick') dzGo(d.kind === 'product' ? { t: 'product', id: d.id } : d.kind === 'category' ? { t: 'category', id: d.id } : d.kind === 'label' && d.id ? { t: 'label', id: d.id } : d.kind === 'rail' ? { t: 'ritem', id: d.sec + ':' + d.id } : { t: 'sec', id: d.kind === 'label' ? 'bd' : d.id }, true);
  }
  const onUnload = e => { if (dz && dirty()) e.preventDefault(); };
  const onKey = e => {
    /* copy, cut, paste and duplicate the chosen section */
    const ed = { KeyC: 'copy', KeyX: 'cut', KeyV: 'paste', KeyD: 'dup' }[e.code];
    if (dz && ed && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && !$('#layer').innerHTML && !typing(e.target) && !String(getSelection())){
      const id = dz.scr.t === 'sec' && dzIsSec(dz.scr.id) ? dz.scr.id : null;
      if (id || (ed === 'paste' && dzClip.get())){ e.preventDefault(); if (!e.repeat) dzAct(ed, id); }
      return;
    }
    const n = undoKey(e);
    if (!dz || !n || $('#layer').innerHTML || typing(e.target)) return;
    e.preventDefault();
    if (n < 0 && dz.pos <= 0) return toast('مفيش تعديل هنا نتراجع عنه. علشان ترجع لحاجة اتنشرت قبل كده افتح "السجل".');
    step(n);
  };
  addEventListener('message', onMsg); addEventListener('beforeunload', onUnload); document.addEventListener('keydown', onKey);
  const ro = new ResizeObserver(fit); ro.observe($('#dzs'));

  /* ---------- top bar ---------- */
  function pages(){
    const c = S.catalog, o = [['#/', 'الصفحة الرئيسية'], ...catNodes(c).filter(n => !n.k.hidden).map(n => ['#/shop/' + n.k.id, 'فئة: ' + n.k.name]), ...c.products.filter(p => !p.hidden).map(p => ['#/product/' + p.id, 'منتج: ' + p.name]), ['#/checkout', 'السلة والطلب'], ['#/track', 'متابعة الطلب'], ['#/help', 'المساعدة']];
    const cur = o.some(x => x[0] === dz.hash) ? dz.hash : '#/';
    $('#dzpage').innerHTML = o.map(([h, l]) => `<option value="${esc(h)}"${h === cur ? ' selected' : ''}>${esc(l)}</option>`).join('');
  }
  $('#dzpage').onchange = e => post({ type: 'ow-goto', hash: e.target.value });
  $('.dzbar .seg').onclick = e => { const b = e.target.closest('[data-dev]'); if (!b) return; dz.device = b.dataset.dev; devs(); fit(); dzPanel(); };
  const devs = () => $$('[data-dev]', $('.dzbar')).forEach(x => x.setAttribute('aria-pressed', x.dataset.dev === dz.device));
  $('#dzedit').onclick = e => { dz.edit = !dz.edit; e.currentTarget.setAttribute('aria-checked', dz.edit); post({ type: 'ow-mode', edit: dz.edit }); };
  $('#dzundo').onclick = () => step(-1); $('#dzredo').onclick = () => step(1); $('#dzpub').onclick = publish;
  $('#dzout').onclick = () => { location.hash = '#/products'; };
  devs(); fit(); pages(); bar();

  /* unpublished work left on this device */
  store(() => {
    const d = JSON.parse(localStorage.getItem('ow-draft') || 'null');
    if (d && d.base === dz.base && d.c && JSON.stringify({ ...d.c, updatedAt: 0 }) !== dz.saved) dz.draft = d;
  });
  dzPanel(); dzEvents(P);
}

/* ---------- the panel ---------- */
function dzGo(scr, fromPreview){
  dz.scr = scr; dzPanel(); $('#dzp').scrollTop = 0;
  const sel = scr.t === 'ritem' ? { kind: 'rail', sec: scr.id.split(':')[0], id: scr.id.split(':')[1] } : scr.t === 'sec' || scr.t === 'rail' ? { kind: 'sec', id: scr.id } : ['product', 'category', 'label'].includes(scr.t) ? { kind: scr.t, id: scr.id } : scr.t === 'products' ? { kind: 'sec', id: 'grid' } : scr.t === 'categories' ? { kind: 'sec', id: 'cats' } : null;
  if (!fromPreview) dz.show(sel);
}
const dzRow = (go, t, s, extra = '', cls = '') => `<div class="dzrow ${cls}"><button type="button" class="dzgo" data-go="${go}"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</button>${extra}</div>`;
const dzEye = (k, on, name) => `<button class="switch" type="button" role="switch" data-eye="${k}" aria-checked="${on}" aria-label="إظهار ${esc(name)}"><span class="sw"></span></button>`;
const dzArrows = (i, n, name) => `<span class="ord"><button class="icon-btn" type="button" data-mv="-1" aria-label="حرّك ${esc(name)} لفوق"${i ? '' : ' disabled'}>${ICON.up}</button><button class="icon-btn" type="button" data-mv="1" aria-label="حرّك ${esc(name)} لتحت"${i === n - 1 ? ' disabled' : ''}>${ICON.down}</button></span>`;
const DRAG = '<span class="drag" title="اسحب علشان ترتب" aria-hidden="true">⠿</span>';

function dzPanel(){
  const p = $('#dzp'); if (!p || !dz) return;
  const c = S.catalog, s = dz.scr, back = (to, l) => `<div class="dzh"><button class="btn small ghost" type="button" data-go="${to}">→ ${l}</button></div>`;
  const th = c.theme = c.theme || {};
  if (s.t === 'root'){
    const page = dzPage(), order = dzOrder(page), clip = dzClip.get(), own = dzFixed(page);
    p.innerHTML = `${dz.draft ? `<div class="dznote"><b>عندك تعديلات متنشرتش</b><span>من ${dt(new Date(dz.draft.at).toISOString())}</span><span class="dzbtns"><button class="btn small primary" type="button" data-act="draft">كمّل عليها</button><button class="btn small ghost" type="button" data-act="nodraft">امسحها</button></span></div>` : ''}
      <p class="dztip">دوس على أي حاجة في الموقع قدامك علشان تعدّلها، أو اختار من هنا.</p>
      ${dzRow('sec:g', DZ.g.t, DZ.g.s, '', 'big')}
      <h3 class="dzt">أقسام ${DZ_PAGES[page]} <small>اسحب علشان ترتب. لصفحة تانية غيّرها من فوق</small></h3>
      ${dzRow('sec:ann', DZ.ann.t, c.settings.announcement ? esc(c.settings.announcement) : 'مخفي')}
      ${dzRow('sec:head', DZ.head.t, DZ.head.s)}
      <div class="dzlist" data-sort="page">${order.map((id, i) => id === own ? `<div class="dzrow" data-id="${id}">${DRAG}${id === 'main' ? '<span class="dzgo"><b>محتوى الصفحة</b><small>ثابت، والأقسام بتتحط فوقه أو تحته</small></span>' : '<button type="button" class="dzgo" data-go="sec:grid"><b>منتجات الفئة</b><small>محتوى الصفحة الأساسي</small></button>'}${dzArrows(i, order.length, 'محتوى الصفحة')}</div>` : `<div class="dzrow${th[id + '.show'] === false ? ' off' : ''}" data-id="${id}">${DRAG}<button type="button" class="dzgo" data-go="sec:${id}"><b>${dzName(id)}</b><small>${DZ[dzBase(id)].s}</small></button>${dzArrows(i, order.length, dzName(id))}${dzEye(id, th[id + '.show'] !== false, dzName(id))}</div>`).join('') || '<p class="dztip">الصفحة فاضية. ضيف قسم من تحت.</p>'}</div>
      <div class="dzadds">${clip ? `<button class="btn small primary" type="button" data-sec="paste">الصق ${dzName(clip.base)} هنا</button>` : ''}<label class="sr" for="dznew">ضيف قسم</label><select class="in" id="dznew"><option value="">+ ضيف قسم للصفحة</option>${DZ_HOME.map(x => `<option value="${x}">${DZ[x].t}</option>`).join('')}</select></div>
      ${dzRow('sec:perks', DZ.perks.t, DZ.perks.s, dzEye('perks', th['perks.show'] !== false, DZ.perks.t), th['perks.show'] === false ? 'off' : '')}
      ${dzRow('sec:foot', DZ.foot.t, DZ.foot.s)}
      <h3 class="dzt">المنتجات والتفاصيل</h3>
      ${dzRow('rail', 'القطع المتعلقة على العلاقات', 'اختارها ورتبها وعدّل كل واحدة لوحدها')}${dzRow('products', 'المنتجات', 'مكان كل منتج وشكل الكارت بتاعه')}${dzRow('categories', 'الفئات', 'مكان كل فئة وشكل الكارت بتاعها')}
      ${dzRow('sec:bd', DZ.bd.t, DZ.bd.s)}${dzRow('sec:pp', DZ.pp.t, DZ.pp.s)}${dzRow('sec:btn', DZ.btn.t, DZ.btn.s)}
      <h3 class="dzt">أمان</h3>
      ${dzRow('history', 'النسخ السابقة', 'ارجع لأي شكل نشرته قبل كده')}
      <button class="btn small ghost" type="button" data-act="reset" style="margin-top:8px">رجّع التصميم الأصلي</button>`;
    return;
  }
  if (s.t === 'sec'){
    const d = dzSec(s.id), here = dzIsSec(s.id) && dzOrder(dzPage()).includes(s.id); if (!d){ dz.scr = { t: 'root' }; return dzPanel(); }
    p.innerHTML = `${back('root', 'كل الأقسام')}<h2 class="dzn">${d.t}</h2>
      ${here ? `<div class="dzacts" role="group" aria-label="القسم كله">${[['copy', 'نسخ', 'Ctrl+C'], ['cut', 'قص', 'Ctrl+X'], ['paste', 'لصق تحته', 'Ctrl+V'], ['dup', 'كرّره', 'Ctrl+D'], ['up', 'لفوق', ''], ['down', 'لتحت', ''], ['del', 'شيله', '']].map(([k, l, key]) => `<button class="btn small ${k === 'del' ? 'danger' : 'ghost'}" type="button" data-sec="${k}"${key ? ` title="${key}"` : ''}>${l}</button>`).join('')}
        ${s.id === dzFixed(dzPage()) ? '' : `<label class="sr" for="dzsend">انقله لصفحة تانية</label><select class="in" id="dzsend"><option value="">انقله لصفحة تانية…</option>${Object.entries(DZ_PAGES).filter(([k]) => k !== dzPage()).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>`}</div>` : ''}
      ${d.show ? `<div class="dc dcb"><span>إظهار القسم في الموقع</span>${dzEye(s.id, th[s.id + '.show'] !== false, d.t)}</div>` : ''}
      ${(d.more || []).map(([go, l]) => dzRow(go === 'rail' ? 'rail:' + s.id : DZ[go] ? 'sec:' + go : go, l, '', '', go === 'rail' ? 'big' : '')).join('')}
      ${s.id === 'bd' ? dzLabels() : ''}
      ${d.g.map(([t, l], i) => dzGroup(s.id + i, t, l, i < 2)).join('')}`;
    return;
  }
  if (s.t === 'rail'){
    const sec = s.id && dzSec(s.id) ? s.id : 'hero', list = dzRail(sec), rest = c.products.filter(x => !list.some(o => o.id === x.id)), P1 = id => c.products.find(x => x.id === id); s.id = sec;
    p.innerHTML = `${back('sec:' + sec, dzName(sec))}<h2 class="dzn">القطع المتعلقة</h2>
      <p class="dztip">القايمة دي للعلاقات بس. ترتيب المنتجات في باقي الموقع مش بيتغير.</p>
      <div class="dzlist" data-sort="rail">${list.map((o, i) => { const x = P1(o.id); return `<div class="dzrow${x.hidden ? ' off' : ''}" data-id="${esc(x.id)}">${DRAG}<button type="button" class="dzgo th" data-go="ritem:${sec}:${esc(x.id)}">${o.img ? `<span class="thumb"><img src="${esc(imgUrl(o.img))}" alt=""></span>` : dzThumb(x, true)}<span><b class="ltr">${esc(x.name)}</b><small>${x.hidden ? 'المنتج مخفي من الموقع' : Object.keys(o).length > 1 ? 'شكل خاص هنا' : 'اضغط للتعديل'}</small></span></button>${dzArrows(i, list.length, x.name)}<button class="icon-btn bad" type="button" data-roff="${esc(x.id)}" aria-label="شيل ${esc(x.name)} من العلاقات">${ICON.close}</button></div>`; }).join('') || '<p class="dztip">مفيش قطع متعلقة. ضيف من تحت.</p>'}</div>
      ${rest.length ? `<h3 class="dzt">ضيف على العلاقات</h3>${rest.map(x => `<div class="dzrow"><button type="button" class="dzgo th" data-ron="${esc(x.id)}">${dzThumb(x, true)}<span><b class="ltr">${esc(x.name)}</b><small>${x.hidden ? 'المنتج مخفي من الموقع' : (x.colours || []).some(y => y.img) ? '+ ضيفه' : 'محتاج صورة الأول'}</small></span></button></div>`).join('')}` : ''}`;
    return;
  }
  if (s.t === 'ritem'){
    const [sec, id] = s.id.split(':'), x = c.products.find(y => y.id === id), o = dzSec(sec) && dzRail(sec).find(y => y.id === id); if (!x || !o){ dz.scr = { t: 'rail', id: sec }; return dzPanel(); }
    p.innerHTML = `${back('rail:' + sec, 'القطع المتعلقة')}<h2 class="dzn ltr">${esc(x.name)}</h2>
      <p class="dztip">التعديلات دي على العلاقات بس، وكارت المنتج وصفحته زي ما هم.</p>
      ${dzGroup('ri', 'القطعة على العلاقة', railCtl(sec, id), true, Object.keys(o).length > 1 ? '<button class="btn small ghost" type="button" data-rclear>رجّعها زي الباقي</button>' : '')}
      ${dzRow('sec:' + sec, 'شكل الشماعات والقضيب كلهم', '')}${dzRow('product:' + esc(id), 'المنتج نفسه: اسمه وسعره وكارته', '')}
      <button class="btn small danger" type="button" data-roff="${esc(id)}">شيلها من العلاقات</button>`;
    return;
  }
  if (s.t === 'products' || s.t === 'categories'){
    const isP = s.t === 'products', list = isP ? c.products : c.categories;
    p.innerHTML = `${back('root', 'كل الأقسام')}<h2 class="dzn">${isP ? 'المنتجات' : 'الفئات'}</h2>
      <p class="dztip">${isP ? 'الترتيب هنا هو ترتيب قسم new in. ترتيب المنتجات جوه كل فئة من صفحة الفئة.' : 'نفس الترتيب في القائمة وفي كروت الفئات.'}</p>
      ${dzRow(isP ? 'sec:grid' : 'sec:cats', isP ? 'شكل كل كروت المنتجات مع بعض' : 'شكل كل كروت الفئات مع بعض', '')}
      <div class="dzlist" data-sort="${s.t}">${list.map((x, i) => `<div class="dzrow${x.hidden ? ' off' : ''}" data-id="${esc(x.id)}">${DRAG}<button type="button" class="dzgo th" data-go="${isP ? 'product' : 'category'}:${esc(x.id)}">${dzThumb(x, isP)}<span><b class="ltr">${esc(x.name)}</b><small>${isP ? (x.price == null ? 'من غير سعر' : `<span class="num">${money(x.price)}</span>`) : plural(allItems(x).length)}${x.style && Object.keys(x.style).length ? ' · شكل خاص' : ''}</small></span></button>${dzArrows(i, list.length, x.name)}${dzEye((isP ? 'p:' : 'c:') + x.id, !x.hidden, x.name)}</div>`).join('')}</div>
      <button class="btn small primary" type="button" data-act="${isP ? 'newp' : 'newc'}" style="margin-top:10px">+ ${isP ? 'منتج جديد' : 'فئة جديدة'}</button>`;
    return;
  }
  if (s.t === 'product'){
    const x = c.products.find(y => y.id === s.id); if (!x){ dz.scr = { t: 'products' }; return dzPanel(); }
    const flag = (k, l, on, n) => `<div class="dc"><div class="dcb"><span>${l}</span><button class="switch" type="button" role="switch" data-flag="${k}" aria-checked="${on}" aria-label="${l}"><span class="sw"></span></button></div>${n ? `<small class="dcn">${n}</small>` : ''}</div>`;
    p.innerHTML = `${back('products', 'كل المنتجات')}<h2 class="dzn ltr">${esc(x.name)}</h2>
      <button class="btn primary dzfull" type="button" data-act="editp">الاسم والسعر والصور والمقاسات</button>
      ${dzGroup('pl', 'شكل الكارت ده', lookCtl('grid', 'p:' + x.id), true, dzClear(x.style, 'p:' + x.id))}
      <details class="dg" open><summary>الشارة والظهور</summary><div class="dc"><span class="dcl">الشارة</span><div class="dseg">${[['', 'من غير'], ...c.labels.map(l => [l.id, l.text])].map(([id, t]) => `<button type="button" data-lab="${esc(id)}" aria-pressed="${(x.labelId || '') === id}"><bdi dir="${id ? 'ltr' : 'rtl'}">${esc(t)}</bdi></button>`).join('')}</div></div>
        ${flag('hidden', 'ظاهر في الموقع', !x.hidden)}${flag('inBanner', 'متعلق في بانر العلاقات', x.inBanner !== false)}${flag('noHang', 'على شماعة في صفحة المنتج', !x.noHang, 'اقفله لو الصورة فيها شخص لابس القطعة.')}${flag('soldOut', 'خلصان (Sold out)', !!x.soldOut)}</details>
      ${dzRow('sec:grid', 'شكل كل كروت المنتجات مع بعض', '')}`;
    return;
  }
  if (s.t === 'category'){
    const n = nodeOf(c, s.id); if (!n){ dz.scr = { t: 'categories' }; return dzPanel(); }
    const x = n.k;
    p.innerHTML = `${back(n.parent ? 'category:' + n.parent.id : 'categories', n.parent ? esc(n.parent.name) : 'كل الفئات')}<h2 class="dzn ltr">${esc(x.name)}</h2>
      <button class="btn primary dzfull" type="button" data-act="editc">الاسم والصورة والمنتجات والأقسام الداخلية</button>
      ${dzGroup('cl', 'شكل الكارت ده', lookCtl('cats', 'c:' + x.id), true, dzClear(x.style, 'c:' + x.id))}
      <details class="dg" open><summary>المنتجات <small>اسحب علشان ترتب</small></summary><div class="dzlist" data-sort="items">${x.items.map((id, i) => { const y = c.products.find(z => z.id === id); return y ? `<div class="dzrow" data-id="${esc(id)}">${DRAG}<button type="button" class="dzgo th" data-go="product:${esc(id)}">${dzThumb(y, true)}<span><b class="ltr">${esc(y.name)}</b></span></button>${dzArrows(i, x.items.length, y.name)}</div>` : ''; }).join('') || '<p class="dztip">لسه مفيش منتجات. ضيفها من الزرار اللي فوق.</p>'}</div></details>
      ${(x.subs || []).length ? `<h3 class="dzt">الأقسام الداخلية</h3>${x.subs.map(y => dzRow('category:' + esc(y.id), `<span class="ltr">${esc(y.name)}</span>`, plural(y.items.length))).join('')}` : ''}
      ${dzRow('sec:cats', 'شكل كل كروت الفئات مع بعض', '')}`;
    return;
  }
  if (s.t === 'label'){
    const l = c.labels.find(y => y.id === s.id); if (!l){ dz.scr = { t: 'sec', id: 'bd' }; return dzPanel(); }
    const h = 'l:' + l.id, used = c.products.filter(y => y.labelId === l.id);
    p.innerHTML = `${back('sec:bd', 'كل الشارات')}<h2 class="dzn ltr">${esc(l.text)}</h2>
      <div class="dc dcb"><span>إظهار الشارة دي</span>${dzEye(h, !l.hidden, l.text)}</div>
      ${dzGroup('ll', 'الشارة دي بس', [dzT('text', 'الكلام', null, { h, max: 16, req: 1 }), dzS('shape', 'الشكل', SHAPES, '@bd.shape', { h }), dzR('size', 'الحجم', 50, 300, 100, { ...PCT, h, step: 5 }), dzC('bg', 'اللون', '@bd.bg', { h }), dzC('color', 'لون الكلام', '@bd.color', { h })], true)}
      <p class="dztip">${used.length ? 'على: ' + used.map(y => `<span class="ltr">${esc(y.name)}</span>`).join('، ') : 'مش محطوطة على أي منتج. اختارها من صفحة المنتج.'}</p>
      <button class="btn small danger" type="button" data-act="dell">احذف الشارة</button>`;
    return;
  }
  if (s.t === 'history'){
    p.innerHTML = `${back('root', 'كل الأقسام')}<h2 class="dzn">النسخ السابقة</h2><p class="dztip">بترجّع الشكل بس: الألوان والخطوط والمقاسات والترتيب. المنتجات والأسعار مش بتتغير.</p><div id="dzhist"><div class="loading" style="min-height:120px"><span class="spin"></span></div></div>`;
    api('designs').then(r => { const b = $('#dzhist'); if (!b) return; dz.designs = r.designs; b.innerHTML = r.designs.map((d, i) => `<div class="dzrow"><span class="dzgo"><b>${dt(d.at)}</b><small>فضلت منشورة لحد ${dt(d.until)} · غيّرها ${esc(d.by || '')}</small></span><button class="btn small ghost" type="button" data-old="${i}">رجّعها</button></div>`).join('') || '<p class="dztip">لسه مفيش. أول ما تنشر تصميم جديد، القديم هيتحفظ هنا.</p>'; }).catch(e => { const b = $('#dzhist'); if (b) b.innerHTML = `<p class="err">${esc(errText(e))}</p>`; });
  }
}
const dzThumb = (x, isP) => { const y = isP ? (x.colours || []).find(z => z.img) : null, u = isP ? y && y.img : x.image; return `<span class="thumb">${u ? `<img src="${esc(imgUrl(u))}" alt="">` : ''}</span>`; };
const dzClear = (st, h) => st && Object.keys(st).length ? `<button class="btn small ghost" type="button" data-clear="${h}">خليه زي باقي الكروت</button>` : '';
const dzGroup = (id, t, list, open, foot = '') => `<details class="dg" data-g="${id}"${(dz.open[id] ?? open) ? ' open' : ''}><summary>${t}</summary>${list.map(dzCtl).join('')}${foot}</details>`;
const dzLabels = () => `<details class="dg" open><summary>كل شارة لوحدها</summary>${S.catalog.labels.map(l => dzRow('label:' + esc(l.id), `<span class="ltr">${esc(l.text)}</span>`, plural(S.catalog.products.filter(p => p.labelId === l.id).length), dzEye('l:' + l.id, !l.hidden, l.text), l.hidden ? 'off' : '')).join('')}<form class="dzadd" id="dzladd"><label class="sr" for="dzln">شارة جديدة</label><input class="in ltr" id="dzln" maxlength="16" placeholder="BEST SELLER"><button class="btn small primary" type="submit">+ شارة</button></form></details>`;

/* one control */
function dzCtl(c){
  const at = `data-k="${c.k || ''}" data-h="${c.h || 'theme'}"`;
  if (c.t === 'corners') return `<div class="dc"><span class="dcl">حواف كل الموقع مرة واحدة</span><div class="dseg big"><button type="button" data-corners="sharp"><i style="border-radius:0"></i>حادة</button><button type="button" data-corners="soft"><i style="border-radius:5px"></i>ناعمة</button><button type="button" data-corners="round"><i style="border-radius:13px"></i>دائرية</button></div></div>`;
  const own = dzGet(c) != null && c.t !== 't' && !c.any, v = dzVal(c), dev = c.m ? `<em class="dev">${dz.device === 'mobile' ? 'للموبايل' : 'للكمبيوتر'}</em>` : '';
  const head = (extra = '') => `<span class="dcl">${c.l}${dev}<button class="dcr" type="button" data-reset aria-label="رجّع ${esc(c.l)} للأصلي" title="رجّع الأصلي"${own ? '' : ' hidden'}>↺</button>${extra}</span>`, note = c.note ? `<small class="dcn">${c.note}</small>` : '';
  if (c.t === 'b') return `<div class="dc" ${at}><div class="dcb"><span>${c.l}</span><button class="switch" type="button" role="switch" data-tog aria-checked="${!!v}" aria-label="${esc(c.l)}"><span class="sw"></span></button></div>${note}</div>`;
  if (c.t === 'c') return `<div class="dc" ${at}>${head()}<div class="dcc"><input type="color" data-in value="${esc(String(v || '#1B2951').toLowerCase())}" aria-label="${esc(c.l)}"><input class="in num" data-hex value="${esc(String(v || '').toUpperCase())}"${c.ph ? ` placeholder="${c.ph}"` : ''} maxlength="7" spellcheck="false" aria-label="كود اللون">${DZ_COLOURS.map(x => `<button type="button" class="dsw" data-sw="${x}" style="background:${x}" aria-label="${x}" aria-pressed="${String(v).toUpperCase() === x}"></button>`).join('')}</div>${note}</div>`;
  if (c.t === 'r'){
    const m = dzPhone(c) ? c.m : {}, a = m.a ?? c.a, b = m.b ?? c.b, st = m.start ?? (typeof c.start === 'function' ? c.start() : c.start), n = v == null ? st : v;
    return `<div class="dc" ${at}>${head(`<span class="dcv"><input class="num" data-num inputmode="numeric" value="${v == null ? '' : v}" placeholder="تلقائي" aria-label="${esc(c.l)} بالرقم">${c.u}</span>`)}<input type="range" data-in min="${a}" max="${b}" step="${c.step || 1}" value="${n}" aria-label="${esc(c.l)}">${c.hint ? `<span class="dch"><span>${c.hint[0]}</span><span>${c.hint[1]}</span></span>` : ''}${c.corner ? `<div class="dseg mini"><button type="button" data-v="0">حادة</button><button type="button" data-v="12">ناعمة</button><button type="button" data-v="28">دائرية</button><button type="button" data-v="60">دائرية جدًا</button></div>` : ''}${note}</div>`;
  }
  if (c.t === 't'){ const cur = dzGet(c) ?? '', ph = esc(c.ph || c.d || ''); return `<div class="dc" ${at}><label class="dcl"><span>${c.l}</span>${c.area ? `<textarea class="in ltr" data-in rows="3" maxlength="${c.max || 200}" placeholder="${ph}">${esc(cur)}</textarea>` : `<input class="in ltr" data-in maxlength="${c.max || 120}" value="${esc(cur)}" placeholder="${ph}">`}</label>${note}</div>`; }
  if (c.t === 's') return `<div class="dc" ${at}>${head()}<div class="dseg">${c.opts.map(([x, l]) => `<button type="button" data-v="${esc(x)}" aria-pressed="${String(v ?? '') === x}">${l}</button>`).join('')}</div>${note}</div>`;
  if (c.t === 'f') return `<div class="dc" ${at}>${head()}<div class="dseg fonts">${DZ_FONTS.map(([x, l]) => `<button type="button" data-v="${x}" aria-pressed="${v === x}" style="font-family:'${l}',Inter,sans-serif">${l}</button>`).join('')}</div></div>`;
  if (c.t === 'i') return `<div class="dc" ${at}>${head()}<div class="dci${c.cut ? ' cut' : ''}">${v ? `<img src="${esc(imgUrl(v))}" alt="">` : ''}<button class="btn small ghost" type="button" data-pick>${v ? 'غيّر الصورة' : 'ارفع صورة'}</button></div></div>`;
  if (c.t === 'link'){ const o = [['#/shop', 'كل الفئات'], ...catNodes(S.catalog).map(n => ['#/shop/' + n.k.id, 'فئة ' + n.k.name]), ...S.catalog.products.map(p => ['#/product/' + p.id, 'منتج ' + p.name]), ['#/about', 'About']]; return `<div class="dc" ${at}><label class="dcl"><span>${c.l}</span><select class="in" data-in>${o.map(([x, l]) => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label></div>`; }
  return '';
}

/* ---------- panel events ---------- */
function dzEvents(P){
  /* the control behind a row: from the section list, or one card's / label's own list */
  const ctl = row => {
    const h = row.dataset.h, k = row.dataset.k;
    if (h === 'theme'){ const c = dzFind(k); if (c) return c; }
    if (h[0] === 'r'){ const [, sec, id] = h.split(':'); return railCtl(sec, id).find(x => x.k === k); }
    if (h === 'theme' || h === 'set' || h === 'content'){ for (const s of Object.values(DZ)) for (const [, l] of s.g){ const c = l.find(x => x.k === k && (x.h || 'theme') === h); if (c) return c; } return null; }
    if (h[0] === 'l') return { text: dzT('text', '', null, { h, max: 16, req: 1 }), shape: dzS('shape', 'الشكل', SHAPES, '@bd.shape', { h }), size: dzR('size', 'الحجم', 50, 300, 100, { ...PCT, h, step: 5 }), bg: dzC('bg', 'اللون', '@bd.bg', { h }), color: dzC('color', 'لون الكلام', '@bd.color', { h }) }[k];
    return lookCtl(h[0] === 'p' ? 'grid' : 'cats', h).find(x => x.k === k);
  };
  const tag = row => row.dataset.h + '|' + row.dataset.k + '|' + dz.device;
  /* redraw one row, keeping the keyboard where it was */
  const redraw = row => { const c = ctl(row), box = document.createElement('div'); box.innerHTML = dzCtl(c); const n = box.firstElementChild, f = document.activeElement, sel = f && row.contains(f) ? ['data-v', 'data-sw', 'data-tog', 'data-reset'].map(a => f.hasAttribute(a) ? `[${a}="${f.getAttribute(a)}"]` : '').find(Boolean) : ''; row.replaceWith(n); if (sel){ const t = $(sel, n); (t && !t.hidden ? t : $('button,input', n))?.focus(); } return n; };
  const set = (row, v) => { dzSet(ctl(row), v); dz.touch(tag(row)); };
  const mark = row => { const c = ctl(row), r = $('[data-reset]', row); if (r) r.hidden = dzGet(c) == null; };

  P.addEventListener('input', e => {
    const row = e.target.closest('.dc[data-k]'); if (!row) return;
    const c = ctl(row), x = e.target; if (!c) return;
    if (c.t === 'r'){
      const m = dzPhone(c) ? c.m : {}, a = m.a ?? c.a, b = m.b ?? c.b;
      if (x.matches('[data-num]')){ const n = toNum(x.value); if (n == null || Number.isNaN(n) || n < a || n > b) return; $('[data-in]', row).value = n; set(row, Math.round(n)); }
      else { $('[data-num]', row).value = x.value; set(row, +x.value); }
      return mark(row);
    }
    if (c.t === 'c'){
      let v = x.value.trim(); if (x.matches('[data-hex]')){ if (v && v[0] !== '#') v = '#' + v; if (!/^#[0-9a-f]{6}$/i.test(v)) return; $('[data-in]', row).value = v.toLowerCase(); } else $('[data-hex]', row).value = v.toUpperCase();
      set(row, v.toUpperCase()); $$('.dsw', row).forEach(s => s.setAttribute('aria-pressed', s.dataset.sw === v.toUpperCase())); return mark(row);
    }
    if (c.t === 't'){
      const v = x.value.trim();
      if (c.req){ if (!v) return; dzHolder(c.h)[c.k] = v.toUpperCase(); return dz.touch(tag(row)); }
      if (c.h === 'set'){ S.catalog.settings[c.k] = v || null; return dz.touch(tag(row)); }
      set(row, v);
    }
    if (c.t === 'link') set(row, x.value);
  });
  P.addEventListener('change', e => { const v = e.target.value; if (!v) return; if (e.target.id === 'dznew') dzAct('add', v); if (e.target.id === 'dzsend') dzAct('send', dz.scr.id, v); });
  /* a number out of range, or left empty, goes back to what is really used */
  P.addEventListener('change', e => { const row = e.target.closest('.dc[data-k]'); if (row && e.target.matches('[data-num],[data-hex]')) redraw(row); });

  P.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.g) dz.open[e.target.dataset.g] = e.target.open; }, true);

  P.addEventListener('submit', e => {
    if (e.target.id !== 'dzladd') return; e.preventDefault();
    const inp = $('#dzln'), v = inp.value.trim().toUpperCase(), L = S.catalog.labels;
    if (!v || !/[A-Z0-9]/.test(v)) return toast('اكتب الشارة بالإنجليزي', true);
    if (L.some(l => l.text.toUpperCase() === v)) return toast('الشارة دي موجودة قبل كده', true);
    let id = slugify(v), n = 2; while (L.some(l => l.id === id)) id = slugify(v) + '-' + n++;
    L.push({ id, text: v }); dz.touch(); dzGo({ t: 'label', id }, true);
  });

  P.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const D = b.dataset, row = b.closest('.dc[data-k]'), c = S.catalog;
    if (D.go){ const [t, ...r] = D.go.split(':'); return dzGo(r.length ? { t, id: r.join(':') } : { t }); }
    if (row){
      const k = ctl(row);
      if ('tog' in D){ set(row, b.getAttribute('aria-checked') !== 'true'); return redraw(row); }
      if ('reset' in D){ dzSet(k, null); dz.touch(); return redraw(row); }
      if (D.v !== undefined){ set(row, k.t === 'r' ? +D.v : D.v); return redraw(row); }
      if (D.sw){ set(row, D.sw); return redraw(row); }
      if ('pick' in D){
        const inp = $('#file'); inp.value = '';
        inp.onchange = async () => { if (!inp.files[0]) return; b.disabled = true; b.textContent = 'بيرفع…'; const cut = k.cut ? await sendCutout(inp.files[0], [1100, 900, 700]) : null, u = k.cut ? cut && cut.url : await sendWide(inp.files[0]); if (!dz) return; if (u) set(row, u); if (row.isConnected) redraw(row); };
        return inp.click();
      }
    }
    if (D.sec) return dzAct(D.sec, dz.scr.t === 'sec' ? dz.scr.id : null);
    if (D.ron || D.roff){
      const sec = dz.scr.id.split(':')[0], l = dzRail(sec);
      dzPutRail(sec, D.ron ? [...l, { id: D.ron }] : l.filter(o => o.id !== D.roff)); dz.touch();
      if (dz.scr.t === 'ritem') return dzGo({ t: 'rail', id: sec }); return dzPanel();
    }
    if ('rclear' in D){ const [sec, id] = dz.scr.id.split(':'); dzPutRail(sec, dzRail(sec).map(o => o.id === id ? { id } : o)); dz.touch(); return dzPanel(); }
    if (D.corners){
      const V = { sharp: { 'btn.r': 0, 'field.r': 0, 'box.r': 0, 'cats.r': 0, 'grid.r': 0, 'pp.r': 0, 'shot.r': 0, 'bd.shape': 'sharp' }, soft: { 'btn.r': 10, 'field.r': 8, 'box.r': 12, 'cats.r': 12, 'grid.r': 10, 'pp.r': 14, 'shot.r': 6, 'bd.shape': 'soft' }, round: { 'btn.r': 60, 'field.r': 20, 'box.r': 32, 'cats.r': 36, 'grid.r': 30, 'pp.r': 40, 'shot.r': 60, 'bd.shape': 'pill' } }[D.corners];
      Object.entries(V).forEach(([k, v]) => dzSet(dzFind(k), v)); dz.touch(); return dzPanel();
    }
    if (D.eye){
      const on = b.getAttribute('aria-checked') !== 'true', [k, id] = D.eye.split(':');
      if (id) (k === 'p' ? c.products.find(x => x.id === id) : k === 'c' ? nodeOf(c, id).k : c.labels.find(x => x.id === id)).hidden = !on;
      else if (on) delete c.theme[k + '.show']; else c.theme[k + '.show'] = false;
      b.setAttribute('aria-checked', on); const r = b.closest('.dzrow'); if (r) r.classList.toggle('off', !on);
      return dz.touch();
    }
    if (D.mv){ const r = b.closest('[data-id]'), box = r.parentElement, all = $$(':scope > [data-id]', box), i = all.indexOf(r), j = i + +D.mv; if (j < 0 || j >= all.length) return; j > i ? all[j].after(r) : all[j].before(r); dzSorted(box); const id = r.dataset.id; dzPanel(); const n = $(`[data-sort] [data-id="${CSS.escape(id)}"] [data-mv="${D.mv}"]`, P); (n && !n.disabled ? n : $(`[data-sort] [data-id="${CSS.escape(id)}"] [data-mv]:not([disabled])`, P))?.focus(); return; }
    if (D.clear){ const [k, id] = D.clear.split(':'), o = k === 'p' ? c.products.find(x => x.id === id) : nodeOf(c, id).k; delete o.style; dz.touch(); return dzPanel(); }
    if (dz.scr.t === 'product'){
      const x = c.products.find(y => y.id === dz.scr.id);
      if (D.lab !== undefined){ x.labelId = D.lab || null; dz.touch(); return dzPanel(); }
      if (D.flag){ const on = b.getAttribute('aria-checked') !== 'true'; if (D.flag === 'hidden') x.hidden = !on; else if (D.flag === 'noHang'){ if (on) delete x.noHang; else x.noHang = true; } else x[D.flag] = on; b.setAttribute('aria-checked', on); return dz.touch(); }
    }
    if (D.old){ if (dz.designs[+D.old]){ dzApply(dz.designs[+D.old].d); toast('الشكل القديم في المعاينة. انشر علشان يرجع في الموقع'); } return; }
    switch (D.act){
      case 'draft': S.catalog = dz.draft.c; S.catalog.updatedAt = dz.base; normalizeCatalog(S.catalog); dz.draft = null; dz.touch(); return dz.refresh();
      case 'nodraft': dz.draft = null; try { localStorage.removeItem('ow-draft'); } catch (x) {} return dzPanel();
      case 'reset': if (confirm('ترجّع كل الألوان والخطوط والمقاسات والترتيب للشكل الأصلي؟ المنتجات والأسعار مش هتتغير، وتقدر تتراجع.')) dzApply({}); return;
      case 'newp': return editProduct(null);
      case 'newc': { const name = (prompt('اسم الفئة بالإنجليزي') || '').trim(); if (!name) return; const bad = nameProblem(name, c.categories); if (bad) return toast(bad, true); const k = newNode(c, name, false); c.categories.push(k); dz.touch(); dz.refresh(); return dzGo({ t: 'category', id: k.id }); }
      case 'editp': return editProduct(c.products.findIndex(x => x.id === dz.scr.id));
      case 'editc': return editCategory(dz.scr.id);
      case 'dell': { const l = c.labels.find(x => x.id === dz.scr.id); if (!confirm(`تحذف شارة "${l.text}"؟ هتتشال من المنتجات اللي عليها.`)) return; c.labels.splice(c.labels.indexOf(l), 1); c.products.forEach(x => { if (x.labelId === l.id) x.labelId = null; }); dz.touch(); return dzGo({ t: 'sec', id: 'bd' }); }
    }
  });

  /* drag to reorder, mouse or finger */
  P.addEventListener('pointerdown', e => {
    if (!e.target.closest('.drag') || e.button) return;
    const row = e.target.closest('[data-id]'), box = row.closest('[data-sort]'); if (!box) return;
    e.preventDefault(); row.classList.add('moving');
    const move = ev => {
      const next = $$(':scope > [data-id]', box).filter(x => x !== row).find(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }) || null;
      if (next !== row.nextElementSibling) box.insertBefore(row, next);
      const pr = P.getBoundingClientRect(); if (ev.clientY > pr.bottom - 50) P.scrollTop += 10; else if (ev.clientY < pr.top + 50) P.scrollTop -= 10;
    };
    const up = () => { ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => document.removeEventListener(n, i ? up : move)); dzSorted(box); dzPanel(); };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
}
/* write the order seen in the list back to the draft */
function dzSorted(box){
  const ids = $$(':scope > [data-id]', box).map(x => x.dataset.id), c = S.catalog, by = l => ids.map(i => l.find(x => x.id === i)).filter(Boolean);
  if (box.dataset.sort === 'page') dzPutOrder(dzPage(), ids);
  if (box.dataset.sort === 'rail'){ const l = dzRail(dz.scr.id); dzPutRail(dz.scr.id, ids.map(i => l.find(o => o.id === i))); }
  if (box.dataset.sort === 'products') c.products = by(c.products);
  if (box.dataset.sort === 'categories') c.categories = by(c.categories);
  if (box.dataset.sort === 'items') nodeOf(c, dz.scr.id).k.items = ids;
  dz.touch();
}
/* put a saved look (or none) on the draft; names, prices and stock stay */
function dzApply(d){
  const c = S.catalog, put = (x, m) => { if (m && m[x.id]) x.style = clone(m[x.id]); else delete x.style; };
  c.theme = clone(d.theme || {}); if (d.rails && Object.keys(d.rails).length) c.rails = clone(d.rails); else delete c.rails;
  c.products.forEach(x => put(x, d.products)); catNodes(c).forEach(n => put(n.k, d.categories));
  c.labels.forEach(l => { ['bg', 'color', 'shape', 'size', 'hidden'].forEach(k => delete l[k]); Object.assign(l, (d.labels || {})[l.id] || {}); });
  dz.touch(); dz.refresh();
}
/* a big photo for a banner: kept whole, only made lighter */
async function sendWide(file){
  if (!photoOk(file)) return null;
  try {
    const src = file.type === 'application/pdf' ? await pdfPhoto(file) : file;
    for (const [m, q] of [[2600, .84], [2200, .8], [1800, .76]]){
      const cv = await toCanvas(src, m); let b = await canvasBlob(cv, 'image/webp', q);
      if (b.type !== 'image/webp') b = await canvasBlob(cv, 'image/jpeg', q);
      if (b.size <= 1300000) return (await api('images', { method: 'POST', body: b, headers: { 'content-type': b.type } })).url;
    }
    throw { error: 'too_large' };
  } catch (e) { photoFail(e); return null; }
}
