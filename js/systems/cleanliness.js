// النظافة والصلاحية الحالية.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_cleanliness(mmRuntime) {
  mmRuntime.v2AddDirt = v2AddDirt;
  mmRuntime.v2Clean = v2Clean;
  mmRuntime.v2FreshOf = v2FreshOf;

function v2AddDirt(force) {
    const { ensureV2, stageRect, walkable, toast } = mmRuntime;
    const v = ensureV2(mmRuntime.g), R = stageRect(mmRuntime.g);
    if (!mmRuntime.g.shopOpen || v.dirt.length >= mmRuntime.clamp(Math.round(R.area / 85), 5, 14)) return null;   // صفر جديد والمحل مقفول، حتى بالقوة
    const spots = [];
    for (let x = R.x0 + 2; x < R.x1 - 1; x += 2.3) for (let z = R.z0 + 4.5; z < R.z1 - 1; z += 2.6)
      if (walkable(x, z) && !v.dirt.some((d) => Math.hypot(d.x - x, d.z - z) < 1.4)) spots.push([x, z]);
    if (!spots.length) return null;
    const s = spots[Math.floor(Math.random() * spots.length)];
    const d = { id: v.dirtSeq++, x: s[0], z: s[1], kind: Math.random() < 0.5 ? 'spill' : 'trash', age: 0 };
    v.dirt.push(d); if (!force) toast('🧹 فيه وساخة في المحل · خد المقشة من جنب باب المخزن ونضّفها', 3000);
    return d;
  }

function v2Clean(d) {
    const { ensureV2, v2Review, addFloat, snd } = mmRuntime;
    const v = ensureV2(mmRuntime.g); if (!d || !v.dirt.some((x) => x.id === d.id)) return false;   // G16: بقعة مش موجودة/اتنضفت ما تزودش إحصاء/سمعة
    v.dirt = v.dirt.filter((x) => x.id !== d.id); v.stats.cleaned++; v2Review(0.018, '');
    addFloat(d.x, 1.2, d.z, 'نضيف ✓', '#7ee0c0'); snd('shelf', 0.7); return true;
  }

function v2FreshOf(id) {
    // أقدم قسم فيه بضاعة للصنف ده؛ الصلاحية الحقيقية لكل قسم في g.sec
    const ss = mmRuntime.sectionsOf(mmRuntime.g, id).filter((s) => mmRuntime.secOf(mmRuntime.g, s).stock > 0);
    return ss.length ? Math.min.apply(null, ss.map((s) => mmRuntime.secOf(mmRuntime.g, s).fresh)) : 100; }

  return {
    init() {
    },
  };
}
