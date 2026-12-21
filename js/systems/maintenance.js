// أعطال المصابيح والسير والثلاجة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_maintenance(mmRuntime) {
  mmRuntime.ensureMaint = ensureMaint;
  mmRuntime.forceMaint = forceMaint;
  mmRuntime.maintTick = maintTick;
  mmRuntime.repairMaint = repairMaint;

function ensureMaint() { if (!mmRuntime.g.maint) mmRuntime.g.maint = { lamp: -1, belt: false, fridge: false, t: 110 }; return mmRuntime.g.maint; }

function forceMaint(kind) {
    const { stageRect, toast, snd } = mmRuntime;
    const m = ensureMaint(), R = stageRect(mmRuntime.g);
    if (kind === 'lamp') { const cs = mmRuntime.LAMPS.map((l, i) => i).filter((i) => mmRuntime.LAMPS[i][0] < R.x1 - 0.5 && mmRuntime.LAMPS[i][2] < R.z1 - 0.5); m.lamp = cs.length ? cs[Math.floor(Math.random() * cs.length)] : 0; toast('💡 لمبة باظت · روح تحتها وصلّحها بـ ' + mmRuntime.MAINT_COST.lamp + ' ج (E)', 3800); }
    else if (kind === 'belt') { m.belt = true; toast('🧾 سير الكاشير بطيء · صلّحه عند الكاونتر بـ ' + mmRuntime.MAINT_COST.belt + ' ج (E)', 3800); }
    else if (kind === 'fridge') { m.fridge = true; toast('🧊 تلاجة محتاجة صيانة · صلّحها عند تلاجة الحيطة الغربية بـ ' + mmRuntime.MAINT_COST.fridge + ' ج (E)', 3800); }
    snd('angry', 0.45); return Object.assign({}, m);
  }

function maintTick(dt) {
    const { ensureV2 } = mmRuntime;
    const m = ensureMaint();
    if (!mmRuntime.g.shopOpen || mmRuntime.g.phase !== 'playing' || mmRuntime.g.tut || mmRuntime.g.closing) return;   // صفر أعطال ومؤقّت واقف والمحل مقفول
    if (m.fridge) mmRuntime.COLD.forEach((id) => mmRuntime.sectionsOf(mmRuntime.g, id).forEach((s) => { const q = mmRuntime.g.sec[s]; if (q.stock > 0) q.fresh = Math.max(5, q.fresh - dt * 0.12); }));
    m.t -= dt; if (m.t > 0) return;
    m.t = 85 + Math.random() * 70;
    if (Math.random() < 0.42) return;
    const func = [!m.belt ? 'belt' : null, !m.fridge ? 'fridge' : null].filter(Boolean);
    if (m.lamp < 0 && (!func.length || m.belt || m.fridge || Math.random() < 0.55)) forceMaint('lamp');
    else if (func.length && !m.belt && !m.fridge) forceMaint(mmRuntime.pick(func));
  }

function repairMaint(kind) {
    const { toast, snd, writeSave } = mmRuntime;
    const m = ensureMaint(), c = mmRuntime.MAINT_COST[kind];
    if (kind === 'lamp' ? m.lamp < 0 : !m[kind]) return false;
    if (mmRuntime.g.coins < c) { toast('الإصلاح محتاج ' + c + ' ج · معاك ' + mmRuntime.g.coins, 2600); snd('angry', 0.35); return false; }
    mmRuntime.g.coins -= c; mmRuntime.g.extra += c;   // G10: صيانة مصروف تشغيلي في الصافي زي فني التلاجة
    if (kind === 'lamp') m.lamp = -1; else m[kind] = false; m.t = Math.max(m.t, 70);
    snd('coin', 0.7); toast('🔧 اتصلّح وركّبنا البديل · -' + c + ' ج', 2800); writeSave(); return true;
  }

  return {
    init() {
mmRuntime.MAINT_COST = { lamp: 25, belt: 45, fridge: 60 };
    },
  };
}
