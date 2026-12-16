// الموردون والتفاوض والعقود والفواتير والديون.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_suppliers(mmRuntime) {
  mmRuntime.supplyFresh = supplyFresh;
  mmRuntime.ensureSupply = ensureSupply;
  mmRuntime.supplierCartonPrice = supplierCartonPrice;
  mmRuntime.quantityPct = quantityPct;
  mmRuntime.quoteSupply = quoteSupply;
  mmRuntime.markLateInvoices = markLateInvoices;
  mmRuntime.debtSummary = debtSummary;
  mmRuntime.negotiationAllowed = negotiationAllowed;
  mmRuntime.negotiateSupplier = negotiateSupplier;
  mmRuntime.acceptSupplierOffer = acceptSupplierOffer;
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
    q.rel = q.rel && typeof q.rel === 'object' ? q.rel : {};
    mmRuntime.SUPPLIERS.forEach((x) => { if (!q.rel[x.id] || typeof q.rel[x.id] !== 'object') q.rel[x.id] = f.rel[x.id]; else Object.keys(f.rel[x.id]).forEach((k) => { if (q.rel[x.id][k] == null && k !== 'offer') q.rel[x.id][k] = f.rel[x.id][k]; }); });
    q.seq = Math.max(q.seq, q.contracts.concat(q.invoices).reduce((m, x) => Math.max(m, (+x.id || 0) + 1), 1));
    return q;
  }

function supplierCartonPrice(sid, it, hike) {
    const x = mmRuntime.supplierById(sid); let h = 0; const t = x.id + ':' + it.id;
    for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    const vary = 0.97 + (h % 7) * 0.01;
    return Math.max(1, Math.round(it.cost * mmRuntime.E.cartonSize * x.cat[it.cat] * vary * (hike === false ? 1 : (mmRuntime.g.costMul || 1))));
  }

function quantityPct(sid, n) { return mmRuntime.supplierById(sid).tiers.reduce((m, t) => n >= t[0] ? t[1] : m, 0); }

function quoteSupply(sid, cartons, opts) {
    opts = opts || {}; const x = mmRuntime.supplierById(sid), items = {}, prices = {};
    let n = 0, subtotal = 0, base = 0;
    Object.keys(cartons || {}).forEach((id) => {
      const q = mmRuntime.cleanQty(cartons[id]); if (!q || mmRuntime.IDX[id] == null) return;
      const it = mmRuntime.ITEMS[mmRuntime.IDX[id]], price = opts.prices && opts.prices[id] != null ? Math.round(+opts.prices[id]) : supplierCartonPrice(x.id, it, opts.hike);
      items[id] = q; prices[id] = price; n += q; subtotal += q * price; base += q * mmRuntime.E.cartonSize * it.cost;
    });
    const qtyPct = opts.qtyPct != null ? +opts.qtyPct : quantityPct(x.id, n);
    const negPct = opts.negPct != null ? +opts.negPct : mmRuntime.supplyRel(x.id).disc;
    const qtyOff = Math.round(subtotal * qtyPct / 100), negOff = Math.round((subtotal - qtyOff) * negPct / 100);
    const total = subtotal - qtyOff - negOff;
    return { supplier:x.id, items:items, prices:prices, cartons:n, kinds:Object.keys(items).length, subtotal:subtotal, qtyPct:qtyPct, qtyOff:qtyOff, negPct:negPct, negOff:negOff, total:total, base:base, extra:total - base, eta:x.eta, terms:x.terms };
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

function negotiationAllowed(sid) {
    const x = mmRuntime.supplierById(sid), r = mmRuntime.supplyRel(sid), active = ensureSupply().contracts.filter((c) => c.supplier === sid && c.active).length;
    return Math.max(0, Math.min(x.maxDisc, 2 + Math.min(3, Math.floor((r.spent || 0) / 700)) + Math.min(2, active) + Math.min(2, r.paidOnTime || 0) - Math.min(4, (r.late || 0) * 2)));
  }

function negotiateSupplier(sid, req) {
    const { toast, snd, writeSave } = mmRuntime;
    if (mmRuntime.runMode !== 'story') { toast('العقود والتفاوض في القصة بس', 2600); return false; }
    markLateInvoices(); const x = mmRuntime.supplierById(sid), r = mmRuntime.supplyRel(sid);
    if (r.lastNegDay === mmRuntime.g.day) { toast('فاوضت ' + x.name + ' النهاردة خلاص · محاولة واحدة في اليوم', 3200); return false; }
    req = Math.max(1, Math.min(x.maxDisc, Math.floor(+req) || 1)); r.lastNegDay = mmRuntime.g.day; r.offer = null;
    const allowed = negotiationAllowed(sid);
    if (req <= r.disc) toast('عندك أصلًا خصم متفاوض عليه ' + r.disc + '% من ' + x.short, 3000);
    else if (req <= allowed) { r.disc = req; snd('goal', .7); toast('🤝 ' + x.name + ' وافق على خصم ' + req + '% دائم', 4200); }
    else if (allowed > r.disc) { r.offer = allowed; toast('🤝 ' + x.short + ' رفض ' + req + '% وعرض ' + allowed + '% · اقبل العرض من كرته', 4600); }
    else toast('🙅 ' + x.short + ' رفض دلوقتي · كبّر التعامل وسدّد في الميعاد وجرّب يوم تاني', 4200);
    writeSave(); return true;
  }

function acceptSupplierOffer(sid) {
    const { snd, writeSave } = mmRuntime;
    const r = mmRuntime.supplyRel(sid); if (!r.offer) return false;
    r.disc = Math.max(r.disc, r.offer); r.offer = null; snd('goal', .7); writeSave(); return true;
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
      mmRuntime.g.orders.push({ eta:mmRuntime.supplierById(c.supplier).eta, items:items, supplier:c.supplier, contractId:c.id, invoice:inv });
      notes.push('توصيلة عقد ' + mmRuntime.supplierById(c.supplier).short + ' في الطريق');
    });
    return notes;
  }

function deliverSupplyOrder(o) {
    Object.keys(o.items || {}).forEach((id) => { mmRuntime.g.door[id] = (mmRuntime.g.door[id] || 0) + o.items[id]; });
    if (o.invoice && !ensureSupply().invoices.some((v) => v.id === o.invoice.id)) {
      ensureSupply().invoices.push(Object.assign({}, o.invoice, { paid:0 }));
      mmRuntime.g.extra += +o.invoice.extra || 0;   // فرق المورد عن التكلفة الأساسية مرة واحدة؛ السداد نقدية بس
      mmRuntime.supplyRel(o.invoice.supplier).spent += +o.invoice.total || 0;
    }
    o.items = {};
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
    const items = Object.fromEntries(Object.entries(o.items).filter(([id,n]) => mmRuntime.IDX[id] != null && Number.isFinite(+n) && +n > 0).map(([id,n]) => [id, Math.floor(+n)]));
    if (!Object.keys(items).length) return null;
    const out = { eta:Math.max(0, +o.eta || 0), items:items };
    if (mmRuntime.SUPPLIERS.some((x) => x.id === o.supplier)) out.supplier = o.supplier;
    if (Number.isFinite(+o.contractId)) out.contractId = +o.contractId;
    if (o.invoice && mmRuntime.SUPPLIERS.some((x) => x.id === o.invoice.supplier) && Number.isFinite(+o.invoice.id)) out.invoice = o.invoice;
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
