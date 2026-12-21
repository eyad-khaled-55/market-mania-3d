// بدء اليوم الجديد.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_days(mmRuntime) {
  mmRuntime.nextDay = nextDay;

function nextDay() {
    if (mmRuntime.togglePhoto) mmRuntime.togglePhoto(false);   // وضع التصوير ما يتسربش لليل/القائمة/لعبة جديدة والHUD يفضل ظاهر
    const { fresh, supplyFresh, ensureSupply, syncRoster, syncBays, planEvent, applyPending, processSupplyDay, ensureV2, v2SetupDay, unlockAch, hidePanel, closeShop, v2Announce, startShelfQueue, writeSave, toast, debtSummary } = mmRuntime;
    const old = mmRuntime.g;
    // بضاعة في الإيد ما تختفيش مع اليوم الجديد: كرتونة اللاعب وكراتين العمال
    // وسلال الزباين اللي لسه جوه ترجع المخزن قبل ما الحالة تتبدل.
    if (!old.store || typeof old.store !== 'object') old.store = {};
    const back = (id, qty, fresh) => { if (id) mmRuntime.poolAdd(old, 'store', id, qty, fresh); };   // G11: رجوع نهاية اليوم بصلاحيته
    back(mmRuntime.player.carry, mmRuntime.player.carryQty, mmRuntime.player.carryFresh);
    Object.values(old.agents || {}).forEach((a) => { if (a) { back(a.id, a.qty, a.fresh); a.qty = 0; } });
    (mmRuntime.actors || []).forEach((a) => { (a.basket || []).forEach((b) => back(b.id, b.qty, b.fresh)); if (a.stolen) back(a.stolen.id, a.stolen.qty, a.stolen.fresh); });
    mmRuntime.actors = []; mmRuntime.queueSeq = 0; mmRuntime.player.carry = null; mmRuntime.player.carryQty = 0;
    mmRuntime.holdBay = -1; mmRuntime.holdNew = false; old.hold = null;   // رف محمول يرجع مكانه/منطقة الاستلام ببضاعته
    mmRuntime.player.x = mmRuntime.MGMT_SPOT[0]; mmRuntime.player.z = mmRuntime.MGMT_SPOT[1]; mmRuntime.player.yaw = Math.PI; mmRuntime.look.pitch = 0;
    mmRuntime.g = fresh(old.day + 1, old.coins, old.up);
    mmRuntime.g.sec = old.sec; mmRuntime.g.prices = old.prices; mmRuntime.g.store = old.store; mmRuntime.g.door = old.door; mmRuntime.g.storeFresh = old.storeFresh || {}; mmRuntime.g.doorFresh = old.doorFresh || {}; mmRuntime.g.staff = old.staff; mmRuntime.g.staffLv = old.staffLv; mmRuntime.g.roster = old.roster || []; mmRuntime.g.staffSeq = old.staffSeq || 1; mmRuntime.g.supply = old.supply || supplyFresh(); ensureSupply(); syncRoster(); mmRuntime.g.bays = old.bays; mmRuntime.g.slots = old.slots; mmRuntime.g.unplaced = (old.unplaced || []).slice(); mmRuntime.g.placementPaused = !!old.placementPaused; mmRuntime.g.listed = old.listed; mmRuntime.g.bpos = old.bpos; mmRuntime.g.bplace = old.bplace; mmRuntime.g.room = old.room; mmRuntime.g.cart = old.cart || {}; mmRuntime.g.shopOpen = false; syncBays(mmRuntime.g); mmRuntime.g.pos = old.pos; mmRuntime.g.evPlan = planEvent(mmRuntime.g.day);
    const arrived = applyPending(old.pending);   // وصلت قبل فتح اليافطة؛ اليوم نفسه لسه بيبدأ مقفول
    mmRuntime.g.supplyExtra = old.supplyExtra || {};   // G10: المجمّع المؤجل يعيش عبر الأيام لحد بيع/فقد البضاعة
    mmRuntime.g.orders = old.orders; mmRuntime.g.orders.forEach((o) => { if (!o.invoice) o.eta = Math.min(o.eta, mmRuntime.E.nightDelay); });
    const supplyNotes = processSupplyDay();
    mmRuntime.g.hist = (old.hist || []).concat([{ d: old.day, rev: old.dayCoins || 0, srv: old.served || 0, net: old.net || 0, lost: old.walkouts || 0 }]).slice(-14);
    mmRuntime.g.soldAll = Object.assign({}, old.soldAll || {});
    Object.keys(old.sold || {}).forEach((k) => { mmRuntime.g.soldAll[k] = (mmRuntime.g.soldAll[k] || 0) + old.sold[k]; });
    mmRuntime.g.v2 = old.v2; ensureV2(mmRuntime.g); v2SetupDay(mmRuntime.g);
    if (mmRuntime.g.day >= 5) unlockAch('day5');
    mmRuntime.g.r4 = 1; mmRuntime.g.maint = old.maint || { lamp: -1, belt: false, fridge: false, t: 110 }; mmRuntime.g.broomHeld = !!old.broomHeld; mmRuntime.g.payStat = old.payStat; mmRuntime.g.salesLog = old.salesLog; mmRuntime.g.pendingHold = null; mmRuntime.dayEndSave = null; hidePanel(); closeShop(); v2Announce(); if (!mmRuntime.g.placementPaused) startShelfQueue();
    writeSave(true);   // لقطة حدّ اليوم: المعلقات اتطبقت، فإعادة التحميل تبدأ اليوم من أوله وما تكررش التفعيل
    if (arrived.length) toast('✅ وصل النهاردة: ' + arrived.join(' · ') + ' · المحل لسه مقفول لحد اليافطة', 5600);
    else if (supplyNotes.length) toast('🚚 ' + supplyNotes.join(' · '), 5600);
    if (debtSummary().overdue) setTimeout(() => toast('⚠️ فيه فواتير متأخرة بـ ' + debtSummary().overdue + ' ج · عقود المورد المتأخر واقفة لحد السداد', 6200), arrived.length ? 900 : 0);
  }

  return {
    init() {
    },
  };
}
