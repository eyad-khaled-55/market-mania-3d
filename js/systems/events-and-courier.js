// الأحداث العشوائية والكوريير.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_events(mmRuntime) {
  mmRuntime.banner = banner;
  mmRuntime.startEvent = startEvent;
  mmRuntime.endEvent = endEvent;
  mmRuntime.fixFridge = fixFridge;
  mmRuntime.callTech = callTech;
  mmRuntime.spoilCold = spoilCold;
  mmRuntime.evTick = evTick;
  mmRuntime.demandMul = demandMul;
  mmRuntime.updateCourier = updateCourier;

function banner(title, sub, cls) {
    mmRuntime.evbEl.className = 'mm-evb ' + (cls || ''); mmRuntime.evbEl.innerHTML = title + (sub ? '<small>' + sub + '</small>' : ''); mmRuntime.evbEl.style.display = 'block';
    clearTimeout(mmRuntime.evbT); mmRuntime.evbT = setTimeout(() => { mmRuntime.evbEl.style.display = 'none'; }, 5200);
  }

function startEvent(type) {
    const { snd } = mmRuntime;
    const C = mmRuntime.CONFIG.events;
    if (type === 'fridge') {
      mmRuntime.g.ev = { type: type, left: C.fridgeSeconds, fix: 0, tech: 0, done: false, fixing: false };
      banner('🧊 التلاجة باظت!', 'الألبان والجبنة والبيض هيبوظوا · وقف جنب التلاجة (الحيطة الشمال ورا) ' + C.fridgeFix + ' ثواني، أو كلّم فني من الزرار', 'bad'); snd('angry', 0.9);
    } else if (type === 'hike') {
      mmRuntime.g.costMul = C.hikeMul; mmRuntime.g.ev = { type: type, done: false };
      banner('📈 المورد غلّى الأسعار!', 'كل البضاعة أغلى ٥٠٪ النهاردة · اطلب بس اللي لازم، أو غلّي أسعارك', 'bad'); snd('order');
      mmRuntime.g.evLog.push('📈 المورد غلّى الأسعار النهاردة');   // extra فيها صيانة/غرامات كمان، فمش فرق مورد لوحدها
    } else {
      mmRuntime.g.ev = { type: type, left: C.promoSeconds, done: false };
      banner('🎉 يوم عروض في الحي!', 'زباين أكتر لمدة ' + C.promoSeconds + ' ثانية · جهّز الرفوف والكاشير', 'good'); snd('ding');
      mmRuntime.g.evLog.push('🎉 كان فيه يوم عروض وجالك زباين زيادة');
    }
  }

function endEvent(msg, cls) {
    const { toast } = mmRuntime; if (mmRuntime.g.ev) mmRuntime.g.ev.done = true; if (msg) toast(msg, 2800); }

function fixFridge(how) {
    const { snd } = mmRuntime;
    const ev = mmRuntime.g.ev; if (!ev || ev.done) return;
    ev.done = true; ev.ok = true; ev.fixing = false;
    banner('✅ التلاجة اشتغلت', how === 'tech' ? 'الفني صلّحها' : 'صلّحتها بإيدك', 'good'); snd('goal', 0.8);
    mmRuntime.g.evLog.push('🧊 التلاجة باظت وصلّحتها قبل ما البضاعة تبوظ');
  }

function callTech() {
    const { snd, toast } = mmRuntime;
    const ev = mmRuntime.g.ev, C = mmRuntime.CONFIG.events;
    if (!ev || ev.type !== 'fridge' || ev.done || ev.tech > 0 || mmRuntime.g.coins < C.techCost) return;
    mmRuntime.g.coins -= C.techCost; mmRuntime.g.extra += C.techCost; ev.tech = C.techSeconds; snd('coin', 0.8);
    toast('🔧 الفني جاي · ' + C.techSeconds + ' ثواني', 2400);
  }

function spoilCold() {
    const { snd } = mmRuntime;
    const ev = mmRuntime.g.ev; if (!ev || ev.done) return;   // G16: بوظان مكرر ما يخسرش مرتين
    ev.done = true; ev.ok = false; ev.fixing = false;
    let lost = 0, val = 0;
    mmRuntime.COLD.forEach((id) => mmRuntime.sectionsOf(mmRuntime.g, id).forEach((s) => { const q = mmRuntime.g.sec[s], n = Math.ceil(q.stock * mmRuntime.CONFIG.events.spoil); if (n > 0) { q.stock -= n; if (q.stock <= 0) { q.stock = 0; q.fresh = 100; } lost += n; val += n * mmRuntime.costOf(id) + mmRuntime.recognizeSupplyExtra(id, n); } }));   // نسبة البوظان على كل قسم لوحده، وفرق المورد المؤجل يدخل الخسارة (G10)
    mmRuntime.g.loss += val; mmRuntime.g.spoiled += lost;
    banner('🤢 البضاعة باظت', lost ? 'رميت ' + lost + ' قطعة من التلاجة (-' + val + ' ج) · الفني صلّحها' : 'التلاجة اتصلحت بس مكنش فيها حاجة', 'bad'); snd('angry', 0.8);
    mmRuntime.g.evLog.push('🧊 التلاجة باظت ورميت ' + lost + ' قطعة (-' + val + ' ج)');
  }

function evTick(dt) {
    const { toast, snd } = mmRuntime;
    const P = mmRuntime.g.evPlan;
    if (P && !P.fired && mmRuntime.g.timeLeft <= P.at && !mmRuntime.g.closing) { P.fired = true; startEvent(P.type); }
    const ev = mmRuntime.g.ev; if (!ev || ev.done) return;
    if (ev.type === 'promo') { ev.left -= dt; if (ev.left <= 0) { ev.done = true; toast('انتهى يوم العروض', 2400); } }
    if (ev.type === 'fridge') {
      const near = Math.hypot(mmRuntime.player.x - mmRuntime.FRIDGE.fix[0], mmRuntime.player.z - mmRuntime.FRIDGE.fix[1]) < 0.9;
      ev.fixing = near;
      if (near) { ev.fix += dt; if (Math.floor(ev.fix * 4) !== Math.floor((ev.fix - dt) * 4)) snd('click', 0.35); if (ev.fix >= mmRuntime.CONFIG.events.fridgeFix) { fixFridge('self'); return; } }
      if (ev.tech > 0) { ev.tech -= dt; if (ev.tech <= 0) { fixFridge('tech'); return; } }
      ev.left -= dt; if (ev.left <= 0) spoilCold();
    }
  }

function demandMul() {
    const { customerRate } = mmRuntime; return 1 / customerRate().fP; }

function updateCourier(dt) {
    const { deliverSupplyOrder, toast, addFloat, snd } = mmRuntime;
    const c = mmRuntime.g.courier;
    if (c.st === 'drop') {
      c.t += dt; c.moving = false;
      if (c.t > 0.9) {
        deliverSupplyOrder(c); if (c.invoice) toast('🧾 فاتورة ' + mmRuntime.supplierById(c.invoice.supplier).short + ' ' + c.invoice.total + ' ج · الاستحقاق يوم ' + c.invoice.dueDay, 4200);
        addFloat(mmRuntime.DROP_SPOT[0], 2.0, mmRuntime.DROP_SPOT[1], 'وصلت الطلبية في منطقة الاستلام بره 🚚', '#9be7ff'); snd('crate');
        c.st = 'out'; c.path = [[-2.2, mmRuntime.RECV.laneZ], mmRuntime.ENTRY_OUT.slice()];   // يمشي من الشارع، ما دخلش المحل أصلًا
      }
      return;
    }
    if (!c.path) c.path = [[-2.2, mmRuntime.RECV.laneZ], mmRuntime.DROP_SPOT.slice()];   // من الشارع لمدخل منطقة الاستلام بره، من غير دخول المحل
    const t = c.path[0] || mmRuntime.DROP_SPOT;
    const dx = t[0] - c.x, dz = t[1] - c.z, d = Math.hypot(dx, dz);
    if (d > 0.09) {
      const st = Math.min(d, 2.4 * dt);
      c.x += dx / d * st; c.z += dz / d * st;
      c.yaw += mmRuntime.angd(Math.atan2(dx, dz), c.yaw) * Math.min(1, dt * 11); c.moving = true; { const pp = Math.floor(c.phase / Math.PI); c.phase += st * 3.88; if (Math.floor(c.phase / Math.PI) !== pp) { const dd = Math.hypot(c.x - mmRuntime.player.x, c.z - mmRuntime.player.z); if (dd < 8) snd('stepc', 1.2 * (1 - dd / 8.5)); } }
    } else {
      c.moving = false;
      c.path.shift(); if (!c.path.length) { if (c.st === 'in') { c.st = 'drop'; c.t = 0; c.yaw = -Math.PI / 2; } else mmRuntime.g.courier = null; }   // وشه غربًا للساحة وهو بيسلّم
    }
  }

  return {
    init() {
// ---------- أحداث عشوائية ----------
mmRuntime.evbEl = mmRuntime.$('mm-evb');
mmRuntime.evcEl = mmRuntime.$('mm-evc');
mmRuntime.evbT = 0;
mmRuntime.evcEl.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (b) callTech(); });
// توافق فقط؛ الظهور بيستخدم customerRate
  // ---------- المندوب ----------
mmRuntime.DROP_SPOT = [-3.3, mmRuntime.RECV.z];   // مدخل منطقة الاستلام الشرقي على الرصيف، بره المحل وجنب ممر المشاة من غير ما يسده
    },
  };
}
