// المخزون والسلة والطلب الفوري.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_inventory(mmRuntime) {
  mmRuntime.etaNow = etaNow;
  mmRuntime.placeOrder = placeOrder;

function etaNow() {
    const { ensureSupply } = mmRuntime; return mmRuntime.g.phase === 'playing' ? (mmRuntime.g.tut ? mmRuntime.CONFIG.tutorialOrderDelay : mmRuntime.supplierById(ensureSupply().selected).eta) : mmRuntime.E.nightDelay; }

function placeOrder() {
    const { toast, snd, writeSave } = mmRuntime;
    const q = mmRuntime.cartQuote(); if (!q.cartons) return false;
    if (q.total > mmRuntime.g.coins) { toast('💸 فلوسك مش كفاية · الطلب ' + q.total + ' ج ومعاك ' + mmRuntime.g.coins + ' ج · السلة زي ما هي', 3800); snd('angry', 0.35); return false; }
    mmRuntime.g.coins -= q.total; mmRuntime.deferSupplyExtra(q); mmRuntime.supplyRel(q.supplier).spent += q.total;   // G10: فرق المورد يتأجل لحد بيع/فقد القطع
    mmRuntime.g.orders.push({ eta:etaNow(), supplier:q.supplier, items:Object.fromEntries(Object.entries(q.items).map(([id,n]) => [id, n * mmRuntime.carton])) }); snd('order');
    mmRuntime.g.cart = {};
    if (mmRuntime.g.tut && mmRuntime.g.tut.step === 0) mmRuntime.g.tut.ordered = true;
    writeSave(); return true;
  }

  return {
    init() {
    const { slotItem, quoteSupply, ensureSupply } = mmRuntime;
mmRuntime.incoming = (id) => mmRuntime.g.orders.reduce((s, o) => s + (o.items[id] || 0), 0) + (mmRuntime.g.courier && mmRuntime.g.courier.items ? (mmRuntime.g.courier.items[id] || 0) : 0);
mmRuntime.unitsAll = (id) => mmRuntime.shelfStock(mmRuntime.g, id) + (mmRuntime.g.store[id] || 0) + (mmRuntime.g.door[id] || 0) + mmRuntime.incoming(id);
mmRuntime.unlocked = () => { const seen = new Set(), r = []; for (let s = 0; s < mmRuntime.NS; s++) { const it = slotItem(mmRuntime.g, s); if (it && !seen.has(it.id)) { seen.add(it.id); r.push(it); } } return r; };   // المعروض الفريد: التكرار في أقسام كتير ما يزوّدش الطلب ولا يعدّ الصنف مرتين
mmRuntime.cartQuote = () => quoteSupply(ensureSupply().selected, mmRuntime.g.cart);
mmRuntime.cartTotal = () => mmRuntime.cartQuote().total;
mmRuntime.cleanQty = (v) => { const n = Number(String(v == null ? '' : v).trim()); return Number.isFinite(n) ? Math.min(1e9, Math.max(0, Math.floor(n))) : 0; };   // سقف ضخم: بلا حد عمليًا، وكمية تالفة ما تعملش أرقام لا نهائية
mmRuntime.cartItems = () => mmRuntime.listedItems(mmRuntime.g).filter((it) => mmRuntime.cleanQty(mmRuntime.g.cart[it.id]) > 0);
mmRuntime.cartCount = () => mmRuntime.listedItems(mmRuntime.g).reduce((s, it) => s + mmRuntime.cleanQty(mmRuntime.g.cart[it.id]), 0);
mmRuntime.lowItems = () => mmRuntime.unlocked().filter((it) => mmRuntime.unitsAll(it.id) < mmRuntime.carton);
mmRuntime.stockValue = () => mmRuntime.listedItems(mmRuntime.g).reduce((s, it) => s + mmRuntime.unitsAll(it.id) * it.cost, 0);
    },
  };
}
