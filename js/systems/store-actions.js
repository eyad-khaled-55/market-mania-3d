// الأبواب واللافتة والأفعال ونهاية اليوم.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_storeActions(mmRuntime) {
  mmRuntime.toggleDoor = toggleDoor;
  mmRuntime.toggleSign = toggleSign;
  mmRuntime.doAction = doAction;
  mmRuntime.renderDayEnd = renderDayEnd;
  mmRuntime.totalUnits = totalUnits;
  mmRuntime.endDay = endDay;

function toggleDoor(w) {
    const d = mmRuntime.DS.shop;
    if (d.want && Math.abs(mmRuntime.player.x - mmRuntime.LX0) < 1.0 && mmRuntime.player.z > mmRuntime.FD0 - 0.2 && mmRuntime.player.z < mmRuntime.FD1 + 0.2) { mmRuntime.toast('اطلع من باب المخزن الأول وبعدين اقفله', 1800); return; }
    d.want = !d.want; mmRuntime.snd('door');
  }

function toggleSign() {
    mmRuntime.g.shopOpen = !mmRuntime.g.shopOpen; mmRuntime.snd('door');
    if (mmRuntime.g.shopOpen) { mmRuntime.g.spawnIn = Math.min(mmRuntime.g.spawnIn, 0.8); mmRuntime.toast('🟢 المحل مفتوح · الزباين والطلبات هيدخلوا', 2800); }
    else mmRuntime.toast('🔴 المحل مغلق · مفيش زباين أو طلبات جداد، واللي جوه هيخلصوا ويخرجوا', 3400);
    mmRuntime.writeSave();
  }

function doAction() {
    if (mmRuntime.g.phase !== 'playing' || mmRuntime.ui.open || mmRuntime.paused) return;
    if (mmRuntime.holdBay >= 0) { mmRuntime.dropShelf(); return; }
    if (!mmRuntime.aim) return;
    if (mmRuntime.aim.kind === 'sign') { toggleSign(); return; }
    if (mmRuntime.aim.kind === 'door') { toggleDoor(mmRuntime.aim.door); return; }
    if (mmRuntime.aim.kind === 'grab') { mmRuntime.grabShelf(mmRuntime.aim.bay); return; }
    if (mmRuntime.aim.kind === 'broom') { mmRuntime.g.broomHeld = !mmRuntime.g.broomHeld; mmRuntime.snd('pick', 0.6); mmRuntime.toast(mmRuntime.g.broomHeld ? '🧹 خدت المقشة · روح للبقعة ودوس E وسيبها تكنس' : '🧹 رجّعت المقشة مكانها', 2400); return; }
    if (mmRuntime.aim.kind === 'maint') { mmRuntime.repairMaint(mmRuntime.aim.what); return; }
    if (mmRuntime.aim.kind === 'v2clean') {
      if (!mmRuntime.g.broomHeld) { mmRuntime.toast('🧹 لازم المقشة الأول · مكانها جنب باب المخزن', 2800); mmRuntime.snd('angry', 0.3); return; }
      if (!mmRuntime.cleanJob) mmRuntime.cleanJob = { id: mmRuntime.aim.dirt, t: 0 };
      return;
    }
    if (mmRuntime.aim.kind === 'v2collect') { const o = mmRuntime.ensureV2(mmRuntime.g).online.find((x) => x.id === mmRuntime.aim.order); if (o) mmRuntime.v2Collect(o, o.lines.find((l) => l.id === mmRuntime.aim.id)); return; }
    if (mmRuntime.aim.kind === 'v2deliver') { mmRuntime.v2Deliver(mmRuntime.ensureV2(mmRuntime.g).online.find((x) => x.id === mmRuntime.aim.order)); return; }
    const id = mmRuntime.aim.id;
    if (mmRuntime.aim.kind === 'pick') {
      const src = mmRuntime.aim.src;
      if ((src[id] || 0) > 0 && !mmRuntime.player.carry) {
        const q = Math.min(mmRuntime.E.cartonSize, src[id]);
        src[id] -= q; mmRuntime.player.carry = id; mmRuntime.player.carryQty = q; mmRuntime.player.cool = 0.3;
        mmRuntime.addFloat(mmRuntime.player.x, 1.8, mmRuntime.player.z, 'كرتونة ' + mmRuntime.ITEMS[mmRuntime.IDX[id]].name, '#fff'); mmRuntime.snd('pick');
      }
    } else if (mmRuntime.aim.kind === 'place') {
      const sh = mmRuntime.g.shelves[id];
      if (mmRuntime.player.carry === id && sh.stock < mmRuntime.capOf(mmRuntime.g)) {
        const put = Math.min(mmRuntime.player.carryQty || mmRuntime.E.cartonSize, mmRuntime.capOf(mmRuntime.g) - sh.stock);
        sh.stock += put; mmRuntime.player.carryQty = (mmRuntime.player.carryQty || mmRuntime.E.cartonSize) - put;
        if (mmRuntime.g.tut && mmRuntime.g.tut.step === 3) mmRuntime.g.tut.placed = true;
        mmRuntime.addFloat(mmRuntime.player.x, 1.9, mmRuntime.player.z, put >= mmRuntime.E.cartonSize ? 'الرف اتملا' : '+' + put, '#8be28b'); mmRuntime.snd('putbox');
        if (mmRuntime.player.carryQty > 0) { mmRuntime.g.store[id] += mmRuntime.player.carryQty; mmRuntime.addFloat(mmRuntime.player.x, 2.2, mmRuntime.player.z, 'الباقي رجع المخزن', '#fff'); mmRuntime.player.carryQty = 0; }
        mmRuntime.player.carry = null; mmRuntime.player.carryQty = 0;
      }
    } else if (mmRuntime.aim.kind === 'ret') {
      mmRuntime.aim.src[id] = (mmRuntime.aim.src[id] || 0) + (mmRuntime.player.carryQty || mmRuntime.E.cartonSize);
      mmRuntime.addFloat(mmRuntime.player.x, 1.8, mmRuntime.player.z, 'رجّعتها المخزن', '#fff'); mmRuntime.snd('putbox');
      mmRuntime.player.carry = null; mmRuntime.player.carryQty = 0; mmRuntime.player.cool = 0.3;
    }
  }

function renderDayEnd(flash) {
    if (!mmRuntime.ui.open || mmRuntime.ui.mode !== 'night') mmRuntime.openShop('night', flash ? (['till2', 'store', 'island'].includes(flash) ? 'expand' : 'up') : 'acc');
    mmRuntime.renderShop(flash);
  }

function totalUnits() { return mmRuntime.unlocked().reduce((s, it) => s + mmRuntime.unitsAll(it.id), 0); }

function endDay(restored) {
    mmRuntime.exitTill();
    if (mmRuntime.holdBay >= 0) { mmRuntime.holdBay = -1; mmRuntime.holdNew = false; mmRuntime.g.hold = null; }   // قائمة الرفوف غير الموضوعة نفسها محفوظة
    mmRuntime.g.phase = 'dayEnd'; mmRuntime.g.failing = false; mmRuntime.g.costMul = 1; if (!restored) mmRuntime.snd('dayend');
    if (!restored) {
      mmRuntime.v2EndDay();
      if (mmRuntime.g.courier) { mmRuntime.deliverSupplyOrder(mmRuntime.g.courier); mmRuntime.g.courier = null; }
      const f = mmRuntime.fixedCosts();
      mmRuntime.g.fixed = f; mmRuntime.g.coins -= f.total; mmRuntime.g.net = mmRuntime.g.dayCoins - mmRuntime.g.cogs - mmRuntime.g.loss - mmRuntime.g.extra - f.total; mmRuntime.g.rescued = 0;
      if (mmRuntime.g.walkouts === 0 && mmRuntime.g.served >= mmRuntime.CONFIG.goals.clean.minServed) mmRuntime.unlockAch('clean');
      if (mmRuntime.runMode === 'daily') { mmRuntime.dailyFinish(false); return; }
      { const gl = mmRuntime.g.goal; if (gl && !gl.done) { if (gl.type === 'clean' && mmRuntime.g.walkouts === 0 && mmRuntime.g.served >= gl.target) mmRuntime.payGoal(); else if (gl.type === 'profit' && mmRuntime.g.net >= gl.target) mmRuntime.payGoal(); } }
      if (totalUnits() === 0 && !mmRuntime.g.orders.length && mmRuntime.g.coins < 40) { mmRuntime.g.coins = Math.max(mmRuntime.g.coins, 0) + mmRuntime.E.rescueCash; mmRuntime.g.rescued = mmRuntime.E.rescueCash; }
      if (mmRuntime.runMode === 'story' && mmRuntime.g.coins > mmRuntime.best && mmRuntime.g.coins > 0) { mmRuntime.best = mmRuntime.g.coins; try { mmRuntime.store.set(mmRuntime.best); } catch (e) {} }
      mmRuntime.writeSave();   // بعد المصاريف والهدف والإنقاذ والغرامات والمعلقات وقائمة الرفوف، وقبل النتيجة
    } else if (mmRuntime.runMode === 'story') mmRuntime.dayEndSave = true;   // النتيجة دي نفسها جاية من الحفظ
    mmRuntime.hidePanel();
    renderDayEnd(null);
  }

  return {
    init() {
mmRuntime.pbtn.addEventListener('click', () => { if (mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open && !mmRuntime.paused && (mmRuntime.nearPOS || mmRuntime.nearMgmt)) mmRuntime.openShop('day', mmRuntime.nearPOS ? 'pos' : 'home', mmRuntime.nearPOS ? 'pos' : 'mgmt'); });
mmRuntime.abtn.addEventListener('click', doAction);
mmRuntime.$('mm-rotb').addEventListener('click', () => mmRuntime.rotateShelf(1));
mmRuntime.$('mm-canb').addEventListener('click', () => mmRuntime.cancelShelf());
    },
  };
}
