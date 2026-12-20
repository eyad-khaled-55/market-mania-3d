// حسابات ومتجهات وألوان.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_math(mmRuntime) {
  



  return {
    init() {
// مقاس شاشة الكاشير الوهمي

// ---------- رياضة ----------
mmRuntime.sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
mmRuntime.dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
mmRuntime.cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
mmRuntime.norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
mmRuntime.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
mmRuntime.lerp = (a, b, t) => a + (b - a) * t;
mmRuntime.hex = (c) => { if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
mmRuntime.mixc = (a, b, t) => [mmRuntime.lerp(a[0], b[0], t), mmRuntime.lerp(a[1], b[1], t), mmRuntime.lerp(a[2], b[2], t)];
mmRuntime.css = (c, L) => 'rgb(' + mmRuntime.clamp(Math.round(c[0] * L[0]), 0, 255) + ',' + mmRuntime.clamp(Math.round(c[1] * L[1]), 0, 255) + ',' + mmRuntime.clamp(Math.round(c[2] * L[2]), 0, 255) + ')';
mmRuntime.rot = (p, yaw, pitch, roll) => {
  let x = p[0], y = p[1], z = p[2];
  if (roll) { const c = Math.cos(roll), s = Math.sin(roll); const nx = x * c - y * s; y = x * s + y * c; x = nx; }
  if (pitch) { const c = Math.cos(pitch), s = Math.sin(pitch); const ny = y * c - z * s; z = y * s + z * c; y = ny; }
  if (yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); const nx = x * c + z * s; z = -x * s + z * c; x = nx; }
  return [x, y, z];
};
mmRuntime.rand = (a, b) => a + Math.random() * (b - a);
mmRuntime.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
mmRuntime.hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
    },
  };
}
