// تحميل وحفظ ومسح حفظ القصة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_save(mmRuntime) {
  mmRuntime.loadSave = loadSave;
  mmRuntime.writeSave = writeSave;
  mmRuntime.clearSave = clearSave;

function loadSave() {
    const { sanitizeOrder, sanitizePending } = mmRuntime;
    try {
      const sd = mmRuntime.sv ? mmRuntime.sv.load() : null;
      if (!sd || typeof sd !== 'object' || Array.isArray(sd) || !Number.isFinite(+sd.day) || !Number.isFinite(+sd.coins)) return null;
      sd.day = Math.max(1, Math.floor(+sd.day)); sd.coins = Math.round(+sd.coins);
      const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : undefined;
      ['up','sl','v2','listed','room','soldAll','pos','staff','stock','prices','store','door','ds','maint','payStat','supply'].forEach((k) => { sd[k] = obj(sd[k]); });
      ['bays','slots','sec','bpos','bplace','unplaced','roster'].forEach((k) => { if (!Array.isArray(sd[k])) delete sd[k]; });   // syncBays بينضف من غير أي اقتطاع
      sd.shopOpen = sd.shopOpen === true;
      sd.orders = Array.isArray(sd.orders) ? sd.orders.map(sanitizeOrder).filter(Boolean) : [];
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
      return sd;
    } catch (e) { return null; }
  }

function writeSave() {
    const { syncBays, ensureV2, sanitizePending, ensureSupply } = mmRuntime;
    if (!mmRuntime.sv || mmRuntime.runMode !== 'story') return false;
    syncBays(mmRuntime.g); mmRuntime.g.failing = false;
    let ok = false;
    try { ok = mmRuntime.sv.save({ v: 6, r4: 1, maint: mmRuntime.g.maint, broomHeld: !!mmRuntime.g.broomHeld, payStat: mmRuntime.g.payStat, salesLog: mmRuntime.g.salesLog, v2: ensureV2(mmRuntime.g), hist: mmRuntime.g.hist, soldAll: mmRuntime.g.soldAll, bays: mmRuntime.g.bays, bpos: mmRuntime.g.bpos, bplace: mmRuntime.g.bplace, shopOpen: !!mmRuntime.g.shopOpen, pendingHold: null, unplaced: mmRuntime.g.unplaced.slice(), placementPaused: !!mmRuntime.g.placementPaused, pending: sanitizePending(mmRuntime.g.pending), phase: mmRuntime.g.phase === 'playing' ? 'playing' : 'dayEnd', timeLeft: mmRuntime.g.timeLeft, closing: !!mmRuntime.g.closing, failing: false, room: mmRuntime.g.room, slots: mmRuntime.g.slots, sec: mmRuntime.g.sec.map((q) => ({ stock: q.stock, fresh: q.fresh })), listed: mmRuntime.g.listed, sl: mmRuntime.g.staffLv, pos: mmRuntime.g.pos, staff: mmRuntime.g.staff, roster: mmRuntime.g.roster, staffSeq: mmRuntime.g.staffSeq, supply: ensureSupply(), courier: mmRuntime.g.courier ? { eta: 0, items: mmRuntime.g.courier.items, supplier: mmRuntime.g.courier.supplier, contractId: mmRuntime.g.courier.contractId, invoice: mmRuntime.g.courier.invoice } : null, loss: mmRuntime.g.loss, extra: mmRuntime.g.extra, thefts: mmRuntime.g.thefts, caught: mmRuntime.g.caught, tips: mmRuntime.g.tips, evLog: mmRuntime.g.evLog, day: mmRuntime.g.day, coins: mmRuntime.g.coins, up: mmRuntime.g.up, stock: Object.fromEntries(mmRuntime.ITEMS.map((it) => [it.id, mmRuntime.shelfStock(mmRuntime.g, it.id)])),   // إجمالي للتوافق بس؛ sec هي الأصل
 dayCoins: mmRuntime.g.dayCoins, served: mmRuntime.g.served, walkouts: mmRuntime.g.walkouts, walkoutFineGroups: mmRuntime.g.walkoutFineGroups || 0, walkoutFines: mmRuntime.g.walkoutFines || 0, prices: mmRuntime.g.prices, store: mmRuntime.g.store, door: mmRuntime.g.door, orders: mmRuntime.g.orders, ds: { cogs: mmRuntime.g.cogs, refused: mmRuntime.g.refused, stockouts: mmRuntime.g.stockouts, fixed: mmRuntime.g.fixed, net: mmRuntime.g.net, rescued: mmRuntime.g.rescued, sold: mmRuntime.g.sold, goal: mmRuntime.g.goal } }) === true; } catch (e) { ok = false; }
    if (mmRuntime.g.phase === 'dayEnd') mmRuntime.dayEndSave = ok;
    return ok;
  }

function clearSave() { try { if (mmRuntime.sv && mmRuntime.runMode === 'story') mmRuntime.sv.clear(); } catch (e) {} }

  return {
    init() {
    const { opts } = mmRuntime;
// ---------- حفظ ----------
mmRuntime.sv = opts.save || null;
    },
  };
}
