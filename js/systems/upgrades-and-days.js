// التغييرات المؤجلة والترقيات وبدء اليوم.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_upgrades(mmRuntime) {
  mmRuntime.sanitizePending = sanitizePending;
  mmRuntime.pendingList = pendingList;
  mmRuntime.projectedUpgradeLevel = projectedUpgradeLevel;
  mmRuntime.pendingStaff = pendingStaff;
  mmRuntime.projectedStaffLevels = projectedStaffLevels;
  mmRuntime.pendingLabel = pendingLabel;
  mmRuntime.pendingHTML = pendingHTML;
  mmRuntime.queueStaff = queueStaff;
  mmRuntime.fireStaff = fireStaff;
  mmRuntime.applyPending = applyPending;
  mmRuntime.nextDay = nextDay;
  mmRuntime.nextCost = nextCost;
  mmRuntime.affordableCount = affordableCount;
  mmRuntime.buy = buy;
  mmRuntime.upgradeCards = upgradeCards;

function sanitizePending(list) {
    const out = [], seen = new Set();
    (Array.isArray(list) ? list : []).forEach((e) => {
      if (!e || typeof e !== 'object') return;
      if (e.kind === 'upgrade' && mmRuntime.DEFERRED_UP.includes(e.id)) {
        const u = mmRuntime.CONFIG.upgrades.find((x) => x.id === e.id), level = Math.floor(+e.level);
        if (!u || level < 1 || level > u.costs.length || seen.has('u:' + e.id + ':' + level)) return;
        seen.add('u:' + e.id + ':' + level);
        out.push({ kind: 'upgrade', id: e.id, level: level, cost: u.costs[level - 1], day: Math.max(1, Math.floor(+e.day) || 1) });
      } else if (e.kind === 'staff' && mmRuntime.CONFIG.staff[e.role]) {
        const level = Math.floor(+e.level);
        if (level < 0 || level > 3 || seen.has('s:' + e.role)) return;
        seen.add('s:' + e.role);
        out.push({ kind: 'staff', role: e.role, level: level, day: Math.max(1, Math.floor(+e.day) || 1) });
      } else if ((e.kind === 'staffAdd' || e.kind === 'staffFire') && mmRuntime.CONFIG.staff[e.role]) {
        const uid = Math.max(1, Math.floor(+e.uid) || 0), level = Math.max(1, Math.min(3, Math.floor(+e.level) || 1));
        if (!uid || seen.has(e.kind + ':' + uid)) return; seen.add(e.kind + ':' + uid);
        out.push(e.kind === 'staffAdd' ? { kind:e.kind, uid:uid, role:e.role, level:level, day:Math.max(1, Math.floor(+e.day) || 1) }
          : { kind:e.kind, uid:uid, role:e.role, day:Math.max(1, Math.floor(+e.day) || 1) });
      }
    });
    return out;
  }

function pendingList() { mmRuntime.g.pending = sanitizePending(mmRuntime.g.pending); return mmRuntime.g.pending; }

function projectedUpgradeLevel(id) {
    return pendingList().filter((e) => e.kind === 'upgrade' && e.id === id).reduce((m, e) => Math.max(m, e.level), mmRuntime.lvl(mmRuntime.g, id));
  }

function pendingStaff(role) { return pendingList().filter((e) => (e.kind === 'staffAdd' || e.kind === 'staffFire') && e.role === role); }

function projectedStaffLevels() {
    const m = {}; Object.keys(mmRuntime.CONFIG.staff).forEach((k) => { const ws = mmRuntime.projectedRoster().filter((w) => w.role === k); m[k] = ws.length ? Math.max.apply(null, ws.map((w) => w.level)) : 0; }); return m;
  }

function pendingLabel(e) {
    if (e.kind === 'upgrade') { const u = mmRuntime.CONFIG.upgrades.find((x) => x.id === e.id); return u.emoji + ' ' + u.name + ' مستوى ' + e.level; }
    if (e.kind === 'staffAdd') return mmRuntime.CONFIG.staff[e.role].emoji + ' ' + mmRuntime.CONFIG.cands[e.role][e.level - 1].n + ' #' + e.uid + ' (' + mmRuntime.CONFIG.staff[e.role].name + ')';
    if (e.kind === 'staffFire') { const w = mmRuntime.workers().find((x) => x.uid === e.uid); return mmRuntime.CONFIG.staff[e.role].emoji + ' ' + (w ? mmRuntime.workerLabel(w) : '#' + e.uid) + ' هيمشي'; }
    return mmRuntime.CONFIG.staff[e.role].name;
  }

function pendingHTML() {
    const list = pendingList();
    return list.length ? '<div class="mm-tip">⏳ <b>هيوصل بكرة</b> أول اليوم الجديد: ' + list.map(pendingLabel).join(' · ') + ' · متحفظ، وأي تمن مدفوع اتخصم مرة واحدة</div>' : '';
  }

function queueStaff(k, lv) {
    if (!mmRuntime.CONFIG.staff[k] || lv < 1 || lv > 3) return false;
    if (mmRuntime.runMode === 'daily') { mmRuntime.toast('📅 التحدي يوم واحد · التوظيف والترقيات للتصفح بس هنا عشان مفيش بكرة', 3400); return false; }
    const proj = mmRuntime.runMode === 'sandbox' ? mmRuntime.workers() : mmRuntime.projectedRoster();
    if (proj.length >= mmRuntime.staffCap()) { mmRuntime.toast('سعة الموظفين ' + mmRuntime.staffCap() + ' على قد المرحلة (بالمعلقين) · وسّع المحل', 3200); return false; }
    if (k === 'cashier' && proj.filter((w) => w.role === k).length >= mmRuntime.cashierStations()) {
      mmRuntime.toast('🧾 الكاشيرين على قد المحطات الحقيقية: ' + mmRuntime.cashierStations() + (mmRuntime.lvl(mmRuntime.g,'till2') ? ' (رئيسي + تاني)' : ' (رئيسي بس لحد ما تشتري التاني)'), 4200); return false;
    }
    const w = { uid:mmRuntime.g.staffSeq++, role:k, level:lv };
    if (mmRuntime.runMode === 'sandbox') { mmRuntime.g.roster.push(w); mmRuntime.syncRoster(); mmRuntime.snd('coin', .7); return true; }
    mmRuntime.g.pending = pendingList().concat([{ kind:'staffAdd', uid:w.uid, role:k, level:lv, day:mmRuntime.g.day }]); mmRuntime.snd('coin', .7);
    mmRuntime.toast('⏳ ' + mmRuntime.workerLabel(w) + ' اتوظف · هييجي بكرة أول اليوم الجديد', 3800); mmRuntime.writeSave(); return true;
  }

function fireStaff(uid) {
    const w = mmRuntime.workers().find((x) => x.uid === +uid); if (!w) return false;
    if (mmRuntime.runMode === 'daily') { mmRuntime.toast('📅 التحدي يوم واحد · التوظيف للتصفح بس هنا', 3000); return false; }
    if (mmRuntime.runMode === 'sandbox') { mmRuntime.g.roster = mmRuntime.workers().filter((x) => x.uid !== w.uid); mmRuntime.syncRoster(); mmRuntime.snd('click', .7); return true; }
    if (pendingList().some((e) => e.kind === 'staffFire' && e.uid === w.uid)) return false;
    mmRuntime.g.pending = pendingList().concat([{ kind:'staffFire', uid:w.uid, role:w.role, day:mmRuntime.g.day }]); mmRuntime.snd('click', .7);
    mmRuntime.toast('⏳ ' + mmRuntime.workerLabel(w) + ' هيكمل النهاردة ويمشي من بكرة', 3800); mmRuntime.writeSave(); return true;
  }

function applyPending(entries) {
    const list = sanitizePending(entries), arrived = [];
    list.filter((e) => e.kind === 'upgrade').sort((a, b) => a.level - b.level).forEach((e) => {
      if (e.level <= mmRuntime.lvl(mmRuntime.g, e.id)) return;
      mmRuntime.g.up[e.id] = e.level; arrived.push(pendingLabel(e)); mmRuntime.unlockAch('upgrade');
    });
    list.filter((e) => e.kind === 'staffFire').forEach((e) => {
      if (!mmRuntime.workers().some((w) => w.uid === e.uid)) return;
      arrived.push(pendingLabel(e)); mmRuntime.g.roster = mmRuntime.workers().filter((w) => w.uid !== e.uid);
    });
    mmRuntime.syncRoster();
    list.filter((e) => e.kind === 'staffAdd').forEach((e) => {
      if (mmRuntime.workers().some((w) => w.uid === e.uid)) return;
      mmRuntime.g.roster.push({ uid:e.uid, role:e.role, level:e.level }); mmRuntime.unlockAch('hire'); arrived.push(pendingLabel(e));
    });
    mmRuntime.syncRoster(); mmRuntime.g.pending = []; return arrived;
  }

function nextDay() {
    mmRuntime.actors = []; mmRuntime.queueSeq = 0; mmRuntime.player.carry = null; mmRuntime.player.x = mmRuntime.MGMT_SPOT[0]; mmRuntime.player.z = mmRuntime.MGMT_SPOT[1]; mmRuntime.player.yaw = Math.PI; mmRuntime.look.pitch = 0;
    const old = mmRuntime.g;
    mmRuntime.g = mmRuntime.fresh(old.day + 1, old.coins, old.up);
    mmRuntime.g.shelves = old.shelves; mmRuntime.g.prices = old.prices; mmRuntime.g.store = old.store; mmRuntime.g.door = old.door; mmRuntime.g.staff = old.staff; mmRuntime.g.staffLv = old.staffLv; mmRuntime.g.roster = old.roster || []; mmRuntime.g.staffSeq = old.staffSeq || 1; mmRuntime.g.supply = old.supply || mmRuntime.supplyFresh(); mmRuntime.ensureSupply(); mmRuntime.syncRoster(); mmRuntime.g.bays = old.bays; mmRuntime.g.slots = old.slots; mmRuntime.g.unplaced = (old.unplaced || []).slice(); mmRuntime.g.placementPaused = !!old.placementPaused; mmRuntime.g.listed = old.listed; mmRuntime.g.bpos = old.bpos; mmRuntime.g.bplace = old.bplace; mmRuntime.g.room = old.room; mmRuntime.g.shopOpen = false; mmRuntime.syncBays(mmRuntime.g); mmRuntime.g.pos = old.pos; mmRuntime.g.evPlan = mmRuntime.planEvent(mmRuntime.g.day);
    const arrived = applyPending(old.pending);   // وصلت قبل فتح اليافطة؛ اليوم نفسه لسه بيبدأ مقفول
    mmRuntime.g.orders = old.orders; mmRuntime.g.orders.forEach((o) => { if (!o.invoice) o.eta = Math.min(o.eta, mmRuntime.E.nightDelay); });
    const supplyNotes = mmRuntime.processSupplyDay();
    mmRuntime.g.hist = (old.hist || []).concat([{ d: old.day, rev: old.dayCoins || 0, srv: old.served || 0, net: old.net || 0, lost: old.walkouts || 0 }]).slice(-14);
    mmRuntime.g.soldAll = Object.assign({}, old.soldAll || {});
    Object.keys(old.sold || {}).forEach((k) => { mmRuntime.g.soldAll[k] = (mmRuntime.g.soldAll[k] || 0) + old.sold[k]; });
    mmRuntime.g.v2 = old.v2; mmRuntime.ensureV2(mmRuntime.g); mmRuntime.v2SetupDay(mmRuntime.g);
    if (mmRuntime.g.day >= 5) mmRuntime.unlockAch('day5');
    mmRuntime.g.r4 = 1; mmRuntime.g.maint = old.maint || { lamp: -1, belt: false, fridge: false, t: 110 }; mmRuntime.g.broomHeld = !!old.broomHeld; mmRuntime.g.payStat = old.payStat; mmRuntime.g.salesLog = old.salesLog; mmRuntime.g.pendingHold = null; mmRuntime.dayEndSave = null; mmRuntime.hidePanel(); mmRuntime.closeShop(); mmRuntime.v2Announce(); if (!mmRuntime.g.placementPaused) mmRuntime.startShelfQueue();
    mmRuntime.writeSave();   // القايمة الفاضية والتفعيل بيتحفظوا، فإعادة التحميل ما تكررش حاجة
    if (arrived.length) mmRuntime.toast('✅ وصل النهاردة: ' + arrived.join(' · ') + ' · المحل لسه مقفول لحد اليافطة', 5600);
    else if (supplyNotes.length) mmRuntime.toast('🚚 ' + supplyNotes.join(' · '), 5600);
    if (mmRuntime.debtSummary().overdue) setTimeout(() => mmRuntime.toast('⚠️ فيه فواتير متأخرة بـ ' + mmRuntime.debtSummary().overdue + ' ج · عقود المورد المتأخر واقفة لحد السداد', 6200), arrived.length ? 900 : 0);
  }

function nextCost(u) { const l = mmRuntime.DEFERRED_UP.includes(u.id) ? projectedUpgradeLevel(u.id) : mmRuntime.lvl(mmRuntime.g, u.id); return l < u.costs.length ? u.costs[l] : null; }

function affordableCount() { return mmRuntime.CONFIG.upgrades.filter((u) => { const c = nextCost(u); return c != null && c <= mmRuntime.g.coins; }).length; }

function buy(id) {
    const u = mmRuntime.CONFIG.upgrades.find((x) => x.id === id); if (!u) return false;
    const c = nextCost(u);
    if (c == null || c > mmRuntime.g.coins) return false;
    if (mmRuntime.DEFERRED_UP.includes(id) && mmRuntime.runMode === 'daily') { mmRuntime.toast('📅 التحدي يوم واحد · التوظيف والترقيات للتصفح بس هنا عشان مفيش بكرة', 3400); return false; }
    if (mmRuntime.DEFERRED_UP.includes(id) && mmRuntime.runMode === 'story') {
      const level = projectedUpgradeLevel(id) + 1;   // بالمعلق، فمفيش مستوى بيتشترى مرتين
      if (level > u.costs.length) return false;
      mmRuntime.g.coins -= c;   // خصم واحد وقت الشراء بس
      mmRuntime.g.pending = pendingList().concat([{ kind: 'upgrade', id: id, level: level, cost: c, day: mmRuntime.g.day }]);
      mmRuntime.snd('coin', 0.8);
      mmRuntime.toast('⏳ ' + u.name + ' مستوى ' + level + ' اتطلبت · هيوصل بكرة أول اليوم الجديد', 4000);
      mmRuntime.writeSave();
      return true;
    }
    if (id === 'store' && mmRuntime.listedCount(mmRuntime.g) < mmRuntime.STOR_STAGES[mmRuntime.lvl(mmRuntime.g, 'store') + 1].need) { mmRuntime.toast('توسعة المخزن دي محتاجة ' + mmRuntime.STOR_STAGES[mmRuntime.lvl(mmRuntime.g, 'store') + 1].need + ' صنفًا في الكتالوج · عندك ' + mmRuntime.listedCount(mmRuntime.g), 3000); return false; }
    mmRuntime.g.coins -= c; mmRuntime.g.up[id] = mmRuntime.lvl(mmRuntime.g, id) + 1; mmRuntime.snd('coin', 0.8);
    mmRuntime.unlockAch('upgrade'); if (id === 'store' || id === 'island' || id === 'floor') mmRuntime.unlockAch('expand');
    if (['floor', 'store', 'carts', 'island', 'till2'].includes(id)) mmRuntime.NAV.ready = false;
    if (id === 'floor') mmRuntime.toast('🧱 مرحلة ' + mmRuntime.stageOf(mmRuntime.g) + ' اتفتحت · المحل بقى ' + mmRuntime.stageRect(mmRuntime.g).area + ' م²', 4200);
    if (id === 'store') mmRuntime.toast('🏗️ المخزن كبر · ' + mmRuntime.storRect(mmRuntime.g).area + ' م² · البضاعة أصلًا بلا سقف كمية', 3600);
    if (id === 'carts') mmRuntime.toast('🛒 عربات التسوق وصلت جنب البوابة', 3200);
    mmRuntime.writeSave();
    return true;
  }

function upgradeCards(flash, kind) {
    return mmRuntime.CONFIG.upgrades.filter((u) => !kind || (kind === 'expand') === mmRuntime.EXPAND.includes(u.id)).map((u) => {
      const l = mmRuntime.lvl(mmRuntime.g, u.id), pl = mmRuntime.DEFERRED_UP.includes(u.id) ? projectedUpgradeLevel(u.id) : l, c = nextCost(u);
      const locked = u.id === 'store' && c != null && mmRuntime.listedCount(mmRuntime.g) < mmRuntime.STOR_STAGES[l + 1].need;
      const can = c != null && c <= mmRuntime.g.coins && !locked;
      const pend = pl > l;
      const info = u.id === 'floor' && c != null ? 'دلوقتي ' + mmRuntime.stageRect(mmRuntime.g).area + ' م² · ' + u.info[l] + ' · موظفين لحد ' + mmRuntime.staffCap()
        : u.id === 'store' && c != null ? u.info[l] + ' · كتالوجك ' + mmRuntime.listedCount(mmRuntime.g) + ' صنفًا'
        : c == null ? (pend ? '⏳ مستوى ' + pl + ' هيوصل بكرة أول اليوم الجديد' : 'اتكمّلت ✓')
        : (pend ? '⏳ مستوى ' + pl + ' هيوصل بكرة · اللي بعده: ' : '') + u.info[pl] + (mmRuntime.DEFERRED_UP.includes(u.id) && mmRuntime.runMode === 'story' ? ' · الشراء دلوقتي والتفعيل بكرة' : '');
      let pips = ''; for (let k = 0; k < u.costs.length; k++) pips += k < l ? '●' : k < pl ? '◐' : '○';
      return '<div class="mm-card' + (can ? ' can' : '') + (c == null && !pend ? ' max' : '') + (flash === u.id ? ' flash' : '') + '">' +
        '<div class="mm-ce">' + u.emoji + '</div><b>' + u.name + '</b><div class="mm-pips">' + pips + '</div>' +
        '<small>' + info + '</small>' +
        (c == null ? '<span class="mm-done">' + (pend ? '⏳ هيوصل بكرة' : 'تم') + '</span>' : '<button class="mm-buy" data-up="' + u.id + '"' + (can ? '' : ' disabled') + '>🪙 ' + c + (mmRuntime.DEFERRED_UP.includes(u.id) && mmRuntime.runMode === 'story' ? ' · ييجي بكرة' : '') + '</button>') +
        '</div>';
    }).join('');
  }

  return {
    init() {
// ---------- المعلقات لبكرة ----------
  // الكود القديم كان قافل تطبيقين بس لما بعد قفل المحل: 👥 التوظيف و🛠️ الترقيات
  // (رفوف أكبر/تعبئة أسرع/سكانر أسرع). التوسعة والمخزن والكتالوج والبضاعة والرفوف
  // والأسعار والصيانة كانوا مفتوحين وفوريين أصلًا، فمش بيتأجلوا. بكده الاعتماديات
  // سليمة: توسعة أو كاشير تاني أو صنف/مخزن اشتريته النهاردة موجود فعلًا قبل ما
  // المعلقات تتفعل أول اليوم الجديد، والتفعيل نفسه ترقيات الأول وبعدين عمال.
mmRuntime.DEFERRED_UP = ['shelf', 'restock', 'scan'];
mmRuntime.projectedStaffCount = () => mmRuntime.projectedRoster().length;
mmRuntime.wagesProjected = () => mmRuntime.projectedRoster().reduce((s, w) => s + mmRuntime.workerCand(w).wage, 0);
mmRuntime.EXPAND = ['floor', 'till2', 'store', 'carts', 'island', 'sdoor'];
    },
  };
}
