// النصوص ثلاثية الأبعاد والأيقونات.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_text(mmRuntime) {
  mmRuntime.projPt = projPt;
  mmRuntime.drawIcon = drawIcon;
  mmRuntime.label3 = label3;
  mmRuntime.textRatio = textRatio;

// ---------- نص في الفراغ ----------
function projPt(p) {
  const v = mmRuntime.sub(p, mmRuntime.cam.p), d = mmRuntime.dot(v, mmRuntime.cam.f);
  return { x: mmRuntime.cam.px + mmRuntime.cam.focal * mmRuntime.dot(v, mmRuntime.cam.r) / d, y: mmRuntime.cam.py - mmRuntime.cam.focal * mmRuntime.dot(v, mmRuntime.cam.u) / d, d: d, s: mmRuntime.cam.focal / d };
}

// ايکون صنف مرسومة بالكود (مش إيموجي)
function drawIcon(c, id, cx, cy, r) {
  const u = Math.max(0.6, r / 10);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  if (id === 'bread') {
    c.fillStyle = '#e8b871'; c.strokeStyle = '#a9763c'; c.lineWidth = u * 0.9;
    c.beginPath(); c.ellipse(cx, cy + r * 0.05, r * 0.95, r * 0.66, 0, 0, 6.2832); c.fill(); c.stroke();
    c.strokeStyle = '#b8834a'; c.lineWidth = u * 0.75;
    for (const dx of [-0.42, 0, 0.42]) {
      c.beginPath(); c.moveTo(cx + dx * r * 0.9, cy - r * 0.34); c.lineTo(cx + dx * r * 1.05, cy + r * 0.18); c.stroke();
    }
  } else if (id === 'milk') {
    const w = r * 0.74, h = r * 1.30;
    c.fillStyle = '#ffffff'; c.strokeStyle = '#8a9499'; c.lineWidth = u * 0.7;
    c.beginPath(); c.rect(cx - w / 2, cy - h * 0.30, w, h * 0.80); c.fill(); c.stroke();
    c.fillStyle = '#4aa3df';
    c.beginPath(); c.rect(cx - w * 0.30, cy - h * 0.48, w * 0.60, h * 0.20); c.fill(); c.stroke();
    c.beginPath(); c.rect(cx - w / 2, cy + h * 0.06, w, h * 0.18); c.fill();
  } else if (id === 'apple') {
    c.fillStyle = '#d62828'; c.strokeStyle = '#8e1b1b'; c.lineWidth = u * 0.7;
    c.beginPath(); c.arc(cx, cy + r * 0.14, r * 0.78, 0, 6.2832); c.fill(); c.stroke();
    c.strokeStyle = '#6b3e26'; c.lineWidth = u * 1.1;
    c.beginPath(); c.moveTo(cx, cy - r * 0.48); c.lineTo(cx + r * 0.10, cy - r * 0.95); c.stroke();
    c.fillStyle = '#2f9e44';
    c.beginPath(); c.ellipse(cx + r * 0.42, cy - r * 0.78, r * 0.38, r * 0.19, -0.55, 0, 6.2832); c.fill();
  } else if (id === 'cheese') {
    c.fillStyle = '#f4c430'; c.strokeStyle = '#bd8a12'; c.lineWidth = u * 0.7;
    c.beginPath(); c.moveTo(cx - r * 0.88, cy + r * 0.62); c.lineTo(cx + r * 0.92, cy + r * 0.62); c.lineTo(cx + r * 0.92, cy - r * 0.38); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d9a70f';
    for (const h of [[-0.22, 0.24, 0.17], [0.32, 0.30, 0.12], [0.46, -0.02, 0.10]]) {
      c.beginPath(); c.arc(cx + h[0] * r, cy + h[1] * r, h[2] * r, 0, 6.2832); c.fill();
    }
  } else if (id === 'lock') {
    c.strokeStyle = '#d9d2c4'; c.lineWidth = u * 1.5;
    c.beginPath(); c.arc(cx, cy - r * 0.18, r * 0.42, Math.PI, 0); c.stroke();
    c.fillStyle = '#e9dcc8'; c.strokeStyle = '#6b5a45'; c.lineWidth = u * 0.7;
    c.beginPath(); c.rect(cx - r * 0.62, cy - r * 0.18, r * 1.24, r * 0.95); c.fill(); c.stroke();
    c.fillStyle = '#6b5a45'; c.beginPath(); c.arc(cx, cy + r * 0.2, r * 0.13, 0, 6.2832); c.fill();
    c.fillRect(cx - r * 0.05, cy + r * 0.2, r * 0.1, r * 0.3);
  } else if (id === 'till') {
    c.fillStyle = '#f7f1e3'; c.strokeStyle = '#8a7a60'; c.lineWidth = u * 0.7;
    c.beginPath(); c.rect(cx - r * 0.55, cy - r * 0.85, r * 1.1, r * 1.7); c.fill(); c.stroke();
    c.strokeStyle = '#8a7a60'; c.lineWidth = u * 0.6;
    for (const k of [-0.5, -0.15, 0.2, 0.55]) { c.beginPath(); c.moveTo(cx - r * 0.3, cy + k * r); c.lineTo(cx + r * 0.3, cy + k * r); c.stroke(); }
  } else if (id === 'eggs') {
    c.fillStyle = '#fdf4de'; c.strokeStyle = '#c6ae86'; c.lineWidth = u * 0.7;
    for (const dx of [-0.42, 0.42]) {
      c.beginPath(); c.ellipse(cx + dx * r, cy + r * 0.08, r * 0.40, r * 0.56, 0, 0, 6.2832); c.fill(); c.stroke();
    }
  } else if (id !== 'choco' && mmRuntime.IDX[id] != null) {
    const it = mmRuntime.ITEMS[mmRuntime.IDX[id]];
    c.fillStyle = it.color; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = u * 0.8;
    c.beginPath(); c.arc(cx, cy, r * 0.9, 0, 6.2832); c.fill(); c.stroke();
    c.font = Math.round(r * 1.25) + 'px ' + mmRuntime.EMOJI_FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
    c.fillText(it.emoji, cx, cy + r * 0.05);
  } else {
    c.fillStyle = '#5a3420'; c.strokeStyle = '#38200f'; c.lineWidth = u * 0.7;
    c.beginPath(); c.rect(cx - r * 0.68, cy - r * 0.86, r * 1.36, r * 1.72); c.fill(); c.stroke();
    c.strokeStyle = '#8f5c3a'; c.lineWidth = u * 0.55;
    for (const k of [-0.34, 0.34]) { c.beginPath(); c.moveTo(cx + k * r, cy - r * 0.86); c.lineTo(cx + k * r, cy + r * 0.86); c.stroke(); }
    c.beginPath(); c.moveTo(cx - r * 0.68, cy); c.lineTo(cx + r * 0.68, cy); c.stroke();
  }
  c.restore();
}

function label3(p, text, sizeWorld, color, opt) {
    const { tfp } = mmRuntime;
  opt = opt || {};
  const tfA = mmRuntime.TF ? mmRuntime.TF.a : 0;
  if (mmRuntime.TF) { const _q = tfp(p[0], p[2]); p = [_q[0], p[1], _q[1]]; }
  const q = projPt(p);
  if (q.d < mmRuntime.NEAR) return;
  { // ملصق برة الشاشة خالص: ما نبنيش خامة ولا draw call ليه
    const half = Math.max((opt && opt.w) || 0, (opt && opt.h) || 0, sizeWorld * 3) * q.s / 2 + 24;
    if (q.x < -half || q.x > mmRuntime.W + half || q.y < -half || q.y > mmRuntime.H + half) return;
  }
  const kind = opt.kind || 'text', bold = opt.bold !== false;
  let pts = null, localW = 0, localH = 0, fontWorld = sizeWorld;
  if (opt.plane) {
    // لافتة حقيقية: أربع زوايا على سطح واحد، مقاسها محسوب من اللوحة والنص،
    // وتختفي من ضهرها بدل ما تلف مع الكاميرا أو تعوم قدامها.
    const yaw = (opt.yaw || 0) + tfA, c = Math.cos(yaw), sn = Math.sin(yaw);
    const axis = [c, 0, -sn], normal = [sn, 0, c];
    if (mmRuntime.dot(normal, mmRuntime.sub(mmRuntime.cam.p, p)) <= 0.015) return;
    const boardW = opt.w || 1, boardH = opt.h || 0.4;
    if (kind === 'icon') {
      fontWorld = Math.min(sizeWorld, boardW / 1.3, boardH / 1.3);
      localW = localH = 130;
    } else {
      const ratio = textRatio(String(text), bold) + 0.4;
      fontWorld = Math.min(sizeWorld, boardW / ratio, boardH / 1.5);
      localW = ratio * 100; localH = 150;
    }
    const ww = kind === 'icon' ? fontWorld * 1.3 : fontWorld * localW / 100;
    const hh = kind === 'icon' ? fontWorld * 1.3 : fontWorld * 1.5;
    const corner = (sx, sy) => [p[0] + axis[0] * sx * ww / 2, p[1] + sy * hh / 2, p[2] + axis[2] * sx * ww / 2];
    // ترتيب TRIANGLE_STRIP: شمال-فوق، يمين-فوق، شمال-تحت، يمين-تحت
    const world = [corner(-1, 1), corner(1, 1), corner(-1, -1), corner(1, -1)];
    pts = world.map(projPt);
    if (pts.some((v) => v.d <= mmRuntime.NEAR * 0.72)) return;
  }
  const t = { x: q.x, y: q.y, text: text, size: Math.max(7, fontWorld * q.s), color: color || '#3a2a1c', bold: bold, kind: kind, pat: opt.pat, qty: opt.qty, alpha: opt.alpha || 1, pts: pts, localW: localW, localH: localH };
  if (mmRuntime.GLR.on) { mmRuntime.GLR.label(t, q.d - 0.025, mmRuntime.baseMode); return; }
  mmRuntime.curList.push({ d: mmRuntime.baseMode ? 1e9 : q.d - 0.025, txt: t });
}

// كاش قياس النص: نفس الخط ونفس القياس بالضبط، بس من غير measureText كل إطار لكل ملصق.
const _trCache = new Map();
function textRatio(txt, bold) {
  const key = (bold ? '1|' : '0|') + txt;
  let r = _trCache.get(key);
  if (r === undefined) {
    mmRuntime._mtx.font = (bold ? '700 ' : '') + '100px ' + mmRuntime.EMOJI_FONT;
    r = mmRuntime._mtx.measureText(txt).width / 100;
    if (_trCache.size >= 512) _trCache.clear();
    _trCache.set(key, r);
  }
  return r;
}

  return {
    init() {
// قياس عرض النص بنفس الخط اللي بيتّرسم بيه (عشان نحسب حجم خط يدخل جوه اللوحة)
mmRuntime._mtx = document.createElement('canvas').getContext('2d');
// ---------- واجهة ----------
mmRuntime.EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif';
    },
  };
}
