// حلقة اللعبة وخطافات الاختبار والإيقاف.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_loop(mmRuntime) {
  mmRuntime.advance = advance;
  mmRuntime.frame = frame;

function advance(dt) {
    if (mmRuntime.pointerLocked() && !mmRuntime.freeRoam()) mmRuntime.releasePointerLock();   // شبكة أمان لأي انتقال حالة
    if (mmRuntime.paused) return;
    if (!(mmRuntime.ui.open && mmRuntime.ui.mode === 'day')) mmRuntime.update(dt);   // tillMode داخل التحديث الكامل مرة واحدة؛ الإدارة النهارية بس بسلوكها الحالي
    else if (mmRuntime.g && mmRuntime.g.phase === 'playing') mmRuntime.updateTill(dt);
  }

function frame(now) {
    mmRuntime.raf = requestAnimationFrame(frame);
    const raw0 = (now - mmRuntime.last) / 1000;
    const raw = Number.isFinite(raw0) ? mmRuntime.clamp(raw0, 0, 0.25) : 0;
    const dt = Math.min(0.05, raw);
    mmRuntime.last = now; mmRuntime.fdt = dt;
    const t0 = performance.now();
    advance(dt);
    mmRuntime.draw();
    // جودة تلقائية: لو الجهاز بطيء نقلل الدقة شوية عشان السلاسة
    mmRuntime.qAvg += (Math.min(raw, 0.1) - mmRuntime.qAvg) * 0.05;
    mmRuntime.qTime += raw;
    if (mmRuntime.qTime > 2.5) {
      if (mmRuntime.qAvg > 0.05 && mmRuntime.qLevel < mmRuntime.qLevels.length - 1) { mmRuntime.qLevel++; mmRuntime.qTime = 0; mmRuntime.resize(); }
      else if (mmRuntime.qAvg < 0.0185 && mmRuntime.qLevel > 0 && mmRuntime.qTime > 12) { mmRuntime.qLevel--; mmRuntime.qTime = 0; mmRuntime.qAvg = 0.02; mmRuntime.resize(); }
      else if (mmRuntime.qTime > 12) mmRuntime.qTime = 3;
    }
  }

  return {
    init() {
// ---------- الحلقة ----------
mmRuntime.last = (window.performance && performance.now()) ? performance.now() : Date.now();
mmRuntime.raf = 0;
mmRuntime.$('mm-tuts').addEventListener('click', mmRuntime.tutSkip);
mmRuntime.showStart();
mmRuntime.raf = requestAnimationFrame(frame);
// واجهة للتجربة فقط
  window.__mm = {
    snd: function () { return mmRuntime.SND.log; }, sndState: function () { let pk = 0; try { const d = new Uint8Array(1024); mmRuntime.SND.an.getByteTimeDomainData(d); for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i] - 128)); } catch (e) {} return { st: mmRuntime.SND.ctx ? mmRuntime.SND.ctx.state : 'none', on: mmRuntime.SND.on, peak: pk }; }, sndOn: mmRuntime.sndSetOn, actors: function () { return mmRuntime.actors; }, unlock: mmRuntime.unlockSnd,
    meta: mmRuntime.meta, goal: function () { return mmRuntime.g.goal; }, tut: function () { return mmRuntime.g.tut; }, paused: function () { return mmRuntime.paused; }, menu: mmRuntime.showStart,
    start: mmRuntime.startRun, spawn: mmRuntime.newCustomer, ui: mmRuntime.ui, openShop: mmRuntime.openShop, closeShop: mmRuntime.closeShop, placeOrder: mmRuntime.placeOrder, priceOf: mmRuntime.priceOf, fixedCosts: mmRuntime.fixedCosts, player: mmRuntime.player, state: function () { return mmRuntime.g; },
    guide: function () { return mmRuntime.guideTarget(); }, setPlayer: function (x, z) { mmRuntime.player.x = x; mmRuntime.player.z = z; }, carry: function (id) { mmRuntime.player.carry = id; },
    stock: function (id, n) { mmRuntime.g.shelves[id].stock = n; }, coins: function (n) { mmRuntime.g.coins = n; if (mmRuntime.g.phase === 'dayEnd') mmRuntime.renderDayEnd(null); }, buy: mmRuntime.buy, up: function () { return mmRuntime.g.up; }, c2: function () { return mmRuntime.g.c2; },
    skip: function (s) { mmRuntime.g.timeLeft -= s; }, endDay: mmRuntime.endDay, resize: mmRuntime.resize, till: function () { return mmRuntime.g.till; }, staff: function () { return mmRuntime.g.staff; }, hire: function (k, v) { return v === false ? (mmRuntime.workers(k)[0] ? mmRuntime.fireStaff(mmRuntime.workers(k)[0].uid) : false) : mmRuntime.queueStaff(k, 1); }, ev: function () { return mmRuntime.g.ev; }, plan: function (t) { mmRuntime.g.evPlan = t ? { type: t, at: mmRuntime.g.timeLeft + 1, fired: false } : null; }, startEvent: mmRuntime.startEvent, callTech: mmRuntime.callTech, rs: function () { return mmRuntime.g.rs; }, gd: function () { return mmRuntime.g.gd; }, gg: function () { return mmRuntime.g; },
    look: function (y, p) { if (y != null) mmRuntime.player.yaw = y; if (p != null) mmRuntime.look.pitch = p; }, view: function () { return { yaw: mmRuntime.player.yaw, pitch: mmRuntime.look.pitch, x: mmRuntime.player.x, z: mmRuntime.player.z, closing: mmRuntime.g.closing, failing: mmRuntime.g.failing, n: mmRuntime.actors.length, ov: mmRuntime.ovMix, cm: mmRuntime.camMix }; },
    step: function (n) { for (let i = 0; i < n; i++) mmRuntime.update(1 / 30); },
    advance: advance, draw: mmRuntime.draw,
    ach: function () { return mmRuntime.meta.ach; }, unlockAch: mmRuntime.unlockAch, startSandbox: mmRuntime.startSandbox, startDaily: mmRuntime.startDaily, dailyInfo: mmRuntime.dailyInfo, dailyIntro: mmRuntime.dailyIntro, showAch: mmRuntime.showAch, sbTools: mmRuntime.sbTools, mode: function () { return mmRuntime.runMode; }, showStart: mmRuntime.showStart,
        pay: mmRuntime.payWith, scanUnit: mmRuntime.scanUnit, atTill: function () { return mmRuntime.playerAtTill; }, cam: function () { return mmRuntime.camMix; }, aimf: function () { return mmRuntime.aim; },
    tick: function (n) { try { mmRuntime.fdt = 1 / 60; for (let i = 0; i < (n || 1); i++) { mmRuntime.update(1 / 60); mmRuntime.draw(); } } catch (e) { try { window.__err = (e && e.stack ? e.stack.slice(0, 500) : String(e)); } catch (x) {} } },
    v2: function () { return mmRuntime.ensureV2(mmRuntime.g); }, v2MakeOnline: mmRuntime.v2MakeOnline, v2OnlineAction: mmRuntime.v2OnlineAction, v2Collect: mmRuntime.v2Collect, v2Deliver: mmRuntime.v2Deliver, v2AddDirt: mmRuntime.v2AddDirt, v2Clean: mmRuntime.v2Clean, v2SpawnMul: mmRuntime.v2SpawnMul, v2DemandWeight: mmRuntime.v2DemandWeight, v2StyleAction: mmRuntime.v2StyleAction, v2EndDay: mmRuntime.v2EndDay, v2SetupDay: function () { return mmRuntime.v2SetupDay(mmRuntime.g); }, v2Review: mmRuntime.v2Review, v2Street: function () { return { cars: mmRuntime.v2Cars, walkers: mmRuntime.v2Walkers }; }, nextDay: mmRuntime.nextDay, continueRun: mmRuntime.continueRun, doAction: mmRuntime.doAction, toggleSign: mmRuntime.toggleSign, holdPose: mmRuntime.holdPose, poseProblem: mmRuntime.poseProblem, rotateShelf: mmRuntime.rotateShelf, grabShelf: mmRuntime.grabShelf, dropShelf: mmRuntime.dropShelf, fitAction: mmRuntime.fitAction, walkable: mmRuntime.walkable, pileP: (i) => mmRuntime.pileP(mmRuntime.g, i), doorP: (i) => mmRuntime.doorP(mmRuntime.g, i), bayP: mmRuntime.bayP, navPath: mmRuntime.navPath, waitPt: mmRuntime.waitPt, slotOf: (id) => mmRuntime.slotOf(mmRuntime.g, id), cancelShelf: mmRuntime.cancelShelf, hold: () => mmRuntime.holdBay, loadSave: mmRuntime.loadSave, writeSave: mmRuntime.writeSave, renderShop: mmRuntime.renderShop,
    round4: {
      stages: () => mmRuntime.STAGES.map((q, i) => ({ stage: i, x0: mmRuntime.X0, z0: mmRuntime.Z0, x1: q.x1, z1: q.z1, area: +((q.x1 - mmRuntime.X0) * (q.z1 - mmRuntime.Z0)).toFixed(1) })),
      rect: () => mmRuntime.stageRect(mmRuntime.g), storage: () => Object.assign({}, mmRuntime.storRect(mmRuntime.g), { unlimitedGoods: true, listed: mmRuntime.listedCount(mmRuntime.g), piles: Array.from({ length: mmRuntime.NS }, (_, i) => mmRuntime.slotItem(mmRuntime.g, i) ? mmRuntime.pileP(mmRuntime.g, i) : null).filter(Boolean) }),
      tillMode: () => mmRuntime.tillMode, tillMix: () => mmRuntime.tillMix, enterTill: mmRuntime.enterTill, exitTill: mmRuntime.exitTill, projected: mmRuntime.tillProjected,
      lastHit: () => mmRuntime.lastTillHit, hit: mmRuntime.tillHit, click: mmRuntime.tillClick, buttons: () => mmRuntime.posButtons(mmRuntime.g), layout: () => mmRuntime.tillUnitLayout(mmRuntime.g),
      rate: mmRuntime.customerRate, staff: () => ({ cap: mmRuntime.staffCap(), count: mmRuntime.staffCount(), staff: mmRuntime.g.staff }),
      broom: () => ({ held: !!mmRuntime.g.broomHeld, spot: mmRuntime.BROOM_SPOT.slice(), job: mmRuntime.cleanJob }),
      maint: () => Object.assign({}, mmRuntime.ensureMaint(), { costs: mmRuntime.MAINT_COST }), forceMaint: mmRuntime.forceMaint, repairMaint: mmRuntime.repairMaint,
      shortages: mmRuntime.shortagePlan, orientation: () => ({ rotated: mmRuntime.rotated, W: mmRuntime.W, H: mmRuntime.H, transform: mmRuntime.box.style.transform }),
      localPt: (x, y) => mmRuntime.localPt({ clientX: x, clientY: y }),
    },
    controls: { keys: () => Object.assign({}, mmRuntime.keys), vel: () => Object.assign({}, mmRuntime.vel), locked: mmRuntime.pointerLocked, freeRoam: mmRuntime.freeRoam, capture: mmRuntime.capturePointer, release: mmRuntime.releasePointerLock, hint: () => mmRuntime.mouseHintEl.style.display, input: mmRuntime.inputVec, pend: () => Object.assign({}, mmRuntime.pend) },
    dynamic: () => ({ NB: mmRuntime.NB, NS: mmRuntime.NS, bays: mmRuntime.g.bays.length, placed: mmRuntime.g.bays.filter((t,i)=>mmRuntime.bayPlaced(mmRuntime.g,i)).length, unplaced: mmRuntime.g.unplaced.slice(), placementPaused: !!mmRuntime.g.placementPaused, dayEndSave: mmRuntime.dayEndSave }), buyShelves: mmRuntime.buyShelves, startShelfQueue: mmRuntime.startShelfQueue, cleanQty: mmRuntime.cleanQty, cartTotal: mmRuntime.cartTotal, cartCount: mmRuntime.cartCount, giveUp: mmRuntime.giveUp,
    pending: () => mmRuntime.pendingList().map((e) => Object.assign({}, e)), queueStaff: mmRuntime.queueStaff, fireStaff: mmRuntime.fireStaff, roster: () => mmRuntime.workers().map((w)=>Object.assign({},w)), projectedRoster: mmRuntime.projectedRoster, agents: () => mmRuntime.g.agents, cashierAssignments: mmRuntime.cashierAssignments, c1: () => mmRuntime.g.c1, guardCalmV: mmRuntime.guardCalmV, guardCrowdV: mmRuntime.guardCrowdV, wagesNow: mmRuntime.wagesNow, staffCap: mmRuntime.staffCap,
    suppliers: mmRuntime.SUPPLIERS, supply: () => mmRuntime.ensureSupply(), supplierCartonPrice: (sid,id,hike) => mmRuntime.supplierCartonPrice(sid, mmRuntime.ITEMS[mmRuntime.IDX[id]], hike), quoteSupply: mmRuntime.quoteSupply, negotiateSupplier: mmRuntime.negotiateSupplier, acceptSupplierOffer: mmRuntime.acceptSupplierOffer, signContract: mmRuntime.signContract, cancelContract: mmRuntime.cancelContract, processSupplyDay: mmRuntime.processSupplyDay, payInvoice: mmRuntime.payInvoice, debtSummary: mmRuntime.debtSummary, supplierBlocked: mmRuntime.supplierBlocked, deliverSupplyOrder: mmRuntime.deliverSupplyOrder, queuePatience: (d) => mmRuntime.CONFIG.queuePatienceSeconds(d || mmRuntime.g.day), shelfPatience: (d) => mmRuntime.CONFIG.patienceSeconds(d || mmRuntime.g.day), projectedStaff: mmRuntime.projectedStaffLevels, projectedUpgrade: mmRuntime.projectedUpgradeLevel, wagesProjected: mmRuntime.wagesProjected,
    glr: mmRuntime.GLR, DS: mmRuntime.DS, toggleDoor: mmRuntime.toggleDoor, aimf2: function () { return mmRuntime.aim; }, dbg: function () { return { f: mmRuntime.faces.length, bg: mmRuntime.bgFaces.length, t: mmRuntime.texts.length, W: mmRuntime.W, H: mmRuntime.H, focal: Math.round(mmRuntime.cam.focal), px: Math.round(mmRuntime.cam.px), py: Math.round(mmRuntime.cam.py), phase: mmRuntime.g.phase }; },
  };
return function stop() {
    cancelAnimationFrame(mmRuntime.raf);
    window.removeEventListener('keydown', mmRuntime.onKeyDown);
    window.removeEventListener('keyup', mmRuntime.onKeyUp);
    window.removeEventListener('blur', mmRuntime.clearInput);
    document.removeEventListener('visibilitychange', mmRuntime.onVisibilityInput);
    window.removeEventListener('resize', mmRuntime.resize);
    window.removeEventListener('orientationchange', mmRuntime.onOrientation);
    mmRuntime.unlockEvents.forEach((ev) => window.removeEventListener(ev, mmRuntime.unlockSnd, { capture: true }));
    if (mmRuntime.resizeObserver) mmRuntime.resizeObserver.disconnect();
    if (window.__mm) delete window.__mm;
    mmRuntime.box.remove(); mmRuntime.style.remove();
  };
    },
  };
}
