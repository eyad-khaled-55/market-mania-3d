// المنتجات والرفوف والخانات والمراحل المساعدة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_catalog(mmRuntime) {
  mmRuntime.syncBays = syncBays;
  mmRuntime.stageRect = stageRect;
  mmRuntime.storRect = storRect;
  mmRuntime.bayP = bayP;
  mmRuntime.tfOn = tfOn;
  mmRuntime.tfOff = tfOff;
  mmRuntime.tfp = tfp;
  mmRuntime.tfa = tfa;
  mmRuntime.doorP = doorP;
  mmRuntime.recvShelfP = recvShelfP;
  mmRuntime.pileP = pileP;
  mmRuntime.slotItem = slotItem;
  mmRuntime.waitPt = waitPt;
  mmRuntime.slotOf = slotOf;
  mmRuntime.secOf = secOf;
  mmRuntime.sectionsOf = sectionsOf;
  mmRuntime.listedItems = listedItems;
  mmRuntime.pileItems = pileItems;
  mmRuntime.shelfStock = shelfStock;
  mmRuntime.sectionProblem = sectionProblem;
  mmRuntime.canStock = canStock;
  mmRuntime.addSection = addSection;
  mmRuntime.takeSection = takeSection;
  mmRuntime.returnUnits = returnUnits;
  mmRuntime.pickSection = pickSection;
  mmRuntime.poolFresh = poolFresh;
  mmRuntime.poolAdd = poolAdd;
  mmRuntime.poolTake = poolTake;
  mmRuntime.ensurePoolFresh = ensurePoolFresh;

// مسار سريع: syncBays بتتنادى كل تحديث وكل رسم وكانت بتعيد بناء كل
// المصفوفات. لو البنية مطابقة لآخر مزامنة كاملة والمخزون سليم وكل قسم
// فيه بضاعة صالح، مفيش حاجة تتعمل. أي تعديل مباشر (اختبارات/حفظ قديم/
// قسم غير صالح) بيكسر المطابقة ويرجع للمزامنة الكاملة فورًا.
let _sbG = null, _sbSnap = null;
function syncBays(gg) {
  if (gg && gg === _sbG && _sbSnap && Array.isArray(gg.bays) && Array.isArray(gg.slots) &&
      Array.isArray(gg.bplace) && Array.isArray(gg.bpos) && Array.isArray(gg.unplaced) && Array.isArray(gg.sec)) {
    const sn = _sbSnap, n = sn.n;
    let ok = gg.bays.length === n && gg.slots.length === n * 2 && gg.bplace.length === n &&
      gg.bpos.length === n && gg.sec.length === n * 2 && gg.unplaced.length === sn.unplaced.length &&
      gg.hold === sn.hold;
    if (ok) for (let i = 0; i < n; i++) {
      const q = gg.bplace[i];
      if (gg.bays[i] !== sn.bays[i] || !q || q.x !== sn.bplace[i * 3] || q.z !== sn.bplace[i * 3 + 1] ||
          q.a !== sn.bplace[i * 3 + 2] || gg.bpos[i] !== q.x) { ok = false; break; }
    }
    if (ok) for (let i = 0; i < sn.unplaced.length; i++) if (gg.unplaced[i] !== sn.unplaced[i]) { ok = false; break; }
    if (ok) for (let i = 0; i < n * 2; i++) {
      const q = gg.sec[i];
      if (gg.slots[i] !== sn.slots[i] || q !== sn.sec[i] || !q ||
          !Number.isInteger(q.stock) || q.stock < 0 ||
          !Number.isFinite(q.fresh) || q.fresh < 0 || q.fresh > 100 ||
          (q.stock === 0 && q.fresh !== 100) ||
          (q.stock > 0 && (i >> 1) !== gg.hold && !slotItem(gg, i))) { ok = false; break; }
    }
    if (ok) {
      mmRuntime.BPLACE = gg.bplace; mmRuntime.BAYP = gg.bpos; mmRuntime.NB = n; mmRuntime.NS = n * 2;
      return;
    }
  }
  syncBaysFull(gg);
  if (gg && Array.isArray(gg.bays)) {
    const n = gg.bays.length;
    _sbG = gg;
    _sbSnap = { n: n, hold: gg.hold, bays: gg.bays.slice(), slots: gg.slots.slice(),
      unplaced: gg.unplaced.slice(), sec: gg.sec.slice(),
      bplace: gg.bplace.flatMap((q) => [q.x, q.z, q.a]) };
  } else { _sbG = null; _sbSnap = null; }
}

function syncBaysFull(gg) {
  if (!gg) return;
  if (!Array.isArray(gg.bays)) gg.bays = [];
  if (!Array.isArray(gg.slots)) gg.slots = [];
  if (!Array.isArray(gg.bplace)) gg.bplace = [];
  if (!Array.isArray(gg.bpos)) gg.bpos = [];
  if (!Array.isArray(gg.unplaced)) gg.unplaced = [];
  if (!Array.isArray(gg.sec)) gg.sec = [];
  // مفيش سقف عددي: الطول من الحالة نفسها، والحفظ القديم بمواضعه وخاناته كما هو
  const n = Math.max(gg.bays.length, Math.ceil(gg.slots.length / 2), gg.bplace.length, gg.bpos.length,
    Math.ceil(gg.sec.length / 2), gg.unplaced.reduce((m, b) => Number.isInteger(b) ? Math.max(m, b + 1) : m, 0));
  gg.bays = Array.from({ length: n }, (_, i) => mmRuntime.BAY_TYPES[gg.bays[i]] ? gg.bays[i] : null);
  gg.slots = Array.from({ length: n * 2 }, (_, i) => mmRuntime.IDX[gg.slots[i]] != null ? gg.slots[i] : null);
  gg.bplace = Array.from({ length: n }, (_, i) => {
    const q = gg.bplace[i] || {}, d = mmRuntime.BAY_L[i] || [0, 0, 0];
    return { x: Number.isFinite(+q.x) ? +q.x : (Number.isFinite(+gg.bpos[i]) ? +gg.bpos[i] : d[0]),
      z: Number.isFinite(+q.z) ? +q.z : d[1], a: Number.isFinite(+q.a) ? +q.a : d[2] };
  });
  gg.unplaced = [...new Set(gg.unplaced.filter((b) => Number.isInteger(b) && gg.bays[b]))];
  gg.bpos = gg.bplace.map((q) => q.x); mmRuntime.BPLACE = gg.bplace; mmRuntime.BAYP = gg.bpos; mmRuntime.NB = n; mmRuntime.NS = n * 2;
  // مخزون وصلاحية كل قسم لوحده، موازي لـ slots بنفس الرقم. بنعيد استعمال نفس
  // الأجسام الصحيحة (syncBays بتتنادى كل تحديث) ومش بنقصّ على السعة هنا أبدًا:
  // السعة بتتفرض وقت الرص بس، فمفيش بضاعة تختفي لو السعة اتغيرت.
  const oldSec = gg.sec;
  gg.sec = Array.from({ length: n * 2 }, (_, i) => {
    const q = oldSec[i] && typeof oldSec[i] === 'object' ? oldSec[i] : {};
    q.stock = Number.isFinite(+q.stock) ? Math.max(0, Math.floor(+q.stock)) : 0;
    q.fresh = q.stock > 0 && Number.isFinite(+q.fresh) ? Math.max(0, Math.min(100, +q.fresh)) : 100;
    return q;
  });
  // قسم مش صالح للعرض (رف مش موضوع/مش موجود، صنف مش مناسب لنوع الرف، أو
  // خانة اتفضّت): بضاعته ترجع المخزن بدل ما تضيع أو تفضل معروضة بالغلط.
  // استثناء الرف المحمول في إيد اللاعب: بضاعته تفضل على أقسامه زي ما هي لحد
  // ما يتحط أو يتلغي الحمل ويرجع مكانه، ما تتفرغش للمخزن وهو في الإيد.
  for (let s = 0; s < n * 2; s++) {
    if ((s >> 1) === gg.hold) continue;
    if (gg.sec[s].stock > 0 && !slotItem(gg, s)) {
      const id = gg.slots[s];
      if (id && mmRuntime.IDX[id] != null && gg.store && typeof gg.store === 'object') poolAdd(gg, 'store', id, gg.sec[s].stock, gg.sec[s].fresh);   // G11: بضاعة قسم غير صالح ترجع المخزن بصلاحيتها
      gg.sec[s].stock = 0; gg.sec[s].fresh = 100;
    }
  }
}

// «مفتوح كله» بس؛ كل الحدود من stageRect
function stageRect(gg) { const st = mmRuntime.stageOf(gg), q = mmRuntime.STAGES[st]; return { stage: st, x0: mmRuntime.X0, z0: mmRuntime.Z0, x1: q.x1, z1: q.z1, area: +((q.x1 - mmRuntime.X0) * (q.z1 - mmRuntime.Z0)).toFixed(1) }; }

function storRect(gg) { const l = Math.max(0, Math.min(4, mmRuntime.lvl(gg, 'store') | 0)), q = mmRuntime.STOR_STAGES[l]; return { level: l, w: q.w, x0: mmRuntime.X0 - q.w, x1: mmRuntime.X0, z0: q.z0, z1: q.z1, need: q.need, area: +(q.w * (q.z1 - q.z0)).toFixed(1) }; }

// آخر حالة مرسومة/متزامنة: للإضاءة والمناطق العالمية بس
// تحويل نقطة من إطار الوحدة (حول مركزها عند z=0.55) للإحداثيات العالمية
function bayP(b, dx, dz) {
  const a = mmRuntime.bayA(b), c = Math.cos(a), s = Math.sin(a);
  return [mmRuntime.bayX(b) + dx * c + dz * s, mmRuntime.bayZ(b) - dx * s + dz * c];
}

function tfOn(px, pz, a, ox, oz) { mmRuntime.TF = { px: px, pz: pz, a: a, c: Math.cos(a), s: Math.sin(a), ox: ox || 0, oz: oz || 0 }; }

function tfOff() { mmRuntime.TF = null; }

function tfp(x, z) {
  if (!mmRuntime.TF) return [x, z];
  const dx = x - mmRuntime.TF.px, dz = z - mmRuntime.TF.pz;
  return [mmRuntime.TF.px + mmRuntime.TF.ox + dx * mmRuntime.TF.c + dz * mmRuntime.TF.s, mmRuntime.TF.pz + mmRuntime.TF.oz - dx * mmRuntime.TF.s + dz * mmRuntime.TF.c];
}

function tfa(yaw) { return mmRuntime.TF ? (yaw || 0) + mmRuntime.TF.a : yaw; }

// ----- أقسام حرة: كل وحدة قسمين مستقلين، وأي صنف مناسب لنوعها في أي قسم -----
// النوع هو القيد الوحيد: رف خشب = ناشف، تلاجة عصاير = مشروبات (اللبن منها)،
// تلاجة لحوم وجبن = لحوم. نفس الصنف ينفع يتكرر في أقسام ورفوف كتير، وكل قسم
// له مخزونه وصلاحيته وسعته لوحده في g.sec[s]؛ مفيش مخزون عام للصنف خلاص.
function slotItem(g, s) { const id = g.slots[s]; if (!id || !mmRuntime.bayPlaced(g, s >> 1)) return null; const t = g.bays[s >> 1]; const it = mmRuntime.ITEMS[mmRuntime.IDX[id]]; return t && it && mmRuntime.BAY_TYPES[t].cat === it.cat ? it : null; }

function secOf(g, s) { return (g && g.sec && g.sec[s]) || { stock: 0, fresh: 100 }; }

function sectionsOf(g, id) { const r = []; for (let s = 0; s < (g.slots || []).length; s++) if (g.slots[s] === id && slotItem(g, s)) r.push(s); return r; }

// المعروض فعلًا في مرة واحدة على الأقسام، بدل sectionsOf لكل صنف
// (كانت ١٠٠ صنف × كل الأقسام في كل استدعاء pileItems/listedItems).
function displayedIds(g) {
  const r = new Set();
  for (let s = 0; s < (g.slots || []).length; s++) {
    const id = g.slots[s];
    if (!id || (g.listed && g.listed[id]) || r.has(id)) continue;   // المعروف في الكتالوج ما يحتاجش فحص عرض
    const it = slotItem(g, s); if (it) r.add(it.id);
  }
  return r;
}

// اللي في الكتالوج (والمعروض فعلًا حتى لو حفظ قديم ناسي يعلم عليه): ده اللي
// ينطلب ويتعاقد عليه ويتسعّر، سواء معروض أو لسه في كرتونة.
function listedItems(g) { const d = displayedIds(g); return mmRuntime.ITEMS.filter((it) => (g.listed && g.listed[it.id]) || d.has(it.id)); }

// اللي له خانة رف مخزن فيزيائية: الكتالوج كله + أي صنف له بضاعة في المخزن
function pileItems(g) { const d = displayedIds(g); return mmRuntime.ITEMS.filter((it) => (g.listed && g.listed[it.id]) || d.has(it.id) || (g.store && g.store[it.id] > 0)); }

function shelfStock(g, id) { return sectionsOf(g, id).reduce((a, s) => a + secOf(g, s).stock, 0); }

// '' لو الصنف ينفع يترص في القسم ده دلوقتي، وإلا سبب الرفض بالعربي
function sectionProblem(g, s, id) {
  const it = mmRuntime.ITEMS[mmRuntime.IDX[id]], t = g.bays[s >> 1];
  if (!it || !t || !mmRuntime.bayPlaced(g, s >> 1)) return 'مفيش رف موضوع هنا';
  const T = mmRuntime.BAY_TYPES[t];
  if (T.cat !== it.cat) return '🚫 ' + it.name + ' مكانه ' + ({ dry: 'رف عادي', drink: 'تلاجة عصاير', meat: 'تلاجة لحوم وجبن' }[it.cat]) + '، مش ' + T.name;
  const cur = slotItem(g, s);
  if (cur && cur.id !== id) return '🚫 القسم ده فيه ' + cur.name + ' · فضّيه من 🏪 تجهيز المحل الأول لو عايز تغيّره';
  if (cur && secOf(g, s).stock >= mmRuntime.capOf(g)) return 'القسم ده مليان (' + mmRuntime.capOf(g) + ') · جرّب قسم تاني';
  return '';
}

function canStock(g, s, id) { return !sectionProblem(g, s, id); }

// رص في قسم معيّن لحد سعته؛ الصلاحية متوسط مرجّح بالكمية (كرتونة جديدة = ١٠٠)
function addSection(g, s, n, fresh) {
  const q = g.sec[s]; if (!q || !(n > 0)) return 0;
  const put = Math.max(0, Math.min(Math.floor(n), mmRuntime.capOf(g) - q.stock));
  if (!put) return 0;
  const fr = Number.isFinite(+fresh) ? Math.max(0, Math.min(100, +fresh)) : 100;
  q.fresh = Math.max(0, Math.min(100, (q.fresh * q.stock + fr * put) / (q.stock + put)));
  q.stock += put; return put;
}

// أخد من قسم معيّن مع صلاحية اللي اتاخد، عشان أي رجوع يرجع بنفس الصلاحية
function takeSection(g, s, n) {
  const q = g.sec[s]; if (!q || !(n > 0)) return { qty: 0, fresh: 100 };
  const qty = Math.max(0, Math.min(Math.floor(n), q.stock)), fresh = q.fresh;
  q.stock -= qty; if (q.stock <= 0) { q.stock = 0; q.fresh = 100; }
  return { qty: qty, fresh: fresh };
}

// رجوع بضاعة لقسمها الأصلي لو لسه نفس الصنف، والباقي (أو الكل لو القسم اتغيّر)
// للمخزن: مفيش قطعة بتضيع ولا بتتنقل لقسم تاني من ورا اللاعب.
function returnUnits(g, id, qty, s, fresh) {
  qty = Math.max(0, Math.floor(qty || 0)); let put = 0;
  const cur = Number.isInteger(s) ? slotItem(g, s) : null;
  if (cur && cur.id === id) put = addSection(g, s, qty, fresh);
  if (qty - put > 0) poolAdd(g, 'store', id, qty - put, fresh);   // G11: الفائض للمخزن بصلاحيته
  return { shelf: put, store: qty - put };
}


// G11 (مرحلة 4): صلاحية المخزن (store) ومنطقة الاستلام (door) متتبعة كمتوسط
// مرجّح بالكمية لكل صنف في g.storeFresh/g.doorFresh (حقول إضافية متوافقة
// خلفيًا؛ حفظ قديم من غيرها = 100 لأن عمر البضاعة غير معروف أصلًا، ومن
// لحظة التحميل أي حركة تمر من هنا فلا تجديد صامت بعد كده). كل إضافة/أخذ
// من المخزن/الاستلام لازم يعدي على poolAdd/poolTake عشان الصلاحية ما تضيعش
// ولا تتجدد عند الرص.
function ensurePoolFresh(g) {
  if (!g) return g;
  if (!g.store || typeof g.store !== 'object') g.store = {};
  if (!g.door || typeof g.door !== 'object') g.door = {};
  if (!g.storeFresh || typeof g.storeFresh !== 'object') g.storeFresh = {};
  if (!g.doorFresh || typeof g.doorFresh !== 'object') g.doorFresh = {};
  return g;
}
function poolFresh(g, pool, id) {
  ensurePoolFresh(g);
  const q = Math.max(0, Math.floor(+(g[pool] || {})[id] || 0));
  const f = +(pool === 'store' ? g.storeFresh : g.doorFresh)[id];
  return q > 0 && Number.isFinite(f) ? Math.max(0, Math.min(100, f)) : 100;
}
function poolAdd(g, pool, id, qty, fresh) {
  ensurePoolFresh(g);
  qty = Math.max(0, Math.floor(qty || 0));
  if (!qty || mmRuntime.IDX[id] == null) return 0;
  const cur = Math.max(0, Math.floor(+g[pool][id] || 0));
  const fr = Number.isFinite(+fresh) ? Math.max(0, Math.min(100, +fresh)) : 100;
  const map = pool === 'store' ? g.storeFresh : g.doorFresh;
  map[id] = cur > 0 ? Math.max(0, Math.min(100, (poolFresh(g, pool, id) * cur + fr * qty) / (cur + qty))) : fr;
  g[pool][id] = cur + qty;
  return qty;
}
function poolTake(g, pool, id, qty) {
  ensurePoolFresh(g);
  const cur = Math.max(0, Math.floor(+g[pool][id] || 0));
  const n = Math.max(0, Math.min(Math.floor(qty || 0), cur));
  const fresh = poolFresh(g, pool, id);
  g[pool][id] = cur - n;
  if (g[pool][id] <= 0) { g[pool][id] = 0; (pool === 'store' ? g.storeFresh : g.doorFresh)[id] = 100; }
  return { qty: n, fresh: fresh };
}

// اختيار قسم معيّن لصنف: بيفضّل اللي فيه الكمية المطلوبة، بعده اللي فيه أي
// بضاعة، بعده أي قسم معروض. الطلب نفسه على الصنف الفريد، مش مرجّح بالمخزون؛
// random بيوزّع الزباين على الأقسام المكررة بالتساوي، ومن غيره اختيار ثابت
// (أو الأقرب لنقطة) عشان علامات الأونلاين ما ترفّش.
function pickSection(g, id, o) {
  o = o || {};
  const all = sectionsOf(g, id); if (!all.length) return -1;
  const stocked = all.filter((s) => secOf(g, s).stock > 0);
  const enough = o.qty ? stocked.filter((s) => secOf(g, s).stock >= o.qty) : [];
  const pool = enough.length ? enough : stocked.length ? stocked : (o.stockedOnly ? [] : all);
  if (!pool.length) return -1;
  if (o.random) return pool[Math.floor(Math.random() * pool.length)];
  if (Number.isFinite(o.x) && Number.isFinite(o.z)) return pool.slice().sort((a, b) => {
    const pa = bayP(a >> 1, (a & 1) ? 0.3 : -0.3, 0.95), pb = bayP(b >> 1, (b & 1) ? 0.3 : -0.3, 0.95);
    return Math.hypot(pa[0] - o.x, pa[1] - o.z) - Math.hypot(pb[0] - o.x, pb[1] - o.z);
  })[0];
  return pool[0];
}

function itemKey(k) { return typeof k === 'number' ? (mmRuntime.ITEMS[k] || {}).id : k; }   // رقم = ترتيب الكتالوج

// كراتين الاستلام: في النص الشرقي من منطقة الاستلام بره المحل (RECV)، خانة
// مميزة لكل صنف واصل (معروض أو لأ): ٨ خانات × ٣ صفوف × ٥ مستويات فوق بعض
// (٢٤×٥=١٢٠ خانة، تكفي الكتالوج كله ١٠٠ صنف من غير تصادم)،
// و[2] ارتفاع الخانة عشان التصويب يميّز المستويات. الحفظ نفسه (g.door) ما اتغيرش؛
// اللي اتغير مكانها الفيزيائي بس: بره بدل المنصة اللي كانت جوه.
function doorP(gg, k) {
  const id = itemKey(k), list = gg ? mmRuntime.ITEMS.filter((it) => (gg.door[it.id] || 0) > 0) : [];
  let i = list.findIndex((it) => it.id === id); if (i < 0) i = list.length;
  const per = 24, level = Math.min(4, Math.floor(i / per)), j = i % per;
  return [-7.95 + (j % 8) * 0.58, -15.8 - Math.floor(j / 8) * 0.6, 0.38 + level * 0.6];
}

// رفوف/تلاجات مشتراة لسه ما اتحطتش: وحدات فيزيائية في النص الغربي من منطقة
// الاستلام بره، ٣×٢ في الصف، والزيادة فوقها بإزاحة صغيرة (شراء بالجملة).
// وشها للجنوب (للشارع) عشان اللاعب يشيلها من ممر الرصيف ويدخل بيها البوابة.
function recvShelfP(gg, b) {
  const list = (gg && gg.unplaced) || [];
  let i = list.indexOf(b); if (i < 0) i = list.length;
  const stack = Math.floor(i / 6), j = i % 6;
  return [-12.2 + (j % 3) * 1.45 + stack * 0.16, -15.75 - Math.floor(j / 3) * 1.05 - stack * 0.08];
}

// خانات رفوف المخزن: خانة مميزة لكل صنف في الكتالوج (معروض أو لأ)، صفوف رفوف
// بينها ممرات وممر شرقي واسع لباب المخزن، ومستوى تاني فوق الأول لما الأصناف
// تكتر (أصغر مخزن: ١٠×٦×٢ = ١٢٠ خانة). [2] ارتفاع الخانة للتصويب.
function pileP(gg, k) {
  const id = itemKey(k), list = gg ? pileItems(gg) : [];
  let i = list.findIndex((it) => it.id === id); if (i < 0) i = list.length;
  const R = storRect(gg || {}), cols = Math.max(4, Math.floor((R.w - 1.7) / 0.48));
  const rows = [];
  for (let z = R.z0 + 0.7; z <= R.z1 - 0.55; z += 1.45) rows.push(+z.toFixed(2));
  if (!rows.length) rows.push(R.z0 + 0.8);
  const per = cols * rows.length, level = Math.floor(i / per), j = i % per;
  return [R.x0 + 0.55 + (j % cols) * 0.48, rows[Math.floor(j / cols)], 0.55 + level * 0.95];
}

function waitPt(slot, off, extra) {
  if (slot == null || slot < 0) return [0, mmRuntime.Z0 + 3];
  const b = slot >> 1, dx = ((slot & 1) ? 0.3 : -0.3) + (off || 0);
  return bayP(b, dx, (mmRuntime.WAIT_Z - 0.55) + (extra || 0));
}

function slotOf(g, id) { const r = sectionsOf(g, id); return r.length ? r[0] : -1; }

  return {
    init() {
mmRuntime.refOf = (id) => mmRuntime.ITEMS[mmRuntime.IDX[id]].price;
mmRuntime.costOf = (id) => mmRuntime.ITEMS[mmRuntime.IDX[id]].cost;
mmRuntime.doorX = (i) => -5.24 + i * 0.42;
mmRuntime.ITEMS = mmRuntime.CONFIG.items;
mmRuntime.IDX = Object.fromEntries(mmRuntime.ITEMS.map((it, i) => [it.id, i]));
mmRuntime.lvl = (g, id) => (g && g.up && g.up[id]) || 0;
mmRuntime.capOf = (g) => mmRuntime.CONFIG.shelfCaps[mmRuntime.lvl(g, 'shelf')];
mmRuntime.NS = 12;
mmRuntime.NB = 6;
mmRuntime.nItems = (g) => mmRuntime.NS;
mmRuntime.BAY_TYPES = { shelf: { cat: 'dry', name: 'رف عادي', ico: '🗄️', cost: 150, info: 'عيش · تفاح · شوكولاتة · رز' }, juice: { cat: 'drink', name: 'تلاجة عصاير', ico: '🧃', cost: 320, info: 'لبن · عصير · مية · كولا' }, meat: { cat: 'meat', name: 'تلاجة لحوم وجبن', ico: '🥩', cost: 380, info: 'جبنة · بيض · فراخ · سجق' } };
mmRuntime.CATN = { dry: 'رف عادي', drink: 'تلاجة عصاير', meat: 'تلاجة لحوم' };
mmRuntime.BPLACE = null;
// مكان كل رف الحر المحفوظ {x,z,a} — مش خانات
mmRuntime.bayX = (b) => (mmRuntime.BPLACE && mmRuntime.BPLACE[b]) ? mmRuntime.BPLACE[b].x : (mmRuntime.BAYP && mmRuntime.BAYP[b] != null) ? mmRuntime.BAYP[b] : (mmRuntime.BAY_L[b] ? mmRuntime.BAY_L[b][0] : (-4.9 + b * 1.45));
mmRuntime.slotX = (s) => mmRuntime.bayX(s >> 1) + ((s & 1) ? 0.3 : -0.3);
// ===== إحداثيات 2D للرفوف (خريطة 80×60) =====
// كل وحدة: [x, z, yaw] بالمتر من خريطة الهايبر ماركت المعتمدة.
mmRuntime.SC = 0.5;
// تصغير المساحة لربعها (80x60 -> 40x30) بنفس التوزيع
mmRuntime.BAY_L = [
  // خضار وفواكه (8)
  [-37, -19, 0], [-29.5, -19, 0], [-22, -19, 0], [-14.5, -19, 0],
  [-37, -13.3, 0], [-29.5, -13.3, 0], [-22, -13.3, 0], [-14.5, -13.3, 0],
  // ألبان وبيض (6)
  [33, -27, 0], [25.5, -27, 0], [18, -27, 0], [33, -21.3, 0], [25.5, -21.3, 0], [18, -21.3, 0],
  // بقالة معلبة (9)
  [-16, 7, 0], [-8.5, 7, 0], [-1, 7, 0], [-16, 11.7, 0], [-8.5, 11.7, 0], [-1, 11.7, 0],
  [-16, 16.4, 0], [-8.5, 16.4, 0], [-1, 16.4, 0],
  // وجبات خفيفة (9)
  [6, 7, 0], [13.5, 7, 0], [21, 7, 0], [6, 11.7, 0], [13.5, 11.7, 0], [21, 11.7, 0],
  [6, 16.4, 0], [13.5, 16.4, 0], [21, 16.4, 0],
  // لحوم ودواجن (4)
  [-37, 27, Math.PI], [-29.5, 27, Math.PI], [-22, 27, Math.PI], [-14.5, 27, Math.PI],
  // مجمدات (4)
  [6, 27, Math.PI], [13.5, 27, Math.PI], [21, 27, Math.PI], [28.5, 27, Math.PI],
  // مشروبات (4) على الحيطة الشرقية
  [38.5, -1, -Math.PI / 2], [38.5, 6.5, -Math.PI / 2], [38.5, 14, -Math.PI / 2], [38.5, 21.5, -Math.PI / 2],
].map((b) => [b[0] * mmRuntime.SC - (Math.abs(Math.abs(b[2]) - Math.PI / 2) < 0.1 ? 0.55 : 0), b[1] * mmRuntime.SC, b[2]]);
mmRuntime.NB = mmRuntime.BAY_L.length;
mmRuntime.NS = mmRuntime.NB * 2;
mmRuntime.BAY_Z = mmRuntime.BAY_L.map((b) => b[1]);
mmRuntime.BAY_A = mmRuntime.BAY_L.map((b) => b[2]);
mmRuntime.bayZ = (b) => (mmRuntime.BPLACE && mmRuntime.BPLACE[b]) ? mmRuntime.BPLACE[b].z : (mmRuntime.BAY_Z[b] != null ? mmRuntime.BAY_Z[b] : 0.55);
mmRuntime.bayA = (b) => (mmRuntime.BPLACE && mmRuntime.BPLACE[b]) ? mmRuntime.BPLACE[b].a : (mmRuntime.BAY_A[b] != null ? mmRuntime.BAY_A[b] : 0);
// المحمول في إيد اللاعب مش «موضوع»: slotItem/sectionsOf/shelfStock يستثنوه،
// فلا بيع ولا رص عامل ولا جمع أونلاين منه لحد ما يتحط مكانه تاني.
mmRuntime.bayPlaced = (gg, b) => !!(gg && gg.bays && gg.bays[b] && gg.hold !== b && !(gg.unplaced || []).includes(b));
mmRuntime.stageOf = (gg) => Math.max(0, Math.min(10, mmRuntime.lvl(gg, 'floor') | 0));
mmRuntime.floorOpen = (gg) => mmRuntime.stageOf(gg) >= 10;
mmRuntime.openX1 = (gg) => stageRect(gg).x1;
mmRuntime.openZ1 = (gg) => stageRect(gg).z1;
mmRuntime.listedCount = (gg) => gg && gg.listed ? Object.keys(gg.listed).filter((k) => gg.listed[k] && mmRuntime.IDX[k] != null).length : 0;
mmRuntime.CURG = null;
// ===== تحويل مؤقت لكل وحدة أثناء الرسم =====
mmRuntime.TF = null;
mmRuntime.doorS = (s) => -7.6 + (s % 22) * 0.42;
mmRuntime.pileS = (s) => mmRuntime.LX0 - 5.9 + (s % 13) * 0.42;
mmRuntime.levelsTotal = (g) => Object.entries(g.up || {}).reduce((a, [k, b]) => a + (k === 'floor' ? 0 : (+b || 0)), 0);
    },
  };
}
