// حالة اللعبة واللاعب وإنشاء يوم جديد.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_state(mmRuntime) {
  mmRuntime.planEvent = planEvent;
  mmRuntime.fresh = fresh;
  mmRuntime.setPanel = setPanel;
  mmRuntime.hidePanel = hidePanel;

function planEvent(day) {
    const C = mmRuntime.CONFIG.events;
    if (day < C.startDay || Math.random() > C.chance) return null;
    const r = Math.random(), type = r < 0.5 ? 'hike' : 'promo';
    const f = type === 'hike' ? mmRuntime.rand(0.10, 0.22) : mmRuntime.rand(0.28, 0.6);
    return { type: type, at: mmRuntime.CONFIG.daySeconds * (1 - f), fired: false };
  }

function fresh(day, coins, up) {
    const { makeGoal, supplyFresh, v2Fresh, syncBays } = mmRuntime;
    const gg = { staff: { restock: false, cashier: false, door: false, organizer: false }, os: null, hist: [], ev: null, evPlan: null, evLog: [], costMul: 1, loss: 0, extra: 0, thefts: 0, caught: 0, tips: 0, blink: 0, rs: null, gd: null, spoiled: 0, goal: makeGoal(day), goalPaid: 0, tut: null, up: Object.assign({}, up || {}), c1: { cust: null, t: 0, total: 0 }, c2: { cust: null, t: 0 }, roster: [], staffSeq: 1, agents: {}, supply: supplyFresh(), helperT: 0, phase: 'playing', closing: false, failing: false, day: day, coins: coins, dayCoins: 0, served: 0, missed: 0, walkouts: 0, walkoutFineGroups: 0, walkoutFines: 0, unplaced: [], placementPaused: false, timeLeft: mmRuntime.CONFIG.daySeconds, spawnIn: 1.4,
      // مخزون كل قسم لوحده: الأقسام الأربعة الابتدائية بس فيها بضاعة بداية،
      // وأي صنف يتضاف أو يتعرض بعد كده يبدأ من صفر (مفيش ٣ قطع هدية خفية)
      sec: (() => { const a = Array.from({ length: mmRuntime.NS }, () => ({ stock: 0, fresh: 100 })); [0, 1, 2, 4].forEach((s) => { if (a[s]) a[s].stock = mmRuntime.CONFIG.startStock; }); return a; })(),
      prices: Object.fromEntries(mmRuntime.ITEMS.map((it) => [it.id, it.price])),
      store: Object.fromEntries(mmRuntime.ITEMS.map((it, i) => [it.id, i < mmRuntime.CONFIG.startItems ? mmRuntime.E.startStoreCartons * mmRuntime.E.cartonSize : 0])),
      door: Object.fromEntries(mmRuntime.ITEMS.map((it) => [it.id, 0])),
      storeFresh: Object.fromEntries(mmRuntime.ITEMS.map((it) => [it.id, 100])), doorFresh: Object.fromEntries(mmRuntime.ITEMS.map((it) => [it.id, 100])),   // G11: صلاحية مخزن/استلام
      orders: [], cart: {}, courier: null, cogs: 0, supplyExtra: {}, refused: 0, stockouts: 0, sold: {}, fixed: null, net: 0, rescued: 0,   // supplyExtra: فرق مورد مؤجل لحد البيع/الفقد (G10)
      staffLv: {}, bays: (() => { const a = new Array(mmRuntime.NB).fill(null); a[0] = 'shelf'; a[1] = 'juice'; a[2] = 'meat'; return a; })(), slots: (() => { const a = new Array(mmRuntime.NS).fill(null); a[0] = 'bread'; a[1] = 'apple'; a[2] = 'milk'; a[4] = 'cheese'; return a; })(), listed: { bread: 1, milk: 1, apple: 1, cheese: 1 }, room: { w: 0 }, shopOpen: false, bpos: mmRuntime.BAY_L.map((b) => b[0]), bplace: mmRuntime.BAY_L.map((b) => ({ x: b[0], z: b[1], a: b[2] })), pos: { accept: { cash: true, card: true, wallet: true } }, payStat: { cash: { n: 0, s: 0 }, card: { n: 0, s: 0 }, wallet: { n: 0, s: 0 } }, salesLog: [],
      r4: 1, pending: [], maint: { lamp: -1, belt: false, fridge: false, t: 110 }, broomHeld: false, v2: v2Fresh(day), till: { cust: null, state: 'idle', want: null, lines: [], total: 0, scanI: 0, scanT: 0, method: null, t: 0, flash: 0, drawer: 0, receipt: 0, led: 'green', doneT: 0, lastTotal: 0 } }; syncBays(gg); return gg;
  }

function setPanel(html) {
    const { releasePointerLock } = mmRuntime; releasePointerLock(); mmRuntime.panel.innerHTML = html; mmRuntime.panel.classList.remove('menu');
    // واجهة بس: كل زر نوعه button صراحة (لا submit ضمني)، ودخول هادي للقائمة
    mmRuntime.panel.querySelectorAll('button:not([type])').forEach((b) => { b.type = 'button'; });
    mmRuntime.panel.classList.remove('mm-in'); void mmRuntime.panel.offsetWidth; mmRuntime.panel.classList.add('on', 'mm-in'); }

function hidePanel() { mmRuntime.panel.classList.remove('on'); }

  return {
    init() {
    const { update, newCustomer, writeSave, navPath, grabShelf, dropShelf, nearRow, holdSpotFree, holdTargetX, walkable } = mmRuntime;
mmRuntime.best = 0;
try { mmRuntime.best = +mmRuntime.store.get() || 0; } catch (e) { mmRuntime.best = 0; }
mmRuntime.W = 340;
mmRuntime.H = 200;
mmRuntime.dpr = 1;
mmRuntime.bgGrad = null;
mmRuntime.narrow = false;
mmRuntime.dismissed = false;
mmRuntime.vignette = null;
// ---------- حالة اللعبة ----------
mmRuntime.g = undefined;
mmRuntime.actors = [];
mmRuntime.floats = [];
mmRuntime.clock = 0;
mmRuntime.nextId = 1;
mmRuntime.queueSeq = 0;
// خطاف اختبار (مش بيأثر على اللعب)
  window.__mmt = { g: () => mmRuntime.g, actors: () => mmRuntime.actors, update: (dt) => update(dt), spawn: (k) => newCustomer(k), save: () => writeSave(), nav: (a2, b2, c2, d2) => navPath(a2, b2, c2, d2), p: () => mmRuntime.player, grab: (b2) => grabShelf(b2), drop: () => dropShelf(), nr: () => nearRow(), free: (x) => holdSpotFree(x), hx: () => holdTargetX(), hold: () => mmRuntime.holdBay, bayX: (b2) => mmRuntime.bayX(b2), bayZ: (b2) => mmRuntime.bayZ(b2), bayA: (b2) => mmRuntime.bayA(b2), walk: (x, z) => walkable(x, z), C: { TILL_X: mmRuntime.TILL_X, TILL_Z: mmRuntime.TILL_Z, TILL_W: mmRuntime.TILL_W, TILL_D: mmRuntime.TILL_D, TILL2_X: mmRuntime.TILL2_X, TILL2_Z: mmRuntime.TILL2_Z, GATE: mmRuntime.GATE, FRIDGE: mmRuntime.FRIDGE, ISLAND: mmRuntime.ISLAND, X0: mmRuntime.X0, X1: mmRuntime.X1, Z0: mmRuntime.Z0, Z1: mmRuntime.Z1, ENTRY_IN: mmRuntime.ENTRY_IN, ENTRY_OUT: mmRuntime.ENTRY_OUT, SERVICE_SPOT: mmRuntime.SERVICE_SPOT, QUEUE_SPOTS: mmRuntime.QUEUE_SPOTS, get NB() { return mmRuntime.NB; }, get NS() { return mmRuntime.NS; } } };
mmRuntime.look = { pitch: 0 };
mmRuntime.ovMix = 1;
mmRuntime.handTap = 0;
mmRuntime.tapX = 0;
mmRuntime.tapY = 0;
mmRuntime.angd = (a, b) => ((a - b + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
mmRuntime.player = { x: mmRuntime.MGMT_SPOT[0], z: mmRuntime.MGMT_SPOT[1], yaw: Math.PI, phase: 0, moving: false, carry: null, carryQty: 0, carryFresh: 100, lock: null, still: 0, cool: 0 };
mmRuntime.holdBay = -1;
mmRuntime.holdX0 = 0;
mmRuntime.holdA = 0;
mmRuntime.holdOld = null;
mmRuntime.holdNew = false;
mmRuntime.dayEndSave = null;
mmRuntime.tillMode = false;
mmRuntime.tillMix = 0;
mmRuntime.tillFrom = null;
mmRuntime.lastTillHit = null;
mmRuntime.cleanJob = null;
mmRuntime.rotated = false;
mmRuntime.g = fresh(1, 0, {});
mmRuntime.g.phase = 'start';
    },
  };
}
