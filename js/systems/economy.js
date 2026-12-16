// الأسعار والأجور والتكاليف وتأثير الأمن.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_economy(mmRuntime) {
  mmRuntime.candOf = candOf;
  mmRuntime.skillOf = skillOf;
  mmRuntime.guardEffect = guardEffect;
  mmRuntime.wagesNow = wagesNow;
  mmRuntime.fixedCosts = fixedCosts;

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

  return {
    init() {
    const { supplierCartonPrice, ensureSupply } = mmRuntime;
mmRuntime.priceOf = (id) => (mmRuntime.g.prices && mmRuntime.g.prices[id] != null ? mmRuntime.g.prices[id] : mmRuntime.refOf(id));
mmRuntime.guardCalmV = () => guardEffect(mmRuntime.CONFIG.guardCalm, 0.52);
mmRuntime.guardCrowdV = () => guardEffect(mmRuntime.CONFIG.guardCrowd, 0.80);
mmRuntime.costNow = (it) => Math.ceil(supplierCartonPrice(ensureSupply().selected, it) / mmRuntime.E.cartonSize);
    },
  };
}
