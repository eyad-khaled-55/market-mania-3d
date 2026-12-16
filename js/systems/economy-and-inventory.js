// الأسعار والمخزون والسلة والطلب الفوري.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_economy(mmRuntime) {
  mmRuntime.candOf = candOf;
  mmRuntime.skillOf = skillOf;
  mmRuntime.guardEffect = guardEffect;
  mmRuntime.wagesNow = wagesNow;
  mmRuntime.fixedCosts = fixedCosts;
  mmRuntime.etaNow = etaNow;
  mmRuntime.placeOrder = placeOrder;

function candOf(k) { const ws = mmRuntime.workers(k); return ws.length ? mmRuntime.workerCand(ws[0]) : mmRuntime.CONFIG.cands[k][0]; }

function skillOf(k) { const ws = mmRuntime.workers(k); return ws.length ? Math.max.apply(null, ws.map((w) => mmRuntime.workerCand(w).sk)) : 1; }

function guardEffect(base, floor) {
    const ws = mmRuntime.workers('door').map((w) => mmRuntime.workerCand(w).sk).sort((a,b)=>b-a);
    return Math.max(floor, 1 - ws.reduce((a, sk, i) => a + (1 - base) * sk * Math.pow(0.55, i), 0));
  }

function wagesNow() { return mmRuntime.workers().reduce((s, w) => s + mmRuntime.workerCand(w).wage, 0); }

function fixedCosts() {
    const w = wagesNow();
    const p = mmRuntime.E.power + mmRuntime.E.powerPerLevel * mmRuntime.levelsTotal(mmRuntime.g) + 5 * mmRuntime.g.bays.filter((t, i) => mmRuntime.bayPlaced(mmRuntime.g, i) && (t === 'juice' || t === 'meat')).length;
    return { rent: mmRuntime.E.rent, power: p, wages: w, total: mmRuntime.E.rent + p + w };
  }

function etaNow() { return mmRuntime.g.phase === 'playing' ? (mmRuntime.g.tut ? mmRuntime.CONFIG.tutorialOrderDelay : mmRuntime.supplierById(mmRuntime.ensureSupply().selected).eta) : mmRuntime.E.nightDelay; }

function placeOrder() {
    const q = mmRuntime.cartQuote(); if (!q.cartons) return false;
    if (q.total > mmRuntime.g.coins) { mmRuntime.toast('💸 فلوسك مش كفاية · الطلب ' + q.total + ' ج ومعاك ' + mmRuntime.g.coins + ' ج · السلة زي ما هي', 3800); mmRuntime.snd('angry', 0.35); return false; }
    mmRuntime.g.coins -= q.total; mmRuntime.g.extra += q.extra; mmRuntime.supplyRel(q.supplier).spent += q.total;
    mmRuntime.g.orders.push({ eta:etaNow(), supplier:q.supplier, items:Object.fromEntries(Object.entries(q.items).map(([id,n]) => [id, n * mmRuntime.carton])) }); mmRuntime.snd('order');
    mmRuntime.g.cart = {};
    if (mmRuntime.g.tut && mmRuntime.g.tut.step === 0) mmRuntime.g.tut.ordered = true;
    mmRuntime.writeSave(); return true;
  }

  return {
    init() {
mmRuntime.priceOf = (id) => (mmRuntime.g.prices && mmRuntime.g.prices[id] != null ? mmRuntime.g.prices[id] : mmRuntime.refOf(id));
mmRuntime.incoming = (id) => mmRuntime.g.orders.reduce((s, o) => s + (o.items[id] || 0), 0) + (mmRuntime.g.courier && mmRuntime.g.courier.items ? (mmRuntime.g.courier.items[id] || 0) : 0);
mmRuntime.unitsAll = (id) => mmRuntime.g.shelves[id].stock + (mmRuntime.g.store[id] || 0) + (mmRuntime.g.door[id] || 0) + mmRuntime.incoming(id);
mmRuntime.unlocked = () => { const r = []; for (let s = 0; s < mmRuntime.NS; s++) { const it = mmRuntime.slotItem(mmRuntime.g, s); if (it) r.push(it); } return r; };
mmRuntime.guardCalmV = () => guardEffect(mmRuntime.CONFIG.guardCalm, 0.52);
mmRuntime.guardCrowdV = () => guardEffect(mmRuntime.CONFIG.guardCrowd, 0.80);
mmRuntime.costNow = (it) => Math.ceil(mmRuntime.supplierCartonPrice(mmRuntime.ensureSupply().selected, it) / mmRuntime.E.cartonSize);
mmRuntime.cartQuote = () => mmRuntime.quoteSupply(mmRuntime.ensureSupply().selected, mmRuntime.g.cart);
mmRuntime.cartTotal = () => mmRuntime.cartQuote().total;
mmRuntime.cleanQty = (v) => { const n = Number(String(v == null ? '' : v).trim()); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0; };
mmRuntime.cartItems = () => mmRuntime.unlocked().filter((it) => mmRuntime.cleanQty(mmRuntime.g.cart[it.id]) > 0);
mmRuntime.cartCount = () => mmRuntime.unlocked().reduce((s, it) => s + mmRuntime.cleanQty(mmRuntime.g.cart[it.id]), 0);
mmRuntime.lowItems = () => mmRuntime.unlocked().filter((it) => mmRuntime.unitsAll(it.id) < mmRuntime.carton);
mmRuntime.stockValue = () => mmRuntime.unlocked().reduce((s, it) => s + mmRuntime.unitsAll(it.id) * it.cost, 0);
    },
  };
}
