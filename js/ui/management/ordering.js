// طلب البضاعة والسلة
// Phase 1: لوحة إدارة منفصلة؛ نفس المنطق والأرقام، والتسجيل في index.js بالترتيب الأصلي.
export function orderingPanel(mmRuntime) {
function shortagePlan() {
    const { supplierCartonPrice, ensureSupply, quoteSupply } = mmRuntime;
    const rows = mmRuntime.unlocked().map((it) => ({ it: it, all: mmRuntime.unitsAll(it.id), shelf: mmRuntime.shelfStock(mmRuntime.g, it.id) }))
      .filter((r) => r.all <= mmRuntime.carton * 2 || r.shelf === 0).sort((a, b) => a.all - b.all);
    let budget = mmRuntime.g.coins; const plan = {};
    for (const r of rows) {
      let n = r.all === 0 ? 2 : 1;   // اقتراح صغير قابل للتعديل، مش سقف شراء
      while (n > 0 && n * supplierCartonPrice(ensureSupply().selected, r.it) > budget) n--;
      if (n > 0) { plan[r.it.id] = n; budget -= n * supplierCartonPrice(ensureSupply().selected, r.it); }
    }
    return { rows: rows, plan: plan, total: quoteSupply(ensureSupply().selected, plan).total };
  }

function cartBarHTML(night) {
    const { etaNow } = mmRuntime;
    const q = mmRuntime.cartQuote(), x = mmRuntime.supplierById(q.supplier);
    const saved = (q.qtyOff || 0) + (q.negOff || 0);
    return '<div class="mm-cartbar" id="mm-cartbar"><span>' + x.ico + ' ' + x.short + ' · 🧺 <b>' + q.cartons + '</b> كرتونة · الإجمالي <b>' + q.total + ' ج</b>' + (saved ? ' · وفّرت ' + saved + ' ج' : '') + ' · معاك ' + mmRuntime.g.coins + ' ج</span>' +
      (q.total > mmRuntime.g.coins ? '<span class="mm-warnline">فلوسك مش كفاية · السلة محفوظة</span>' : '') +
      '<button class="mm-btn2" data-act="clear-cart"' + (q.cartons ? '' : ' disabled') + '>مسح السلة</button>' +
      '<button class="mm-btn2" data-act="place"' + (!q.cartons ? ' disabled' : '') + ' style="' + (!q.cartons ? 'opacity:.5' : 'background:#2a9d8f;border-color:#7ee0c0;font-weight:900') + '">اطلب وادفع 🚚 · ' + (night ? 'أول اليوم' : 'بعد ' + etaNow() + ' ث') + '</button></div>';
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
    const { debtSummary, catalogHTML, suppliersHTML, icoImg, ensureSupply, supplierCartonPrice, supplierSelectorHTML } = mmRuntime;
    const subs = '<div class="mm-subs"><button class="mm-sub' + (mmRuntime.ui.sub === 'order' ? ' on' : '') + '" data-sub="order">📦 طلب بضاعة</button><button class="mm-sub' + (mmRuntime.ui.sub === 'suppliers' ? ' on' : '') + '" data-sub="suppliers">🤝 الموردين والعقود' + (debtSummary().overdue ? ' ⛔' : '') + '</button><button class="mm-sub' + (mmRuntime.ui.sub === 'cat' ? ' on' : '') + '" data-sub="cat">📖 الكتالوج</button></div>';
    if (mmRuntime.ui.sub === 'cat') return subs + catalogHTML();
    if (mmRuntime.ui.sub === 'suppliers') return subs + suppliersHTML();
    const q0 = mmRuntime.cartQuote(), x0 = mmRuntime.supplierById(q0.supplier), d0 = debtSummary();
    const head = mmRuntime.simpleHead('📦 اطلب بضاعة', 'اختار الكراتين، وادفع دلوقتي، والبضاعة توصلك على طول.', [
      ['المورد', x0.ico + ' ' + x0.short, ''], ['في السلة', q0.cartons + ' كرتونة', ''], ['الإجمالي', q0.total + ' ج', ''], ['التوصيل', mmRuntime.ui.mode === 'night' ? 'أول اليوم' : 'بعد ' + mmRuntime.etaNow() + ' ث', 'good']]) +
      (d0.overdue ? '<div class="mm-alert">⛔ فيه فواتير متأخرة بـ ' + d0.overdue + ' ج. <button class="mm-buy" data-sub="suppliers">شوفها وادفع</button></div>' : '');
    const list = mmRuntime.listedItems(mmRuntime.g);   // الكتالوج كله ينطلب، معروض أو لسه مالوش قسم
    if (!list.length) return subs + head + '<div class="mm-tip">مفيش منتجات في الكتالوج · ضيف من 📖 الكتالوج</div>';
    const rows = list.map((it) => {
      const n = mmRuntime.cleanQty(mmRuntime.g.cart[it.id]), sh = mmRuntime.shelfStock(mmRuntime.g, it.id), nSec = mmRuntime.sectionsOf(mmRuntime.g, it.id).length, st = mmRuntime.g.store[it.id] || 0, dr = mmRuntime.g.door[it.id] || 0, inc = mmRuntime.incoming(it.id);
      const low = mmRuntime.unitsAll(it.id) < mmRuntime.carton;
      return '<div class="mm-or' + (low ? ' low' : '') + '" data-order-row data-cat="' + it.cat + '" data-low="' + (low ? 1 : 0) + '" data-search="' + mmRuntime.v2Esc((it.name + ' ' + it.id).toLowerCase()) + '"><div class="mm-ce">' + icoImg(it.id) + '</div>' +
        '<div class="mm-oi"><b>' + it.name + '</b><small>كرتونة ' + mmRuntime.carton + ' بـ ' + supplierCartonPrice(ensureSupply().selected,it) + ' ج' + (mmRuntime.g.costMul > 1 ? ' · غلاء النهاردة 📈' : '') + (() => { const cheap = mmRuntime.SUPPLIERS.slice().sort((a,b)=>supplierCartonPrice(a.id,it)-supplierCartonPrice(b.id,it))[0]; return cheap.id === ensureSupply().selected ? ' · ده الأرخص هنا 💰' : ' · الأرخص عند ' + cheap.short + ' بـ ' + supplierCartonPrice(cheap.id,it) + ' ج'; })() + '</small>' +
        '<small>عندك ' + mmRuntime.unitsAll(it.id) + ' · على الرف ' + sh + (nSec ? '' : ' (مش معروض)') + ' · في المخزن ' + st + (dr ? ' · في الاستلام بره ' + dr : '') + (inc ? ' · جاي ' + inc : '') + '</small></div>' +
        '<div class="mm-qty"><button data-o="' + it.id + '" data-d="-1" aria-label="نقص كرتونة">−</button>' +
        '<input data-oqty="' + it.id + '" inputmode="numeric" autocomplete="off" aria-label="كراتين ' + it.name + '" value="' + n + '">' +
        '<button data-o="' + it.id + '" data-d="1">+</button><button class="alt" data-o="' + it.id + '" data-d="5">+5</button><button class="alt" data-o="' + it.id + '" data-d="10">+10</button>' +
        '<button class="alt" data-oclear="' + it.id + '" title="تصفير">×</button></div></div>';
    }).join('');
    const filters = [['all','الكل'],['low','النواقص'],['dry','ناشف'],['drink','مشروبات'],['meat','لحوم وجبن']];
    const tools = '<div class="mm-ordertools"><input class="mm-search" id="mm-order-search" type="search" placeholder="🔎 ابحث باسم الصنف" value="' + mmRuntime.v2Esc(mmRuntime.ui.orderQ || '') + '">' +
      '<div class="mm-ofilters">' + filters.map((f) => '<button data-ofilter="' + f[0] + '" class="' + (mmRuntime.ui.orderFilter === f[0] ? 'on' : '') + '">' + f[1] + '</button>').join('') + '</div></div>' +
'';
    const pend = mmRuntime.g.orders.length ? '<div class="mm-chip">🚚 طلبية جاية' + (mmRuntime.g.phase === 'playing' ? ' بعد ' + Math.ceil(Math.min.apply(null, mmRuntime.g.orders.map((o) => o.eta))) + ' ث' : ' أول اليوم') + '</div>' : '';
    const _sp = shortagePlan();
    const _sh = '<div class="mm-pnl" style="flex:none"><div class="mm-pr"><span>⚠️ قرب يخلص</span><b>' + (_sp.rows.length ? _sp.rows.map((r) => r.it.name + ' (' + (r.all === 0 ? 'خلص' : r.all) + ')').join('، ') : 'مفيش نواقص ✓') + '</b></div>' +
      (_sp.total ? '<div class="mm-pr sub"><span>نجهزلك طلب بـ ' + _sp.total + ' ج؟ تقدر تعدّله قبل ما تطلب.</span><button class="mm-buy" data-short="1">جهّز الطلب</button></div>' : '') + '</div>';
    return subs + head + supplierSelectorHTML() + tools + _sh + pend + '<div class="mm-grid">' + rows + '</div><div class="mm-tip" id="mm-order-empty" style="display:none">مفيش صنف مطابق للبحث أو الفلتر</div>';
  }

  return { shortagePlan, cartBarHTML, refreshCartBar, applyOrderFilter, orderHTML };
}
