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
    const { toast, snd } = mmRuntime;
    const d = mmRuntime.DS.shop;
    if (d.want && Math.abs(mmRuntime.player.x - mmRuntime.LX0) < 1.0 && mmRuntime.player.z > mmRuntime.FD0 - 0.2 && mmRuntime.player.z < mmRuntime.FD1 + 0.2) { toast('اطلع من باب المخزن الأول وبعدين اقفله', 1800); return; }
    d.want = !d.want; snd('door');
  }

function toggleSign() {
    const { snd, toast, writeSave } = mmRuntime;
    mmRuntime.g.shopOpen = !mmRuntime.g.shopOpen; snd('door');
    if (mmRuntime.g.shopOpen) { mmRuntime.g.spawnIn = Math.min(mmRuntime.g.spawnIn, 0.8); toast('🟢 المحل مفتوح · الزباين والطلبات هيدخلوا', 2800); }
    else toast('🔴 المحل مغلق · مفيش زباين أو طلبات جداد، واللي جوه هيخلصوا ويخرجوا', 3400);
    writeSave();
  }

function doAction() {
    const { dropShelf, grabShelf, snd, toast, repairMaint, ensureV2, v2Collect, v2Deliver, addFloat } = mmRuntime;
    if (mmRuntime.g.phase !== 'playing' || mmRuntime.ui.open || mmRuntime.paused) return;
    if (mmRuntime.holdBay >= 0) { dropShelf(); return; }
    if (!mmRuntime.aim) return;
    // G19: إعادة فحص مسافة/حجب وقت الفعل نفسه — تصويب قديم بعد ما اللاعب
    // اتحرك/اتنقل ما ينفذش فعل من بعيد أو عبر رف.
    if (Number.isFinite(mmRuntime.aim.x) && Number.isFinite(mmRuntime.aim.z)) {
      const reach = Number.isFinite(mmRuntime.aim.reach) ? mmRuntime.aim.reach : 3.0;
      if (Math.hypot(mmRuntime.player.x - mmRuntime.aim.x, mmRuntime.player.z - mmRuntime.aim.z) > reach + 0.35) { mmRuntime.aim = null; return; }
      if (['pick', 'grab', 'place', 'ret', 'v2collect'].includes(mmRuntime.aim.kind) && mmRuntime.aimClear && !mmRuntime.aimClear(mmRuntime.aim.x, mmRuntime.aim.z)) { mmRuntime.aim = null; return; }
    }
    if (mmRuntime.aim.kind === 'sign') { toggleSign(); return; }
    if (mmRuntime.aim.kind === 'door') { toggleDoor(mmRuntime.aim.door); return; }
    if (mmRuntime.aim.kind === 'grab') { grabShelf(mmRuntime.aim.bay, !!mmRuntime.aim.isNew); return; }
    if (mmRuntime.aim.kind === 'broom') { mmRuntime.g.broomHeld = !mmRuntime.g.broomHeld; snd('pick', 0.6); toast(mmRuntime.g.broomHeld ? '🧹 خدت المقشة · روح للبقعة ودوس E وسيبها تكنس' : '🧹 رجّعت المقشة مكانها', 2400); return; }
    if (mmRuntime.aim.kind === 'maint') { repairMaint(mmRuntime.aim.what); return; }
    if (mmRuntime.aim.kind === 'v2clean') {
      if (!mmRuntime.g.broomHeld) { toast('🧹 لازم المقشة الأول · مكانها جنب باب المخزن', 2800); snd('angry', 0.3); return; }
      if (!mmRuntime.cleanJob) mmRuntime.cleanJob = { id: mmRuntime.aim.dirt, t: 0 };
      return;
    }
    if (mmRuntime.aim.kind === 'v2collect') { const o = ensureV2(mmRuntime.g).online.find((x) => x.id === mmRuntime.aim.order); if (o) v2Collect(o, o.lines.find((l) => l.id === mmRuntime.aim.id), mmRuntime.aim.sec); return; }
    if (mmRuntime.aim.kind === 'v2deliver') { v2Deliver(ensureV2(mmRuntime.g).online.find((x) => x.id === mmRuntime.aim.order)); return; }
    const id = mmRuntime.aim.id;
    if (mmRuntime.aim.kind === 'pick') {
      const srcName = mmRuntime.aim.srcName || (mmRuntime.aim.src === mmRuntime.g.door ? 'door' : 'store');
      const stock = Math.max(0, Math.floor(mmRuntime.g[srcName][id] || 0));
      // حجز كراتين العمال: اللاعب ياخد الفائض فوق المحجوز بس
      const reserved = mmRuntime.cartonReserved ? mmRuntime.cartonReserved(srcName, id) : 0;
      if (stock > 0 && stock - reserved <= 0 && !mmRuntime.player.carry) { toast('📦 الكرتونة دي محجوزة لعامل في طريقه ليها', 2200); snd('angry', 0.3); return; }
      if (stock > reserved && !mmRuntime.player.carry) {
        const got = mmRuntime.poolTake(mmRuntime.g, srcName, id, Math.min(mmRuntime.E.cartonSize, stock - reserved));
        const q = got.qty;
        mmRuntime.player.carry = id; mmRuntime.player.carryQty = q; mmRuntime.player.carryFresh = got.fresh; mmRuntime.player.cool = 0.3;
        addFloat(mmRuntime.player.x, 1.8, mmRuntime.player.z, 'كرتونة ' + mmRuntime.ITEMS[mmRuntime.IDX[id]].name, '#fff'); snd('pick');
      }
    } else if (mmRuntime.aim.kind === 'place') {
      // إعادة تحقق كاملة وقت الفعل نفسه: القسم المصوّب عليه بالظبط، فاضي
      // ومناسب = الصنف يتعيّن ويترص من غير أي تجهيز إدارة قبله؛ نفس الصنف =
      // تعبئة؛ نوع غلط أو صنف تاني أو مليان = رفض واضح والكرتونة في إيدك،
      // ومفيش تبديل صامت أبدًا.
      let s2 = mmRuntime.aim.sec;
      if (!Number.isInteger(s2)) {   // تصويب قديم/اختبار من غير قسم: نفس الصنف الناقص الأول، بعده أي فاضي مناسب
        s2 = mmRuntime.sectionsOf(mmRuntime.g, id).find((x) => mmRuntime.canStock(mmRuntime.g, x, id));
        if (s2 == null) for (let x = 0; x < mmRuntime.NS; x++) if (mmRuntime.canStock(mmRuntime.g, x, id)) { s2 = x; break; }
      }
      if (mmRuntime.player.carry !== id) return;
      const bad = Number.isInteger(s2) ? mmRuntime.sectionProblem(mmRuntime.g, s2, id) : 'مفيش قسم مناسب فاضي أو ناقص للصنف ده';
      if (bad) { toast(bad, 3000); snd('angry', 0.35); return; }
      const wasEmpty = !mmRuntime.slotItem(mmRuntime.g, s2);
      if (wasEmpty) mmRuntime.g.slots[s2] = id;
      const qty = mmRuntime.player.carryQty || mmRuntime.E.cartonSize;
      const put = mmRuntime.addSection(mmRuntime.g, s2, qty, mmRuntime.player.carryFresh);   // G11: رص بصلاحية الكرتونة، لا تجديد
      if (mmRuntime.g.tut && mmRuntime.g.tut.step === 3) mmRuntime.g.tut.placed = true;
      addFloat(mmRuntime.player.x, 1.9, mmRuntime.player.z, wasEmpty ? mmRuntime.ITEMS[mmRuntime.IDX[id]].name + ' بقى معروض هنا ✓' : put >= mmRuntime.E.cartonSize ? 'القسم اتملا' : '+' + put, '#8be28b'); snd('putbox');
      if (qty - put > 0) { mmRuntime.poolAdd(mmRuntime.g, 'store', id, qty - put, mmRuntime.player.carryFresh); addFloat(mmRuntime.player.x, 2.2, mmRuntime.player.z, 'الباقي رجع المخزن', '#fff'); }
      mmRuntime.player.carry = null; mmRuntime.player.carryQty = 0;
    } else if (mmRuntime.aim.kind === 'ret') {
      if (mmRuntime.player.carry !== id) return;   // G16: إرجاع مكرر بتصويب قديم ما يخلقش كرتونة من العدم
      mmRuntime.poolAdd(mmRuntime.g, 'store', id, mmRuntime.player.carryQty || mmRuntime.E.cartonSize, mmRuntime.player.carryFresh);
      addFloat(mmRuntime.player.x, 1.8, mmRuntime.player.z, 'رجّعتها المخزن', '#fff'); snd('putbox');
      mmRuntime.player.carry = null; mmRuntime.player.carryQty = 0; mmRuntime.player.cool = 0.3;
    }
  }

function renderDayEnd(flash) {
    const { openShop, renderShop } = mmRuntime;
    if (!mmRuntime.ui.open || mmRuntime.ui.mode !== 'night') openShop('night', flash ? (['till2', 'store', 'island'].includes(flash) ? 'expand' : 'up') : 'acc');
    renderShop(flash);
  }

function totalUnits() { return mmRuntime.listedItems(mmRuntime.g).reduce((s, it) => s + mmRuntime.unitsAll(it.id), 0); }

function endDay(restored) {
    if (!restored && (mmRuntime.g.phase === 'dayEnd' || mmRuntime.g.phase === 'gameOver')) return;   // نهاية يوم/تحدي مكررة: لا مصاريف/صلاحية مرتين
    if (mmRuntime.togglePhoto) mmRuntime.togglePhoto(false);   // وضع التصوير ما يتسربش لليل/القائمة/لعبة جديدة والHUD يفضل ظاهر
    const { exitTill, snd, v2EndDay, deliverSupplyOrder, fixedCosts, unlockAch, dailyFinish, payGoal, writeSave, hidePanel } = mmRuntime;
    exitTill();
    if (mmRuntime.holdBay >= 0) { mmRuntime.holdBay = -1; mmRuntime.holdNew = false; mmRuntime.g.hold = null; }   // قائمة الرفوف غير الموضوعة نفسها محفوظة
    mmRuntime.g.phase = 'dayEnd'; mmRuntime.g.failing = false; mmRuntime.g.costMul = 1; if (!restored) snd('dayend');
    if (!restored) {
      v2EndDay();
      if (mmRuntime.g.courier) { deliverSupplyOrder(mmRuntime.g.courier); mmRuntime.g.courier = null; }
      const f = fixedCosts();
      mmRuntime.g.fixed = f; mmRuntime.g.coins -= f.total; mmRuntime.g.net = mmRuntime.g.dayCoins - mmRuntime.g.cogs - mmRuntime.g.loss - mmRuntime.g.extra - f.total; mmRuntime.g.rescued = 0;
      if (mmRuntime.g.walkouts === 0 && mmRuntime.g.served >= mmRuntime.CONFIG.goals.clean.minServed) unlockAch('clean');
      if (mmRuntime.runMode === 'daily') { dailyFinish(false); return; }
      { const gl = mmRuntime.g.goal; if (gl && !gl.done) { if (gl.type === 'clean' && mmRuntime.g.walkouts === 0 && mmRuntime.g.served >= gl.target) payGoal(); else if (gl.type === 'profit' && mmRuntime.g.net >= gl.target) payGoal(); } }
      if (totalUnits() === 0 && !mmRuntime.g.orders.length && mmRuntime.g.coins < 40) { mmRuntime.g.coins = Math.max(mmRuntime.g.coins, 0) + mmRuntime.E.rescueCash; mmRuntime.g.rescued = mmRuntime.E.rescueCash; }
      if (mmRuntime.runMode === 'story' && mmRuntime.g.coins > mmRuntime.best && mmRuntime.g.coins > 0) { mmRuntime.best = mmRuntime.g.coins; try { mmRuntime.store.set(mmRuntime.best); } catch (e) {} }
      writeSave();   // بعد المصاريف والهدف والإنقاذ والغرامات والمعلقات وقائمة الرفوف، وقبل النتيجة
    } else if (mmRuntime.runMode === 'story') mmRuntime.dayEndSave = true;   // النتيجة دي نفسها جاية من الحفظ
    hidePanel();
    renderDayEnd(null);
  }

  return {
    init() {
    const { openShop, rotateShelf, cancelShelf } = mmRuntime;
mmRuntime.pbtn.addEventListener('click', () => { if (mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open && !mmRuntime.paused && (mmRuntime.nearPOS || mmRuntime.nearMgmt)) openShop('day', mmRuntime.nearPOS ? 'pos' : 'home', mmRuntime.nearPOS ? 'pos' : 'mgmt'); });
mmRuntime.abtn.addEventListener('click', doAction);
mmRuntime.$('mm-rotb').addEventListener('click', () => rotateShelf(1));
mmRuntime.$('mm-rotlb').addEventListener('click', () => rotateShelf(-1));
mmRuntime.$('mm-canb').addEventListener('click', () => cancelShelf());
    },
  };
}
