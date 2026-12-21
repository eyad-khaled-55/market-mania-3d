// تجهيز الرفوف والإحصاءات والأسعار وربط واجهة الإدارة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_shopUi(mmRuntime) {
  mmRuntime.buyShelves = buyShelves;
  mmRuntime.fitAction = fitAction;
  mmRuntime.statsHTML = statsHTML;
  mmRuntime.priceHTML = priceHTML;
  mmRuntime.posHTML = posHTML;
  mmRuntime.homeHTML = homeHTML;
  mmRuntime.renderShop = renderShop;
  mmRuntime.openShop = openShop;
  mmRuntime.closeShop = closeShop;

function buyShelves(t, n) {
    const { toast, snd, syncBays, unlockAch, writeSave, startShelfQueue } = mmRuntime;
    n = mmRuntime.cleanQty(n);
    if (!mmRuntime.BAY_TYPES[t] || !n) { toast('اكتب عدد رفوف أكبر من صفر', 2200); return false; }
    const tot = n * mmRuntime.BAY_TYPES[t].cost;
    if (tot > mmRuntime.g.coins) { toast('💸 فلوسك مش كفاية · ' + n + ' رف بـ ' + tot + ' ج ومعاك ' + mmRuntime.g.coins + ' ج · ما اتخصمش حاجة', 3800); snd('angry', 0.35); return false; }
    syncBays(mmRuntime.g); mmRuntime.g.coins -= tot;
    for (let k = 0; k < n; k++) {
      let b = mmRuntime.g.bays.indexOf(null);
      if (b < 0) { b = mmRuntime.g.bays.length; mmRuntime.g.bays.push(null); mmRuntime.g.slots.push(null, null); mmRuntime.g.sec.push({ stock: 0, fresh: 100 }, { stock: 0, fresh: 100 }); mmRuntime.g.bplace.push({ x: 0, z: 0, a: 0 }); }
      mmRuntime.g.bays[b] = t; mmRuntime.g.slots[b * 2] = null; mmRuntime.g.slots[b * 2 + 1] = null; mmRuntime.g.sec[b * 2] = { stock: 0, fresh: 100 }; mmRuntime.g.sec[b * 2 + 1] = { stock: 0, fresh: 100 }; mmRuntime.g.unplaced.push(b);
    }
    mmRuntime.g.placementPaused = false; syncBays(mmRuntime.g); snd('coin', 0.8); unlockAch('upgrade'); writeSave();
    if (mmRuntime.g.phase === 'playing' && mmRuntime.holdBay < 0 && !mmRuntime.player.carry) { closeShop(); startShelfQueue(); }
    else { toast(mmRuntime.g.phase === 'playing' ? '🪵 الرفوف وصلت منطقة الاستلام بره المحل · خلّص اللي في إيدك وروح شيلها من الساحة' : '🪵 ' + n + ' رف مدفوع ومحفوظ · هيوصلوا منطقة الاستلام بره المحل أول اليوم الجاي', 3800); renderShop(); }
    return true;
  }

function fitAction(str) {
    const { toast, startShelfQueue, syncBays, snd, writeSave, slotOf, slotItem } = mmRuntime;
    const p = str.split(':'), a = p[0];
    if (a === 'buy') { buyShelves(p[1], mmRuntime.ui.shelfQty[p[1]]); return; }
    if (a === 'resume') {
      if (mmRuntime.g.phase !== 'playing') return;
      if (mmRuntime.player.carry) { toast('سيب الكرتونة الأول وبعدين روح شيل الرفوف من منطقة الاستلام بره', 2600); return; }
      mmRuntime.g.placementPaused = false; closeShop(); if (mmRuntime.holdBay < 0) startShelfQueue(); return;
    }
    if (a === 'refund') {
      syncBays(mmRuntime.g);
      const refund = mmRuntime.g.unplaced.reduce((x, b) => x + mmRuntime.BAY_TYPES[mmRuntime.g.bays[b]].cost, 0);
      mmRuntime.g.unplaced.forEach((b) => { mmRuntime.g.bays[b] = null; mmRuntime.g.slots[b * 2] = null; mmRuntime.g.slots[b * 2 + 1] = null; mmRuntime.g.sec[b * 2] = { stock: 0, fresh: 100 }; mmRuntime.g.sec[b * 2 + 1] = { stock: 0, fresh: 100 }; });
      mmRuntime.g.unplaced = []; mmRuntime.g.placementPaused = false;
      if (mmRuntime.holdNew) { mmRuntime.holdBay = -1; mmRuntime.holdNew = false; mmRuntime.g.hold = null; }
      mmRuntime.g.coins += refund; syncBays(mmRuntime.g); mmRuntime.NAV.ready = false; snd('coin', 0.7);
      toast('↩️ رجعنا الرفوف غير الموضوعة بس · +' + refund + ' ج، والموضوع زي ما هو', 3400); writeSave(); renderShop(); return;
    }
    if (a === 'pick') mmRuntime.ui.pick = +p[1];
    else if (a === 'cancel') mmRuntime.ui.pick = -1;
    else if (a === 'put') {
      // قسم فاضي بس (مخزونه صفر) وأي صنف مناسب في الكتالوج، مكرر أو لأ؛
      // النوع الغلط أو القسم المشغول بيترفض بسبب واضح من غير تبديل صامت
      const s2 = +p[1], id = p[2], it = mmRuntime.ITEMS[mmRuntime.IDX[id]];
      if (!it || !mmRuntime.g.listed[id]) return;
      const bad = slotItem(mmRuntime.g, s2) ? '🚫 القسم ده مش فاضي · شيل اللي فيه الأول لو عايز تغيّره' : mmRuntime.secOf(mmRuntime.g, s2).stock > 0 ? '🚫 القسم ده لسه فيه بضاعة' : mmRuntime.sectionProblem(mmRuntime.g, s2, id);
      if (bad) { toast(bad, 3000); snd('angry', 0.35); renderShop(); return; }
      mmRuntime.g.slots[s2] = id; mmRuntime.g.sec[s2] = { stock: 0, fresh: 100 }; mmRuntime.ui.pick = -1; snd('shelf', 0.6);
    }
    else if (a === 'rm') { const s2 = +p[1], it = slotItem(mmRuntime.g, s2); if (!it) return; const q = mmRuntime.g.sec[s2]; if (q.stock > 0) mmRuntime.poolAdd(mmRuntime.g, 'store', it.id, q.stock, q.fresh); mmRuntime.g.sec[s2] = { stock: 0, fresh: 100 }; mmRuntime.g.slots[s2] = null; snd('click', 0.5); }   // بضاعة القسم ده بس؛ أقسام نفس الصنف التانية زي ما هي
    if (mmRuntime.g.phase === 'dayEnd') writeSave();
    renderShop();
  }

// embedded: جوه قائمة «الحساب والإحصائيات» الموحدة — كروت الإحصائيات تفضل في قسمها، من غير عنوان مكرر.
function statsHTML(embedded) {
    const { icoImg } = mmRuntime;
    const H = mmRuntime.g.hist || [];
    const all = mmRuntime.g.soldAll || {};
    const top = Object.keys(all).filter((k) => mmRuntime.IDX[k] != null).sort((a, b) => all[b] - all[a]).slice(0, 5);
    const mx = Math.max(1, Math.max.apply(null, H.map((r) => r.rev).concat([mmRuntime.g.dayCoins || 0])));
    const bars = (H.length ? H : [{ d: mmRuntime.g.day, rev: mmRuntime.g.dayCoins || 0, srv: mmRuntime.g.served || 0, net: mmRuntime.g.net || 0 }]).map((r) => {
      const pc = Math.max(3, Math.round(100 * (r.rev / mx)));
      return '<div class="mm-or"><div class="mm-oi"><b>يوم ' + r.d + '</b><small>' + r.srv + ' زبون · صافي ' + r.net + ' ج</small><div class="mm-track"><i style="width:' + pc + '%"></i></div></div><div class="mm-step"><span>' + r.rev + ' ج</span></div></div>';
    }).join('');
    const totRev = H.reduce((s, r) => s + r.rev, 0) + (mmRuntime.g.dayCoins || 0);
    const totSrv = H.reduce((s, r) => s + r.srv, 0) + (mmRuntime.g.served || 0);
    const best = H.concat([{ d: mmRuntime.g.day, rev: mmRuntime.g.dayCoins || 0 }]).sort((a, b) => b.rev - a.rev)[0] || { d: mmRuntime.g.day, rev: 0 };
    const ps = mmRuntime.g.payStat || {};
    const pays = ['cash', 'card', 'wallet'].map((k) => '<div class="mm-or"><div class="mm-ce">' + mmRuntime.PAYN[k][1] + '</div><div class="mm-oi"><b>' + mmRuntime.PAYN[k][0] + '</b><small>' + ((ps[k] && ps[k].n) || 0) + ' عملية · ' + ((ps[k] && ps[k].s) || 0) + ' ج</small></div></div>').join('');
    const tops = top.length ? top.map((k, i) => '<div class="mm-or"><div class="mm-ce">' + icoImg(k) + '</div><div class="mm-oi"><b>' + (i + 1) + '. ' + mmRuntime.ITEMS[mmRuntime.IDX[k]].name + '</b><small>اتباع ' + all[k] + ' قطعة</small></div></div>').join('') : '<div class="mm-tip">لسه مفيش مبيعات</div>';
    const cards = [['مبيعات آخر ١٤ يوم', totRev + ' ج', 'good'], ['زباين آخر ١٤ يوم', totSrv, ''], ['أحسن يوم فيهم', 'يوم ' + best.d + ' · ' + best.rev + ' ج', '']];
    return (embedded ? mmRuntime.sumGrid(cards) : mmRuntime.simpleHead('📊 إحصائيات المحل', 'شوف المحل ماشي إزاي من غير حسابات.', cards)) +
      '<div class="mm-sec">مبيعات كل يوم</div><div class="mm-grid">' + bars + '</div>' +
      '<div class="mm-sec">الأكثر مبيعًا</div><div class="mm-grid">' + tops + '</div>' +
      mmRuntime.simpleFold('التفاصيل: الزباين دفعوا إزاي؟', '<div class="mm-grid">' + pays + '</div>');
  }

function priceHTML() {
    const { rateOf, icoImg } = mmRuntime;
    const rows = mmRuntime.listedItems(mmRuntime.g).map((it) => {   // سعر عام واحد للصنف مهما كترت أقسامه
      const p = mmRuntime.priceOf(it.id), mg = p - it.cost, rt = rateOf(it.id), mx = Math.round(it.price * mmRuntime.E.priceMaxMul);
      return '<div class="mm-or"><div class="mm-ce">' + icoImg(it.id) + '</div>' +
        '<div class="mm-oi"><b>' + it.name + '</b><small class="' + rt[1] + '">' + rt[0] + '</small>' +
        '<small>' + (mg < 0 ? 'بتخسر ' + (-mg) + ' ج في القطعة' : mg === 0 ? 'من غير ربح' : 'ربحك ' + mg + ' ج في القطعة') + ' · تكلفتك ' + it.cost + ' ج</small></div>' +
        '<div class="mm-step"><button data-p="' + it.id + '" data-d="-1"' + (p <= 1 ? ' disabled' : '') + '>-</button><span>' + p + ' ج</span><button data-p="' + it.id + '" data-d="1"' + (p >= mx ? ' disabled' : '') + '>+</button></div></div>';
    }).join('');
    const dear = mmRuntime.listedItems(mmRuntime.g).filter((it) => rateOf(it.id)[0].indexOf('غالي') === 0).length;
    return mmRuntime.simpleHead('🏷️ الأسعار', 'زوّد أو قلّل سعر كل منتج. الغالي بيطفّش الزباين.', [
      ['منتجاتك', mmRuntime.listedItems(mmRuntime.g).length, ''], ['أسعار غالية', dear, dear ? 'bad' : 'good']]) + '<div class="mm-grid">' + rows + '</div>';
  }

function posHTML() {   // إعدادات وإحصاءات بس في الإدارة؛ الحساب نفسه فيزيائي عند الكاونتر

    const acc = mmRuntime.g.pos.accept, st = mmRuntime.g.payStat;
    const tog = mmRuntime.CONFIG.pay.map((m) => '<button class="mm-pm' + (acc[m] ? ' on' : '') + '" data-pos="' + m + '"><span>' + mmRuntime.PAYN[m][1] + '</span><b>' + mmRuntime.PAYN[m][0] + '</b><small>' + (acc[m] ? 'شغّال ✓' : 'واقف') + '</small></button>').join('');
    const rows = mmRuntime.CONFIG.pay.map((m) => '<div class="mm-pr"><span>' + mmRuntime.PAYN[m][1] + ' ' + mmRuntime.PAYN[m][0] + '</span><b>' + st[m].n + ' عملية · ' + st[m].s + ' ج</b></div>').join('');
    const last = (mmRuntime.g.salesLog || []).slice(-5).reverse().map((x) => '<div class="mm-pr sub"><span>' + mmRuntime.PAYN[x.m][1] + ' ' + mmRuntime.PAYN[x.m][0] + ' · ' + x.n + ' قطعة</span><b class="mm-pos">+' + x.t + '</b></div>').join('');
    return mmRuntime.simpleHead('🧾 الكاشير', 'شغّل طرق الدفع اللي تقبلها. الحساب نفسه عند الكاونتر.', [
      ['مبيعات النهاردة', mmRuntime.g.dayCoins + ' ج', 'good'], ['طرق شغالة', mmRuntime.CONFIG.pay.filter((m) => acc[m]).length + ' من ' + mmRuntime.CONFIG.pay.length, '']]) +
      '<div class="mm-pms">' + tog + '</div><div class="mm-tip">لازم تسيب طريقة دفع واحدة شغالة على الأقل.</div>' +
      mmRuntime.simpleFold('التفاصيل: مبيعات وآخر عمليات', '<div class="mm-acc"><div class="mm-pnl">' + rows + '</div>' +
      '<div class="mm-pnl"><div class="mm-pr sub"><span>آخر العمليات</span></div>' + (last || '<div class="mm-pr"><span>لسه مفيش عمليات</span></div>') + '</div></div>');
  }

function homeHTML(night) {
    const { affordableCount, ensureV2, debtSummary, pendingList } = mmRuntime;
    const lowN = mmRuntime.lowItems().length, upN = affordableCount();
    // وصف قصير تحت اسم كل بلاطة: الأيقونة والاسم والفايدة من نظرة واحدة (عرض بس).
    const DESC = { order: 'اطلب بضاعة من الموردين', price: 'حدد سعر كل منتج', pos: 'طرق الدفع ومبيعات الكاشير',
      online: 'اجمع الطلب وسلّمه للمندوب', town: 'سمعة وطقس ومنافس', style: 'اسم المحل وألوانه',
      money: 'حساب اليوم والإحصائيات', staff: 'وظّف وطوّر فريق الشغل', develop: 'ترقيات ورفوف وتوسعة' };
    const tile = (id, cls) => {
      const a = mmRuntime.APPS.find((x) => x.id === id);
      // بلاطة التطوير الموحدة شايلة بادجات الثلاثة: رفوف مستنية الوضع (!) والمعلّق لبكرة (⏳) واللي تقدر تشتريه (عدد).
      const devBd = () => { const parts = []; if (mmRuntime.g.unplaced.length) parts.push('!'); if (pendingList().length) parts.push('⏳'); if (upN) parts.push(upN);
        return parts.map((p, i) => '<i' + (i ? ' style="left:' + (-5 + i * 19) + 'px"' : '') + '>' + p + '</i>').join(''); };
      const bd = a.id === 'online' && ensureV2(mmRuntime.g).online.length ? '<i>' + ensureV2(mmRuntime.g).online.length + '</i>' : a.id === 'town' && ensureV2(mmRuntime.g).dirt.length >= 3 ? '<i>!</i>' : a.id === 'order' && (debtSummary().overdue || (lowN && !mmRuntime.cartCount())) ? '<i>!</i>' : a.id === 'pos' && mmRuntime.g.till && (mmRuntime.g.till.state === 'pay' || mmRuntime.g.till.state === 'change') ? '<i>!</i>' : a.id === 'develop' ? devBd() : a.id === 'staff' && pendingList().length ? '<i>⏳</i>' : '';
      return { bd: bd, html: '<button class="mm-app' + (cls ? ' ' + cls : '') + (a.id === 'develop' ? ' mm-devtile' : a.id === 'money' ? ' mm-moneytile' : '') + '" data-tab="' + a.id + '" style="--c:' + a.col + '"><span class="ic">' + a.ico + bd + '</span><b>' + a.name + '</b><small>' + (DESC[a.id] || '') + '</small></button>' };
    };
    const group = (name, hint, ids, cls) => {
      const ts = ids.map((id) => tile(id, cls));
      return { bd: ts.some((t) => t.bd), html: '<section class="mm-grp"><h3 class="mm-grp-h">' + name + '<small>' + hint + '</small></h3><div class="mm-grp-b">' + ts.map((t) => t.html).join('') + '</div></section>' };
    };
    const stock = group('📦 المخزون', 'البضاعة اللي هتبيعها', ['order'], 'mm-big'), sell = group('🏷️ البيع', 'الأسعار وطلبات الأونلاين', ['price', 'online']), people = group('👥 الناس', 'فريق الشغل', ['staff']);
    const dev = group('🛠️ التطوير', 'كبّر وطوّر محلك', ['develop', 'style']), money = group('🧮 الفلوس والمتابعة', 'أرقامك وسمعة الحي', ['money', 'town']);
    const more = (gs) => '<details class="mm-more"><summary>باقي الإدارة' + (gs.some((g) => g.bd) ? '<i class="mm-dot"></i>' : '') + '</summary><div class="mm-more-b">' + gs.map((g) => g.html).join('') + '</div></details>';
    // النهار: المخزون الأول وأكبر، ثم البيع والناس؛ الليل: المتابعة والتطوير الأول. الباقي على بعد لمسة واحدة، مفيش وصول اتشال.
    const body = night ? money.html + dev.html + stock.html + more([sell, people])
      : stock.html + sell.html + people.html + more([dev, money]);
    // أهم معلومات اليوم أولًا قبل المجموعات (عرض بس، نفس أرقام اللعبة).
    const onN = ensureV2(mmRuntime.g).online.length;
    const sum = '<div class="mm-desk-sum">' +
      '<div class="mm-sumcard"><small>' + (night ? '🌙 نهاية اليوم' : mmRuntime.g.shopOpen ? '🟢 المحل مفتوح' : '🔴 المحل مغلق') + '</small><b>اليوم ' + mmRuntime.g.day + '</b></div>' +
      '<div class="mm-sumcard good"><small>مبيعات النهاردة</small><b>' + mmRuntime.g.dayCoins + ' ج</b></div>' +
      '<div class="mm-sumcard"><small>زباين اتخدموا</small><b>' + mmRuntime.g.served + '</b></div>' +
      '<div class="mm-sumcard' + (lowN ? ' bad' : ' good') + '"><small>أصناف قربت تخلص</small><b>' + lowN + '</b></div>' +
      '<div class="mm-sumcard' + (onN ? '' : ' good') + '"><small>طلبات أونلاين</small><b>' + onN + '</b></div></div>';
    return '<div class="mm-desk">' + '<div class="mm-posbar">' + tile('pos', 'mm-posfixed').html + '</div>' + sum + body + '</div>';
  }

// قائمة واحدة للترقيات والرفوف والتوسعة: ملخص فوق، وثلاثة أزرار أقسام (نفس data-tab القديمة
// up/fit/expand كروابط داخلية للقسم)، وكل قسم مطوي فيه نفس أزراره ووظائفه زي ما كانت.
// active = القسم المفتوح عند الدخول من رابط قديم، وnull عند الدخول من بلاطة التطوير (الكل مطوي).
function developHTML(active) {
    const { affordableCount, fitHTML, upgradeCards, stageRect, storRect } = mmRuntime;
    let placed = 0, emptySecs = 0;
    for (let b = 0; b < mmRuntime.NB; b++) if (mmRuntime.bayPlaced(mmRuntime.g, b)) { placed++; for (let sd = 0; sd < 2; sd++) if (!mmRuntime.slotItem(mmRuntime.g, b * 2 + sd)) emptySecs++; }
    const nav = [['up', '🛠️ الترقيات'], ['fit', '🏪 الرفوف'], ['expand', '🏗️ التوسعة']].map((s) =>
      '<button class="mm-devnav-b' + (active === s[0] ? ' on' : '') + '" data-tab="' + s[0] + '" aria-pressed="' + (active === s[0]) + '">' + s[1] + '</button>').join('');
    const sec = (id, title, line, body) => '<details class="mm-fold mm-devsec" data-devsec="' + id + '" data-fold-key="dev-' + id + '"' + (active === id ? ' open' : '') +
      '><summary>' + title + '</summary><div class="mm-fold-b"><div class="mm-tip">' + line + '</div>' + body + '</div></details>';
    return mmRuntime.simpleHead('🛠️ الترقيات والرفوف والتوسعة', 'كل تطوير المحل في مكان واحد: اختار قسم وافتحه.', [
      ['فلوسك', mmRuntime.g.coins + ' ج', ''], ['تقدر تشتري', affordableCount() + ' حاجة', affordableCount() ? 'good' : ''],
      ['رفوف في المحل', placed, ''], ['مستنية تتحط', mmRuntime.g.unplaced.length, mmRuntime.g.unplaced.length ? 'bad' : 'good']]) +
      '<nav class="mm-devnav" aria-label="أقسام الترقيات والرفوف والتوسعة">' + nav + '</nav>' +
      sec('up', '🛠️ الترقيات', 'طوّر الرفوف والسرعة عشان الشغل يمشي أسرع.', '<div class="mm-ups" style="flex-wrap:wrap">' + upgradeCards(mmRuntime.ui.flash, 'up') + '</div>') +
      sec('fit', '🏪 الرفوف والتلاجات', 'اشتري رفوف، وحط أي منتج مناسب في أي قسم فاضي. أقسام فاضية دلوقتي: ' + emptySecs + '.', fitHTML(true)) +
      sec('expand', '🏗️ توسعة المحل والمخزن', 'المحل دلوقتي ' + stageRect(mmRuntime.g).area + ' م² والمخزن ' + storRect(mmRuntime.g).area + ' م² · كبّرهم عشان زباين وموظفين أكتر.', '<div class="mm-ups" style="flex-wrap:wrap">' + upgradeCards(mmRuntime.ui.flash, 'expand') + '</div>');
  }

// قائمة واحدة للحساب والإحصائيات: ملخص اليوم فوق (نفس كروت الحساب)، وزرا قسمين
// (نفس data-tab القديمة acc/stats كروابط داخلية للقسم)، وكل قسم مطوي فيه نفس أرقامه
// ووظائفه زي ما كانت. active = القسم المفتوح عند الدخول من رابط قديم/الليل،
// وnull عند الدخول من البلاطة (الكل مطوي).
function moneyHTML(night, active) {
    const { accHTML, accSummary } = mmRuntime;
    const nav = [['acc', '🧮 حساب النهاردة'], ['stats', '📊 إحصائيات المحل']].map((x) =>
      '<button class="mm-devnav-b' + (active === x[0] ? ' on' : '') + '" data-tab="' + x[0] + '" aria-pressed="' + (active === x[0]) + '">' + x[1] + '</button>').join('');
    const sec = (id, title, line, body) => '<details class="mm-fold mm-devsec" data-moneysec="' + id + '" data-fold-key="money-' + id + '"' + (active === id ? ' open' : '') +
      '><summary>' + title + '</summary><div class="mm-fold-b"><div class="mm-tip">' + line + '</div>' + body + '</div></details>';
    return mmRuntime.simpleHead('🧮 الحساب والإحصائيات', night ? 'ده ملخص اليوم كله، وأرقام المحل كلها تحت.' : 'حساب النهاردة وأرقام المحل كلها في مكان واحد.', accSummary(night)) +
      '<nav class="mm-devnav mm-moneynav" aria-label="أقسام الحساب والإحصائيات">' + nav + '</nav>' +
      sec('acc', '🧮 حساب النهاردة', night ? 'ده ملخص اليوم كله.' : 'ده اللي حصل لحد دلوقتي، والإيجار والمرتبات آخر اليوم.', accHTML(night, true)) +
      sec('stats', '📊 إحصائيات المحل', 'شوف المحل ماشي إزاي من غير حسابات.', statsHTML(true));
  }

let lastShopKey = null;
function renderShop(flash) {
    const { orderHTML, debtSummary, affordableCount, cartBarHTML, fitHTML, v2OnlineHTML, v2TownHTML, v2StyleHTML, staffHTML, wagesNow, upgradeCards, pendingHTML, tutTip, applyOrderFilter } = mmRuntime;
    const night = mmRuntime.ui.mode === 'night';
    if (flash) mmRuntime.ui.flash = flash;
    mmRuntime.ui.station = 'mgmt';
    // up/fit/expand وacc/stats روابط قديمة لأقسام القائمتين الموحدتين develop وmoney، مش قوائم منفصلة.
    if (mmRuntime.ui.tab !== 'home' && !mmRuntime.APPS.some((a) => a.id === mmRuntime.ui.tab) && !['up', 'fit', 'expand', 'acc', 'stats'].includes(mmRuntime.ui.tab)) mmRuntime.ui.tab = 'home';
    const lowN = mmRuntime.lowItems().length;
    const old = mmRuntime.sp.querySelector('.mm-sp-body'); const sy = old ? old.scrollTop : 0;
    // إعادة الرسم بعد فعل جوه نفس القائمة ما تقفلش الأقسام المطوية المفتوحة ولا تنط بالتمرير.
    // التنقل لقائمة/قسم تاني يبدأ مقفول زي ما كان.
    const shopKey = mmRuntime.ui.tab + '|' + (mmRuntime.ui.sub || '') + '|' + mmRuntime.ui.mode;
    const foldKey = (d) => d.getAttribute('data-fold-key') || ((d.querySelector('summary') || {}).textContent || '').trim();
    const openFolds = shopKey === lastShopKey
      ? Array.from(mmRuntime.sp.querySelectorAll('details.mm-fold[open],details.mm-more[open]')).map(foldKey)
      : [];
    let body = '', left = '';
    if (mmRuntime.ui.tab === 'home') {
      body = homeHTML(night);
      left = night ? (lowN && !mmRuntime.cartCount() && !mmRuntime.g.orders.length ? '<span class="mm-warnline">⚠️ فيه أصناف قربت تخلص · افتح المورد</span>' : '') : '<span style="opacity:.8">اختار تطبيق · أو كمّل اليوم</span>';
    } else if (['money', 'acc', 'stats'].includes(mmRuntime.ui.tab)) {   // القائمة الموحدة؛ acc/stats روابط أقسامها
      body = moneyHTML(night, mmRuntime.ui.tab === 'money' ? null : mmRuntime.ui.tab);
      left = night ? (lowN && !mmRuntime.cartCount() && !mmRuntime.g.orders.length ? '<span class="mm-warnline">⚠️ فيه أصناف قربت تخلص · اطلبها قبل اليوم الجاي</span>' : '') : '<span style="opacity:.85">أرقام المحل كلها</span>';
    } else if (mmRuntime.ui.tab === 'order') {
      body = orderHTML();
      left = mmRuntime.ui.sub === 'cat' ? '<span style="opacity:.85">المنتج الجديد بيتضاف مرة واحدة بس</span>' : mmRuntime.ui.sub === 'suppliers' ? '<span>🧾 ديون <b>' + debtSummary().total + ' ج</b>' + (debtSummary().overdue ? ' · متأخر ' + debtSummary().overdue + ' ج' : '') + '</span>' : cartBarHTML(night);
    } else if (mmRuntime.ui.tab === 'price') {
      body = priceHTML();
      left = '<span style="opacity:.85">الغالي بيطفّش الزباين</span>';
    } else if (mmRuntime.ui.tab === 'online') {
      body = v2OnlineHTML(); left = '<span style="opacity:.85">🛵 اجمع وسلّم للمندوب</span>';
    } else if (mmRuntime.ui.tab === 'town') {
      body = v2TownHTML(); left = '<span style="opacity:.85">⭐ سمعتك بتجيب زباين</span>';
    } else if (mmRuntime.ui.tab === 'style') {
      body = v2StyleHTML(); left = '<span style="opacity:.85">🎨 شكّل محلك</span>';
    } else if (mmRuntime.ui.tab === 'pos') {
      body = posHTML();
      left = '<span style="opacity:.85">🧾 الحساب عند الكاونتر</span>';
    } else if (mmRuntime.ui.tab === 'staff') {
      body = staffHTML();
      left = '<span>👷 مرتبات النهاردة <b>' + wagesNow() + ' ج</b> · بكرة <b>' + mmRuntime.wagesProjected() + ' ج</b></span>';
    } else {   // develop أو رابط قسم قديم up/fit/expand: نفس القائمة الموحدة
      body = developHTML(mmRuntime.ui.tab === 'develop' ? null : mmRuntime.ui.tab);
      left = '<span>🪙 ' + mmRuntime.g.coins + (mmRuntime.g.unplaced.length ? ' · مستنية الوضع ' + mmRuntime.g.unplaced.length : '') + ' · تقدر تشتري ' + affordableCount() + ' حاجة</span>';
    }
    if (night && mmRuntime.runMode === 'story') body = (mmRuntime.dayEndSave === true
      ? '<div class="mm-autosave ok" id="mm-autosave">💾 اتحفظ تقدم اليوم ' + mmRuntime.g.day + ' تلقائيًا في نفس المتصفح والموقع</div>'
      : '<div class="mm-autosave bad" id="mm-autosave">⚠️ الحفظ التلقائي ما نجحش في المتصفح ده · التقدم لسه قدامك بس ما اتكتبش <button class="mm-btn2" data-act="retry-save">جرّب الحفظ تاني</button></div>') + body;
    if (['home', 'staff', 'develop', 'up', 'fit', 'expand'].includes(mmRuntime.ui.tab)) body = pendingHTML() + body;
    if (mmRuntime.runMode === 'daily' && ['staff', 'develop', 'up', 'fit', 'expand'].includes(mmRuntime.ui.tab)) body = '<div class="mm-tip">📅 التحدي يوم واحد · دي للتصفح بس هنا عشان مفيش يوم جديد يوصل فيه الشراء</div>' + body;
    const app = mmRuntime.APPS.find((a) => a.id === mmRuntime.ui.tab) || (['up', 'fit', 'expand'].includes(mmRuntime.ui.tab) ? mmRuntime.APPS.find((a) => a.id === 'develop') : ['acc', 'stats'].includes(mmRuntime.ui.tab) ? mmRuntime.APPS.find((a) => a.id === 'money') : null);
    mmRuntime.sp.innerHTML = '<div class="mm-sp-head"><div class="mm-tabs">' +
      (mmRuntime.ui.tab !== 'home' ? '<button class="mm-tab" data-tab="home" style="flex:0 0 auto;padding:7px 12px">🏠 سطح المكتب</button>' : '') +
      '<span class="mm-apptitle">' + (app ? app.ico + ' ' + app.name : '🛠️ كمبيوتر التطويرات والإدارة') + '</span>' +
      '</div><div class="mm-bank">🪙 ' + mmRuntime.g.coins + '</div></div>' +
      '<div class="mm-sp-body">' + tutTip() + body + '</div>' +
      '<div class="mm-sp-foot"><div class="mm-foot-l">' + left + '</div>' +
      '<button class="mm-btn" data-act="' + (night ? 'next' : 'close') + '">' + (night ? '▶ اليوم ' + (mmRuntime.g.day + 1) : '⏻ اقفل الإدارة') + '</button></div>';
    mmRuntime.sp.classList.add('on');
    if (openFolds.length) mmRuntime.sp.querySelectorAll('details.mm-fold,details.mm-more').forEach((d) => { if (openFolds.includes(foldKey(d))) d.open = true; });
    lastShopKey = shopKey;
    const nb = mmRuntime.sp.querySelector('.mm-sp-body'); if (nb) nb.scrollTop = mmRuntime.ui.resetScroll ? 0 : sy; mmRuntime.ui.resetScroll = false;
    if (mmRuntime.ui.devScroll && nb) {   // الدخول من زر قسم/رابط قديم يوصّل للقسم نفسه
      const secEl = mmRuntime.sp.querySelector('[data-devsec="' + mmRuntime.ui.devScroll + '"],[data-moneysec="' + mmRuntime.ui.devScroll + '"]');
      if (secEl) nb.scrollTop = Math.max(0, secEl.offsetTop - nb.offsetTop - 4);
      mmRuntime.ui.devScroll = null;
    }
    applyOrderFilter();
  }

function openShop(mode, tab, station) {
    const { enterTill, releasePointerLock } = mmRuntime;
    if (mode === 'day' && (station === 'pos')) { enterTill(); return; }
    releasePointerLock();   // الإدارة محتاجة مؤشر
    mmRuntime.ui.station = 'mgmt';
    mmRuntime.ui.open = true; mmRuntime.ui.sub = 'order'; mmRuntime.ui.cf = 'all'; mmRuntime.ui.pick = -1; mmRuntime.ui.mode = mode;
    mmRuntime.ui.tab = tab ? tab : (mode === 'night' ? 'acc' : 'home'); mmRuntime.ui.flash = null;
    mmRuntime.ui.devScroll = tab && ['up', 'fit', 'expand', 'acc', 'stats'].includes(tab) ? tab : null;
    mmRuntime.ui.resetScroll = !mmRuntime.ui.devScroll;   // فتح الإدارة من بره يبدأ من فوق (الملخص باين)، والتنقل جوه القائمة يحافظ على التمرير
    if (mode === 'day' && mmRuntime.g.phase === 'playing') { mmRuntime.player.x = mmRuntime.MGMT_SPOT[0]; mmRuntime.player.z = mmRuntime.MGMT_SPOT[1]; mmRuntime.player.yaw = Math.PI; mmRuntime.playerAtTill = false; mmRuntime.look.pitch = 0; }
    mmRuntime.stick = null; mmRuntime.lookP = null;
    renderShop();
  }

function closeShop() { mmRuntime.ui.open = false; mmRuntime.sp.classList.remove('on'); }

  return {
    init() {
    const { snd, v2OnlineAction, v2StyleAction, toast, writeSave, ensureV2, shortagePlan, ensureSupply, fireStaff, signContract, cancelContract, payInvoice, queueStaff, buy, placeOrder, nextDay, applyOrderFilter, refreshCartBar, refreshContractSummary } = mmRuntime;
mmRuntime.ROOM_MAX = 4;
mmRuntime.growCost = () => 500 + 200 * (((mmRuntime.g && mmRuntime.g.room && mmRuntime.g.room.w) || 0));
mmRuntime.APPS = [
    { id: 'order', ico: '🚚', name: 'المورد', col: '#2a9d8f' },
    { id: 'price', ico: '🏷️', name: 'الأسعار', col: '#e9a23b' },
    { id: 'pos', ico: '🧾', name: 'الكاشير', col: '#4f6bed' },
    { id: 'online', ico: '🛵', name: 'طلبات أونلاين', col: '#12877a' },
    { id: 'town', ico: '🌦️', name: 'الحي والسمعة', col: '#3a7ca5' },
    { id: 'style', ico: '🎨', name: 'ديكور المحل', col: '#a23b72' },
    // بلاطة واحدة بدل acc/stats؛ المعرفان القديمتان لسه شغالين كروابط أقسام جوه القائمة.
    { id: 'money', ico: '🧮', name: 'الحساب والإحصائيات', col: '#8e5bd1' },
    { id: 'staff', ico: '👥', name: 'التوظيف', col: '#d1495b' },
    // بلاطة واحدة بدل fit/expand/up؛ المعرفات القديمة لسه شغالة كروابط أقسام جوه القائمة.
    { id: 'develop', ico: '🛠️', name: 'الترقيات والرفوف والتوسعة', col: '#3a7d44' },
  ];
mmRuntime.PAYN = { cash: ['كاش', '💵'], card: ['كارت', '💳'], wallet: ['محفظة', '📱'] };
mmRuntime.sp.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    // قفل نقرة مزدوجة للأفعال المالية: إعادة الرسم تحط زرار جديد في نفس
    // المكان فورًا، فنقرة تانية سريعة كانت تشتري/توظف/تدفع مرة كمان.
    const finAttr = ['data-up', 'data-hire', 'data-payinv', 'data-sign', 'data-list', 'data-fit'].find((a) => b.hasAttribute(a));
    const finKey = finAttr ? finAttr + ':' + b.getAttribute(finAttr) : (b.getAttribute('data-act') === 'place' ? 'act:place' : null);
    if (finKey) {
      const now = Date.now();
      if (mmRuntime._finLock && mmRuntime._finLock.key === finKey && now - mmRuntime._finLock.at < 600) return;
      mmRuntime._finLock = { key: finKey, at: now };
    }
    const d = b.getAttribute('data-d') | 0;
    if (b.hasAttribute('data-tab')) { mmRuntime.ui.tab = b.getAttribute('data-tab'); mmRuntime.ui.devScroll = ['up', 'fit', 'expand', 'acc', 'stats'].includes(mmRuntime.ui.tab) ? mmRuntime.ui.tab : null; snd('click', 0.4); renderShop(); return; }
    if (b.hasAttribute('data-v2online')) { v2OnlineAction(b.getAttribute('data-v2online')); return; }
    if (b.hasAttribute('data-v2style')) { v2StyleAction(b.getAttribute('data-v2style')); return; }
    if (b.hasAttribute('data-v2discount')) { const id = b.getAttribute('data-v2discount'); mmRuntime.g.prices[id] = Math.min(mmRuntime.priceOf(id), Math.max(1, Math.round(mmRuntime.refOf(id) * 0.8))); toast('عملت خصم سريع على ' + mmRuntime.ITEMS[mmRuntime.IDX[id]].name, 2000); if (mmRuntime.g.phase === 'dayEnd') writeSave(); renderShop(); return; }
    if (b.hasAttribute('data-v2name')) { const inp = mmRuntime.sp.querySelector('#mm-v2name'), nm = inp ? inp.value.trim().slice(0, 24) : ''; if (nm) { ensureV2(mmRuntime.g).custom.name = nm; toast('🏪 اليافطة بقت: ' + nm, 2400); if (mmRuntime.g.phase === 'dayEnd') writeSave(); } renderShop(); return; }
    if (b.hasAttribute('data-sub')) { mmRuntime.ui.sub = b.getAttribute('data-sub'); renderShop(); return; }
    if (b.hasAttribute('data-cf')) { mmRuntime.ui.cf = b.getAttribute('data-cf'); renderShop(); return; }
    if (b.hasAttribute('data-fit')) { fitAction(b.getAttribute('data-fit')); return; }
    if (b.hasAttribute('data-list')) { const id = b.getAttribute('data-list'), it = mmRuntime.ITEMS[mmRuntime.IDX[id]]; if (it && !mmRuntime.g.listed[id] && mmRuntime.g.coins >= it.list) { mmRuntime.g.coins -= it.list; mmRuntime.g.listed[id] = 1; snd('coin', 0.8); toast(it.name + ' اتضاف للكتالوج · اطلبه على طول وحط كرتونته بإيدك في أي قسم مناسب فاضي', 2600); if (mmRuntime.g.phase === 'dayEnd') writeSave(); renderShop(); } return; }
    if (b.hasAttribute('data-pos')) { const m = b.getAttribute('data-pos'); const acc = mmRuntime.g.pos.accept; const onN = mmRuntime.CONFIG.pay.filter((x) => acc[x]).length; if (acc[m] && onN <= 1) { toast('لازم طريقة دفع واحدة شغّالة على الأقل', 1800); return; } acc[m] = !acc[m]; snd('click', 0.5); if (mmRuntime.g.phase === 'dayEnd') writeSave(); renderShop(); return; }
    if (b.hasAttribute('data-short')) { const _p = shortagePlan(); mmRuntime.g.cart = Object.assign({}, _p.plan); toast('🧾 السلة اتجهزت بـ ' + _p.total + ' ج · راجعها ودوس «اطلب» لو تمام', 3200); renderShop(); return; }
    if (b.hasAttribute('data-ofilter')) { mmRuntime.ui.orderFilter = b.getAttribute('data-ofilter'); renderShop(); return; }
    if (b.hasAttribute('data-o')) { const id = b.getAttribute('data-o'); mmRuntime.g.cart[id] = mmRuntime.cleanQty(mmRuntime.cleanQty(mmRuntime.g.cart[id]) + d); renderShop(); return; }
    if (b.hasAttribute('data-oclear')) { mmRuntime.g.cart[b.getAttribute('data-oclear')] = 0; renderShop(); return; }
    if (b.hasAttribute('data-shelfstep')) { const k = b.getAttribute('data-shelfstep'); mmRuntime.ui.shelfQty[k] = mmRuntime.cleanQty(mmRuntime.cleanQty(mmRuntime.ui.shelfQty[k]) + d); renderShop(); return; }
    if (b.hasAttribute('data-p')) { const id = b.getAttribute('data-p'); mmRuntime.g.prices[id] = mmRuntime.clamp(mmRuntime.priceOf(id) + d, 1, Math.round(mmRuntime.refOf(id) * mmRuntime.E.priceMaxMul)); if (mmRuntime.g.tut && mmRuntime.g.tut.step === 4) mmRuntime.g.tut.priced = true; if (mmRuntime.g.phase === 'dayEnd') writeSave(); renderShop(); return; }
    if (b.hasAttribute('data-supplier')) { ensureSupply().selected = b.getAttribute('data-supplier'); writeSave(); renderShop(); return; }
    if (b.hasAttribute('data-fire')) { if (fireStaff(+b.getAttribute('data-fire'))) renderShop(); return; }
    if (b.hasAttribute('data-c')) { const id = b.getAttribute('data-c'); mmRuntime.ui.contractQty[id] = mmRuntime.cleanQty(mmRuntime.cleanQty(mmRuntime.ui.contractQty[id]) + d); renderShop(); return; }
    if (b.hasAttribute('data-sign')) { if (signContract(ensureSupply().selected, mmRuntime.ui.contractQty)) mmRuntime.ui.contractQty = {}; renderShop(); return; }
    if (b.hasAttribute('data-cancel-contract')) { cancelContract(+b.getAttribute('data-cancel-contract')); renderShop(); return; }
    if (b.hasAttribute('data-payinv')) { const id = b.getAttribute('data-payinv'), inp = mmRuntime.sp.querySelector('[data-payamt="' + id + '"]'); if (payInvoice(+id, inp ? inp.value : mmRuntime.ui.payAmt[id])) delete mmRuntime.ui.payAmt[id]; renderShop(); return; }
    if (b.hasAttribute('data-hire')) {
      const hp = b.getAttribute('data-hire').split(':');
      if (queueStaff(hp[0], +hp[1] || 0)) renderShop();
      return;
    }
    if (b.hasAttribute('data-up')) { const id = b.getAttribute('data-up'); if (buy(id)) { mmRuntime.ui.flash = id; renderShop(id); } return; }
    const act = b.getAttribute('data-act');
    if (act === 'place') { placeOrder(); renderShop(); }
    else if (act === 'clear-cart') { mmRuntime.g.cart = {}; renderShop(); }
    else if (act === 'retry-save') { writeSave(); renderShop(); }
    else if (act === 'next') {
      // حفظ ليلي فاشل: أول نقرة تحذير، والتانية خلال ٣ ثواني تأكيد واعي
      if (mmRuntime.runMode === 'story' && mmRuntime.dayEndSave !== true && !(mmRuntime._nextWarn && Date.now() - mmRuntime._nextWarn < 3000)) {
        mmRuntime._nextWarn = Date.now(); toast('⚠️ الحفظ ما نجحش · دوس «اليوم الجاي» تاني لو عايز تكمل من غير حفظ', 3200); return;
      }
      mmRuntime._nextWarn = 0; nextDay();
    }
    else if (act === 'close') { closeShop(); }
  });
mmRuntime.sp.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'mm-order-search') { mmRuntime.ui.orderQ = el.value; applyOrderFilter(); return; }
    if (el.hasAttribute && el.hasAttribute('data-oqty')) { mmRuntime.g.cart[el.getAttribute('data-oqty')] = mmRuntime.cleanQty(el.value); refreshCartBar(); return; }
    if (el.hasAttribute && el.hasAttribute('data-cqty')) { mmRuntime.ui.contractQty[el.getAttribute('data-cqty')] = mmRuntime.cleanQty(el.value); refreshContractSummary(); return; }
    if (el.hasAttribute && el.hasAttribute('data-payamt')) { mmRuntime.ui.payAmt[el.getAttribute('data-payamt')] = mmRuntime.cleanQty(el.value); return; }
    if (el.hasAttribute && el.hasAttribute('data-shelfqty')) {
      const k = el.getAttribute('data-shelfqty'), n = mmRuntime.cleanQty(el.value); mmRuntime.ui.shelfQty[k] = n;
      const t = mmRuntime.sp.querySelector('[data-shelftotal="' + k + '"]');
      if (t) t.textContent = 'الإجمالي ' + n * mmRuntime.BAY_TYPES[k].cost + ' ج' + (n * mmRuntime.BAY_TYPES[k].cost > mmRuntime.g.coins ? ' · فلوسك مش كفاية' : '');
    }
  });
mmRuntime.sp.addEventListener('change', (e) => {
    const el = e.target;
    if (el.hasAttribute && (el.hasAttribute('data-oqty') || el.hasAttribute('data-shelfqty') || el.hasAttribute('data-cqty') || el.hasAttribute('data-payamt'))) el.value = mmRuntime.cleanQty(el.value);
  });
    },
  };
}
