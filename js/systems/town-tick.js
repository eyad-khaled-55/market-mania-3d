// حركة الحي والمؤقتات ونهاية اليوم والإعلان. v2Tick وv2EndDay دالتان مختلطتان داخليًا فنُقلتا كاملتين حفاظًا على ترتيب المنطق والعشوائية.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_townTick(mmRuntime) {
  mmRuntime.v2Tick = v2Tick;
  mmRuntime.v2EndDay = v2EndDay;
  mmRuntime.v2Announce = v2Announce;

function v2Tick(dt) {
    const { ensureV2, v2FreshOf, v2MakeOnline, v2AddDirt, v2Review, toast, v2ReturnOnline } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    // الشارع بيتحرك حتى في القوائم، وبعدد ثابت صغير
    if (!mmRuntime.v2Cars.length) {
      mmRuntime.v2Cars = [0, 1, 2, 3].map((i) => ({ x: [-13,-3,7,17][i], z: i % 2 ? mmRuntime.Z0 - 7.0 : mmRuntime.Z0 - 4.15, dir: i % 2 ? -1 : 1, sp: 5.2 + i * 0.8, col: ['#d1495b', '#2a9d8f', '#e9a23b', '#4f6bed'][i] }));
      mmRuntime.v2Walkers = [0, 1, 2, 3, 4, 5].map((i) => ({ x: [-11,-5.5,3.8,9.5,-2,14][i], z: i % 3 === 2 ? mmRuntime.Z0 - 9.35 : mmRuntime.Z0 - 1.65 - (i % 2) * 0.55, dir: i % 2 ? -1 : 1, sp: 1.05 + (i % 3) * 0.18, ph: i * 1.7, seed: 20 + i }));
    }
    mmRuntime.v2Cars.forEach((c) => { c.x += c.dir * c.sp * dt * (v.weather === 'rain' ? 0.72 : 1); if (c.x > 30) c.x = -30; if (c.x < -30) c.x = 30; });
    mmRuntime.v2Walkers.forEach((p) => { p.x += p.dir * p.sp * dt; p.ph += dt * 6; if (p.x > 19) p.dir = -1; if (p.x < -19) p.dir = 1;
      // المشاة يعدّوا جنوب منطقة الاستلام على شريط الرصيف الفاضي، مش من خلال الرفوف والكراتين
      if (p.hz == null) p.hz = p.z;
      const tz = (p.hz > mmRuntime.Z0 - 3 && p.x > mmRuntime.RECV.x - mmRuntime.RECV.hw - 0.7 && p.x < mmRuntime.RECV.x + mmRuntime.RECV.hw + 0.7) ? mmRuntime.RECV.laneZ - 0.08 : p.hz;
      p.z += (tz - p.z) * Math.min(1, dt * 2.2); });
    if (mmRuntime.g.phase !== 'playing' || mmRuntime.g.tut) return;
    // الصلاحية بتتحدث وقت الرص نفسه (addSection) لكل قسم، فمفيش تتبّع عام هنا
    if (!mmRuntime.g.closing) {
      v.onlineT -= dt;
      if (v.onlineT <= 0) { v2MakeOnline(false); v.onlineT = (v.weather === 'rain' ? 58 : 82) + Math.random() * 35; }
      if (mmRuntime.g.shopOpen) { v.dirtT -= dt; if (v.dirtT <= 0) { if (mmRuntime.g.served > 0 || mmRuntime.actors.length) v2AddDirt(false); v.dirtT = 58 + Math.random() * 38; } }   // المؤقّت نفسه واقف في القفل
    }
    v.dirt.forEach((d) => { d.age += dt; });
    if (mmRuntime.g.shopOpen && v.dirt.length >= 3) { v.dirtBadT = (v.dirtBadT || 0) + dt; if (v.dirtBadT >= 45) { v.dirtBadT = 0; v2Review(-0.05, 'المحل محتاج نضافة'); toast('⭐ السمعة نزلت بسبب إهمال النضافة', 2600); } } else v.dirtBadT = 0;
    // G15: مؤقت الأونلاين يقف والمحل مقفول باليافطة قبل الإغلاق النهائي
    // (إغلاق وإعادة فتح ما ياكلش المهلة)، ويكمل أثناء closing عشان مهلة
    // التسليم عند نهاية اليوم تبقى محدودة واليوم ما يتجمدش.
    const onlineTimerRuns = mmRuntime.g.shopOpen || mmRuntime.g.closing;
    for (let i = onlineTimerRuns ? v.online.length - 1 : -1; i >= 0; i--) {
      const o = v.online[i]; o.left -= dt;
      if (o.left <= 0) {
        if (o.st !== 'pending') { v2ReturnOnline(o); v.stats.onlineLost++; v2Review(-0.09, 'طلب أونلاين اتأخر واتلغى'); toast('🛵 الطلب اتلغى عشان الوقت خلص · البضاعة رجعت', 3200); }
        v.online.splice(i, 1);
      }
    }
  }

function v2EndDay() {
    const { ensureV2, v2ReturnOnline, v2Review, v2FreshOf } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    if (v._endDayDoneFor === mmRuntime.g.day) return;   // استدعاء مكرر: لا صلاحية ولا خصم مرتين
    v._endDayDoneFor = mmRuntime.g.day;
    // G15: طلب جاهز عند نهاية اليوم يتسلّم للمندوب ويدفع مرة واحدة (نفس
    // v2Deliver) بدل إلغائه وخسارة سمعة وهو متجمع فعلًا؛ الشغال غير الجاهز
    // ترجع بضاعته ويتحسب ضايع زي ما كان، والمعلّق يتشال من غير عقوبة.
    [...v.online].forEach((o) => {
      if (o.st === 'ready') mmRuntime.v2Deliver(o);
      else if (o.st !== 'pending') { v2ReturnOnline(o); v.stats.onlineLost++; }
    });
    v.online = [];
    if (v.dirt.length >= 2) v2Review(-0.04 * Math.min(3, v.dirt.length - 1), 'المحل قفل ومش نضيف');
    else if (!v.dirt.length && mmRuntime.g.served >= 5) v2Review(0.025, 'محل نضيف ومرتب');
    let lost = 0, val = 0; const lostById = {};
    for (let s2 = 0; s2 < mmRuntime.NS; s2++) {
      const it = mmRuntime.slotItem(mmRuntime.g, s2); if (!it) continue;
      const q = mmRuntime.g.sec[s2]; if (q.stock <= 0) { q.fresh = 100; continue; }
      const drop = it.cat === 'meat' ? 34 : it.cat === 'drink' ? 18 : ['bread', 'apple'].includes(it.id) ? 30 : 7;
      q.fresh -= drop;
      if (q.fresh <= 0) {
        const n = Math.ceil(q.stock / 2); q.stock -= n; lost += n; lostById[it.id] = (lostById[it.id] || 0) + n; val += n * it.cost; v.stats.expired += n;
        q.fresh = q.stock ? 55 : 100;
      }
    }
    // G11: مخزن/استلام بينتهوا بنفس معدلات أقسام الرفوف بالظبط (حسب الصنف)،
    // فالبضاعة القديمة ما تعيشش للأبد بره الرف ولا ترجع جديدة عند الرص
    for (const pool of ['store', 'door']) {
      for (const it of mmRuntime.ITEMS) {
        const qty = Math.max(0, Math.floor(mmRuntime.g[pool][it.id] || 0));
        if (qty <= 0) continue;
        const drop = it.cat === 'meat' ? 34 : it.cat === 'drink' ? 18 : ['bread', 'apple'].includes(it.id) ? 30 : 7;
        const map = pool === 'store' ? mmRuntime.g.storeFresh : mmRuntime.g.doorFresh;
        if (!map || typeof map !== 'object') continue;
        let fr = Number.isFinite(+map[it.id]) ? +map[it.id] : 100;
        fr -= drop;
        if (fr <= 0) {
          const n = Math.ceil(qty / 2);
          mmRuntime.g[pool][it.id] = qty - n; lost += n; lostById[it.id] = (lostById[it.id] || 0) + n; val += n * it.cost; v.stats.expired += n;
          map[it.id] = mmRuntime.g[pool][it.id] ? 55 : 100;
        } else map[it.id] = fr;
      }
    }
    Object.keys(lostById).forEach((id) => { val += mmRuntime.recognizeSupplyExtra(id, lostById[id]); });   // G10: فرق المورد المؤجل للمنتهي يدخل الخسارة
    if (lost) { mmRuntime.g.loss += val; mmRuntime.g.spoiled += lost; mmRuntime.g.evLog.push('📅 صلاحية: رميت ' + lost + ' قطعة قديمة (-' + val + ' ج)'); v2Review(-0.05, 'فيه بضاعة قديمة اتشالت'); }
  }

function v2Announce() {
    const { ensureV2, banner } = mmRuntime;
    const v = ensureV2(mmRuntime.g), w = mmRuntime.V2_WEATHER[v.weather], s = mmRuntime.V2_SEASONS[v.season];
    const rival = v.rival ? ' · المنافس عامل خصم ' + Math.round(v.rival.off * 100) + '% على ' + mmRuntime.CATN[v.rival.cat] : '';
    banner(w.ico + ' ' + w.name + (v.season !== 'normal' ? ' · ' + s.ico + ' ' + s.name : ''), w.note + rival, v.weather === 'rain' || v.rival ? 'bad' : 'good');
  }

  return {
    init() {
    },
  };
}
