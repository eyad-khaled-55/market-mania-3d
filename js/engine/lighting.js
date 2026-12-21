// إضاءة المشهد المشتركة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_lighting(mmRuntime) {
  mmRuntime.lightAt = lightAt;
  mmRuntime.regionLight = regionLight;

// كاش إضاءة: نفس الاتجاهات بتتكرر آلاف المرات في الإطار (صناديق/أسطوانات).
// التكميم 1/256 بيغيّر النتيجة بأقل من 0.004، والناتج المشترك ما بيتعدلش.
const _lightCache = new Map();
function lightAt(n, region) {
  const q = (v) => { const r = Math.round(v * 256); return r < -512 ? 0 : r > 512 ? 1024 : r + 512; };
  const key = ((q(n[0]) * 1025 + q(n[1])) * 1025 + q(n[2])) * 128 + Math.round(region * 100);
  let out = _lightCache.get(key);
  if (!out) {
    if (_lightCache.size > 8192) _lightCache.clear();
    const kk = Math.max(0, mmRuntime.dot(n, mmRuntime.L_KEY)), kf = Math.max(0, mmRuntime.dot(n, mmRuntime.L_FILL));
    const k = (0.40 + 0.68 * kk + 0.14 * kf) * region;
    out = [k * 1.03, k * 0.995, k * (0.94 + 0.10 * kf)];
    _lightCache.set(key, out);
  }
  return out;
}

function regionLight(x) { return x < mmRuntime.X0 ? 0.95 : 1; }

  return {
    init() {
// ---------- إضاءة ----------
mmRuntime.L_KEY = mmRuntime.norm([-0.38, 0.84, 0.40]);
mmRuntime.L_FILL = mmRuntime.norm([0.62, 0.18, -0.72]);
    },
  };
}
