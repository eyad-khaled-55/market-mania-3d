// الموردون والعقود
// Phase 1: لوحة إدارة منفصلة؛ نفس المنطق والأرقام، والتسجيل في index.js بالترتيب الأصلي.
export function suppliersPanel(mmRuntime) {
function supplierSelectorHTML() {
    const { ensureSupply } = mmRuntime;
    const sel = ensureSupply().selected;
    return '<div class="mm-sup">' + mmRuntime.SUPPLIERS.map((x) => '<button data-supplier="' + x.id + '" class="' + (sel === x.id ? 'on' : '') + '">' + x.ico + ' <b>' + x.name + '</b>' + (mmRuntime.supplierBlocked(x.id) ? ' · ⛔ عقود واقفة' : '') +
      '<small>' + x.note + ' · توصيل ' + x.eta + ' ث · سداد العقود بعد ' + x.terms + ' أيام · خصم كمية ' + x.tiers.map((t)=>t[0]+'+='+t[1]+'%').join(' · ') + ' · تفاوض ' + mmRuntime.supplyRel(x.id).disc + '%</small></button>').join('') + '</div>';
  }

function contractSummaryHTML() {
    const { quoteSupply, ensureSupply } = mmRuntime;
    const q = quoteSupply(ensureSupply().selected, mmRuntime.ui.contractQty, { hike:false }), x = mmRuntime.supplierById(q.supplier);
    return '<div class="mm-debt" id="mm-contract-summary"><b>📝 عقد ' + x.name + ':</b><span>' + q.kinds + ' صنف · ' + q.cartons + ' كرتونة كل يوم</span><span>قبل الخصم ' + q.subtotal + ' ج · كمية -' + q.qtyPct + '% · تفاوض -' + q.negPct + '%</span><b>الإجمالي اليومي المقفول ' + q.total + ' ج</b><span>أول توصيلة بكرة · كل فاتورة تستحق بعد ' + q.terms + ' أيام</span>' +
      '<button class="mm-buy" data-sign="1"' + (!q.cartons ? ' disabled' : '') + '>امضي العقد</button></div>';
  }

function refreshContractSummary() {
    const el = mmRuntime.sp.querySelector('#mm-contract-summary'); if (!el) return;
    const tmp = document.createElement('div'); tmp.innerHTML = contractSummaryHTML(); el.replaceWith(tmp.firstChild);
  }

function suppliersHTML() {
    const { debtSummary, ensureSupply, icoImg, supplierCartonPrice } = mmRuntime;
    if (mmRuntime.runMode !== 'story') return supplierSelectorHTML() + '<div class="mm-tip">مقارنة الموردين والطلب الفوري شغالين هنا · العقود والديون والتفاوض في القصة بس عشان محتاجين أيام وحفظ</div>';
    const d = debtSummary(), sel = ensureSupply().selected;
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
    const list = mmRuntime.listedItems(mmRuntime.g);   // عقود لأي صنف في الكتالوج، معروض أو لأ
    h += '<div class="mm-sec">📝 عقد يومي جديد مع ' + mmRuntime.supplierById(sel).name + ' <small>· الأسعار والخصومات تتقفل وقت الإمضاء وغلاء يومي بعد كده ما يغيّرهاش</small></div>';
    h += list.length ? '<div class="mm-grid">' + list.map((it) => '<div class="mm-or"><div class="mm-ce">' + icoImg(it.id) + '</div><div class="mm-oi"><b>' + it.name + '</b><small>كرتونة مقفولة ' + supplierCartonPrice(sel,it,false) + ' ج · الموجود ' + mmRuntime.unitsAll(it.id) + '</small></div>' +
      '<div class="mm-qty"><button data-c="' + it.id + '" data-d="-1">−</button><input data-cqty="' + it.id + '" inputmode="numeric" value="' + mmRuntime.cleanQty(mmRuntime.ui.contractQty[it.id]) + '"><button data-c="' + it.id + '" data-d="1">+</button><button class="alt" data-c="' + it.id + '" data-d="5">+5</button><button class="alt" data-c="' + it.id + '" data-d="10">+10</button></div></div>').join('') + '</div>' + contractSummaryHTML()
      : '<div class="mm-tip">ضيف منتجات للكتالوج الأول عشان تعمل عقد</div>';
    const cs = ensureSupply().contracts;
    h += '<div class="mm-sec">📦 العقود (' + cs.filter((c)=>c.active).length + ' شغال)</div>' + (cs.length ? cs.slice().reverse().map((c) => {
      const x = mmRuntime.supplierById(c.supplier);
      return '<div class="mm-or" style="flex-wrap:wrap"><div class="mm-ce">' + x.ico + '</div><div class="mm-oi"><b>عقد #' + c.id + ' · ' + x.name + ' · ' + c.total + ' ج/يوم</b>' +
        '<small>' + Object.entries(c.items).map(([id,n]) => mmRuntime.ITEMS[mmRuntime.IDX[id]].name + ' ×' + n + ' كرتونة').join(' · ') + '</small>' +
        '<small>' + (!c.active ? 'اتلغى' : c.cancelFrom ? 'هيقف من يوم ' + c.cancelFrom : mmRuntime.supplierBlocked(c.supplier) ? '⛔ موقوف لتأخير فاتورة' : mmRuntime.g.day < c.startDay ? 'يبدأ بكرة' : 'شغال') + ' · سداد بعد ' + c.terms + ' أيام · كمية -' + c.qtyPct + '% · تفاوض -' + c.negPct + '%</small></div>' +
        (c.active && !c.cancelFrom ? '<button class="mm-btn2" data-cancel-contract="' + c.id + '">إلغاء من بكرة</button>' : '') + '</div>';
    }).join('') : '<div class="mm-tip">لسه مفيش عقود</div>');
    const vs = ensureSupply().invoices.slice().reverse();
    h += '<div class="mm-sec">🧾 الفواتير والديون</div>' + (vs.length ? vs.map((v) => {
      const x = mmRuntime.supplierById(v.supplier), bal = mmRuntime.invoiceBalance(v), late = bal && mmRuntime.g.day > v.dueDay;
      return '<div class="mm-or' + (late ? ' low' : '') + '" style="flex-wrap:wrap"><div class="mm-ce">' + x.ico + '</div><div class="mm-oi"><b>فاتورة #' + v.id + ' · ' + x.short + ' · ' + v.total + ' ج</b>' +
        '<small>توصيلة يوم ' + v.day + ' · الاستحقاق يوم ' + v.dueDay + ' · اتدفع ' + (v.paid||0) + ' · فاضل ' + bal + ' ج' + (late ? ' · ⛔ متأخرة' : bal ? '' : ' · ✅ خالصة') + '</small>' +
        '<small>' + Object.entries(v.items || {}).map(([id,n]) => mmRuntime.ITEMS[mmRuntime.IDX[id]].name + ' ×' + n).join(' · ') + '</small></div>' +
        (bal ? '<div class="mm-inline"><input data-payamt="' + v.id + '" inputmode="numeric" value="' + (mmRuntime.ui.payAmt[v.id] != null ? mmRuntime.ui.payAmt[v.id] : bal) + '"><button class="mm-buy" data-payinv="' + v.id + '">ادفع</button></div>' : '') + '</div>';
    }).join('') : '<div class="mm-tip">مفيش فواتير لسه · توصيلة العقد هي اللي تعمل فاتورة آجلة</div>');
    return h;
  }

  return { supplierSelectorHTML, contractSummaryHTML, refreshContractSummary, suppliersHTML };
}
