// الموردون والعقود والفواتير والديون. كل مورد بسعره الثابت، وخصم الكمية بس.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_suppliers(mmRuntime) {
  mmRuntime.supplyFresh = supplyFresh;
  mmRuntime.ensureSupply = ensureSupply;
  mmRuntime.supplierCartonPrice = supplierCartonPrice;
  mmRuntime.quantityPct = quantityPct;
  mmRuntime.quoteSupply = quoteSupply;
  mmRuntime.markLateInvoices = markLateInvoices;
  mmRuntime.debtSummary = debtSummary;
  mmRuntime.signContract = signContract;
  mmRuntime.cancelContract = cancelContract;
  mmRuntime.processSupplyDay = processSupplyDay;
  mmRuntime.deliverSupplyOrder = deliverSupplyOrder;
  mmRuntime.payInvoice = payInvoice;
  mmRuntime.sanitizeOrder = sanitizeOrder;

// ---------- موردون وعقود وفواتير ----------
  function supplyFresh() {
    return { selected:'nile', seq:1, contracts:[], invoices:[], rel:Object.fromEntries(mmRuntime.SUPPLIERS.map((x) => [x.id, { disc:0, lastNegDay:0, spent:0, paidOnTime:0, late:0, offer:null }])) };
  }

function ensureSupply() {
    if (!mmRuntime.g.supply || typeof mmRuntime.g.supply !== 'object') mmRuntime.g.supply = supplyFresh();
    const q = mmRuntime.g.supply, f = supplyFresh();
    if (!mmRuntime.SUPPLIERS.some((x) => x.id === q.selected)) q.selected = 'nile';
    q.seq = Math.max(1, Math.floor(+q.seq) || 1); q.contracts = Array.isArray(q.contracts) ? q.contracts.filter((c) => c && mmRuntime.SUPPLIERS.some((x) => x.id === c.supplier) && c.items) : [];
    q.invoices = Array.isArray(q.invoices) ? q.invoices.filter((v) => v && mmRuntime.SUPPLIERS.some((x) => x.id === v.supplier)) : [];
    // حفظ جزئي/تالف: صنف غير معروف في عقد/فاتورة كان بيكسّر عرض الموردين،
    // وأرقام نصية/NaN كانت بتطلع NaN في الديون. السليم يعدي زي ما هو.
    const num = (v) => typeof v === 'number' && Number.isFinite(v) ? v : null;
    const cleanItems = (m) => Object.fromEntries(Object.entries(m && typeof m === 'object' ? m : {})
      .filter(([id, n]) => mmRuntime.IDX[id] != null && num(n) != null && n > 0)
      .map(([id, n]) => [id, Math.min(1e9, Math.floor(n))]));
    const cleanPrices = (m) => Object.fromEntries(Object.entries(m && typeof m === 'object' ? m : {})
      .filter(([id, n]) => mmRuntime.IDX[id] != null && num(n) != null && n >= 0)
      .map(([id, n]) => [id, Math.round(n)]));
    q.contracts = q.contracts.slice(-5000).map((c) => {
      c.items = cleanItems(c.items); c.prices = cleanPrices(c.prices);
      c.id = num(c.id) != null ? c.id : 0;
      ['subtotal', 'total', 'base', 'extra'].forEach((k) => { c[k] = Math.round(num(c[k]) || 0); });
      c.qtyPct = Math.max(0, Math.min(100, num(c.qtyPct) || 0)); c.negPct = num(c.negPct) || 0;
      c.terms = num(c.terms) != null && c.terms > 0 ? Math.floor(c.terms) : mmRuntime.supplierById(c.supplier).terms;
      c.startDay = num(c.startDay) != null ? Math.floor(c.startDay) : mmRuntime.g.day + 1;
      c.lastDay = num(c.lastDay) != null ? Math.floor(c.lastDay) : mmRuntime.g.day;
      c.cancelFrom = num(c.cancelFrom) != null ? Math.floor(c.cancelFrom) : null;
      c.active = !!c.active;
      return c;
    }).filter((c) => Object.keys(c.items).length);
    q.invoices = q.invoices.slice(-5000).map((v) => {
      v.items = cleanItems(v.items); v.prices = cleanPrices(v.prices);
      v.id = num(v.id) != null ? v.id : 0;
      v.total = Math.max(0, Math.round(num(v.total) || 0));
      v.paid = Math.max(0, Math.round(num(v.paid) || 0));
      v.day = num(v.day) != null ? Math.floor(v.day) : mmRuntime.g.day;
      v.dueDay = num(v.dueDay) != null ? Math.floor(v.dueDay) : mmRuntime.g.day;
      return v;
    });
    q.rel = q.rel && typeof q.rel === 'object' ? q.rel : {};
    mmRuntime.SUPPLIERS.forEach((x) => { if (!q.rel[x.id] || typeof q.rel[x.id] !== 'object') q.rel[x.id] = f.rel[x.id]; else Object.keys(f.rel[x.id]).forEach((k) => { if (q.rel[x.id][k] == null && k !== 'offer') q.rel[x.id][k] = f.rel[x.id][k]; }); });
    // التفاوض اتشال: أي خصم متفاوض عليه في حفظ قديم يتلغي، والسعر يرجع لسعر المورد.
    mmRuntime.SUPPLIERS.forEach((x) => { q.rel[x.id].disc = 0; q.rel[x.id].offer = null; q.rel[x.id].lastNegDay = 0;
      ['spent', 'paidOnTime', 'late'].forEach((k) => { if (typeof q.rel[x.id][k] !== 'number' || !Number.isFinite(q.rel[x.id][k]) || q.rel[x.id][k] < 0) q.rel[x.id][k] = 0; }); });
    q.contracts.forEach((c) => { if (c.negPct) { c.negPct = 0; if (Number.isFinite(+c.subtotal)) { c.total = Math.round(+c.subtotal) - Math.round(+c.subtotal * (+c.qtyPct || 0) / 100); c.extra = c.total - (+c.base || 0); } } });
    // IDs مكررة/غير صالحة في حفظ تالف: الأول يحتفظ برقمه (مراجع contractId
    // تفضل له)، والمكرر ياخد رقم جديد فوق الأعلى من غير حذف أي عقد/فاتورة.
    let nextId = q.contracts.concat(q.invoices).reduce((m, x) => Math.max(m, (Number.isFinite(+x.id) ? Math.floor(+x.id) : 0) + 1), 1);
    const seenIds = new Set();
    q.contracts.concat(q.invoices).forEach((x) => {
      const id = Number.isFinite(+x.id) ? Math.floor(+x.id) : 0;
      if (id > 0 && !seenIds.has(id)) { x.id = id; seenIds.add(id); }
      else { x.id = nextId++; seenIds.add(x.id); }
    });
    q.seq = Math.max(q.seq, nextId);
    return q;
  }

function supplierCartonPrice(sid, it, hike) {
    const x = mmRuntime.supplierById(sid); let h = 0; const t = x.id + ':' + it.id;
    for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    const vary = 0.97 + (h % 7) * 0.01;
    const mul = hike === false ? 1 : (Number.isFinite(+mmRuntime.g.costMul) && +mmRuntime.g.costMul > 0 ? +mmRuntime.g.costMul : 1);   // G21
    return Math.max(1, Math.round(it.cost * mmRuntime.E.cartonSize * x.cat[it.cat] * vary * mul));
  }

function quantityPct(sid, n) { return mmRuntime.supplierById(sid).tiers.reduce((m, t) => n >= t[0] ? t[1] : m, 0); }

function quoteSupply(sid, cartons, opts) {
    opts = opts || {}; const x = mmRuntime.supplierById(sid), items = {}, prices = {};
    let n = 0, subtotal = 0, base = 0;
    Object.keys(cartons || {}).forEach((id) => {
      const q = mmRuntime.cleanQty(cartons[id]); if (!q || mmRuntime.IDX[id] == null) return;
      const it = mmRuntime.ITEMS[mmRuntime.IDX[id]], rawPrice = opts.prices && opts.prices[id] != null ? Math.round(+opts.prices[id]) : NaN, price = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : supplierCartonPrice(x.id, it, opts.hike);   // G21: سعر تالف/سالب ما يعملش total سالب/NaN
      items[id] = q; prices[id] = price; n += q; subtotal += q * price; base += q * mmRuntime.E.cartonSize * it.cost;
    });
    const qtyPct = opts.qtyPct != null && Number.isFinite(+opts.qtyPct) ? Math.max(0, Math.min(100, +opts.qtyPct)) : quantityPct(x.id, n);   // G21
    const qtyOff = Math.round(subtotal * qtyPct / 100);
    const total = subtotal - qtyOff;   // سعر المورد الثابت، وخصم الكمية بس
    return { supplier:x.id, items:items, prices:prices, cartons:n, kinds:Object.keys(items).length, subtotal:subtotal, qtyPct:qtyPct, qtyOff:qtyOff, negPct:0, negOff:0, total:total, base:base, extra:total - base, eta:x.eta, terms:x.terms };
  }

function markLateInvoices() {
    ensureSupply().invoices.forEach((v) => {
      if (mmRuntime.g.day > v.dueDay && mmRuntime.invoiceBalance(v) > 0 && !v.lateCounted) { v.lateCounted = true; mmRuntime.supplyRel(v.supplier).late++; }
    });
  }

function debtSummary() {
    markLateInvoices(); const vs = ensureSupply().invoices.filter((v) => mmRuntime.invoiceBalance(v) > 0);
    return { total:vs.reduce((a,v)=>a+mmRuntime.invoiceBalance(v),0), overdue:vs.filter((v)=>mmRuntime.g.day>v.dueDay).reduce((a,v)=>a+mmRuntime.invoiceBalance(v),0),
      soon:vs.filter((v)=>mmRuntime.g.day<=v.dueDay && v.dueDay-mmRuntime.g.day<=1).reduce((a,v)=>a+mmRuntime.invoiceBalance(v),0), invoices:vs };
  }

function signContract(sid, cartons) {
    const { toast, snd, writeSave } = mmRuntime;
    if (mmRuntime.runMode !== 'story') { toast('العقود في القصة بس', 2600); return null; }
    const q = quoteSupply(sid, cartons, { hike:false }); if (!q.cartons) { toast('اختار كمية واحدة على الأقل للعقد', 2800); return null; }
    const c = { id:ensureSupply().seq++, supplier:q.supplier, items:q.items, prices:q.prices, qtyPct:q.qtyPct, negPct:q.negPct,
      subtotal:q.subtotal, total:q.total, base:q.base, extra:q.extra, terms:q.terms, startDay:mmRuntime.g.day + 1, lastDay:mmRuntime.g.day, active:true, cancelFrom:null, lastSkipped:0 };
    ensureSupply().contracts.push(c); snd('goal', .8);
    toast('📝 عقد ' + mmRuntime.supplierById(sid).short + ' اتمضى · أول توصيلة بكرة، وكل فاتورة تستحق بعد ' + q.terms + ' أيام', 5000);
    writeSave(); return c;
  }

function cancelContract(id) {
    const { toast, writeSave } = mmRuntime;
    const c = ensureSupply().contracts.find((x) => x.id === +id); if (!c || !c.active || c.cancelFrom) return false;
    c.cancelFrom = mmRuntime.g.day + 1; toast('العقد هيقف من بكرة · الفواتير القديمة زي ما هي', 3600); writeSave(); return true;
  }

function processSupplyDay() {
    if (mmRuntime.runMode !== 'story') return [];
    markLateInvoices(); const notes = [];
    ensureSupply().contracts.forEach((c) => {
      if (!c.active) return;
      if (c.cancelFrom && mmRuntime.g.day >= c.cancelFrom) { c.active = false; return; }
      if (mmRuntime.g.day < c.startDay || c.lastDay >= mmRuntime.g.day) return;
      c.lastDay = mmRuntime.g.day;   // حتى اليوم الموقوف لا يتراكم ولا يتكرر بعد reload
      if (mmRuntime.supplierBlocked(c.supplier)) { c.lastSkipped = mmRuntime.g.day; notes.push(mmRuntime.supplierById(c.supplier).short + ' موقوف لتأخير السداد'); return; }
      const items = Object.fromEntries(Object.entries(c.items).map(([id,n]) => [id, n * mmRuntime.E.cartonSize]));
      const inv = { id:ensureSupply().seq++, contractId:c.id, supplier:c.supplier, day:mmRuntime.g.day, dueDay:mmRuntime.g.day + c.terms,
        items:Object.assign({}, c.items), prices:Object.assign({}, c.prices), qtyPct:c.qtyPct, negPct:c.negPct, total:c.total, base:c.base, extra:c.extra, paid:0, lateCounted:false };
      ensureSupply().invoices.push(inv);   // الفاتورة تتسجل لحظة خروج التوصيلة: الدين وحظر المتأخر ما يستنوش التسليم، والتسليم بيمنع التكرار بالid
      mmRuntime.deferSupplyExtra(inv);   // G10: فرق المورد مؤجل من التسجيل (حارس التسليم بالid يمنع تأجيله مرتين)، وspent مع التسجيل
      mmRuntime.supplyRel(inv.supplier).spent += +inv.total || 0;
      mmRuntime.g.orders.push({ eta:mmRuntime.supplierById(c.supplier).eta, items:items, supplier:c.supplier, contractId:c.id, invoice:inv });
      notes.push('توصيلة عقد ' + mmRuntime.supplierById(c.supplier).short + ' في الطريق');
    });
    return notes;
  }

function deliverSupplyOrder(o) {
    if (!o || typeof o !== 'object' || o.delivered) return false;   // تسليم مكرر لنفس الطلب: لا بضاعة مرتين
    // طلب عقد: الفاتورة مسجلة من لحظة الإرسال، وعلم delivered عليها هو
    // اللي يميّز «في الطريق» من «اتسلّم» فطلب مكرر بنفس الفاتورة ما يسلّمش تاني
    let inv = null;
    if (o.invoice && Number.isFinite(+o.invoice.id)) {
      inv = ensureSupply().invoices.find((v) => v.id === +o.invoice.id) || null;
      if (inv && inv.delivered) { o.delivered = true; o.items = {}; return false; }
    }
    o.delivered = true;
    const items = o.items && typeof o.items === 'object' ? o.items : {};
    Object.keys(items).forEach((id) => {
      const n = Math.floor(+items[id]);
      if (mmRuntime.IDX[id] != null && Number.isFinite(n) && n > 0) mmRuntime.poolAdd(mmRuntime.g, 'door', id, Math.min(1e12, n), 100);   // G11: بضاعة مورد جديدة في الاستلام بصلاحية 100
    });
    if (o.invoice && Number.isFinite(+o.invoice.id)) {
      if (!inv) {
        inv = Object.assign({}, o.invoice, { paid:0 });
        ensureSupply().invoices.push(inv);
        mmRuntime.deferSupplyExtra(o.invoice);   // G10: فرق المورد مؤجل مرة واحدة؛ السداد نقدية بس
        mmRuntime.supplyRel(o.invoice.supplier).spent += +o.invoice.total || 0;
      }
      inv.delivered = true;
    }
    o.items = {};
    return true;
  }

function payInvoice(id, amount) {
    const { toast, snd, writeSave } = mmRuntime;
    const v = ensureSupply().invoices.find((x) => x.id === +id); if (!v) return false;
    const bal = mmRuntime.invoiceBalance(v), n = Math.min(bal, mmRuntime.cleanQty(amount));
    if (!n) return false;
    if (n > mmRuntime.g.coins) { toast('💸 معاك ' + mmRuntime.g.coins + ' ج بس · قلّل مبلغ السداد أو ادفع جزء', 3600); snd('angry', .35); return false; }
    mmRuntime.g.coins -= n; v.paid = Math.round(+v.paid || 0) + n;
    if (!mmRuntime.invoiceBalance(v) && mmRuntime.g.day <= v.dueDay && !v.onTimeCounted) { v.onTimeCounted = true; mmRuntime.supplyRel(v.supplier).paidOnTime++; }
    snd('coin', .8); toast(mmRuntime.invoiceBalance(v) ? 'اتدفع ' + n + ' ج · فاضل ' + mmRuntime.invoiceBalance(v) + ' ج' : '✅ فاتورة ' + mmRuntime.supplierById(v.supplier).short + ' اتسددت كلها' + (mmRuntime.g.day > v.dueDay ? ' · العقود ترجع من بكرة' : ''), 4200);
    writeSave(); return true;
  }

function sanitizeOrder(o) {
    if (!o || typeof o !== 'object' || !o.items || typeof o.items !== 'object') return null;
    const items = Object.fromEntries(Object.entries(o.items).filter(([id,n]) => mmRuntime.IDX[id] != null && Number.isFinite(+n) && +n > 0).map(([id,n]) => [id, Math.min(1e12, Math.floor(+n))]));
    if (!Object.keys(items).length) return null;
    const out = { eta:Math.max(0, +o.eta || 0), items:items };
    if (mmRuntime.SUPPLIERS.some((x) => x.id === o.supplier)) out.supplier = o.supplier;
    if (Number.isFinite(+o.contractId)) out.contractId = +o.contractId;
    if (o.invoice && mmRuntime.SUPPLIERS.some((x) => x.id === o.invoice.supplier) && Number.isFinite(+o.invoice.id)) out.invoice = o.invoice;
    if (o.delivered) out.delivered = true;
    return out;
  }

  return {
    init() {
mmRuntime.supplierById = (id) => mmRuntime.SUPPLIERS.find((x) => x.id === id) || mmRuntime.SUPPLIERS[0];
mmRuntime.supplyRel = (id) => ensureSupply().rel[mmRuntime.supplierById(id).id];
mmRuntime.invoiceBalance = (v) => Math.max(0, Math.round(+v.total || 0) - Math.round(+v.paid || 0));
mmRuntime.supplierBlocked = (sid) => ensureSupply().invoices.some((v) => v.supplier === sid && mmRuntime.g.day > v.dueDay && mmRuntime.invoiceBalance(v) > 0);
    },
  };
}
