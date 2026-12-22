// حلقة اللعبة وخطافات الاختبار والإيقاف.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_loop(mmRuntime) {
  mmRuntime.advance = advance;
  mmRuntime.frame = frame;

function advance(dt) {
    const { pointerLocked, freeRoam, releasePointerLock, update, updateTill } = mmRuntime;
    if (pointerLocked() && !freeRoam()) releasePointerLock();   // شبكة أمان لأي انتقال حالة
    if (mmRuntime.paused) return;
    if (!(mmRuntime.ui.open && mmRuntime.ui.mode === 'day')) update(dt);   // tillMode داخل التحديث الكامل مرة واحدة؛ الإدارة النهارية بس بسلوكها الحالي
    else if (mmRuntime.g && mmRuntime.g.phase === 'playing') updateTill(dt);
  }

function frame(now) {
    const { draw, resize } = mmRuntime;
    mmRuntime.raf = requestAnimationFrame(frame);
    const raw0 = (now - mmRuntime.last) / 1000;
    const raw = Number.isFinite(raw0) ? mmRuntime.clamp(raw0, 0, 0.25) : 0;
    const dt = Math.min(0.05, raw);
    mmRuntime.last = now; mmRuntime.fdt = dt;
    const perf = mmRuntime._perf || (mmRuntime._perf = { draws: 0, skipped: 0, errors: 0, lastDraw: 0 });
    // رسم مخفّض خلف القوائم/الإيقاف/الإدارة: المشهد ثابت أو ورا لوحة،
    // فـ5-10 إطارات/ثانية كفاية لأي تغيّر، واللعب نفسه بمعدل كامل.
    // المحاكاة وHUD الإدارة النهارية بيكملوا كل إطار زي ما هم.
    const g = mmRuntime.g;
    const throttleMs = mmRuntime.paused ? 200
      : (mmRuntime.ui.open || (g && g.phase !== 'playing')) ? 100 : 0;
    try {
      advance(dt);
      if (!throttleMs || now - perf.lastDraw >= throttleMs) {
        perf.lastDraw = now; perf.draws++;
        draw();
      } else perf.skipped++;
      perf.errors = 0;
    } catch (e) {
      // قاطع أخطاء: استثناء متكرر ما يفضلش يتكرر كل إطار للأبد.
      perf.errors++;
      console.error(e);
      if (perf.errors >= 5) {
        cancelAnimationFrame(mmRuntime.raf);
        if (mmRuntime.toast) mmRuntime.toast('⚠️ حصل خطأ متكرر ووقفنا اللعبة عشان ما تعلّقش · حدّث الصفحة', 8000);
      }
      return;
    }
    // جودة تلقائية أثناء اللعب الكامل بس (مش خلف القوائم): هبوط أبكر من
    // قبل (34ms بدل 50ms) فالجهاز البطيء يخفف قبل ما يبقى تقطيع واضح،
    // وجهاز 30fps ثابت (33.3ms) ما بيهبطش.
    if (!throttleMs) {
      mmRuntime.qAvg += (Math.min(raw, 0.1) - mmRuntime.qAvg) * 0.05;
      mmRuntime.qTime += raw;
      if (mmRuntime.qTime > 2.0) {
        if (mmRuntime.qAvg > 0.034 && mmRuntime.qLevel < Math.min(mmRuntime.qLevels.length - 1, mmRuntime.gfx ? mmRuntime.gfx.qMax : 3)) { mmRuntime.qLevel++; mmRuntime.qTime = 0; resize(); }
        else if (mmRuntime.qAvg < 0.0185 && mmRuntime.qLevel > (mmRuntime.gfx ? Math.min(mmRuntime.gfx.qMin, mmRuntime.qLevels.length - 1) : 0) && mmRuntime.qTime > 12) { mmRuntime.qLevel--; mmRuntime.qTime = 0; mmRuntime.qAvg = 0.02; resize(); }
        else if (mmRuntime.qTime > 12) mmRuntime.qTime = 3;
      }
    }
  }

  return {
    init() {
    const { tutSkip, showStart, sndSetOn, startRun, newCustomer, openShop, closeShop, placeOrder, fixedCosts, guideTarget, renderDayEnd, buy, endDay, resize, fireStaff, queueStaff, startEvent, callTech, update, draw, unlockAch, startSandbox, startDaily, dailyInfo, dailyIntro, showAch, sbTools, payWith, scanUnit, ensureV2, v2MakeOnline, v2OnlineAction, v2Collect, v2Deliver, v2AddDirt, v2Clean, v2SpawnMul, v2DemandWeight, v2StyleAction, v2EndDay, v2SetupDay, v2Review, nextDay, continueRun, doAction, toggleSign, holdPose, poseProblem, rotateShelf, grabShelf, dropShelf, fitAction, walkable, pileP, doorP, bayP, navPath, waitPt, slotOf, cancelShelf, loadSave, writeSave, renderShop, stageRect, storRect, slotItem, enterTill, exitTill, tillProjected, tillHit, tillClick, posButtons, tillUnitLayout, customerRate, staffCap, ensureMaint, forceMaint, repairMaint, shortagePlan, localPt, pointerLocked, freeRoam, capturePointer, releasePointerLock, inputVec, buyShelves, startShelfQueue, giveUp, pendingList, projectedRoster, cashierAssignments, wagesNow, ensureSupply, supplierCartonPrice, quoteSupply, signContract, cancelContract, processSupplyDay, payInvoice, debtSummary, deliverSupplyOrder, projectedStaffLevels, projectedUpgradeLevel, toggleDoor } = mmRuntime;
// ---------- الحلقة ----------
mmRuntime.last = (window.performance && performance.now()) ? performance.now() : Date.now();
mmRuntime.raf = 0;
mmRuntime.$('mm-tuts').addEventListener('click', tutSkip);
showStart();
mmRuntime.raf = requestAnimationFrame(frame);
// واجهة للتجربة فقط
  window.__mm = {
    snd: function () { return mmRuntime.SND.log; }, sndState: function () { let pk = 0; try { const d = new Uint8Array(1024); mmRuntime.SND.an.getByteTimeDomainData(d); for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i] - 128)); } catch (e) {} return { st: mmRuntime.SND.ctx ? mmRuntime.SND.ctx.state : 'none', on: mmRuntime.SND.on, peak: pk }; }, sndOn: sndSetOn, actors: function () { return mmRuntime.actors; }, unlock: mmRuntime.unlockSnd,
    meta: mmRuntime.meta, goal: function () { return mmRuntime.g.goal; }, tut: function () { return mmRuntime.g.tut; }, paused: function () { return mmRuntime.paused; }, menu: showStart,
    start: startRun, spawn: newCustomer, ui: mmRuntime.ui, openShop: openShop, closeShop: closeShop, placeOrder: placeOrder, priceOf: mmRuntime.priceOf, fixedCosts: fixedCosts, player: mmRuntime.player, state: function () { return mmRuntime.g; },
    guide: function () { return guideTarget(); }, setPlayer: function (x, z) { mmRuntime.player.x = x; mmRuntime.player.z = z; }, carry: function (id, q) { mmRuntime.player.carry = id; if (q != null) mmRuntime.player.carryQty = q; },
    stock: function (id, n) { const s = mmRuntime.sectionsOf(mmRuntime.g, id)[0]; if (s == null) return -1; mmRuntime.g.sec[s].stock = Math.max(0, Math.floor(n)); if (!mmRuntime.g.sec[s].stock) mmRuntime.g.sec[s].fresh = 100; return s; },
    sections: { sec: () => mmRuntime.g.sec, secOf: (s) => mmRuntime.secOf(mmRuntime.g, s), sectionsOf: (id) => mmRuntime.sectionsOf(mmRuntime.g, id), shelfStock: (id) => mmRuntime.shelfStock(mmRuntime.g, id), listedItems: () => mmRuntime.listedItems(mmRuntime.g).map((x) => x.id), pileItems: () => mmRuntime.pileItems(mmRuntime.g).map((x) => x.id), unlocked: () => mmRuntime.unlocked().map((x) => x.id), canStock: (s, id) => mmRuntime.canStock(mmRuntime.g, s, id), problem: (s, id) => mmRuntime.sectionProblem(mmRuntime.g, s, id), add: (s, n, fr) => mmRuntime.addSection(mmRuntime.g, s, n, fr), take: (s, n) => mmRuntime.takeSection(mmRuntime.g, s, n), returnUnits: (id, q, s, fr) => mmRuntime.returnUnits(mmRuntime.g, id, q, s, fr), pick: (id, o) => mmRuntime.pickSection(mmRuntime.g, id, o), set: (s, n, fr) => { mmRuntime.g.sec[s].stock = Math.max(0, Math.floor(n)); mmRuntime.g.sec[s].fresh = fr != null ? fr : (mmRuntime.g.sec[s].stock ? mmRuntime.g.sec[s].fresh : 100); return mmRuntime.g.sec[s]; }, freshOf: (id) => mmRuntime.v2FreshOf(id), slotItem: (s) => { const x = slotItem(mmRuntime.g, s); return x ? x.id : null; }, cap: () => mmRuntime.capOf(mmRuntime.g) }, coins: function (n) { mmRuntime.g.coins = n; if (mmRuntime.g.phase === 'dayEnd') renderDayEnd(null); }, buy: buy, up: function () { return mmRuntime.g.up; }, c2: function () { return mmRuntime.g.c2; },
    skip: function (s) { mmRuntime.g.timeLeft -= s; }, endDay: endDay, resize: resize, till: function () { return mmRuntime.g.till; }, staff: function () { return mmRuntime.g.staff; }, hire: function (k, v) { return v === false ? (mmRuntime.workers(k)[0] ? fireStaff(mmRuntime.workers(k)[0].uid) : false) : queueStaff(k, 1); }, ev: function () { return mmRuntime.g.ev; }, plan: function (t) { mmRuntime.g.evPlan = t ? { type: t, at: mmRuntime.g.timeLeft + 1, fired: false } : null; }, startEvent: startEvent, callTech: callTech, rs: function () { return mmRuntime.g.rs; }, gd: function () { return mmRuntime.g.gd; }, gg: function () { return mmRuntime.g; },
    look: function (y, p) { if (y != null) mmRuntime.player.yaw = y; if (p != null) mmRuntime.look.pitch = p; }, view: function () { return { yaw: mmRuntime.player.yaw, pitch: mmRuntime.look.pitch, x: mmRuntime.player.x, z: mmRuntime.player.z, closing: mmRuntime.g.closing, failing: mmRuntime.g.failing, n: mmRuntime.actors.length, ov: mmRuntime.ovMix, cm: mmRuntime.camMix }; },
    step: function (n) { for (let i = 0; i < n; i++) update(1 / 30); },
    advance: advance, draw: draw, frame: frame, setQ: function (v) { mmRuntime.qLevel = v; },
    ach: function () { return mmRuntime.meta.ach; }, unlockAch: unlockAch, startSandbox: startSandbox, startDaily: startDaily, dailyInfo: dailyInfo, dailyIntro: dailyIntro, showAch: showAch, sbTools: sbTools, mode: function () { return mmRuntime.runMode; }, showStart: showStart,
        pay: payWith, scanUnit: scanUnit, atTill: function () { return mmRuntime.playerAtTill; }, cam: function () { return mmRuntime.camMix; }, aimf: function () { return mmRuntime.aim; },
    tick: function (n) { try { mmRuntime.fdt = 1 / 60; for (let i = 0; i < (n || 1); i++) { update(1 / 60); draw(); } } catch (e) { try { window.__err = (e && e.stack ? e.stack.slice(0, 500) : String(e)); } catch (x) {} } },
    v2: function () { return ensureV2(mmRuntime.g); }, v2MakeOnline: v2MakeOnline, v2OnlineAction: v2OnlineAction, v2Collect: v2Collect, v2Deliver: v2Deliver, v2AddDirt: v2AddDirt, v2Clean: v2Clean, v2SpawnMul: v2SpawnMul, v2DemandWeight: v2DemandWeight, v2StyleAction: v2StyleAction, v2EndDay: v2EndDay, v2SetupDay: function () { return v2SetupDay(mmRuntime.g); }, v2Review: v2Review, v2Street: function () { return { cars: mmRuntime.v2Cars, walkers: mmRuntime.v2Walkers }; }, nextDay: nextDay, continueRun: continueRun, doAction: doAction, toggleSign: toggleSign, holdPose: holdPose, poseProblem: poseProblem, rotateShelf: rotateShelf, grabShelf: grabShelf, dropShelf: dropShelf, fitAction: fitAction, walkable: walkable, pileP: (i) => pileP(mmRuntime.g, i), doorP: (i) => doorP(mmRuntime.g, i), bayP: bayP, navPath: navPath, waitPt: waitPt, slotOf: (id) => slotOf(mmRuntime.g, id), cancelShelf: cancelShelf, hold: () => mmRuntime.holdBay, loadSave: loadSave, writeSave: writeSave, renderShop: renderShop,
    round4: {
      stages: () => mmRuntime.STAGES.map((q, i) => ({ stage: i, x0: mmRuntime.X0, z0: mmRuntime.Z0, x1: q.x1, z1: q.z1, area: +((q.x1 - mmRuntime.X0) * (q.z1 - mmRuntime.Z0)).toFixed(1) })),
      rect: () => stageRect(mmRuntime.g), storage: () => Object.assign({}, storRect(mmRuntime.g), { unlimitedGoods: true, listed: mmRuntime.listedCount(mmRuntime.g), piles: mmRuntime.pileItems(mmRuntime.g).map((it) => ({ id: it.id, p: pileP(mmRuntime.g, it.id) })), dock: mmRuntime.ITEMS.filter((it) => mmRuntime.g.door[it.id] > 0).map((it) => ({ id: it.id, p: doorP(mmRuntime.g, it.id) })) }),
      tillMode: () => mmRuntime.tillMode, tillMix: () => mmRuntime.tillMix, enterTill: enterTill, exitTill: exitTill, projected: tillProjected,
      lastHit: () => mmRuntime.lastTillHit, hit: tillHit, click: tillClick, buttons: () => posButtons(mmRuntime.g), layout: () => tillUnitLayout(mmRuntime.g),
      rate: customerRate, staff: () => ({ cap: staffCap(), count: mmRuntime.staffCount(), staff: mmRuntime.g.staff }),
      broom: () => ({ held: !!mmRuntime.g.broomHeld, spot: mmRuntime.BROOM_SPOT.slice(), job: mmRuntime.cleanJob }),
      maint: () => Object.assign({}, ensureMaint(), { costs: mmRuntime.MAINT_COST }), forceMaint: forceMaint, repairMaint: repairMaint,
      shortages: shortagePlan, orientation: () => ({ rotated: mmRuntime.rotated, W: mmRuntime.W, H: mmRuntime.H, transform: mmRuntime.box.style.transform }),
      localPt: (x, y) => localPt({ clientX: x, clientY: y }),
    },
    controls: { keys: () => Object.assign({}, mmRuntime.keys), vel: () => Object.assign({}, mmRuntime.vel), locked: pointerLocked, freeRoam: freeRoam, capture: capturePointer, release: releasePointerLock, hint: () => mmRuntime.mouseHintEl.style.display, input: inputVec, pend: () => Object.assign({}, mmRuntime.pend) },
    dynamic: () => ({ NB: mmRuntime.NB, NS: mmRuntime.NS, bays: mmRuntime.g.bays.length, placed: mmRuntime.g.bays.filter((t,i)=>mmRuntime.bayPlaced(mmRuntime.g,i)).length, unplaced: mmRuntime.g.unplaced.slice(), placementPaused: !!mmRuntime.g.placementPaused, dayEndSave: mmRuntime.dayEndSave }), buyShelves: buyShelves, startShelfQueue: startShelfQueue, cleanQty: mmRuntime.cleanQty, cartTotal: mmRuntime.cartTotal, cartCount: mmRuntime.cartCount, giveUp: giveUp,
    pending: () => pendingList().map((e) => Object.assign({}, e)), queueStaff: queueStaff, fireStaff: fireStaff, roster: () => mmRuntime.workers().map((w)=>Object.assign({},w)), projectedRoster: projectedRoster, agents: () => mmRuntime.g.agents, cashierAssignments: cashierAssignments, c1: () => mmRuntime.g.c1, guardCalmV: mmRuntime.guardCalmV, guardCrowdV: mmRuntime.guardCrowdV, wagesNow: wagesNow, staffCap: staffCap,
    suppliers: mmRuntime.SUPPLIERS, supply: () => ensureSupply(), supplierCartonPrice: (sid,id,hike) => supplierCartonPrice(sid, mmRuntime.ITEMS[mmRuntime.IDX[id]], hike), quoteSupply: quoteSupply, signContract: signContract, cancelContract: cancelContract, processSupplyDay: processSupplyDay, payInvoice: payInvoice, debtSummary: debtSummary, supplierBlocked: mmRuntime.supplierBlocked, deliverSupplyOrder: deliverSupplyOrder, queuePatience: (d) => mmRuntime.CONFIG.queuePatienceSeconds(d || mmRuntime.g.day), shelfPatience: (d) => mmRuntime.CONFIG.patienceSeconds(d || mmRuntime.g.day), projectedStaff: projectedStaffLevels, projectedUpgrade: projectedUpgradeLevel, wagesProjected: mmRuntime.wagesProjected,
    glr: mmRuntime.GLR, DS: mmRuntime.DS, toggleDoor: toggleDoor, aimf2: function () { return mmRuntime.aim; }, dbg: function () { const pf = mmRuntime._perf || { draws: 0, skipped: 0, errors: 0 };
      return { f: mmRuntime.faces.length, bg: mmRuntime.bgFaces.length, t: mmRuntime.texts.length, W: mmRuntime.W, H: mmRuntime.H, focal: Math.round(mmRuntime.cam.focal), px: Math.round(mmRuntime.cam.px), py: Math.round(mmRuntime.cam.py), phase: mmRuntime.g.phase,
        perf: { draws: pf.draws, skipped: pf.skipped, errors: pf.errors, qLevel: mmRuntime.qLevel,
          shadowW: mmRuntime.GLR.dbg.shadowW, reflDiv: mmRuntime.GLR.dbg.reflDiv, texCache: mmRuntime.GLR.dbg.texCache } }; },
  };
return function stop() {
    cancelAnimationFrame(mmRuntime.raf);
    window.removeEventListener('keydown', mmRuntime.onKeyDown);
    window.removeEventListener('keyup', mmRuntime.onKeyUp);
    window.removeEventListener('blur', mmRuntime.clearInput);
    document.removeEventListener('visibilitychange', mmRuntime.onVisibilityInput);
    window.removeEventListener('resize', resize);
    window.removeEventListener('orientationchange', mmRuntime.onOrientation);
    mmRuntime.unlockEvents.forEach((ev) => window.removeEventListener(ev, mmRuntime.unlockSnd, { capture: true }));
    if (mmRuntime.resizeObserver) mmRuntime.resizeObserver.disconnect();
    if (window.__mm) delete window.__mm;
    mmRuntime.box.remove(); mmRuntime.style.remove();
  };
    },
  };
}
