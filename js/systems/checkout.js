// المسح والدفع والباقي والكاشيران.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_checkout(mmRuntime) {
  mmRuntime.resetTill = resetTill;
  mmRuntime.takeItems = takeItems;
  mmRuntime.refuse = refuse;
  mmRuntime.giveUp = giveUp;
  mmRuntime.pickPay = pickPay;
  mmRuntime.payWith = payWith;
  mmRuntime.changeAct = changeAct;
  mmRuntime.finishSale = finishSale;
  mmRuntime.preparePayment = preparePayment;
  mmRuntime.scanUnit = scanUnit;
  mmRuntime.updateTill = updateTill;
  mmRuntime.handBackTill = handBackTill;
  mmRuntime.finishAutoSale = finishAutoSale;
  mmRuntime.updateAutoCashier = updateAutoCashier;
  mmRuntime.updateC1 = updateC1;
  mmRuntime.updateC2 = updateC2;

// ---------- الكاشير ----------
  function resetTill() {
    const T = mmRuntime.g.till;
    T.cust = null; T.state = 'idle'; T.lines = []; T.units = []; T.total = 0; T.scanI = 0; T.scanT = 0; T.beam = 0; T.lastScan = -1; T.method = null; T.t = 0; T.tender = 0; T.change = 0; T.given = 0;
    T.led = 'green';
  }

function takeItems(a) {
    const { addFloat, snd, toast, waitPt, navPath } = mmRuntime;
    const cur = a.wants ? a.wants[a.wi] : { id: a.itemId, qty: a.qty };
    // القسم اللي واقف قدامه فعلًا، مش أي قسم تاني لنفس الصنف
    if (!Number.isInteger(a.sec) || mmRuntime.g.slots[a.sec] !== cur.id || !mmRuntime.slotItem(mmRuntime.g, a.sec)) return false;
    const ratio = mmRuntime.priceOf(cur.id) / mmRuntime.refOf(cur.id);
    let q = cur.qty;
    if (a.kind !== 'thief') {
      if (ratio <= 0.85 && Math.random() < 0.55) { q += 1; addFloat(a.x, 2.1, a.z, 'رخيص! +1', '#8be28b'); }
      else if (ratio >= 1.3 && q > 1 && Math.random() < 0.6) q -= 1;
    }
    // G8: المحجوز لطلب أونلاين مقبول ما يتاخدش (زبون أو حرامي)؛ الأخذ بسقف
    // المتاح غير المحجوز عبر الرفوف كلها، فالحجز يفضل قابلًا للجمع دايمًا
    const unreserved = mmRuntime.shelfStock(mmRuntime.g, cur.id) - (mmRuntime.onlineReserved ? mmRuntime.onlineReserved(cur.id) : 0);
    q = Math.min(q, Math.max(0, unreserved));
    if (q <= 0) return false;
    const got = mmRuntime.takeSection(mmRuntime.g, a.sec, q), n = got.qty;
    if (n <= 0) return false;
    if (a.kind === 'thief') {
      a.stolen = { id: cur.id, qty: n, sec: a.sec, fresh: got.fresh }; a.state = 'flee'; a.mood = 'ok'; a.spd = 2.4; a.basket = []; a.hasBasket = false; a.hop = 0.3;
      addFloat(a.x, 2.0, a.z, 'حرامي! 🚨', '#ff6b5b'); snd('angry', 0.9);
      toast('🚨 حرامي بيهرب بالبضاعة! امسكه قبل الباب', 3000);
      return true;
    }
    a.basket.push({ id: cur.id, qty: n, sec: a.sec, fresh: got.fresh, p: mmRuntime.priceOf(cur.id) });   // G9: السعر يثبت وقت الأخذ، ومصدر كل سطر محفوظ لأي رجوع
    addFloat(a.x, 1.7, a.z, '+' + n, '#9be7ff'); snd('shelf', 0.45);
    if (a.wants && a.wi < a.wants.length - 1) {
      a.wi++; a.itemId = a.wants[a.wi].id; a.lookT = 0; a.hop = 0.35;
      a.sec = mmRuntime.pickSection(mmRuntime.g, a.itemId, { qty: a.wants[a.wi].qty, random: true });
      const wp2 = waitPt(a.sec, a.shelfOff, mmRuntime.rand(0, 0.3));
      a.route = navPath(a.x, a.z, wp2[0], wp2[1]); a.state = 'toShelf';
      return true;
    }
    a.state = 'toQueue'; a.qid = ++mmRuntime.queueSeq; a.patience = 100; a.hop = 0.5; a.mood = 'happy';
    return true;
  }

function refuse(a) {
    if (!a || a._refusedDone || a.state === 'leave') return;   // G16: رفض مكرر ما يرجّعش/يحسبش مرتين
    a._refusedDone = true;
    const { v2Review, addFloat, snd } = mmRuntime;
    if (a.basket) a.basket.forEach((b) => mmRuntime.returnUnits(mmRuntime.g, b.id, b.qty, b.sec, b.fresh));
    a.state = 'leave'; a.happy = false; a.mood = 'angry'; a.basket = [];
    mmRuntime.g.refused++; v2Review(-0.07, 'فيه أسعار غالية');
    addFloat(a.x, 1.9, a.z, 'غالي! 💸', '#ffb3a3'); snd('angry', 0.8);
  }

function giveUp(a) {
    if (!a || a._gaveUp || a.state === 'leave') return;   // G16: انسحاب مكرر ما يزوّدش walkouts/غرامة
    a._gaveUp = true;
    const { v2Review, addFloat, snd, toast, writeSave } = mmRuntime;
    (mmRuntime.g.wk || (mmRuntime.g.wk = [])).push(a.kind + ':' + a.state + ':' + a.itemId);
    const stockoutWalkout = a.state === 'toShelf' || a.state === 'shelfWait';   // سبب الانسحاب يتحسب قبل ما الحالة تبقى leave
    if (stockoutWalkout) mmRuntime.g.stockouts++;
    if (a.basket && a.basket.length) a.basket.forEach((b) => mmRuntime.returnUnits(mmRuntime.g, b.id, b.qty, b.sec, b.fresh));   // الفائض عن سعة القسم للمخزن، مفيش قطعة بتتقصّ
    if (a.state === 'atCounter' && mmRuntime.g.till.cust === a) resetTill();
    if (mmRuntime.g.c2.cust === a) mmRuntime.g.c2.cust = null;
    if (mmRuntime.g.c1 && mmRuntime.g.c1.cust === a) mmRuntime.g.c1.cust = null;
    a.state = 'leave'; a.happy = false; a.mood = 'angry'; a.basket = [];
    mmRuntime.g.missed++; mmRuntime.g.walkouts++; if (mmRuntime.runMode !== 'sandbox') v2Review(stockoutWalkout ? -0.08 : -0.10, stockoutWalkout ? 'البضاعة خلصت والزبون مشي' : 'الانتظار كان طويل');
    addFloat(a.x, 1.8, a.z, 'زعلان', '#ff9a86'); snd('angry');
    mmRuntime.g.failing = false;
    if (mmRuntime.runMode !== 'sandbox' && mmRuntime.g.walkouts % mmRuntime.CONFIG.walkoutGroup === 0) {
      const group = mmRuntime.g.walkouts / mmRuntime.CONFIG.walkoutGroup;
      if ((mmRuntime.g.walkoutFineGroups || 0) < group) {
        // R1: الغرامة 100 كل 5 زي ما هي، لكنها ما تنزّلش الخزنة تحت صفر؛
        // اللي يتخصم ويتسجل في extra/walkoutFines هو الفعلي بس (الباقي ما
        // يتحولش دين سالب يمنع الطلب)، والمجموعة تتحسب مرة واحدة.
        const charged = Math.min(mmRuntime.CONFIG.walkoutFine, Math.max(0, Math.floor(mmRuntime.g.coins)));
        mmRuntime.g.walkoutFineGroups = group; mmRuntime.g.walkoutFines = (mmRuntime.g.walkoutFines || 0) + charged;
        mmRuntime.g.coins -= charged; mmRuntime.g.extra += charged;
        snd('lose', 0.75);
        toast('😡 ' + mmRuntime.g.walkouts + ' زباين زعلانين النهاردة · اتخصم ' + charged + ' ج عن المجموعة دي' + (charged < mmRuntime.CONFIG.walkoutFine ? ' (الخزنة وصلت صفر، الغرامة ما بتنزّلهاش تحت الصفر)' : '') + ' · المحل مكمل ومفيش إعادة', 4600);
        if (mmRuntime.runMode === 'story') writeSave();   // إعادة التحميل ما تكررش الغرامة
      }
    }
  }

function pickPay(c) {
    const acc = mmRuntime.CONFIG.pay.filter((m) => mmRuntime.g.pos.accept[m]);
    if (!acc.length) return 'cash';
    const w = { cash: c.kind === 'elder' ? 0.7 : c.kind === 'kid' ? 0.6 : 0.4, card: c.kind === 'elder' ? 0.15 : 0.35, wallet: c.kind === 'elder' ? 0.15 : 0.25 };
    let tot = 0; acc.forEach((m) => { tot += w[m]; });
    let r = Math.random() * tot;
    for (const m of acc) { r -= w[m]; if (r <= 0) return m; }
    return acc[0];
  }

function payWith(method) {
    const { snd, toast } = mmRuntime;
    const T = mmRuntime.g.till;
    if (!T.cust || T.state !== 'pay' || !mmRuntime.tillMode || !T.units || T.units.some((u) => !u.scanned)) return;
    if (T.want && method !== T.want) { T.err = 0.7; snd('angry', 0.35); toast('الزبون اختار ' + mmRuntime.PAYN[T.want][0] + ' ' + mmRuntime.PAYN[T.want][1], 1500); return; }
    if (method === 'cash' && T.change > 0) { T.state = 'change'; T.method = 'cash'; T.given = 0; T.t = 0; T.drawer = 1; mmRuntime.handTap = 0.45; snd('click'); snd('cash'); T.led = 'green'; return; }
    T.state = 'paying'; T.method = method; T.t = 0; mmRuntime.handTap = 0.45; snd('click'); snd(method === 'cash' ? 'cash' : method === 'card' ? 'card' : 'wallet'); snd('beep', 0.6);
    T.led = method === 'cash' ? 'green' : 'amber';
  }

function changeAct(a) {
    const { snd, toast } = mmRuntime;
    const T = mmRuntime.g.till;
    if (!T.cust || T.state !== 'change' || !mmRuntime.tillMode) return;
    if (a === 'clr') { T.given = 0; snd('click', 0.4); return; }
    if (a === 'all') { T.given = T.change; snd('click', 0.4); return; }
    if (a === 'ok') {
      if (T.given === T.change) { T.state = 'paying'; T.t = 0; mmRuntime.handTap = 0.45; snd('coin'); T.led = 'green'; }
      else { T.err = 0.9; snd('angry', 0.35); toast(T.given < T.change ? 'الباقي ناقص! الزبون مستني ' + T.change + ' ج' : 'الباقي زيادة! الزبون ليه ' + T.change + ' ج بس', 1800); }
      return;
    }
    const v = +a; if (v > 0) { T.given += v; snd('click', 0.4); }
  }

function finishSale() {
    const { earnAdd, v2SaleRep, tipFor, addFloat, snd } = mmRuntime;
    const T = mmRuntime.g.till, c = T.cust;
    if (!c || c._paid) return;   // G16: بيع مكرر ما يدفعش مرتين
    c._paid = true;
    const total = T.total;
    T.lines.forEach((l) => { mmRuntime.g.cogs += l.q * mmRuntime.costOf(l.id) + mmRuntime.recognizeSupplyExtra(l.id, l.q); mmRuntime.g.sold[l.id] = (mmRuntime.g.sold[l.id] || 0) + l.q; });
    mmRuntime.g.coins += total; mmRuntime.g.dayCoins += total; mmRuntime.g.served++; earnAdd(total);
    if (T.method && mmRuntime.g.payStat[T.method]) { mmRuntime.g.payStat[T.method].n++; mmRuntime.g.payStat[T.method].s += total; mmRuntime.g.salesLog.push({ m: T.method, t: total, n: T.lines.reduce((x, l) => x + l.q, 0) }); if (mmRuntime.g.salesLog.length > 12) mmRuntime.g.salesLog.shift(); }
    v2SaleRep(c, T.lines); tipFor(c);
    c.state = 'leave'; c.happy = true; c.mood = 'happy'; c.basket = []; c.hop = 0.8; c.waveT = 1.3;
    addFloat(c.x, 1.85, c.z, '+' + total, '#ffd166'); snd('coin');
    T.cust = null; T.state = 'done'; T.doneT = 1.3; T.receipt = 1; T.led = 'green';
    T.lastTotal = total;
    if (mmRuntime.g.tut && mmRuntime.g.tut.step === 5) mmRuntime.g.tut.sold = true;
  }

function preparePayment() {
    const { addFloat, snd } = mmRuntime;
    const T = mmRuntime.g.till, c = T.cust; if (!c) return;
    T.tender = T.total; T.change = 0; T.given = 0;
    if (T.want === 'cash' && !mmRuntime.g.tut && Math.random() < 0.7) {
      const dn = [5, 10, 20, 50, 100, 200, 500]; let tn = T.total;
      for (const d of dn) { const up = Math.ceil(T.total / d) * d; if (up > T.total && (up - T.total) <= 150 && Math.random() < 0.55) { tn = up; break; } }
      if (tn === T.total) { const o = dn.find((d) => d > T.total); if (o && o - T.total <= 150) tn = o; }
      if (tn > T.total) { T.tender = tn; T.change = tn - T.total; }
    }
    T.state = 'pay'; addFloat(c.x, 2.05, c.z, mmRuntime.PAYN[T.want][1] + ' ' + mmRuntime.PAYN[T.want][0], '#ffffff'); snd('beep', 0.55);
  }

function scanUnit(i) {
    const { snd } = mmRuntime;
    const T = mmRuntime.g.till, u = T.units && T.units[i];
    if (!T.cust || T.state !== 'scan' || !mmRuntime.tillMode || !u || u.scanned || (T.scanCool || 0) > 0) return false;
    T.scanCool = mmRuntime.g.maint && mmRuntime.g.maint.belt ? 0.7 : 0.05;
    u.scanned = true; T.scanI = T.units.filter((x) => x.scanned).length; T.lastScan = i;
    T.flash = 0.38; T.beam = 0.55; mmRuntime.handTap = 0.35; snd('beep');
    const line = T.lines.find((l) => l.id === u.id && l.p === u.p);   // G9: نفس الصنف بسعرين مثبتين سطرين
    if (line) line.q++; else T.lines.push({ id: u.id, q: 1, p: u.p });
    T.total = T.lines.reduce((sum, l) => sum + l.q * l.p, 0);
    if (T.units.every((x) => x.scanned)) preparePayment();
    return true;
  }

// خروج اللاعب من وضع الكاشير قبل إتمام البيع: الزبون يرجع للموظف الرئيسي بنفس السلّة
// وتقدّم المسح، أو للطابور لو مفيش موظف. مفيش فلوس اتحسبت لسه (finishSale ما اشتغلتش)
// والسلّة ما اتلمستش، فمفيش بيع مزدوج ولا بضاعة ضايعة. حالة paying بتكمل لوحدها في updateTill.
function handBackTill() {
    const T = mmRuntime.g.till, c = T.cust;
    if (!c || mmRuntime.g.phase !== 'playing' || T.state === 'paying' || T.state === 'done' || T.state === 'idle') return;
    const worker = mmRuntime.cashierAssignments().main;
    if (worker && !(mmRuntime.g.c1 && mmRuntime.g.c1.cust)) {
      const units = (T.units && T.units.length) ? T.units : autoUnits(c);
      const unscanned = units.filter((u) => !u.scanned).length;
      const scale = (c.kind === 'elder' ? 1.4 : 1) / mmRuntime.workerCand(worker).sk;
      const fullScan = units.length * mmRuntime.CONFIG.cashier2.perItem;
      // dur/scanDur بكامل الخدمة وt بالمتبقي بس، فالمسح يكمل من حيث وقف اللاعب على الحزام
      mmRuntime.g.c1 = { cust: c, workerUid: worker.uid, units: units, beam: 0, lastScan: T.lastScan, method: T.want || pickPay(c),
        total: mmRuntime.basketTotal(c),   // G9: تسليم للموظف بنفس الأسعار المثبتة
        t: (unscanned * mmRuntime.CONFIG.cashier2.perItem + mmRuntime.CONFIG.cashier2.pay) * scale,
        dur: (fullScan + mmRuntime.CONFIG.cashier2.pay) * scale, scanDur: fullScan * scale };
      c.state = 'atCounter'; c.till = 1;
    } else {
      c.state = 'toQueue'; c.till = 1; c.queuePath = null; c.slotKey = null;   // المحاكاة تعيد توجيهه للتاني لو الرئيسي مقفول
    }
    resetTill();
  }

function updateTill(dt) {
    const T = mmRuntime.g.till;
    T.scanCool = Math.max(0, (T.scanCool || 0) - dt); T.flash = Math.max(0, T.flash - dt); T.beam = Math.max(0, (T.beam || 0) - dt); T.err = Math.max(0, (T.err || 0) - dt);
    T.drawer = Math.max(0, T.drawer - dt * 1.7);
    T.receipt = Math.max(0, T.receipt - dt * 0.45);
    if (T.cust && T.cust.state !== 'atCounter') { const keep = T.state; T.cust = null; if (keep !== 'done') resetTill(); }
    if (T.state === 'done') { T.doneT -= dt; if (T.doneT <= 0) resetTill(); }
    if (!T.cust) {
      // السحب للاعب عند دخول وضع الكاشير فعليًا (F) بس؛ الوقوف قربه ما يسرقش زبون الموظف
      if (!mmRuntime.tillMode || mmRuntime.g.phase !== 'playing') return;
      const c = (mmRuntime.g.c1 && mmRuntime.g.c1.cust && mmRuntime.g.c1.cust.state === 'atCounter') ? mmRuntime.g.c1.cust : mmRuntime.actors.filter((a) => a.state === 'queue' && a.till !== 2 && Math.hypot(a.x - mmRuntime.SERVICE_SPOT[0], a.z - mmRuntime.SERVICE_SPOT[1]) <= 0.5).sort((x, y) => x.qid - y.qid)[0];   // G13: زبون محطة التاني ما يتاخدش من الرئيسي ولو عدى قربه
      if (!c) return;
      if (mmRuntime.g.c1 && mmRuntime.g.c1.cust === c) mmRuntime.g.c1 = { cust:null, t:0, total:0 };   // أولوية اللاعب: نفس الزبون والسلّة، بلا بيع مزدوج
      c.state = 'atCounter'; c.yaw = Math.atan2(mmRuntime.TILL_SPOT[0] - c.x, mmRuntime.TILL_SPOT[1] - c.z); T.cust = c; T.state = 'scan'; T.want = pickPay(c); T.err = 0; T.scanT = 0; T.lines = []; T.units = (c.basket || []).flatMap((bb) => Array.from({ length: bb.qty }, () => ({ id: bb.id, p: mmRuntime.basketUnitPrice(bb), scanned: false }))); T.total = 0; T.scanI = 0; T.beam = 0; T.lastScan = -1; T.method = null; if (!T.units.length) preparePayment();
      T.led = 'green';
      return;
    }
    // الدفع اللي بدأ فعلًا (paying) بيكمل حتى لو اللاعب خرج ومشي؛ المسح/الدفع/الباقي محتاجين وضع الكاشير
    if (!mmRuntime.tillMode && T.state !== 'paying') return;
    const c = T.cust;
    if (T.state === 'scan') {
      // مفيش مسح تلقائي: اللاعب يدوس كل قطعة بنفسه في نظام POS
    } else if (T.state === 'change') {
      T.drawer = 1;
    } else if (T.state === 'paying') {
      T.t += dt;
      if (T.method === 'cash') T.drawer = Math.min(1, T.drawer + dt * 3.4);
      if (T.change > 0) T.drawer = 1;
      if (T.t > (T.method === 'card' ? 1.55 : T.method === 'wallet' ? 1.15 : 1.8) * mmRuntime.CONFIG.payMul[mmRuntime.lvl(mmRuntime.g, 'scan')] * (T.cust && T.cust.kind === 'elder' ? 1.4 : 1)) finishSale();
    }
  }

function finishAutoSale(c, total, method) {
    if (!c || c._paid || !c.basket || !c.basket.length) return false;   // G16: إنهاء مكرر/مرجع قديم بلا دفع
    c._paid = true;
    const { earnAdd, v2SaleRep, tipFor, addFloat, snd } = mmRuntime;
    c.basket.forEach((b) => { mmRuntime.g.cogs += b.qty * mmRuntime.costOf(b.id) + mmRuntime.recognizeSupplyExtra(b.id, b.qty); mmRuntime.g.sold[b.id] = (mmRuntime.g.sold[b.id] || 0) + b.qty; });
    mmRuntime.g.coins += total; mmRuntime.g.dayCoins += total; mmRuntime.g.served++; earnAdd(total);
    const m = method && mmRuntime.g.payStat[method] ? method : pickPay(c);   // طريقة الزبون الملتقطة عند بدء الخدمة، وإلا نفس منطق pickPay
    if (mmRuntime.g.payStat[m]) { mmRuntime.g.payStat[m].n++; mmRuntime.g.payStat[m].s += total; mmRuntime.g.salesLog.push({ m: m, t: total, n: c.basket.reduce((x, b) => x + b.qty, 0) }); if (mmRuntime.g.salesLog.length > 12) mmRuntime.g.salesLog.shift(); }
    v2SaleRep(c, c.basket); tipFor(c);
    c.state = 'leave'; c.happy = true; c.mood = 'happy'; c.basket = []; c.hop = 0.8; c.waveT = 1.3;
    addFloat(c.x, 1.85, c.z, '+' + total, '#ffd166'); snd('coin');
  }

function autoUnits(c) { return (c.basket || []).flatMap((bb) => Array.from({ length: bb.qty }, () => ({ id: bb.id, p: mmRuntime.basketUnitPrice(bb), scanned: false }))); }

function initAutoBox(box) {   // وحدات الحزام للموظف: نفس توسعة سلة اللاعب، وجزء المسح من زمن الخدمة الأصلي
    box.units = autoUnits(box.cust);
    const scan = box.units.length * mmRuntime.CONFIG.cashier2.perItem, raw = scan + mmRuntime.CONFIG.cashier2.pay;
    box.dur = Math.max(box.t, 0.001); box.scanDur = raw > 0 ? box.dur * scan / raw : 0;
    box.beam = 0; box.lastScan = -1;
  }

function updateAutoCashier(dt, box, worker, spot, service, state, till) {
    if (mmRuntime.g.phase !== 'playing') return;
    if (box.cust && box.cust.state !== state) { box.cust = null; box.units = []; box.beam = 0; box.lastScan = -1; box.method = null; }
    if (box.cust && !worker) {
      // المحطة فقدت عاملها أثناء الخدمة (فصل في التجربة/ترقية المحطة التانية للرئيسي):
      // الزبون يرجع للطابور بنفس السلّة وترتيبه (qid) بدل ما يتعلّق بصبر محمي للأبد؛
      // المحاكاة توجهه للمحطة المفتوحة، وصبره بينقص وهو منتظر فاليوم يقدر ينتهي.
      const c = box.cust;
      box.cust = null; box.units = []; box.beam = 0; box.lastScan = -1; box.method = null; box.t = 0; box.total = 0; box.dur = 0; box.scanDur = 0;
      c.state = 'toQueue'; c.queuePath = null; c.slotKey = null;
      return;
    }
    if (!worker) return;
    if (!box.cust) {
      const c = mmRuntime.actors.filter((a) => a.state === 'queue' && (till === 2 ? a.till === 2 : a.till !== 2) && Math.hypot(a.x - service[0], a.z - service[1]) <= 0.5).sort((x,y)=>x.qid-y.qid)[0];   // G13: الالتقاط بمحطة الزبون المثبتة، مش بالقرب بس
      if (!c) return;
      c.state = state; c.yaw = Math.atan2(spot[0]-c.x, spot[1]-c.z); box.cust = c; box.workerUid = worker.uid; box.method = pickPay(c);
      const q = c.basket.reduce((a,b)=>a+b.qty,0);
      box.t = (q * mmRuntime.CONFIG.cashier2.perItem + mmRuntime.CONFIG.cashier2.pay) * (c.kind === 'elder' ? 1.4 : 1) / mmRuntime.workerCand(worker).sk;
      box.total = mmRuntime.basketTotal(c);   // G9: موظف بسعر الأخذ المثبت، مش سعر بدء الخدمة
      initAutoBox(box); return;
    }
    if (!box.units || !box.dur) initAutoBox(box);   // صندوق قديم/مستعاد من غير وحدات: يتبنى من السلة الحالية
    box.workerUid = worker.uid;   // لو العامل اتبدل (ترقية من التانية) الخدمة تكمل بنفس الصندوق
    box.beam = Math.max(0, (box.beam || 0) - dt);
    box.t -= dt;
    // المسح بيحصل قطعة قطعة خلال جزء المسح، وبعده جزء الدفع والكل ممسوح على الحزام
    const elapsed = box.dur - Math.max(box.t, 0), per = box.units.length ? box.scanDur / box.units.length : 0;
    const target = per > 0 ? Math.min(box.units.length, Math.floor(elapsed / per)) : box.units.length;
    let scanned = box.units.filter((u) => u.scanned).length;
    while (scanned < target) { box.units[scanned].scanned = true; box.lastScan = scanned; box.beam = 0.55; scanned++; mmRuntime.snd('beep', 0.3); }
    if (box.t <= 0) { const c = box.cust, total = box.total, method = box.method; box.cust = null; box.units = []; box.beam = 0; box.lastScan = -1; box.method = null; finishAutoSale(c, total, method); }
  }

function updateC1(dt) {
    const { cashierAssignments } = mmRuntime;
    const main = cashierAssignments().main;
    if (mmRuntime.tillMode && main) return;   // القرب بس ما يوقفش الموظف؛ أولوية اللاعب عند دخول وضع الكاشير فعليًا
    updateAutoCashier(dt, mmRuntime.g.c1, main, mmRuntime.TILL_SPOT, mmRuntime.SERVICE_SPOT, 'atCounter', 1);
  }

function updateC2(dt) {
    const { cashierAssignments } = mmRuntime;
    updateAutoCashier(dt, mmRuntime.g.c2, cashierAssignments().second, mmRuntime.TILL2_SPOT, mmRuntime.SERVICE2, 'atCounter2', 2);
  }

  return {
    init() {

    },
  };
}
