// طلبات الأونلاين والتوصيل.
// G8/G15 (مرحلة 4): قبول الطلب بيحجز كميته من مخزون الرفوف فالزبائن (والحرامي)
// ما ياخدوش نفس القطع المحجوزة، والجمع ذرّي من أقسام متعددة (وبعده مخزن/
// استلام لو الرفوف نقصت بعد القبول) مع تسجيل مصدر كل جزء لرجوعه بصلاحيته،
// والتسليم idempotent: استدعاء مكرر أو مرجع قديم ما يدفعش مرتين.
// الأرقام زي ما هي: payout وfee ومهلة 120/135 وقبول يرفعها لـ100 على الأقل.
export function install_online(mmRuntime) {
  mmRuntime.v2MakeOnline = v2MakeOnline;
  mmRuntime.v2ReturnOnline = v2ReturnOnline;
  mmRuntime.v2OnlineAction = v2OnlineAction;
  mmRuntime.v2Collect = v2Collect;
  mmRuntime.v2Deliver = v2Deliver;
  mmRuntime.onlineReserved = onlineReserved;
  mmRuntime.onlineAvailable = onlineAvailable;

// الكمية المحجوزة فعلًا لطلب مقبول (active) ولسه ما اتجمعتش، لكل صنف.
// الطلب pending لسه ما اتقبلش فما بيحجزش من الزبائن، لكن إنشاء طلب جديد
// بيحسب سطوره عشان طلبين ما يتبنوش على نفس القطع.
function onlineReserved(id) {
    const v = mmRuntime.g && mmRuntime.g.v2;
    if (!v || !Array.isArray(v.online)) return 0;
    return v.online.reduce((s, o) => s + (o.st === 'active'
      ? o.lines.reduce((a, l) => a + (l.id === id && !l.got ? l.qty : 0), 0) : 0), 0);
  }

// المتاح للبيع/لطلب جديد من الرفوف بعد خصم الحجز الفعلي وسطور الطلبات
// الموجودة كلها (pending + active) لو exceptOrder مش مستثنى.
function onlineAvailable(id, exceptOrder) {
    const v = mmRuntime.g && mmRuntime.g.v2;
    let held = 0;
    if (v && Array.isArray(v.online)) for (const o of v.online) {
      if (o === exceptOrder || o.st === 'ready') continue;
      for (const l of o.lines) if (l.id === id && !l.got) held += l.qty;
    }
    return Math.max(0, mmRuntime.shelfStock(mmRuntime.g, id) - held);
  }

function v2MakeOnline(force) {
    const { ensureV2, v2Pick, snd, toast } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    if (!mmRuntime.g.shopOpen || v.online.length >= 3 || (!force && (mmRuntime.g.tut || mmRuntime.g.closing || mmRuntime.g.timeLeft < 75))) return null;
    // G8: الصنف يدخل بس لو فيه متاح غير محجوز/غير مبني عليه طلب موجود
    const pool = mmRuntime.unlocked().filter((it) => onlineAvailable(it.id) > 0);
    if (!pool.length) return null;
    const lines = [], used = new Set(), want = Math.min(pool.length, 2 + (Math.random() < 0.45 ? 1 : 0));
    for (let k = 0; k < want; k++) {
      const it = v2Pick(pool.filter((x) => !used.has(x.id))); if (!it) break;
      // الكمية بسقف المتاح الكلي عبر الأقسام (الجمع بقى متعدد الأقسام)،
      // وبنفس توزيع 1 أو 2 القائم
      const qty = Math.min(onlineAvailable(it.id), 1 + (Math.random() < 0.4 ? 1 : 0));
      if (qty <= 0) continue;
      used.add(it.id); lines.push({ id: it.id, qty: qty, got: false, sec: mmRuntime.pickSection(mmRuntime.g, it.id, { qty: qty }) });
    }
    if (!lines.length) return null;
    const goods = lines.reduce((s, l) => s + mmRuntime.priceOf(l.id) * l.qty, 0), fee = 8 + lines.length * 2;
    const o = { id: v.onlineSeq++, st: 'pending', left: v.weather === 'rain' ? 135 : 120, payout: Math.round(goods * 1.22) + fee, fee: fee, lines: lines };
    v.online.push(o); snd('ding', 0.8); toast('🛵 طلب أونلاين جديد · افتح كمبيوتر الإدارة واقبله قبل الوقت', 3600);
    return o;
  }

function v2ReturnOnline(o) {
    if (!o || !Array.isArray(o.lines)) return;
    o.lines.forEach((l) => {
      if (!l.got) return;
      if (Array.isArray(l.parts) && l.parts.length) {
        // كل جزء يرجع لمصدره بصلاحيته: قسمه الأصلي (والفائض مخزن) أو مخزن/استلام
        l.parts.forEach((pt) => {
          if (pt.src === 'store' || pt.src === 'door') mmRuntime.poolAdd(mmRuntime.g, pt.src, l.id, pt.qty, pt.fresh);
          else mmRuntime.returnUnits(mmRuntime.g, l.id, pt.qty, pt.sec, pt.fresh);
        });
      } else mmRuntime.returnUnits(mmRuntime.g, l.id, l.qty, l.sec, l.fresh);   // سطر حفظ قديم من غير أجزاء
      l.got = false; l.parts = null;
    });
  }

function v2OnlineAction(str) {
    const { ensureV2, toast, snd, renderShop } = mmRuntime;
    const v = ensureV2(mmRuntime.g), p = String(str).split(':'), o = v.online.find((x) => x.id === +p[1]);
    if (!o) return;
    if (p[0] === 'accept') {
      if (o.st !== 'pending') return;   // قبول مكرر/طلب شغال: لا أثر
      if (v.online.some((x) => x !== o && x.st !== 'pending')) { toast('خلّص الطلب اللي شغال الأول', 2200); return; }
      // G8: القبول هو لحظة الحجز؛ لو البضاعة نقصت وهي pending (زبائن/نقل
      // قسم) لدرجة إن الرفوف+المخزن+الاستلام ما يكفوش، القبول يترفض بوضوح
      // والطلب يفضل pending لحد ما تتعبى أو يترفض/ينتهي، بدل قبول مستحيل.
      const short = o.lines.find((l) => mmRuntime.shelfStock(mmRuntime.g, l.id)
        + (mmRuntime.g.store[l.id] || 0) + (mmRuntime.g.door[l.id] || 0) < l.qty);
      if (short) { toast('🛵 مفيش ' + mmRuntime.ITEMS[mmRuntime.IDX[short.id]].name + ' كفاية دلوقتي · عبّي الرفوف أو ارفض الطلب', 3200); snd('angry', 0.35); renderShop(); return; }
      o.st = 'active'; o.left = Math.max(o.left, 100); toast('🛵 قبلت الطلب · الكمية اتحجزت، اجمعه من الرفوف وودّيه للمندوب عند الباب', 3600); snd('goal', 0.6);
    } else if (p[0] === 'reject' && o.st === 'pending') {
      v.online = v.online.filter((x) => x !== o); toast('رفضت الطلب من غير عقوبة', 1800);
    }
    renderShop();
  }

function v2Collect(o, line, sec) {
    const { ensureV2, toast, snd, addFloat } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    // سلامة: الطلب لازم يكون موجودًا فعلًا وشغالًا، والسطر منه ولسه ما اتجمعش
    if (!o || !v.online.includes(o) || o.st !== 'active' || !line || !o.lines.includes(line) || line.got) return false;
    const secs = mmRuntime.sectionsOf(mmRuntime.g, line.id)
      .filter((s) => mmRuntime.secOf(mmRuntime.g, s).stock > 0)
      .sort((a, b) => (a === sec ? -1 : b === sec ? 1
        : a === line.sec ? -1 : b === line.sec ? 1
        : mmRuntime.secOf(mmRuntime.g, b).stock - mmRuntime.secOf(mmRuntime.g, a).stock));
    const shelfAvail = secs.reduce((s, x) => s + mmRuntime.secOf(mmRuntime.g, x).stock, 0);
    // G17: الجمع الاحتياطي من مخزن/استلام يحترم حجز كراتين العمال زي اللاعب،
    // فعامل في طريقه لكرتونة ما يرجعش فاضي عشان طلب أونلاين خدها.
    const reserved = (src) => mmRuntime.cartonReserved ? mmRuntime.cartonReserved(src, line.id) : 0;
    const storeAvail = Math.max(0, Math.floor(mmRuntime.g.store[line.id] || 0) - reserved('store'));
    const doorAvail = Math.max(0, Math.floor(mmRuntime.g.door[line.id] || 0) - reserved('door'));
    // ذرّي: فحص الكل قبل خصم أي قطعة، فلا جمع جزئي يضيع أو يتكرر
    if (shelfAvail + storeAvail + doorAvail < line.qty) {
      toast('مفيش ' + line.qty + ' ' + mmRuntime.ITEMS[mmRuntime.IDX[line.id]].name + ' في الرفوف والمخزن · عبّي الأول', 2600);
      snd('angry', 0.35); return false;
    }
    let need = line.qty; const parts = [];
    for (const s of secs) {
      if (!need) break;
      const got = mmRuntime.takeSection(mmRuntime.g, s, Math.min(need, mmRuntime.secOf(mmRuntime.g, s).stock));
      if (got.qty > 0) { parts.push({ src: 'sec', sec: s, qty: got.qty, fresh: got.fresh }); need -= got.qty; }
    }
    for (const pool of ['store', 'door']) {
      if (!need) break;
      const got = mmRuntime.poolTake(mmRuntime.g, pool, line.id, Math.min(need, pool === 'store' ? storeAvail : doorAvail));
      if (got.qty > 0) { parts.push({ src: pool, qty: got.qty, fresh: got.fresh }); need -= got.qty; }
    }
    if (need > 0) {   // لا يحدث بعد الفحص الذرّي، لكن رجّع أي جزء لو حصل
      line.parts = parts; line.got = true; v2ReturnOnline(o); return false;
    }
    line.parts = parts;
    line.sec = (parts.find((pt) => pt.src === 'sec') || {}).sec;
    line.fresh = parts.reduce((s, pt) => s + pt.fresh * pt.qty, 0) / line.qty;
    line.got = true; snd('shelf', 0.8);
    addFloat(mmRuntime.player.x, 1.9, mmRuntime.player.z, 'طلب: ' + mmRuntime.ITEMS[mmRuntime.IDX[line.id]].name + ' ✓', '#7ee0c0');
    if (o.lines.every((l) => l.got)) { o.st = 'ready'; toast('🛵 الطلب جاهز · سلّمه للمندوب عند الباب', 3200); snd('ding', 0.8); }
    return true;
  }

function v2Deliver(o) {
    const { ensureV2, earnAdd, v2Review, addFloat, snd, toast, checkGoal } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    // idempotent: لازم الطلب يكون موجودًا في القائمة وجاهزًا؛ الحذف وتغيير
    // الحالة قبل الدفع فاستدعاء مكرر/مرجع قديم ما يدفعش ولا يحسب بيع تاني
    if (!o || !v.online.includes(o) || o.st !== 'ready' || !o.lines.every((l) => l.got)) return false;
    o.st = 'done';
    v.online = v.online.filter((x) => x !== o);
    o.lines.forEach((l) => { mmRuntime.g.cogs += l.qty * mmRuntime.costOf(l.id) + mmRuntime.recognizeSupplyExtra(l.id, l.qty); mmRuntime.g.sold[l.id] = (mmRuntime.g.sold[l.id] || 0) + l.qty; });
    mmRuntime.g.coins += o.payout; mmRuntime.g.dayCoins += o.payout; mmRuntime.g.served++; earnAdd(o.payout); v.stats.onlineDone++;
    v2Review(o.left > 35 ? 0.07 : 0.035, 'الدليفري وصل في معاده');
    addFloat(mmRuntime.V2_RIDER[0], 2.1, mmRuntime.V2_RIDER[1], 'دليفري +' + o.payout, '#ffd166'); snd('coin');
    toast('🛵 اتسلّم الطلب · +' + o.payout + ' ج', 3000); checkGoal();
    return true;
  }

  return {
    init() {

    },
  };
}
