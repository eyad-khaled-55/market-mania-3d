// إضاءة المشهد المشتركة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_lighting(mmRuntime) {
  mmRuntime.lightAt = lightAt;
  mmRuntime.regionLight = regionLight;

function lightAt(n, region) {
  const kk = Math.max(0, mmRuntime.dot(n, mmRuntime.L_KEY)), kf = Math.max(0, mmRuntime.dot(n, mmRuntime.L_FILL));
  const k = (0.40 + 0.68 * kk + 0.14 * kf) * region;
  return [k * 1.03, k * 0.995, k * (0.94 + 0.10 * kf)];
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
