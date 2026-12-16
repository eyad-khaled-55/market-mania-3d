// الحسابات والعمال والموردون والطلب والكتالوج.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_management(mmRuntime) {
  mmRuntime.rateOf = rateOf;
  mmRuntime.accHTML = accHTML;
  mmRuntime.staffHTML = staffHTML;
  mmRuntime.shortagePlan = shortagePlan;
  mmRuntime.cartBarHTML = cartBarHTML;
  mmRuntime.supplierSelectorHTML = supplierSelectorHTML;
  mmRuntime.contractSummaryHTML = contractSummaryHTML;
  mmRuntime.refreshContractSummary = refreshContractSummary;
  mmRuntime.suppliersHTML = suppliersHTML;
  mmRuntime.refreshCartBar = refreshCartBar;
  mmRuntime.applyOrderFilter = applyOrderFilter;
  mmRuntime.orderHTML = orderHTML;
  mmRuntime.whereIs = whereIs;
  mmRuntime.catalogHTML = catalogHTML;
  mmRuntime.shelfQueueHTML = shelfQueueHTML;
  mmRuntime.fitHTML = fitHTML;

function rateOf(id) {
    const r = mmRuntime.priceOf(id) / mmRuntime.refOf(id);
    if (r <= 0.8) return ['رخيص جدًا 😍', 'mm-mid2'];
    if (r <= 0.99) return ['رخيص 🙂', 'mm-pos'];
    if (r <= 1.15) return ['سعر مظبوط 👌', 'mm-pos'];
    if (r <= 1.4) return ['غالي شوية 🤨', 'mm-mid2'];
    if (r <= 1.7) return ['غالي · ناس هتمشي 😒', 'mm-neg'];
    return ['غالي جدًا 😡', 'mm-neg'];
  }

function accHTML(night) {
    const f = night ? (mmRuntime.g.fixed || mmRuntime.fixedCosts()) : mmRuntime.fixedCosts();
    const gross = mmRuntime.g.dayCoins - mmRuntime.g.cogs;
    const net = night ? (mmRuntime.g.net != null && mmRuntime.g.fixed ? mmRuntime.g.net : gross - f.total - mmRuntime.g.loss - mmRuntime.g.extra) : gross - mmRuntime.g.loss - mmRuntime.g.extra;
    const cls = (v) => (v >= 0 ? 'mm-pos' : 'mm-neg');
    const rows = '<div class="mm-pr"><span>💰 مبيعات ' + (night ? 'اليوم' : 'لحد دلوقتي') + '</span><b class="mm-pos">+' + mmRuntime.g.dayCoins + '</b></div>' +
      '<div class="mm-pr"><span>📦 تكلفة البضاعة اللي اتباعت</span><b class="mm-neg">-' + mmRuntime.g.cogs + '</b></div>' +
      '<div class="mm-pr sub"><span>ربح المبيعات</span><b class="' + cls(gross) + '">' + (gross >= 0 ? '+' : '') + gross + '</b></div>' +
      (night
        ? '<div class="mm-pr"><span>🏠 إيجار</span><b class="mm-neg">-' + f.rent + '</b></div>' +
          '<div class="mm-pr"><span>💡 كهربا</span><b class="mm-neg">-' + f.power + '</b></div>' +
          '<div class="mm-pr"><span>👷 مرتبات' + (f.wages ? '' : ' (مفيش موظفين)') + '</span><b class="mm-neg">-' + f.wages + '</b></div>' +
          ((mmRuntime.g.walkoutFines || 0) ? '<div class="mm-pr"><span>😡 غرامات كل ٥ زباين زعلانين</span><b class="mm-neg">-' + mmRuntime.g.walkoutFines + '</b></div>' : '') +
          ((mmRuntime.g.loss + mmRuntime.g.extra - (mmRuntime.g.walkoutFines || 0)) ? '<div class="mm-pr"><span>⚡ خسائر وفرق أسعار الموردين/الخصومات وفني</span><b class="' + cls(-(mmRuntime.g.loss + mmRuntime.g.extra - (mmRuntime.g.walkoutFines || 0))) + '">' + (-(mmRuntime.g.loss + mmRuntime.g.extra - (mmRuntime.g.walkoutFines || 0)) >= 0 ? '+' : '') + (-(mmRuntime.g.loss + mmRuntime.g.extra - (mmRuntime.g.walkoutFines || 0))) + '</b></div>' : '')
        : '<div class="mm-pr sub"><span>الإيجار والكهربا والمرتبات (-' + f.total + ') بتتخصم آخر اليوم</span></div>') +
      '<div class="mm-pr net"><span>' + (night ? '✅ صافي الربح' : 'ربح لحد دلوقتي') + '</span><b class="' + cls(net) + '">' + (net >= 0 ? '+' : '') + net + ' ج</b></div>';
    const tips = [];
    mmRuntime.g.evLog.forEach((t) => tips.push(t));
    if (mmRuntime.g.thefts) tips.push('🕵️ حرامي سرق ' + mmRuntime.g.thefts + ' مرة · وظّف أمن الباب أو امسكه بنفسك');
    if (mmRuntime.g.caught) tips.push('💪 مسكت ' + mmRuntime.g.caught + ' حرامي النهاردة');
    if (mmRuntime.g.tips) tips.push('💝 بقشيش النهاردة: ' + mmRuntime.g.tips + ' ج');
    if (night && mmRuntime.g.rescued) tips.push('🤝 البضاعة والفلوس خلصوا · أهلك ساعدوك بـ ' + mmRuntime.g.rescued + ' ج');
    if (mmRuntime.g.refused >= 2) tips.push('💸 ' + mmRuntime.g.refused + ' زبون مشوا عشان السعر غالي · جرب تنزّل شوية');
    if (mmRuntime.g.stockouts >= 2) tips.push('📭 ' + mmRuntime.g.stockouts + ' زبون مالقوش حاجتهم · اطلب كراتين أكتر');
    if (night && net < 0) tips.push('📉 خسران النهاردة · غلّي شوية أو قلل مصاريفك');
    const lw = mmRuntime.lowItems();
    if (lw.length) tips.push('⚠️ قربت تخلص: ' + lw.map((it) => it.name).join('، '));
    if (mmRuntime.stockValue() > 220) tips.push('🧊 معاك بضاعة كتير بـ ' + mmRuntime.stockValue() + ' ج · فلوسك واقفة فيها');
    const stats = mmRuntime.goalChip(night) + (night ? '<div class="mm-chip">🎯 هدف بكرة: ' + mmRuntime.goalText(mmRuntime.makeGoal(mmRuntime.g.day + 1)) + ' · مكافأة ' + mmRuntime.makeGoal(mmRuntime.g.day + 1).reward + ' ج</div>' : '') + '<div class="mm-chip">🧍 خدمت <b>' + mmRuntime.g.served + '</b> · 😡 مشيوا زعلانين <b>' + mmRuntime.g.walkouts + '</b> · للمجموعة الجاية <b>' + (mmRuntime.g.walkouts % mmRuntime.CONFIG.walkoutGroup) + '/' + mmRuntime.CONFIG.walkoutGroup + '</b> · غرامات <b>' + (mmRuntime.g.walkoutFines || 0) + ' ج</b> · مفيش قفل أو إعادة</div>' +
      '<div class="mm-chip">🪙 الخزنة <b>' + mmRuntime.g.coins + '</b> ج · 📦 بضاعة معاك بـ <b>' + mmRuntime.stockValue() + '</b> ج</div>' +
      (mmRuntime.debtSummary().total ? '<div class="mm-chip">🧾 ديون موردين <b>' + mmRuntime.debtSummary().total + ' ج</b>' + (mmRuntime.debtSummary().overdue ? ' · متأخر ' + mmRuntime.debtSummary().overdue + ' ج والعقود واقفة' : '') + '</div>' : '') +
      (mmRuntime.g.orders.length ? '<div class="mm-chip">🚚 طلبية في الطريق' + (night ? ' · هتوصل أول اليوم' : '') + '</div>' : '') +
      tips.slice(0, 4).map((t) => '<div class="mm-tip">' + t + '</div>').join('');
    return '<div class="mm-acc"><div class="mm-pnl">' + rows + '</div><div class="mm-st">' + stats + '</div></div>';
  }

function staffHTML() {
    const proj = mmRuntime.projectedRoster(), stars = (n) => '⭐'.repeat(n >= 1.6 ? 3 : n >= 1.25 ? 2 : 1);
    const capH = '<div class="mm-tip">👥 سعة الموظفين <b>' + mmRuntime.staffCount() + '/' + mmRuntime.staffCap() + '</b>' + (proj.length !== mmRuntime.staffCount() ? ' · بكرة <b>' + proj.length + '/' + mmRuntime.staffCap() + '</b>' : '') + ' · مرحلة ٠-١: ٢ · ٢-٤: ٤ · ٥-٧: ٦ · ٨-١٠: ٨ · وزّعها بحرية، والموجودين فوق السعة ما بيتمشّوش</div>';
    return capH + Object.keys(mmRuntime.CONFIG.staff).map((k) => {
      const S = mmRuntime.CONFIG.staff[k], cur = mmRuntime.workers(k), adds = mmRuntime.pendingList().filter((e) => e.kind === 'staffAdd' && e.role === k);
      const fires = new Set(mmRuntime.pendingList().filter((e) => e.kind === 'staffFire').map((e) => e.uid));
      const stationFull = k === 'cashier' && proj.filter((w) => w.role === k).length >= mmRuntime.cashierStations();
      const people = '<div class="mm-worker">' + (cur.length || adds.length ? cur.map((w) => '<span>' + mmRuntime.workerCand(w).e + ' ' + mmRuntime.workerLabel(w) + ' · ' + mmRuntime.workerCand(w).wage + ' ج' + (fires.has(w.uid) ? ' · هيمشي بكرة' : mmRuntime.runMode === 'daily' ? '' : ' <button data-fire="' + w.uid + '">سرّحه' + (mmRuntime.runMode === 'story' ? ' من بكرة' : '') + '</button>') + '</span>').join('') +
        adds.map((e) => '<span>⏳ ' + mmRuntime.CONFIG.cands[k][e.level-1].n + ' #' + e.uid + ' هييجي بكرة</span>').join('') : '<span>مفيش حد في النوع ده</span>') + '</div>';
      const cards = mmRuntime.CONFIG.cands[k].map((c, i) => {
        const act = mmRuntime.runMode === 'daily' ? '<span class="mm-done">تصفح بس</span>'
          : stationFull ? '<span class="mm-done">المحطات كاملة</span>'
          : proj.length >= mmRuntime.staffCap() ? '<span class="mm-done">المحل ضيق · وسّعه</span>'
          : '<button class="mm-hire" data-hire="' + k + ':' + (i + 1) + '">＋ وظّف واحد كمان' + (mmRuntime.runMode === 'story' ? ' · ييجي بكرة' : '') + '</button>';
        return '<div class="mm-card"><div class="mm-ce">' + c.e + '</div><b>' + c.n + '</b><small>' + c.d + '</small><small style="min-height:0">' + stars(c.sk) + ' · <b>' + c.wage + ' ج</b>/يوم</small>' + act + '</div>';
      }).join('');
      const note = k === 'cashier' ? ' · حد حقيقي ' + mmRuntime.cashierStations() + ' محطة: الرئيسي' + (mmRuntime.lvl(mmRuntime.g,'till2') ? ' + التاني' : ' بس لحد ما تشتري التاني') + '، وانت ليك الأولوية على الرئيسي' : '';
      return '<div class="mm-sec">' + S.emoji + ' ' + S.name + ' (' + cur.length + ') <small>· ' + S.info + note + '</small></div>' + people + '<div class="mm-ups">' + cards + '</div>';
    }).join('') + '<div class="mm-tip">كل عامل فرد مستقل بسرعته ومرتبه · عمال الرفوف والمنظمون بيقسموا الأصناف، والأمن الإضافي تأثيره متناقص · الجديد في القصة ييجي بكرة ومرتبه ما يتخصمش النهاردة</div>';
  }

function shortagePlan() {
    const rows = mmRuntime.unlocked().map((it) => ({ it: it, all: mmRuntime.unitsAll(it.id), shelf: mmRuntime.g.shelves[it.id].stock }))
      .filter((r) => r.all <= mmRuntime.carton * 2 || r.shelf === 0).sort((a, b) => a.all - b.all);
    let budget = mmRuntime.g.coins; const plan = {};
    for (const r of rows) {
      let n = r.all === 0 ? 2 : 1;   // اقتراح صغير قابل للتعديل، مش سقف شراء
      while (n > 0 && n * mmRuntime.supplierCartonPrice(mmRuntime.ensureSupply().selected, r.it) > budget) n--;
      if (n > 0) { plan[r.it.id] = n; budget -= n * mmRuntime.supplierCartonPrice(mmRuntime.ensureSupply().selected, r.it); }
    }
    return { rows: rows, plan: plan, total: mmRuntime.quoteSupply(mmRuntime.ensureSupply().selected, plan).total };
  }

function cartBarHTML(night) {
    const q = mmRuntime.cartQuote(), x = mmRuntime.supplierById(q.supplier);
    return '<div class="mm-cartbar" id="mm-cartbar"><span>' + x.ico + ' ' + x.short + ' · 🧺 <b>' + q.kinds + '</b> صنف · <b>' + q.cartons + '</b> كرتونة · قبل الخصم ' + q.subtotal + ' ج' +
      (q.qtyPct ? ' · كمية -' + q.qtyPct + '% (' + q.qtyOff + ' ج)' : '') + (q.negPct ? ' · تفاوض -' + q.negPct + '% (' + q.negOff + ' ج)' : '') +
      ' · الإجمالي <b>' + q.total + ' ج</b> · معاك ' + mmRuntime.g.coins + ' ج</span>' +
      (q.total > mmRuntime.g.coins ? '<span class="mm-warnline">فلوسك مش كفاية · السلة محفوظة</span>' : '') +
      '<button class="mm-btn2" data-act="clear-cart"' + (q.cartons ? '' : ' disabled') + '>مسح السلة</button>' +
      '<button class="mm-btn2" data-act="place"' + (!q.cartons ? ' disabled' : '') + ' style="' + (!q.cartons ? 'opacity:.5' : 'background:#2a9d8f;border-color:#7ee0c0;font-weight:900') + '">اطلب وادفع 🚚 · ' + (night ? 'أول اليوم' : 'بعد ' + mmRuntime.etaNow() + ' ث') + '</button></div>';
  }

function supplierSelectorHTML() {
    const sel = mmRuntime.ensureSupply().selected;
    return '<div class="mm-sup">' + mmRuntime.SUPPLIERS.map((x) => '<button data-supplier="' + x.id + '" class="' + (sel === x.id ? 'on' : '') + '">' + x.ico + ' <b>' + x.name + '</b>' + (mmRuntime.supplierBlocked(x.id) ? ' · ⛔ عقود واقفة' : '') +
      '<small>' + x.note + ' · توصيل ' + x.eta + ' ث · سداد العقود بعد ' + x.terms + ' أيام · خصم كمية ' + x.tiers.map((t)=>t[0]+'+='+t[1]+'%').join(' · ') + ' · تفاوض ' + mmRuntime.supplyRel(x.id).disc + '%</small></button>').join('') + '</div>';
  }

function contractSummaryHTML() {
    const q = mmRuntime.quoteSupply(mmRuntime.ensureSupply().selected, mmRuntime.ui.contractQty, { hike:false }), x = mmRuntime.supplierById(q.supplier);
    return '<div class="mm-debt" id="mm-contract-summary"><b>📝 عقد ' + x.name + ':</b><span>' + q.kinds + ' صنف · ' + q.cartons + ' كرتونة كل يوم</span><span>قبل الخصم ' + q.subtotal + ' ج · كمية -' + q.qtyPct + '% · تفاوض -' + q.negPct + '%</span><b>الإجمالي اليومي المقفول ' + q.total + ' ج</b><span>أول توصيلة بكرة · كل فاتورة تستحق بعد ' + q.terms + ' أيام</span>' +
      '<button class="mm-buy" data-sign="1"' + (!q.cartons ? ' disabled' : '') + '>امضي العقد</button></div>';
  }

function refreshContractSummary() {
    const el = mmRuntime.sp.querySelector('#mm-contract-summary'); if (!el) return;
    const tmp = document.createElement('div'); tmp.innerHTML = contractSummaryHTML(); el.replaceWith(tmp.firstChild);
  }

function suppliersHTML() {
    if (mmRuntime.runMode !== 'story') return supplierSelectorHTML() + '<div class="mm-tip">مقارنة الموردين والطلب الفوري شغالين هنا · العقود والديون والتفاوض في القصة بس عشان محتاجين أيام وحفظ</div>';
    const d = mmRuntime.debtSummary(), sel = mmRuntime.ensureSupply().selected;
    let h = '<div class="mm-debt' + (d.overdue ? ' bad' : '') + '"><b>🧾 ديون الموردين: ' + d.total + ' ج</b><span>مستحق قريب ' + d.soon + ' ج</span><span>متأخر ' + d.overdue + ' ج</span>' +
      (d.overdue ? '<b>⛔ عقود المورد المتأخر واقفة، والأيام الموقوفة مش هتتراكم · بعد سداد المتأخر ترجع من بكرة</b>' : '<span>مفيش حد ائتماني أو حد كمية</span>') + '</div>' + supplierSelectorHTML();
    h += '<div class="mm-sec">🤝 التفاوض والعلاقة</div><div class="mm-grid">' + mmRuntime.SUPPLIERS.map((x) => {
      const r = mmRuntime.supplyRel(x.id), req = mmRuntime.ui.negReq[x.id] != null ? mmRuntime.ui.negReq[x.id] : Math.min(x.maxDisc, r.disc + 3);
      return '<div class="mm-or" style="flex-wrap:wrap"><div class="mm-ce">' + x.ico + '</div><div class="mm-oi"><b>' + x.name + (mmRuntime.supplierBlocked(x.id) ? ' · ⛔ واقف' : '') + '</b>' +
        '<small>خصم متفاوض عليه ' + r.disc + '% من سقف ' + x.maxDisc + '% · تعامل ' + Math.round(r.spent||0) + ' ج · سداد في الميعاد ' + (r.paidOnTime||0) + ' · تأخير ' + (r.late||0) + '</small>' +
        '<small>محاولة واحدة في اليوم · الحجم والعقود والسداد بيقوّوا موقفك</small></div><div class="mm-inline">' +
        (r.offer ? '<button class="mm-buy" data-offer="' + x.id + '">اقبل عرضه ' + r.offer + '%</button>' : '') +
        '<input data-negreq="' + x.id + '" inputmode="numeric" value="' + req + '" aria-label="نسبة الخصم المطلوبة"><span>%</span>' +
        '<button class="mm-buy" data-neg="' + x.id + '"' + (r.lastNegDay === mmRuntime.g.day ? ' disabled' : '') + '>' + (r.lastNegDay === mmRuntime.g.day ? 'فاوضته النهاردة' : 'فاوض') + '</button></div></div>';
    }).join('') + '</div>';
    const list = mmRuntime.unlocked();
    h += '<div class="mm-sec">📝 عقد يومي جديد مع ' + mmRuntime.supplierById(sel).name + ' <small>· الأسعار والخصومات تتقفل وقت الإمضاء وغلاء يومي بعد كده ما يغيّرهاش</small></div>';
    h += list.length ? '<div class="mm-grid">' + list.map((it) => '<div class="mm-or"><div class="mm-ce">' + mmRuntime.icoImg(it.id) + '</div><div class="mm-oi"><b>' + it.name + '</b><small>كرتونة مقفولة ' + mmRuntime.supplierCartonPrice(sel,it,false) + ' ج · الموجود ' + mmRuntime.unitsAll(it.id) + '</small></div>' +
      '<div class="mm-qty"><button data-c="' + it.id + '" data-d="-1">−</button><input data-cqty="' + it.id + '" inputmode="numeric" value="' + mmRuntime.cleanQty(mmRuntime.ui.contractQty[it.id]) + '"><button data-c="' + it.id + '" data-d="1">+</button><button class="alt" data-c="' + it.id + '" data-d="5">+5</button><button class="alt" data-c="' + it.id + '" data-d="10">+10</button></div></div>').join('') + '</div>' + contractSummaryHTML()
      : '<div class="mm-tip">اعرض منتجات الأول عشان تعمل عقد</div>';
    const cs = mmRuntime.ensureSupply().contracts;
    h += '<div class="mm-sec">📦 العقود (' + cs.filter((c)=>c.active).length + ' شغال)</div>' + (cs.length ? cs.slice().reverse().map((c) => {
      const x = mmRuntime.supplierById(c.supplier);
      return '<div class="mm-or" style="flex-wrap:wrap"><div class="mm-ce">' + x.ico + '</div><div class="mm-oi"><b>عقد #' + c.id + ' · ' + x.name + ' · ' + c.total + ' ج/يوم</b>' +
        '<small>' + Object.entries(c.items).map(([id,n]) => mmRuntime.ITEMS[mmRuntime.IDX[id]].name + ' ×' + n + ' كرتونة').join(' · ') + '</small>' +
        '<small>' + (!c.active ? 'اتلغى' : c.cancelFrom ? 'هيقف من يوم ' + c.cancelFrom : mmRuntime.supplierBlocked(c.supplier) ? '⛔ موقوف لتأخير فاتورة' : mmRuntime.g.day < c.startDay ? 'يبدأ بكرة' : 'شغال') + ' · سداد بعد ' + c.terms + ' أيام · كمية -' + c.qtyPct + '% · تفاوض -' + c.negPct + '%</small></div>' +
        (c.active && !c.cancelFrom ? '<button class="mm-btn2" data-cancel-contract="' + c.id + '">إلغاء من بكرة</button>' : '') + '</div>';
    }).join('') : '<div class="mm-tip">لسه مفيش عقود</div>');
    const vs = mmRuntime.ensureSupply().invoices.slice().reverse();
    h += '<div class="mm-sec">🧾 الفواتير والديون</div>' + (vs.length ? vs.map((v) => {
      const x = mmRuntime.supplierById(v.supplier), bal = mmRuntime.invoiceBalance(v), late = bal && mmRuntime.g.day > v.dueDay;
      return '<div class="mm-or' + (late ? ' low' : '') + '" style="flex-wrap:wrap"><div class="mm-ce">' + x.ico + '</div><div class="mm-oi"><b>فاتورة #' + v.id + ' · ' + x.short + ' · ' + v.total + ' ج</b>' +
        '<small>توصيلة يوم ' + v.day + ' · الاستحقاق يوم ' + v.dueDay + ' · اتدفع ' + (v.paid||0) + ' · فاضل ' + bal + ' ج' + (late ? ' · ⛔ متأخرة' : bal ? '' : ' · ✅ خالصة') + '</small>' +
        '<small>' + Object.entries(v.items || {}).map(([id,n]) => mmRuntime.ITEMS[mmRuntime.IDX[id]].name + ' ×' + n).join(' · ') + '</small></div>' +
        (bal ? '<div class="mm-inline"><input data-payamt="' + v.id + '" inputmode="numeric" value="' + (mmRuntime.ui.payAmt[v.id] != null ? mmRuntime.ui.payAmt[v.id] : bal) + '"><button class="mm-buy" data-payinv="' + v.id + '">ادفع</button></div>' : '') + '</div>';
    }).join('') : '<div class="mm-tip">مفيش فواتير لسه · توصيلة العقد هي اللي تعمل فاتورة آجلة</div>');
    return h;
  }

function refreshCartBar() {
    const el = mmRuntime.sp.querySelector('#mm-cartbar'); if (!el) return;
    const tmp = document.createElement('div'); tmp.innerHTML = cartBarHTML(mmRuntime.ui.mode === 'night'); el.replaceWith(tmp.firstChild);
  }

function applyOrderFilter() {
    const q = (mmRuntime.ui.orderQ || '').trim().toLowerCase(), f = mmRuntime.ui.orderFilter || 'all';
    let shown = 0;
    mmRuntime.sp.querySelectorAll('[data-order-row]').forEach((el) => {
      const ok = (!q || el.dataset.search.includes(q)) && (f === 'all' || (f === 'low' ? el.dataset.low === '1' : el.dataset.cat === f));
      el.style.display = ok ? '' : 'none'; if (ok) shown++;
    });
    const empty = mmRuntime.sp.querySelector('#mm-order-empty'); if (empty) empty.style.display = shown ? 'none' : '';
  }

function orderHTML() {
    const subs = '<div class="mm-subs"><button class="mm-sub' + (mmRuntime.ui.sub === 'order' ? ' on' : '') + '" data-sub="order">📦 طلب بضاعة</button><button class="mm-sub' + (mmRuntime.ui.sub === 'suppliers' ? ' on' : '') + '" data-sub="suppliers">🤝 الموردين والعقود' + (mmRuntime.debtSummary().overdue ? ' ⛔' : '') + '</button><button class="mm-sub' + (mmRuntime.ui.sub === 'cat' ? ' on' : '') + '" data-sub="cat">📖 الكتالوج</button></div>';
    if (mmRuntime.ui.sub === 'cat') return subs + catalogHTML();
    if (mmRuntime.ui.sub === 'suppliers') return subs + suppliersHTML();
    const list = mmRuntime.unlocked();
    if (!list.length) return subs + '<div class="mm-tip">مفيش منتجات معروضة · اعرض منتجات من 🏪 تجهيز المحل</div>';
    const rows = list.map((it) => {
      const n = mmRuntime.cleanQty(mmRuntime.g.cart[it.id]), sh = mmRuntime.g.shelves[it.id].stock, st = mmRuntime.g.store[it.id] || 0, dr = mmRuntime.g.door[it.id] || 0, inc = mmRuntime.incoming(it.id);
      const low = mmRuntime.unitsAll(it.id) < mmRuntime.carton;
      return '<div class="mm-or' + (low ? ' low' : '') + '" data-order-row data-cat="' + it.cat + '" data-low="' + (low ? 1 : 0) + '" data-search="' + mmRuntime.v2Esc((it.name + ' ' + it.id).toLowerCase()) + '"><div class="mm-ce">' + mmRuntime.icoImg(it.id) + '</div>' +
        '<div class="mm-oi"><b>' + it.name + '</b><small>' + mmRuntime.supplierById(mmRuntime.ensureSupply().selected).short + ': كرتونة ' + mmRuntime.carton + ' = ' + mmRuntime.supplierCartonPrice(mmRuntime.ensureSupply().selected,it) + ' ج' + (mmRuntime.g.costMul > 1 ? ' 📈 غلاء النهاردة' : '') + ' · ' + mmRuntime.SUPPLIERS.map((x)=>x.short+' '+mmRuntime.supplierCartonPrice(x.id,it)).join(' · ') + ' · الأرخص ' + mmRuntime.SUPPLIERS.slice().sort((a,b)=>mmRuntime.supplierCartonPrice(a.id,it)-mmRuntime.supplierCartonPrice(b.id,it))[0].short + '</small>' +
        '<small>الموجود ' + mmRuntime.unitsAll(it.id) + ' · رف ' + sh + '/' + mmRuntime.capOf(mmRuntime.g) + ' · مخزن ' + st + (dr ? ' · باب ' + dr : '') + (inc ? ' · جاي ' + inc : '') + '</small></div>' +
        '<div class="mm-qty"><button data-o="' + it.id + '" data-d="-1" aria-label="نقص كرتونة">−</button>' +
        '<input data-oqty="' + it.id + '" inputmode="numeric" autocomplete="off" aria-label="كراتين ' + it.name + '" value="' + n + '">' +
        '<button data-o="' + it.id + '" data-d="1">+</button><button class="alt" data-o="' + it.id + '" data-d="5">+5</button><button class="alt" data-o="' + it.id + '" data-d="10">+10</button>' +
        '<button class="alt" data-oclear="' + it.id + '" title="تصفير">×</button></div></div>';
    }).join('');
    const filters = [['all','الكل'],['low','النواقص'],['dry','ناشف'],['drink','مشروبات'],['meat','لحوم وجبن']];
    const tools = '<div class="mm-ordertools"><input class="mm-search" id="mm-order-search" type="search" placeholder="🔎 ابحث باسم الصنف" value="' + mmRuntime.v2Esc(mmRuntime.ui.orderQ || '') + '">' +
      '<div class="mm-ofilters">' + filters.map((f) => '<button data-ofilter="' + f[0] + '" class="' + (mmRuntime.ui.orderFilter === f[0] ? 'on' : '') + '">' + f[1] + '</button>').join('') + '</div></div>' +
      '<div class="mm-tip">الطلب الفوري مدفوع دلوقتي، والعقود آجلة · أي كمية تقدر تدفعها، بلا حد كراتين أو سعة مخزن أو ائتمان</div>';
    const pend = mmRuntime.g.orders.length ? '<div class="mm-chip">🚚 طلبية جاية' + (mmRuntime.g.phase === 'playing' ? ' بعد ' + Math.ceil(Math.min.apply(null, mmRuntime.g.orders.map((o) => o.eta))) + ' ث' : ' أول اليوم') + '</div>' : '';
    const _sp = shortagePlan();
    const _sh = '<div class="mm-pnl" style="flex:none"><div class="mm-pr"><span>🧾 مساعد النواقص</span><b>' + (_sp.rows.length ? _sp.rows.map((r) => r.it.name + ' (' + (r.all === 0 ? 'نافد' : r.all) + ')').join('، ') : 'مفيش نواقص ✓') + '</b></div>' +
      (_sp.total ? '<div class="mm-pr sub"><span>طلب مقترح بـ ' + _sp.total + ' ج جوه فلوسك · تقدر تزود أي كمية بعده، ومفيش شراء لحد ما تدوس «اطلب»</span><button class="mm-buy" data-short="1">جهّز طلب النواقص</button></div>' : '<div class="mm-pr sub"><span>' + (_sp.rows.length ? 'الفلوس مش سامحة بطلب مقترح دلوقتي' : 'كل الأصناف فوق حد الأمان') + '</span></div>') + '</div>';
    return subs + supplierSelectorHTML() + tools + _sh + pend + '<div class="mm-grid">' + rows + '</div><div class="mm-tip" id="mm-order-empty" style="display:none">مفيش صنف مطابق للبحث أو الفلتر</div>';
  }

function whereIs(id) { const s2 = mmRuntime.slotOf(mmRuntime.g, id); return s2 < 0 ? 'مش معروض (حطه من 🏪 تجهيز المحل)' : 'معروض على ' + mmRuntime.BAY_TYPES[mmRuntime.g.bays[s2 >> 1]].name; }

function catalogHTML() {
    const cf = mmRuntime.ui.cf || 'all';
    const chips = '<div class="mm-subs">' + [['all', 'الكل'], ['dry', 'ناشف'], ['drink', 'مشروبات'], ['meat', 'لحوم']].map((c) => '<button class="mm-sub' + (cf === c[0] ? ' on' : '') + '" data-cf="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>';
    const rows = mmRuntime.ITEMS.filter((it) => cf === 'all' || it.cat === cf).map((it) => {
      const has = !!mmRuntime.g.listed[it.id];
      return '<div class="mm-or"><div class="mm-ce">' + mmRuntime.icoImg(it.id) + '</div><div class="mm-oi"><b>' + it.name + ' <span style="opacity:.6;font-weight:600">· ' + mmRuntime.CATN[it.cat] + '</span></b><small>تكلفة ' + it.cost + ' · سعر عادي ' + it.price + '</small><small>' + (has ? '✓ في كتالوجك · ' + whereIs(it.id) : 'رسوم إضافة للكتالوج مرة واحدة') + '</small></div>' +
        (has ? '<div class="mm-step"><span style="font-size:20px">✓</span></div>' : '<div class="mm-step"><button class="mm-buy" data-list="' + it.id + '"' + (mmRuntime.g.coins >= it.list ? '' : ' disabled') + '>🪙 ' + it.list + '</button></div>') + '</div>';
    }).join('');
    const cnt = mmRuntime.ITEMS.filter((it) => mmRuntime.g.listed[it.id]).length;
    return chips + '<div class="mm-tip">' + cnt + ' من ' + mmRuntime.ITEMS.length + ' منتج في كتالوجك · المنتج لازم يتضاف هنا الأول، وبعدين تحطه على رف أو تلاجة مناسبة من تجهيز المحل</div><div class="mm-grid">' + rows + '</div>';
  }

function shelfQueueHTML() {
    mmRuntime.syncBays(mmRuntime.g);
    if (!mmRuntime.g.unplaced.length) return '';
    const counts = {};
    mmRuntime.g.unplaced.forEach((b) => { counts[mmRuntime.g.bays[b]] = (counts[mmRuntime.g.bays[b]] || 0) + 1; });
    const refund = mmRuntime.g.unplaced.reduce((a, b) => a + mmRuntime.BAY_TYPES[mmRuntime.g.bays[b]].cost, 0);
    return '<div class="mm-queue"><b>🪵 رفوف مدفوعة مستنية الوضع: ' + mmRuntime.g.unplaced.length + '</b><span>' +
      Object.keys(counts).map((k) => mmRuntime.BAY_TYPES[k].name + ' ×' + counts[k]).join(' · ') + '</span>' +
      (mmRuntime.g.phase === 'playing' ? '<button class="mm-buy" data-fit="resume:0">' + (mmRuntime.holdBay >= 0 ? 'الرف في إيدك' : '▶ كمّل الوضع') + '</button>' : '<span>هتكون في إيدك أول اليوم الجاي</span>') +
      '<button class="mm-btn2" data-fit="refund:0">استرجع غير الموضوع كله · +' + refund + ' ج</button></div>';
  }

function fitHTML() {
    mmRuntime.syncBays(mmRuntime.g);
    const cards = [];
    for (let b = 0; b < mmRuntime.NB; b++) {
      if (!mmRuntime.bayPlaced(mmRuntime.g, b)) continue;
      const bt = mmRuntime.g.bays[b], T = mmRuntime.BAY_TYPES[bt];
      let inner = '';
      for (let sd = 0; sd < 2; sd++) {
        const s2 = b * 2 + sd, it = mmRuntime.slotItem(mmRuntime.g, s2);
        if (it) inner += '<div class="mm-fs">' + mmRuntime.icoImg(it.id) + '<span>' + it.name + '</span><button data-fit="rm:' + s2 + '">✕</button></div>';
        else if (mmRuntime.ui.pick === s2) {
          const cand = mmRuntime.ITEMS.filter((x) => mmRuntime.g.listed[x.id] && x.cat === T.cat && mmRuntime.slotOf(mmRuntime.g, x.id) < 0);
          inner += '<div class="mm-fs pk">' + (cand.length ? cand.map((x) => '<button data-fit="put:' + s2 + ':' + x.id + '">' + x.emoji + ' ' + x.name + '</button>').join('') : '<small>مفيش منتج مناسب · أضف من كتالوج المورد</small>') + '<button data-fit="cancel:0">إلغاء</button></div>';
        } else inner += '<div class="mm-fs"><button data-fit="pick:' + s2 + '">＋ حط منتج</button></div>';
      }
      inner += '<div class="mm-mv"><span>✋ حرّكه بإيدك من المحل</span></div>';
      cards.push('<div class="mm-card can"><div class="mm-ce">' + T.ico + '</div><b>' + T.name + '</b><small style="min-height:0">' + T.info + '</small>' + inner + '</div>');
    }
    const buyCards = Object.keys(mmRuntime.BAY_TYPES).map((k) => {
      const n = mmRuntime.cleanQty(mmRuntime.ui.shelfQty[k]), tot = n * mmRuntime.BAY_TYPES[k].cost;
      return '<div class="mm-card"><div class="mm-ce">' + (k === 'shelf' ? '🪵' : '❄️') + '</div><b>' + mmRuntime.BAY_TYPES[k].ico + ' ' + mmRuntime.BAY_TYPES[k].name + (k === 'shelf' ? ' خشب' : ' ستانلس وزجاج') + '</b><small>' + mmRuntime.BAY_TYPES[k].info + ' · ' + mmRuntime.BAY_TYPES[k].cost + ' ج للرف</small>' +
        '<div class="mm-qty mm-shelfqty"><button data-shelfstep="' + k + '" data-d="-1">−</button><input data-shelfqty="' + k + '" inputmode="numeric" autocomplete="off" aria-label="عدد ' + mmRuntime.BAY_TYPES[k].name + '" value="' + n + '"><button data-shelfstep="' + k + '" data-d="1">+</button><button class="alt" data-shelfstep="' + k + '" data-d="5">+5</button><button class="alt" data-shelfstep="' + k + '" data-d="10">+10</button></div>' +
        '<small data-shelftotal="' + k + '" style="min-height:0">الإجمالي ' + tot + ' ج' + (tot > mmRuntime.g.coins ? ' · فلوسك مش كفاية' : '') + '</small>' +
        '<button class="mm-buy" data-fit="buy:' + k + '">🪙 اشتري الكمية وحطها ورا بعضها</button></div>';
    }).join('');
    return '<div class="mm-tip">🪵 مفيش عدد رفوف محدود · اشتري أي كمية تقدر تدفعها، الأول ييجي في إيدك واللي بعده تلقائيًا بعد كل وضع · تقدر توقف وترجع تكمل من هنا من غير دفع تاني · الحدود الطبيعية بس: المساحة والتصادم وعدم سد باب أو طابور</div>' +
      shelfQueueHTML() + '<div class="mm-ups">' + buyCards + '</div><div class="mm-sec">رفوفك الموضوعة (' + cards.length + ')' + (mmRuntime.g.unplaced.length ? ' · مستنية الوضع (' + mmRuntime.g.unplaced.length + ')' : '') + '</div><div class="mm-ups" style="flex-wrap:wrap">' + cards.join('') + '</div>';
  }

  return {
    init() {

    },
  };
}
