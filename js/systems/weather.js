// الطقس والطلب ومعدل العملاء وسعة العمال وحالة الحي الابتدائية.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_weather(mmRuntime) {
  mmRuntime.v2DemandWeight = v2DemandWeight;
  mmRuntime.v2Pick = v2Pick;
  mmRuntime.v2SpawnMul = v2SpawnMul;
  mmRuntime.v2TolMul = v2TolMul;
  mmRuntime.staffCap = staffCap;
  mmRuntime.customerRate = customerRate;

function v2DemandWeight(it) {
    const { ensureV2 } = mmRuntime;
    const v = ensureV2(mmRuntime.g); let w = 1;
    if (v.weather === 'hot') w *= it.cat === 'drink' ? 2.2 : it.id === 'ice_cream' ? 2.4 : 0.9;
    if (v.weather === 'rain') w *= ['bread', 'tea', 'coffee', 'rice', 'pasta', 'milk'].includes(it.id) ? 1.8 : it.cat === 'drink' ? 0.75 : 1;
    if (v.weather === 'cold') w *= ['tea', 'coffee', 'lentils', 'rice', 'pasta', 'chicken'].includes(it.id) ? 1.9 : it.cat === 'drink' ? 0.7 : 1;
    if (v.season === 'ramadan') w *= ['dates', 'rice', 'sugar', 'tea', 'chicken', 'minced', 'yoghurt'].includes(it.id) || it.cat === 'drink' ? 1.9 : 1;
    if (v.season === 'eid') w *= ['choco', 'candy', 'nuts', 'biscuits', 'halva', 'cola', 'juice'].includes(it.id) ? 2.1 : 1;
    if (v.season === 'school') w *= ['bread', 'milk', 'cheese', 'eggs', 'juice', 'kids_juice', 'biscuits', 'tissue'].includes(it.id) ? 1.9 : 1;
    if (v.rival && it.cat === v.rival.cat) w *= mmRuntime.priceOf(it.id) <= it.price * (1 - v.rival.off + 0.03) ? 1.25 : 0.68;
    return Math.max(0.12, w);
  }

function v2Pick(pool) {
    if (!pool.length) return null;
    let tot = 0; const ws = pool.map((it) => { const w = v2DemandWeight(it); tot += w; return w; });
    let r = Math.random() * tot;
    for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

function v2SpawnMul() {
    const { ensureV2 } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    let rival = 1;
    // G20 (توثيق، لا تغيير أرقام): المضاعف ده لفترة الظهور spawnIn، مش لمعدل
    // الظهور نفسه — الأصغر يعني زباين أسرع. مطابقة سعر المنافس ×0.97 (زباين
    // أكتر) وعدمها ×1.10 (أقل)، وده متسق مع وزن الطلب 1.25/0.68 ومع الطقس
    // (مطر ×1.18 مشاوير أقل، رمضان ×0.88 حركة أكتر). مش معكوس.
    if (v.rival) {
      const items = mmRuntime.unlocked().filter((it) => it.cat === v.rival.cat);
      if (items.length) rival = items.some((it) => mmRuntime.priceOf(it.id) <= it.price * (1 - v.rival.off + 0.03)) ? 0.97 : 1.10;
    }
    const m = mmRuntime.clamp(mmRuntime.V2_WEATHER[v.weather].spawn * mmRuntime.V2_SEASONS[v.season].spawn * rival, 0.88, 1.20);
    return mmRuntime.g.ev && mmRuntime.g.ev.type === 'promo' && !mmRuntime.g.ev.done ? Math.max(1, m) : m;
  }

function v2TolMul(id) {
    const { ensureV2 } = mmRuntime;
    const v = ensureV2(mmRuntime.g), it = mmRuntime.ITEMS[mmRuntime.IDX[id]]; if (!it) return 1;
    let m = v.season === 'normal' ? 1 : 1.04;
    if (v.rival && it.cat === v.rival.cat && mmRuntime.priceOf(id) > it.price * (1 - v.rival.off + 0.03)) m *= 0.90;
    return m;
  }

function staffCap() { const st = mmRuntime.stageOf(mmRuntime.g); return st <= 1 ? 2 : st <= 4 ? 4 : st <= 7 ? 6 : 8; }

function customerRate() {
    const { stageRect, ensureV2 } = mmRuntime;
    const R = stageRect(mmRuntime.g), v = ensureV2(mmRuntime.g), u = mmRuntime.unlocked();
    const fA = Math.sqrt(R.area / 342);
    const fR = mmRuntime.clamp(0.72 + (v.rep - 1) * 0.14, 0.72, 1.28);
    const p = u.length ? u.reduce((a, it) => a + mmRuntime.priceOf(it.id) / it.price, 0) / u.length : 1;
    const fP = mmRuntime.clamp(Math.pow(Math.max(0.2, p), -0.7), 0.55, 1.25);
    const fM = (mmRuntime.g.maint && mmRuntime.g.maint.lamp >= 0 ? 0.96 : 1) * (mmRuntime.g.maint && mmRuntime.g.maint.fridge ? 0.95 : 1);
    return { area: R.area, stage: R.stage, fA: +fA.toFixed(3), fR: +fR.toFixed(3), priceRatio: +p.toFixed(3), fP: +fP.toFixed(3), fM: fM,
      rate: +mmRuntime.clamp(fA * fR * fP * fM, 0.40, 2.60).toFixed(3), max: mmRuntime.clamp(Math.round(5 + R.area / 110), 7, 16) };
  }

  return {
    init() {
// ---------- تحديث الحي: طلبات، سمعة، طقس، نضافة، مواسم وتخصيص ----------
mmRuntime.V2_DIRT_SPOTS = [[0, -10.8], [-4.5, -8.5], [8, -8.5], [-8, 5], [8, 5], [0, 10], [-12, 10], [12, -3]];
mmRuntime.V2_RIDER = [1.15, mmRuntime.Z0 + 2.2];
mmRuntime.v2Cars = [];
mmRuntime.v2Walkers = [];
mmRuntime.staffCount = () => mmRuntime.workers().length;
    },
  };
}
