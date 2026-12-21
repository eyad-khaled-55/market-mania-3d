// تحميل وحفظ ومسح حفظ القصة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_save(mmRuntime) {
  mmRuntime.loadSave = loadSave;
  mmRuntime.writeSave = writeSave;
  mmRuntime.clearSave = clearSave;

function storedSave() { try { return mmRuntime.sv ? mmRuntime.sv.load() : null; } catch (e) { return null; } }
function storedRev() { const sd = storedSave(); return sd && Number.isFinite(+sd.rev) ? Math.max(0, Math.floor(+sd.rev)) : 0; }
// حماية تعدد التبويبات: لو الحفظ المخزن أحدث من آخر مراجعة يعرفها التبويب ده،
// يبقى تبويب تاني حفظ تقدم أحدث، والكتابة/المسح من هنا ممنوعين لحد تحديث الصفحة.
function saveConflict() {
    if (storedRev() <= (mmRuntime.saveRev || 0)) return false;
    mmRuntime.saveConflict = true;
    if (mmRuntime.toast) mmRuntime.toast('⚠️ فيه تقدم أحدث اتحفظ من تبويب تاني · الحفظ من التبويب ده واقف عشان ما يمسحوش · حدّث الصفحة وكمل من الأحدث', 6500);
    return true;
  }

function loadSave() {
    const { sanitizeOrder, sanitizePending } = mmRuntime;
    try {
      const sd = storedSave();
      if (sd && sd.__corrupt) {   // JSON مكسور: رسالة واضحة، والحفظ ما يتمسحش لوحده
        mmRuntime.saveCorrupt = true;
        if (mmRuntime.toast) mmRuntime.toast('⚠️ الحفظ الموجود تالف ومش قادرين نقراه · ما اتمسحش، وبدء محل جديد هيستبدله باختيارك', 6500);
        return null;
      }
      if (sd && sd.cleared) { mmRuntime.saveRev = Math.max(0, Math.floor(+sd.rev) || 0); return null; }   // شاهد مسح: مفيش تقدم، بس المراجعة معروفة
      if (!sd || typeof sd !== 'object' || Array.isArray(sd) || !Number.isFinite(+sd.day) || !Number.isFinite(+sd.coins)) return null;
      mmRuntime.saveRev = Number.isFinite(+sd.rev) ? Math.max(0, Math.floor(+sd.rev)) : 0;   // حفظ قديم من غير rev = صفر
      mmRuntime.saveConflict = false;
      sd.day = Math.max(1, Math.floor(+sd.day)); sd.coins = Math.round(+sd.coins);
      const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : undefined;
      ['up','sl','v2','listed','room','soldAll','pos','staff','stock','prices','store','door','storeFresh','doorFresh','ds','maint','payStat','supply','cart'].forEach((k) => { sd[k] = obj(sd[k]); });
      // سلة الطلب حقل اختياري جديد: حفظ قديم من غيرها = سلة فاضية، والكمية/الصنف الغلط يتشال
      sd.cart = Object.fromEntries(Object.entries(sd.cart || {}).filter(([id, q]) => mmRuntime.IDX[id] != null && Math.floor(+q) > 0).map(([id, q]) => [id, Math.min(1e9, Math.floor(+q))]));
      ['bays','slots','sec','bpos','bplace','unplaced','roster'].forEach((k) => { if (!Array.isArray(sd[k])) delete sd[k]; });   // syncBays بينضف من غير أي اقتطاع
      sd.shopOpen = sd.shopOpen === true;
      sd.orders = Array.isArray(sd.orders) ? sd.orders.slice(0, 1000).map(sanitizeOrder).filter(Boolean) : [];
      sd.courier = sanitizeOrder(sd.courier);
      sd.hist = Array.isArray(sd.hist) ? sd.hist.filter((r) => r && typeof r === 'object').slice(-14) : [];
      sd.evLog = Array.isArray(sd.evLog) ? sd.evLog : [];
      ['loss','extra','thefts','caught','tips','dayCoins','served','walkouts'].forEach((k) => { sd[k] = Number.isFinite(+sd[k]) ? +sd[k] : 0; });
      sd.pending = sanitizePending(sd.pending);
      sd.phase = sd.phase === 'playing' ? 'playing' : 'dayEnd';   // حفظ قديم من غير phase = آخر يوم زي ما كان
      sd.timeLeft = Number.isFinite(+sd.timeLeft) ? mmRuntime.clamp(+sd.timeLeft, 0, mmRuntime.CONFIG.daySeconds) : mmRuntime.CONFIG.daySeconds;
      sd.closing = sd.closing === true; sd.failing = false;   // failing القديمة ما تقفلش ولا توقف أي حاجة
      sd.walkouts = Math.max(0, Math.floor(sd.walkouts || 0));
      if (!Number.isFinite(+sd.walkoutFineGroups)) { sd.walkoutFineGroups = Math.floor(sd.walkouts / mmRuntime.CONFIG.walkoutGroup); sd.walkoutFines = 0; }
      else { sd.walkoutFineGroups = Math.max(0, Math.floor(+sd.walkoutFineGroups)); sd.walkoutFines = Number.isFinite(+sd.walkoutFines) ? Math.max(0, +sd.walkoutFines) : 0; }
      sd.placementPaused = sd.placementPaused === true;
      // تنقية الحفظ الجزئي/القديم/التالف: القيم السليمة تعدي زي ما هي بالظبط،
      // والغلط (ناقص/نصي/سالب/ضخم) يرجع افتراضي أو يتفلتر بدل ما يكسّر الواجهة.
      const num = (v) => typeof v === 'number' && Number.isFinite(v) ? v : null;
      const QTY = 1e12;
      // مستويات الترقيات: قائمة بيضاء من CONFIG وحصر بعدد التكاليف،
      // فحفظ تالف (shelf=3) ما يخليش capOf undefined ولا السرعات NaN.
      sd.up = Object.fromEntries((mmRuntime.CONFIG.upgrades || []).map((u) => {
        const v = num(sd.up && sd.up[u.id]);
        return [u.id, v == null ? 0 : mmRuntime.clamp(Math.floor(v), 0, u.costs.length)];
      }).filter(([, v]) => v > 0));
      sd.day = Math.min(sd.day, 100000); sd.coins = mmRuntime.clamp(sd.coins, -1e12, 1e12);
      ['loss', 'extra', 'thefts', 'caught', 'tips', 'dayCoins', 'served'].forEach((k) => { sd[k] = mmRuntime.clamp(sd[k] || 0, -1e12, 1e12); });
      // حدث اليوم والتعليم: يتحفظوا ويتنقوا بدل ما إعادة التحميل تلغيهم
      const evOk = (e) => e && typeof e === 'object' && ['hike', 'promo', 'fridge'].includes(e.type);
      sd.evPlan = evOk(sd.evPlan) && num(sd.evPlan.at) != null
        ? { type: sd.evPlan.type, at: mmRuntime.clamp(sd.evPlan.at, 0, mmRuntime.CONFIG.daySeconds), fired: sd.evPlan.fired === true } : null;
      sd.ev = evOk(sd.ev) ? { type: sd.ev.type, left: Math.max(0, num(sd.ev.left) || 0), fix: Math.max(0, num(sd.ev.fix) || 0), tech: Math.max(0, num(sd.ev.tech) || 0), done: sd.ev.done === true, fixing: sd.ev.fixing === true } : null;
      sd.costMul = num(sd.costMul) == null ? 1 : mmRuntime.clamp(sd.costMul, 0.1, 10);
      sd.tut = sd.tut && typeof sd.tut === 'object' && Number.isInteger(sd.tut.step)
        ? { step: mmRuntime.clamp(sd.tut.step, 0, 6), ordered: !!sd.tut.ordered, placed: !!sd.tut.placed, priced: !!sd.tut.priced, sold: !!sd.tut.sold } : null;
      sd.spoiled = Math.max(0, Math.floor(num(sd.spoiled) || 0)); sd.missed = Math.max(0, Math.floor(num(sd.missed) || 0));
      const ps = sd.payStat || {};
      sd.payStat = Object.fromEntries(['cash', 'card', 'wallet'].map((k) => {
        const q = ps[k] && typeof ps[k] === 'object' ? ps[k] : {};
        return [k, { n: Math.max(0, Math.floor(num(q.n) || 0)), s: Math.max(0, num(q.s) || 0) }];
      }));
      sd.salesLog = (Array.isArray(sd.salesLog) ? sd.salesLog : [])
        .filter((x) => x && typeof x === 'object' && ['cash', 'card', 'wallet'].includes(x.m) && num(x.t) != null && x.t >= 0 && num(x.n) != null && x.n >= 0)
        .map((x) => ({ m: x.m, t: x.t, n: Math.floor(x.n) })).slice(-12);
      sd.hist = sd.hist.map((r) => ({ d: Math.max(1, Math.floor(num(r.d) || 1)), rev: Math.max(0, num(r.rev) || 0),
        srv: Math.max(0, Math.floor(num(r.srv) || 0)), net: num(r.net) || 0, lost: Math.max(0, Math.floor(num(r.lost) || 0)) }));
      sd.evLog = sd.evLog.filter((x) => typeof x === 'string').map((x) => x.slice(0, 300)).slice(-20);
      if (sd.prices) Object.keys(sd.prices).forEach((id) => {
        const it = mmRuntime.ITEMS[mmRuntime.IDX[id]], v = num(sd.prices[id]);
        if (!it || v == null || v <= 0) delete sd.prices[id];   // يرجع لسعر fresh الافتراضي
        else sd.prices[id] = mmRuntime.clamp(v, 1, Math.round(it.price * mmRuntime.E.priceMaxMul));
      });
      ['store', 'door'].forEach((k) => { if (sd[k]) Object.keys(sd[k]).forEach((id) => {
        const v = num(sd[k][id]);
        if (mmRuntime.IDX[id] == null) delete sd[k][id];
        else sd[k][id] = v == null ? 0 : Math.min(QTY, Math.max(0, Math.floor(v)));
      }); });
      // G11: صلاحية مخزن/استلام (حقلان إضافيان؛ غيابهما في حفظ قديم = 100)
      ['storeFresh', 'doorFresh'].forEach((k) => { if (sd[k]) Object.keys(sd[k]).forEach((id) => {
        const v = num(sd[k][id]);
        if (mmRuntime.IDX[id] == null || v == null) delete sd[k][id];
        else sd[k][id] = mmRuntime.clamp(v, 0, 100);
      }); });
      if (sd.soldAll) Object.keys(sd.soldAll).forEach((id) => {
        const v = num(sd.soldAll[id]);
        if (mmRuntime.IDX[id] == null || v == null || v <= 0) delete sd.soldAll[id];
        else sd.soldAll[id] = Math.min(QTY, Math.floor(v));
      });
      if (sd.ds) {
        ['cogs', 'refused', 'stockouts', 'net', 'rescued'].forEach((k) => { if (sd.ds[k] != null && num(sd.ds[k]) == null) delete sd.ds[k]; });
        if (sd.ds.sold && typeof sd.ds.sold === 'object') Object.keys(sd.ds.sold).forEach((id) => {
          const v = num(sd.ds.sold[id]);
          if (mmRuntime.IDX[id] == null || v == null || v <= 0) delete sd.ds.sold[id];
          else sd.ds.sold[id] = Math.min(QTY, Math.floor(v));
        }); else delete sd.ds.sold;
        const fx = sd.ds.fixed;
        if (fx != null && !(fx && typeof fx === 'object' && ['rent', 'power', 'wages', 'total'].every((k) => num(fx[k]) != null))) delete sd.ds.fixed;
        // G10: مجمّع فرق مورد مؤجل (حقل إضافي اختياري؛ غيابه في حفظ قديم = صفر،
        // لأن فرق طلباته القديمة اتحسب يوم الشراء أصلًا فلا حساب مرتين)
        if (sd.ds.supplyExtra && typeof sd.ds.supplyExtra === 'object' && !Array.isArray(sd.ds.supplyExtra)) {
          sd.ds.supplyExtra = Object.fromEntries(Object.entries(sd.ds.supplyExtra)
            .filter(([id, e]) => mmRuntime.IDX[id] != null && e && typeof e === 'object' && num(e.amt) != null && num(e.units) != null && e.units > 0)
            .map(([id, e]) => [id, { amt: mmRuntime.clamp(Math.round(e.amt), -1e12, 1e12), units: Math.min(QTY, Math.floor(e.units)) }]));
        } else delete sd.ds.supplyExtra;
        const gl = sd.ds.goal, gt = mmRuntime.CONFIG.goals || {};
        if (gl != null) sd.ds.goal = gl && typeof gl === 'object' && gt[gl.type] && num(gl.target) != null && gl.target > 0 && num(gl.reward) != null
          ? { type: gl.type, target: Math.min(gl.target, 1e6), reward: mmRuntime.clamp(Math.round(gl.reward), 0, 1e6), done: gl.done === true, failed: gl.failed === true }
          : undefined;
        if (sd.ds.goal === undefined) delete sd.ds.goal;
      }
      // سقف ضخم لأطوال المصفوفات: لعب طبيعي بلا حد عمليًا (المحل كله ١٢٠٠م²)،
      // وحفظ تالف بأطوال/فهارس عملاقة ما يجمّدش syncBays ولا الرسم.
      const BAY_CAP = 20000;
      if (Array.isArray(sd.bays)) sd.bays = sd.bays.slice(0, BAY_CAP);
      if (Array.isArray(sd.bpos)) sd.bpos = sd.bpos.slice(0, BAY_CAP);
      if (Array.isArray(sd.bplace)) sd.bplace = sd.bplace.slice(0, BAY_CAP);
      if (Array.isArray(sd.slots)) sd.slots = sd.slots.slice(0, BAY_CAP * 2);
      if (Array.isArray(sd.sec)) sd.sec = sd.sec.slice(0, BAY_CAP * 2).map((q) => q && typeof q === 'object'
        ? { stock: Math.min(QTY, Math.max(0, Math.floor(num(q.stock) || 0))), fresh: num(q.fresh) == null ? 100 : mmRuntime.clamp(q.fresh, 0, 100) }
        : { stock: 0, fresh: 100 });
      if (Array.isArray(sd.unplaced)) sd.unplaced = sd.unplaced.filter((b) => Number.isInteger(b) && b >= 0 && b < BAY_CAP).slice(0, BAY_CAP);
      if (Array.isArray(sd.roster)) sd.roster = sd.roster.slice(0, 10000);
      return sd;
    } catch (e) { return null; }
  }

function writeSave(boundary) {
    const { syncBays, ensureV2, sanitizePending, ensureSupply } = mmRuntime;
    if (!mmRuntime.sv || mmRuntime.runMode !== 'story') return false;
    // قاعدة الحفظ: نهاية اليوم بس، أو لقطة حدّ اليوم من nextDay (بداية اليوم
    // بعد تطبيق المعلقات). أي كتابة وسط اليوم ممنوعة: الخروج وسط اليوم
    // يرجّع اللاعب لبداية اليوم، ومفيش Auto-save ولا حفظ عند إخفاء التبويب.
    if (mmRuntime.g.phase !== 'dayEnd' && !boundary) return false;
    if (saveConflict()) { if (mmRuntime.g.phase === 'dayEnd') mmRuntime.dayEndSave = false; return false; }
    const rev = (mmRuntime.saveRev || 0) + 1;
    syncBays(mmRuntime.g); mmRuntime.g.failing = false;
    // بضاعة في الإيد (كرتونة اللاعب/العمال وسلال الزباين) مش بتتحفظ كحالة
    // لوحدها: في لقطة الحفظ بس ترجع لنسخة المخزن، فإعادة التحميل ما تضيّعهاش
    // واللعب الحي ما يتلمسش. بضاعة الأونلاين المتجمعة محفوظة في v2 زي ما هي.
    const storeSnap = Object.assign({}, mmRuntime.g.store);
    const storeFreshSnap = Object.assign({}, mmRuntime.g.storeFresh || {});
    const back = (id, qty, fresh) => { qty = Math.max(0, Math.floor(qty || 0)); if (qty > 0 && mmRuntime.IDX[id] != null) {
      const cur = Math.max(0, Math.floor(storeSnap[id] || 0));
      const curFr = cur > 0 && Number.isFinite(+storeFreshSnap[id]) ? +storeFreshSnap[id] : 100;
      const fr = Number.isFinite(+fresh) ? Math.max(0, Math.min(100, +fresh)) : 100;
      storeFreshSnap[id] = cur > 0 ? (curFr * cur + fr * qty) / (cur + qty) : fr;
      storeSnap[id] = cur + qty;
    } };
    back(mmRuntime.player.carry, mmRuntime.player.carryQty, mmRuntime.player.carryFresh);
    Object.values(mmRuntime.g.agents || {}).forEach((a) => { if (a) back(a.id, a.qty, a.fresh); });
    (mmRuntime.actors || []).forEach((a) => { (a.basket || []).forEach((b) => back(b.id, b.qty, b.fresh)); if (a.stolen) back(a.stolen.id, a.stolen.qty, a.stolen.fresh); });
    let ok = false;
    try { ok = mmRuntime.sv.save({ v: 6, r4: 1, rev: rev, savedAt: Date.now(), maint: mmRuntime.g.maint, broomHeld: !!mmRuntime.g.broomHeld, payStat: mmRuntime.g.payStat, salesLog: mmRuntime.g.salesLog, v2: ensureV2(mmRuntime.g), hist: mmRuntime.g.hist, soldAll: mmRuntime.g.soldAll, bays: mmRuntime.g.bays, bpos: mmRuntime.g.bpos, bplace: mmRuntime.g.bplace, shopOpen: !!mmRuntime.g.shopOpen, pendingHold: null, unplaced: mmRuntime.g.unplaced.slice(), placementPaused: !!mmRuntime.g.placementPaused, pending: sanitizePending(mmRuntime.g.pending), phase: mmRuntime.g.phase === 'playing' ? 'playing' : 'dayEnd', timeLeft: mmRuntime.g.timeLeft, closing: !!mmRuntime.g.closing, failing: false, room: mmRuntime.g.room, slots: mmRuntime.g.slots, sec: mmRuntime.g.sec.map((q) => ({ stock: q.stock, fresh: q.fresh })), listed: mmRuntime.g.listed, sl: mmRuntime.g.staffLv, pos: mmRuntime.g.pos, staff: mmRuntime.g.staff, roster: mmRuntime.g.roster, staffSeq: mmRuntime.g.staffSeq, supply: ensureSupply(), courier: mmRuntime.g.courier ? { eta: 0, items: mmRuntime.g.courier.items, supplier: mmRuntime.g.courier.supplier, contractId: mmRuntime.g.courier.contractId, invoice: mmRuntime.g.courier.invoice, delivered: !!mmRuntime.g.courier.delivered } : null, loss: mmRuntime.g.loss, extra: mmRuntime.g.extra, thefts: mmRuntime.g.thefts, caught: mmRuntime.g.caught, tips: mmRuntime.g.tips, evLog: mmRuntime.g.evLog, ev: mmRuntime.g.ev, evPlan: mmRuntime.g.evPlan, costMul: mmRuntime.g.costMul, tut: mmRuntime.g.tut, spoiled: mmRuntime.g.spoiled, missed: mmRuntime.g.missed, day: mmRuntime.g.day, coins: mmRuntime.g.coins, up: mmRuntime.g.up, stock: Object.fromEntries(mmRuntime.ITEMS.map((it) => [it.id, mmRuntime.shelfStock(mmRuntime.g, it.id)])),   // إجمالي للتوافق بس؛ sec هي الأصل
 dayCoins: mmRuntime.g.dayCoins, served: mmRuntime.g.served, walkouts: mmRuntime.g.walkouts, walkoutFineGroups: mmRuntime.g.walkoutFineGroups || 0, walkoutFines: mmRuntime.g.walkoutFines || 0, prices: mmRuntime.g.prices, store: storeSnap, storeFresh: storeFreshSnap, doorFresh: Object.assign({}, mmRuntime.g.doorFresh || {}), cart: Object.assign({}, mmRuntime.g.cart), door: mmRuntime.g.door, orders: mmRuntime.g.orders, ds: { cogs: mmRuntime.g.cogs, refused: mmRuntime.g.refused, stockouts: mmRuntime.g.stockouts, fixed: mmRuntime.g.fixed, net: mmRuntime.g.net, rescued: mmRuntime.g.rescued, sold: mmRuntime.g.sold, goal: mmRuntime.g.goal, supplyExtra: mmRuntime.g.supplyExtra || {} } }) === true; } catch (e) { ok = false; }
    if (ok) mmRuntime.saveRev = rev;
    else if (mmRuntime.toast) mmRuntime.toast('⚠️ الحفظ ما اتكتبش في المتصفح · مساحة التخزين مليانة أو محظورة · فضّي مساحة وجرّب الحفظ تاني من شاشة الليل', 6500);
    if (mmRuntime.g.phase === 'dayEnd') mmRuntime.dayEndSave = ok;
    return ok;
  }

function clearSave() {
    if (!mmRuntime.sv || mmRuntime.runMode !== 'story') return false;
    if (saveConflict()) return false;   // تبويب قديم ما يمسحش تقدم أحدث
    // شاهد مسح برقم مراجعة بدل حذف المفتاح: الحذف كان هيصفّر المراجعة
    // ويسمح لتبويب قديم يكتب فوق محل جديد. الشاهد مفيهوش أي تقدم.
    const rev = (mmRuntime.saveRev || 0) + 1;
    let ok = false;
    try { ok = mmRuntime.sv.save({ cleared: true, rev: rev, savedAt: Date.now() }) === true; } catch (e) { ok = false; }
    if (ok) mmRuntime.saveRev = rev;
    else if (mmRuntime.toast) mmRuntime.toast('⚠️ مسح الحفظ ما نجحش في المتصفح · مساحة التخزين مليانة أو محظورة', 6500);
    return ok;
  }

  return {
    init() {
    const { opts } = mmRuntime;
// ---------- حفظ ----------
mmRuntime.sv = opts.save || null;
mmRuntime.saveRev = 0; mmRuntime.saveConflict = false; mmRuntime.saveCorrupt = false;
window.addEventListener('storage', (e) => {
      if (e.key !== mmRuntime.CONFIG.saveKey || !e.newValue) return;
      try { const sd = JSON.parse(e.newValue); if (sd && Number.isFinite(+sd.rev) && +sd.rev > (mmRuntime.saveRev || 0)) {
        mmRuntime.saveConflict = true;
        if (mmRuntime.toast) mmRuntime.toast('⚠️ اللعبة اتحفظت من تبويب تاني بتقدم أحدث · الحفظ من التبويب ده هيقف عشان ما يمسحوش · حدّث الصفحة وكمل من الأحدث', 6500);
      } } catch (err) {}
    });
    },
  };
}
