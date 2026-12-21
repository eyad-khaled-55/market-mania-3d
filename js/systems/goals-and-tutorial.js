// هدف اليوم والتعليم.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_goals(mmRuntime) {
  mmRuntime.makeGoal = makeGoal;
  mmRuntime.goalText = goalText;
  mmRuntime.goalProg = goalProg;
  mmRuntime.payGoal = payGoal;
  mmRuntime.checkGoal = checkGoal;
  mmRuntime.goalChip = goalChip;
  mmRuntime.tutSkip = tutSkip;
  mmRuntime.tutTick = tutTick;
  mmRuntime.tutTip = tutTip;

// ---------- الهدف اليومي ----------
  function makeGoal(day) {
    const G = mmRuntime.CONFIG.goals, type = G.order[(day - 1) % G.order.length], c = G[type];
    const target = type === 'clean' ? c.minServed : Math.min(c.max, c.base + c.perDay * (day - 1));
    return { type: type, target: target, reward: c.reward + c.rewardPerDay * day, done: false, failed: false };
  }

function goalText(gl) {
    if (gl.type === 'sales') return 'بيع بـ ' + gl.target + ' ج النهاردة';
    if (gl.type === 'serve') return 'خدم ' + gl.target + ' زبون';
    if (gl.type === 'clean') return 'ولا زبون يمشي زعلان (وخدم ' + gl.target + ' على الأقل)';
    return 'صافي ربح ' + gl.target + ' ج بعد المصاريف';
  }

function goalProg() {
    const { fixedCosts } = mmRuntime;
    const gl = mmRuntime.g.goal;
    if (gl.type === 'sales') return { v: mmRuntime.g.dayCoins, t: gl.target, txt: mmRuntime.g.dayCoins + ' / ' + gl.target + ' ج' };
    if (gl.type === 'serve') return { v: mmRuntime.g.served, t: gl.target, txt: mmRuntime.g.served + ' / ' + gl.target + ' زبون' };
    if (gl.type === 'clean') return { v: gl.failed ? 0 : mmRuntime.g.served, t: gl.target, txt: gl.failed ? 'فيه زبون مشي زعلان' : 'خدمت ' + mmRuntime.g.served + ' · لسه ماحدش زعل' };
    const net = mmRuntime.g.dayCoins - mmRuntime.g.cogs - mmRuntime.g.loss - mmRuntime.g.extra - fixedCosts().total;
    return { v: Math.max(0, net), t: gl.target, txt: 'ربح لحد دلوقتي ' + net + ' / ' + gl.target + ' ج' };
  }

function payGoal() {
    const { unlockAch, toast, snd } = mmRuntime;
    const gl = mmRuntime.g.goal;
    if (!gl || gl.done) return;   // G16: مكافأة هدف مرة واحدة
    gl.done = true; mmRuntime.g.coins += gl.reward; mmRuntime.g.goalPaid = gl.reward; if (mmRuntime.runMode === 'story') unlockAch('goal');
    toast('🎯 الهدف اتحقق! +' + gl.reward + ' ج مكافأة', 3800); snd('goal');
  }

function checkGoal() {
    const gl = mmRuntime.g.goal;
    if (!gl || gl.done) return;
    if ((gl.type === 'sales' || gl.type === 'serve') && goalProg().v >= gl.target) payGoal();
    if (gl.type === 'clean' && mmRuntime.g.walkouts > 0) gl.failed = true;
  }

function goalChip(night) {
    const gl = mmRuntime.g.goal; if (!gl) return '';
    if (gl.done) return '<div class="mm-chip mm-pos">🎯 ' + goalText(gl) + ' · اتحقق ✅ +' + gl.reward + ' ج</div>';
    if (night) return '<div class="mm-chip mm-neg">🎯 ' + goalText(gl) + ' · ما اتحققش ❌</div>';
    return '<div class="mm-chip mm-mid2">🎯 ' + goalText(gl) + ' · ' + goalProg().txt + ' · مكافأة ' + gl.reward + ' ج</div>';
  }

function tutSkip() {
    const { saveMeta, toast } = mmRuntime; if (!mmRuntime.g.tut) return; if (mmRuntime.player.carry) { mmRuntime.poolAdd(mmRuntime.g, 'door', mmRuntime.player.carry, mmRuntime.player.carryQty || 0, mmRuntime.player.carryFresh); mmRuntime.player.carry = null; mmRuntime.player.carryQty = 0; } mmRuntime.g.tut = null; mmRuntime.meta.tutDone = true; saveMeta(); mmRuntime.g.spawnIn = Math.min(mmRuntime.g.spawnIn, 1.5); toast('تمام · كمّل يومك', 2200); }

function tutTick() {
    const { snd, saveMeta, toast } = mmRuntime;
    const T = mmRuntime.g.tut; if (!T) return;
    let guard = 0;
    while (T.step < 6 && guard++ < 6) {
      const s2 = T.step;
      const ok = s2 === 0 ? T.ordered : s2 === 1 ? mmRuntime.ITEMS.some((it) => mmRuntime.g.door[it.id] > 0) : s2 === 2 ? !!mmRuntime.player.carry : s2 === 3 ? T.placed && !mmRuntime.player.carry : s2 === 4 ? T.priced : T.sold;
      if (!ok) break;
      T.step++; snd('ding');
      if (T.step === 5) mmRuntime.g.spawnIn = 1.0;
    }
    if (T.step >= 6) { mmRuntime.g.tut = null; mmRuntime.meta.tutDone = true; saveMeta(); toast('🎓 خلصت التعليم! كمّل اليوم وحقق الهدف', 4200); }
  }

function tutTip() {
    const T = mmRuntime.g.tut; if (!T || !mmRuntime.ui.open) return '';
    if (T.step === 0) return mmRuntime.ui.tab === 'order' ? '<div class="mm-tip">🎓 دوس + جنب أي صنف عشان تزوّد كرتونة، وبعدين دوس «اطلب 🚚» تحت</div>' : '<div class="mm-tip">🎓 افتح تطبيق 🛒 المورد</div>';
    if (T.step === 4) return mmRuntime.ui.tab === 'price' ? '<div class="mm-tip">🎓 دوس + أو - جنب أي صنف</div>' : '<div class="mm-tip">🎓 افتح تطبيق 🏷️ الأسعار</div>';
    if (T.step === 5) return '<div class="mm-tip">🎓 اقفل الإدارة وروح للكاشير الفيزيائي ودوس F</div>';
    return '<div class="mm-tip">🎓 ' + mmRuntime.TUT[T.step] + ' · دوس «كمّل اليوم»</div>';
  }

  return {
    init() {
// ---------- التعليم ----------
mmRuntime.TUT = [
    'انت عند مكتب 🛠️ التطويرات والإدارة شمال غرب المحل · افتحه (F) وافتح 🚚 المورد واطلب كرتونة (الكاشير الفيزيائي عند الكاونتر)',
    'تمام! المندوب جاي بالكرتونة · استنى 🚚',
    'اطلع بره المحل لمنطقة الاستلام غرب البوابة وخد الكرتونة بـ E',
    'شيل الكرتونة لرفها · وقف جنبه',
    'ارجع لمكتب 🛠️ التطويرات والإدارة (الدايرة الزرقا) وافتح 🏷️ الأسعار وغيّر سعر أي صنف',
    'اقلب يافطة «مفتوح» عند باب الشارع بـ E، وبعدين روح للكاشير الفيزيائي غرب البوابة ودوس F · دوس كل منتج نفسه على السير، وبعد آخر قطعة اختار الدفع من شاشة الكاشير نفسها',
  ];
    },
  };
}
