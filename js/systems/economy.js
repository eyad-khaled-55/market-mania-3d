// الأسعار والأجور والتكاليف وتأثير الأمن.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_economy(mmRuntime) {
  mmRuntime.candOf = candOf;
  mmRuntime.skillOf = skillOf;
  mmRuntime.guardEffect = guardEffect;
  mmRuntime.wagesNow = wagesNow;
  mmRuntime.fixedCosts = fixedCosts;
  mmRuntime.deferSupplyExtra = deferSupplyExtra;
  mmRuntime.recognizeSupplyExtra = recognizeSupplyExtra;
  mmRuntime.basketUnitPrice = basketUnitPrice;
  mmRuntime.basketTotal = basketTotal;

function candOf(k) { const ws = mmRuntime.workers(k); return ws.length ? mmRuntime.workerCand(ws[0]) : mmRuntime.CONFIG.cands[k][0]; }

function skillOf(k) { const ws = mmRuntime.workers(k); return ws.length ? Math.max.apply(null, ws.map((w) => mmRuntime.workerCand(w).sk)) : 1; }

function guardEffect(base, floor) {
    const ws = mmRuntime.workers('door').map((w) => mmRuntime.workerCand(w).sk).sort((a,b)=>b-a);
    return Math.max(floor, 1 - ws.reduce((a, sk, i) => a + (1 - base) * sk * Math.pow(0.55, i), 0));
  }

function wagesNow() {
    // G18: كاشير زيادة عن المحطات (حفظ قديم/تالف بس — التوظيف العادي محروس)
    // ما ياخدش أجر وهو بلا محطة؛ يفضل في الروستر ويشتغل لو اتشرت المحطة.
    const stations = mmRuntime.cashierStations ? mmRuntime.cashierStations() : 1;
    let cashiers = 0;
    return mmRuntime.workers().reduce((s, w) => {
      if (w.role === 'cashier' && ++cashiers > stations) return s;
      return s + mmRuntime.workerCand(w).wage;
    }, 0);
  }

// G10: فرق سعر المورد عن التكلفة الأساسية (extra) مش مصروف يوم الشراء؛
// البضاعة لسه مخزون. الفرق يتأجل في مجمّع لكل صنف (متوسط مرجّح زي صلاحية
// G11) ويُعترف به في cogs/loss عند بيع/فقد القطع فعلًا، فصافي يوم التموين
// ما ينقصش وصافي أيام البيع ما يزيدش. المجموع على عمر البضاعة = extra بالظبط.
function supplyExtraPool() {
    if (!mmRuntime.g.supplyExtra || typeof mmRuntime.g.supplyExtra !== 'object' || Array.isArray(mmRuntime.g.supplyExtra)) mmRuntime.g.supplyExtra = {};
    return mmRuntime.g.supplyExtra;
  }
function deferSupplyExtra(q) {
    if (!q || !q.items || typeof q.items !== 'object') return 0;
    const extra = Math.round(+q.extra || 0);
    const rows = Object.keys(q.items).filter((id) => mmRuntime.IDX[id] != null && Math.floor(+q.items[id]) > 0)
      .map((id) => { const cartons = Math.floor(+q.items[id]), it = mmRuntime.ITEMS[mmRuntime.IDX[id]];
        const price = q.prices && Number.isFinite(+q.prices[id]) ? +q.prices[id] : 0;
        return { id: id, units: cartons * mmRuntime.E.cartonSize, gross: cartons * price, base: cartons * mmRuntime.E.cartonSize * it.cost }; });
    if (!rows.length) return 0;
    const grossSum = rows.reduce((s, r) => s + r.gross, 0), total = Number.isFinite(+q.total) ? +q.total : grossSum;
    rows.forEach((r) => { r.amt = Math.round((grossSum > 0 ? total * r.gross / grossSum : r.base) - r.base); });
    // تقريب التوزيع يتصلّح على أكبر سطر فالمجموع يساوي extra حرفيًا
    const diff = extra - rows.reduce((s, r) => s + r.amt, 0);
    if (diff) rows.reduce((m, r) => Math.abs(r.amt) > Math.abs(m.amt) ? r : m, rows[0]).amt += diff;
    const pool = supplyExtraPool();
    rows.forEach((r) => { const e = pool[r.id] && Number.isFinite(+pool[r.id].amt) && +pool[r.id].units > 0 ? pool[r.id] : (pool[r.id] = { amt: 0, units: 0 });
      e.amt = Math.round(+e.amt) + r.amt; e.units = Math.floor(+e.units) + r.units; });
    return extra;
  }
function recognizeSupplyExtra(id, qty, factor) {
    const pool = supplyExtraPool(), e = pool[id];
    const q = Math.floor(+qty);
    if (!e || !(q > 0) || !(+e.units > 0) || !Number.isFinite(+e.amt)) return 0;
    const units = Math.floor(+e.units), take = Math.min(q, units);
    const rec = take >= units ? Math.round(+e.amt) : Math.round(+e.amt * take / units);
    e.amt = Math.round(+e.amt) - rec; e.units = units - take;
    if (e.units <= 0) delete pool[id];
    const f = Number.isFinite(+factor) ? +factor : 1;
    return Math.round(rec * f);
  }
// G9: سعر سطر السلة مثبت وقت الأخذ (b.p)؛ سلة قديمة/مصنوعة يدويًا من غير p
// ترجع لسعر اللحظة زي ما كانت، وأي p تالف ما يعملش NaN.
function basketUnitPrice(b) {
    return b && Number.isFinite(+b.p) && +b.p > 0 ? +b.p : mmRuntime.priceOf(b.id);
  }
function basketTotal(c) {
    return ((c && c.basket) || []).reduce((s, b) => s + b.qty * basketUnitPrice(b), 0);
  }

function fixedCosts() {
    const w = wagesNow();
    const p = mmRuntime.E.power + mmRuntime.E.powerPerLevel * mmRuntime.levelsTotal(mmRuntime.g) + 5 * mmRuntime.g.bays.filter((t, i) => mmRuntime.bayPlaced(mmRuntime.g, i) && (t === 'juice' || t === 'meat')).length;
    return { rent: mmRuntime.E.rent, power: p, wages: w, total: mmRuntime.E.rent + p + w };
  }

  return {
    init() {
    const { supplierCartonPrice, ensureSupply } = mmRuntime;
mmRuntime.priceOf = (id) => {   // G21: سعر تالف في الذاكرة (NaN/سالب/صفر) يرجع للمرجعي بدل ما يسمم الحسابات
  if (mmRuntime.IDX[id] == null) return 0;
  const p = mmRuntime.g.prices ? +mmRuntime.g.prices[id] : NaN;
  return Number.isFinite(p) && p > 0 ? p : mmRuntime.refOf(id); };
mmRuntime.guardCalmV = () => guardEffect(mmRuntime.CONFIG.guardCalm, 0.52);
mmRuntime.guardCrowdV = () => guardEffect(mmRuntime.CONFIG.guardCrowd, 0.80);
mmRuntime.costNow = (it) => Math.ceil(supplierCartonPrice(ensureSupply().selected, it) / mmRuntime.E.cartonSize);
    },
  };
}
