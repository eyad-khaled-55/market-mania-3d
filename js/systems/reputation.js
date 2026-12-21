// السمعة والتقييمات.
// Phase 1: نُقل من الملف الأصلي من غير تغيير منطق أو أرقام؛ الحالة المشتركة عبر mmRuntime.
export function install_reputation(mmRuntime) {
  mmRuntime.v2Stars = v2Stars;
  mmRuntime.v2Review = v2Review;
  mmRuntime.v2SaleRep = v2SaleRep;

function v2Stars(n) { const f = Math.round(n); return '★'.repeat(f) + '☆'.repeat(Math.max(0, 5 - f)); }

function v2Review(delta, text) {
    const { ensureV2 } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    const d = mmRuntime.clamp(delta, -0.18, 0.12);
    v.rep = mmRuntime.clamp(v.rep + d, 1, 5); v.repDay += d;
    if (text && Math.abs(d) >= 0.025) { v.reviews.push({ s: mmRuntime.clamp(Math.round(v.rep + d * 8), 1, 5), t: text }); v.reviews = v.reviews.slice(-8); }
  }

function v2SaleRep(c, lines) {
    const { ensureV2 } = mmRuntime;
    if (!c || !lines || !lines.length) return;
    let ratio = 0, n = 0;
    lines.forEach((l) => { const q = l.q != null ? l.q : l.qty || 1; const p = Number.isFinite(+l.p) && +l.p > 0 ? +l.p : mmRuntime.priceOf(l.id); ratio += (p / mmRuntime.refOf(l.id)) * q; n += q; });   // G9: سمعة السعر بالسعر المثبت المدفوع فعلًا
    ratio /= Math.max(1, n);
    const wait = c.patience >= 70 ? 0.035 : c.patience >= 38 ? 0.012 : -0.035;
    const price = ratio <= 0.95 ? 0.035 : ratio <= 1.18 ? 0.012 : ratio <= 1.45 ? -0.025 : -0.06;
    const dirt = ensureV2(mmRuntime.g).dirt.length >= 3 ? -0.025 : 0;
    v2Review(wait + price + dirt, wait + price + dirt >= 0.045 ? 'خدمة سريعة وسعر معقول' : wait + price + dirt <= -0.045 ? 'الانتظار أو السعر محتاجين تحسين' : '');
  }

  return {
    init() {
    },
  };
}
