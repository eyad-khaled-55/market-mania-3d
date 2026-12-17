// الموردون والعقود
// Phase 1: لوحة إدارة منفصلة؛ نفس المنطق والأرقام، والتسجيل في index.js بالترتيب الأصلي.
export function suppliersPanel(mmRuntime) {
function supplierSelectorHTML() {
    const { ensureSupply, quoteSupply } = mmRuntime;
    const sel = ensureSupply().selected;
    const basket = Object.keys(mmRuntime.g.cart || {}).some((id) => mmRuntime.cleanQty(mmRuntime.g.cart[id])) ? mmRuntime.g.cart : Object.fromEntries(mmRuntime.listedItems(mmRuntime.g).map((it) => [it.id, 1]));
    const totals = mmRuntime.SUPPLIERS.map((x) => quoteSupply(x.id, basket).total);
    const cheapest = Math.min.apply(null, totals), fastest = Math.min.apply(null, mmRuntime.SUPPLIERS.map((x) => x.eta)), longest = Math.max.apply(null, mmRuntime.SUPPLIERS.map((x) => x.terms));
    const cards = '<div class="mm-sup">' + mmRuntime.SUPPLIERS.map((x, i) => {
      const tags = [totals[i] === cheapest ? '💰 الأرخص لطلبك' : '', x.eta === fastest ? '⚡ الأسرع' : '', x.terms === longest ? '🗓️ أطول أجل' : ''].filter(Boolean).join(' · ');
      return '<button data-supplier="' + x.id + '" class="' + (sel === x.id ? 'on' : '') + '">' + x.ico + ' <b>' + x.name + '</b>' + (mmRuntime.supplierBlocked(x.id) ? ' · ⛔ عقوده واقفة' : '') +
      '<small>يوصّل في ' + x.eta + ' ث · تدفع العقود بعد ' + x.terms + ' أيام</small>' + (tags ? '<small><b>' + tags + '</b></small>' : '') + '</button>';
    }).join('') + '</div>';
    return cards + mmRuntime.simpleFold('ليه تختار مورد عن التاني؟', mmRuntime.SUPPLIERS.map((x) => '<div class="mm-chip"><b>' + x.ico + ' ' + x.name + '</b> · ' + x.note + '<br>خصم الكمية: ' + x.tiers.map((t)=>t[0]+' كرتونة أو أكتر = ' + t[1]+'%').join(' · ') + ' · خصم التفاوض الحالي ' + mmRuntime.supplyRel(x.id).disc + '%</div>').join(''));
  }

function contractSummaryHTML() {
    const { quoteSupply, ensureSupply } = mmRuntime;
    const q = quoteSupply(ensureSupply().selected, mmRuntime.ui.contractQty, { hike:false }), x = mmRuntime.supplierById(q.supplier);
    return '<div class="mm-debt" id="mm-contract-summary"><b>📝 عقد ' + x.name + '</b><span>' + (q.cartons ? 'يوصلك كل يوم ' + q.cartons + ' كرتونة بـ <b>' + q.total + ' ج</b>، وتدفع بعد ' + q.terms + ' أيام. أول توصيلة بكرة.' : 'اختار الكراتين اللي عايزها توصلك كل يوم.') + '</span>' +
      (q.cartons ? '<span>السعر ده ثابت من يوم ما تمضي.</span>' : '') +
      '<button class="mm-buy" data-sign="1"' + (!q.cartons ? ' disabled' : '') + '>امضي العقد</button></div>';
  }

function refreshContractSummary() {
    const el = mmRuntime.sp.querySelector('#mm-contract-summary'); if (!el) return;
    const tmp = document.createElement('div'); tmp.innerHTML = contractSummaryHTML(); el.replaceWith(tmp.firstChild);
  }

function suppliersHTML() {
    const { debtSummary, ensureSupply, icoImg, supplierCartonPrice } = mmRuntime;
    if (mmRuntime.runMode !== 'story') return mmRuntime.simpleHead('🤝 الموردين', 'اختار مين يوصّلك البضاعة.', []) + supplierSelectorHTML() + '<div class="mm-tip">العقود والفواتير والتفاوض موجودين في وضع القصة.</div>';
    const d = debtSummary(), sel = ensureSupply().selected;
    const activeContracts = ensureSupply().contracts.filter((c) => c.active).length;
    const firstLate = ensureSupply().invoices.find((v) => mmRuntime.invoiceBalance(v) > 0 && mmRuntime.g.day > v.dueDay);
    let h = mmRuntime.simpleHead('🤝 الموردين والعقود', 'العقد يعني بضاعة توصلك كل يوم، وتدفع بعدين.', [
      ['عليك للموردين', d.total + ' ج', d.total ? 'bad' : 'good'], ['متأخر', d.overdue + ' ج', d.overdue ? 'bad' : 'good'], ['عقود شغالة', activeContracts, '']]) +
      (d.overdue ? '<div class="mm-alert">⛔ فيه ' + d.overdue + ' ج متأخرة، وعقود المورد ده واقفة لحد ما تدفع. ' + (firstLate ? '<button class="mm-buy" data-payinv="' + firstLate.id + '">ادفع المتأخر</button>' : '') + '</div>' : '<div class="mm-okline">✅ مفيش فواتير متأخرة.</div>') + supplierSelectorHTML();
    let extra = '<div class="mm-sec">🤝 التفاوض</div><div class="mm-grid">' + mmRuntime.SUPPLIERS.map((x) => {
      const r = mmRuntime.supplyRel(x.id), req = mmRuntime.ui.negReq[x.id] != null ? mmRuntime.ui.negReq[x.id] : Math.min(x.maxDisc, r.disc + 3);
      return '<div class="mm-or" style="flex-wrap:wrap"><div class="mm-ce">' + x.ico + '</div><div class="mm-oi"><b>' + x.name + (mmRuntime.supplierBlocked(x.id) ? ' · ⛔ واقف' : '') + '</b>' +
        '<small>خصمك الحالي ' + r.disc + '% · تقدر تحاول مرة كل يوم</small></div><div class="mm-inline">' +
        (r.offer ? '<button class="mm-buy" data-offer="' + x.id + '">اقبل عرضه ' + r.offer + '%</button>' : '') +
        '<input data-negreq="' + x.id + '" inputmode="numeric" value="' + req + '" aria-label="نسبة الخصم المطلوبة"><span>%</span>' +
        '<button class="mm-buy" data-neg="' + x.id + '"' + (r.lastNegDay === mmRuntime.g.day ? ' disabled' : '') + '>' + (r.lastNegDay === mmRuntime.g.day ? 'فاوضته النهاردة' : 'فاوض') + '</button></div></div>';
    }).join('') + '</div>';
    const list = mmRuntime.listedItems(mmRuntime.g);   // عقود لأي صنف في الكتالوج، معروض أو لأ
    extra += '<div class="mm-sec">📝 عقد يومي جديد مع ' + mmRuntime.supplierById(sel).name + '</div><div class="mm-tip">اختار اللي يوصلك كل يوم. السعر بيثبت من يوم الإمضاء.</div>';
    extra += list.length ? '<div class="mm-grid">' + list.map((it) => '<div class="mm-or"><div class="mm-ce">' + icoImg(it.id) + '</div><div class="mm-oi"><b>' + it.name + '</b><small>كرتونة مقفولة ' + supplierCartonPrice(sel,it,false) + ' ج · الموجود ' + mmRuntime.unitsAll(it.id) + '</small></div>' +
      '<div class="mm-qty"><button data-c="' + it.id + '" data-d="-1">−</button><input data-cqty="' + it.id + '" inputmode="numeric" value="' + mmRuntime.cleanQty(mmRuntime.ui.contractQty[it.id]) + '"><button data-c="' + it.id + '" data-d="1">+</button><button class="alt" data-c="' + it.id + '" data-d="5">+5</button><button class="alt" data-c="' + it.id + '" data-d="10">+10</button></div></div>').join('') + '</div>' + contractSummaryHTML()
      : '<div class="mm-tip">ضيف منتجات للكتالوج الأول عشان تعمل عقد</div>';
    const cs = ensureSupply().contracts;
    extra += '<div class="mm-sec">📦 عقودك (' + cs.filter((c)=>c.active).length + ' شغال)</div>' + (cs.length ? cs.slice().reverse().map((c) => {
      const x = mmRuntime.supplierById(c.supplier);
      return '<div class="mm-or" style="flex-wrap:wrap"><div class="mm-ce">' + x.ico + '</div><div class="mm-oi"><b>' + x.name + ' · ' + c.total + ' ج كل يوم</b>' +
        '<small>يوصلك كل يوم: ' + Object.entries(c.items).map(([id,n]) => mmRuntime.ITEMS[mmRuntime.IDX[id]].name + ' ×' + n + ' كرتونة').join(' · ') + '</small>' +
        '<small>وتدفع بعد ' + c.terms + ' أيام · ' + (!c.active ? 'اتلغى' : c.cancelFrom ? 'هيقف من يوم ' + c.cancelFrom : mmRuntime.supplierBlocked(c.supplier) ? '⛔ واقف عشان فاتورة متأخرة' : mmRuntime.g.day < c.startDay ? 'يبدأ بكرة' : 'شغال') + '</small></div>' +
        (c.active && !c.cancelFrom ? '<button class="mm-btn2" data-cancel-contract="' + c.id + '">إلغاء من بكرة</button>' : '') + '</div>';
    }).join('') : '<div class="mm-tip">لسه مفيش عقود</div>');
    const vs = ensureSupply().invoices.slice().reverse();
    extra += '<div class="mm-sec">🧾 الفواتير</div>' + (vs.length ? vs.map((v) => {
      const x = mmRuntime.supplierById(v.supplier), bal = mmRuntime.invoiceBalance(v), late = bal && mmRuntime.g.day > v.dueDay;
      return '<div class="mm-or' + (late ? ' low' : '') + '" style="flex-wrap:wrap"><div class="mm-ce">' + x.ico + '</div><div class="mm-oi"><b>' + x.short + ' · فاضل ' + bal + ' ج</b>' +
        '<small>' + (late ? '⛔ متأخرة · كان معادها يوم ' + v.dueDay : bal ? 'معاد الدفع يوم ' + v.dueDay : '✅ خالصة') + ' · البضاعة وصلت يوم ' + v.day + '</small>' +
        '<small>' + Object.entries(v.items || {}).map(([id,n]) => mmRuntime.ITEMS[mmRuntime.IDX[id]].name + ' ×' + n).join(' · ') + ((v.paid||0) ? ' · دفعت منها ' + v.paid + ' ج' : '') + '</small></div>' +
        (bal ? '<div class="mm-inline"><input data-payamt="' + v.id + '" inputmode="numeric" value="' + (mmRuntime.ui.payAmt[v.id] != null ? mmRuntime.ui.payAmt[v.id] : bal) + '"><button class="mm-buy" data-payinv="' + v.id + '">ادفع</button></div>' : '') + '</div>';
    }).join('') : '<div class="mm-tip">مفيش فواتير لسه · توصيلة العقد هي اللي تعمل فاتورة آجلة</div>');
    return h + mmRuntime.simpleFold('اختيارات زيادة: التفاوض والعقود والفواتير', extra);
  }

  return { supplierSelectorHTML, contractSummaryHTML, refreshContractSummary, suppliersHTML };
}
