// الأوجه والمواد والمصابيح والأشكال الهندسية.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_geometry(mmRuntime) {
  mmRuntime.rgbOf = rgbOf;
  mmRuntime.lampGain = lampGain;
  mmRuntime.pushFace = pushFace;
  mmRuntime.faceRGB = faceRGB;
  mmRuntime.boxShape = box;
  mmRuntime.frustum = frustum;
  mmRuntime.ball = ball;
  mmRuntime.shadowEllipse = shadowEllipse;
  mmRuntime.boxR = boxR;
  mmRuntime.cylY = cylY;

function rgbOf(c) {
  if (typeof c !== 'string') return c;
  let r = mmRuntime.hexCache[c];
  if (!r) { r = mmRuntime.hex(c); mmRuntime.hexCache[c] = r; }
  return r;
}

function lampGain(cx, cy, cz, n) {
  let gsum = 0;
  for (let i = 0; i < mmRuntime.LAMPS.length; i++) {
    if (mmRuntime.CURG && mmRuntime.CURG.maint && mmRuntime.CURG.maint.lamp === i) continue;   // اللمبة البايظة ما بتنورش في Canvas كمان
    const l = mmRuntime.LAMPS[i], dx = l[0] - cx, dy = l[1] - cy, dz = l[2] - cz;
    const d2 = dx * dx + dy * dy + dz * dz;
    let ndl = 0.55;
    if (n) ndl = Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / Math.sqrt(d2 + 1e-6));
    gsum += l[3] * (0.30 + 0.70 * ndl) / (d2 * 0.55 + 1.6);
  }
  return gsum;
}

function pushFace(wp, nrm, col, L, opt) {
  opt = opt || {};
  const n = wp.length;
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < n; i++) { const p = wp[i]; cx += p[0]; cy += p[1]; cz += p[2]; }
  cx /= n; cy /= n; cz /= n;
  const px = mmRuntime.cam.p[0], py = mmRuntime.cam.p[1], pz = mmRuntime.cam.p[2];
  if (nrm && nrm[0] * (px - cx) + nrm[1] * (py - cy) + nrm[2] * (pz - cz) <= 0) return;
  const fr = mmRuntime.cam.f, rr = mmRuntime.cam.r, uu = mmRuntime.cam.u;
  let depth = 0, maxz = -1e9;
  for (let i = 0; i < n; i++) {
    const p = wp[i], vx = p[0] - px, vy = p[1] - py, vz = p[2] - pz;
    mmRuntime._qx[i] = vx * rr[0] + vy * rr[1] + vz * rr[2];
    mmRuntime._qy[i] = vx * uu[0] + vy * uu[1] + vz * uu[2];
    const z = vx * fr[0] + vy * fr[1] + vz * fr[2];
    mmRuntime._qz[i] = z; depth += z; if (z > maxz) maxz = z;
  }
  depth /= n;
  if (mmRuntime.GLR.on ? maxz <= mmRuntime.NEAR : depth <= mmRuntime.NEAR) return;
  let flat = true;
  for (let i = 0; i < n; i++) if (wp[i][1] >= 0.03) { flat = false; break; }
  const base = mmRuntime.baseMode || opt.base || flat;
  if (mmRuntime.GLR.on) {
    // قصّ frustum للمرور الرئيسي فقط: نفس الـbuffer بيترسم في مرور الظل (dyn) والانعكاس
    // (base+dyn) بكاميرات مختلفة، فالقصّ هنا مقصور على فئات المرور الرئيسي وحده
    // (flat، وalpha غير-base — نفس تصنيف pushF). الوجه يترفض بس لو كل رؤوسه قدام
    // الـnear وإسقاطها كله برة الكادر بهامش 8px، فالصورة مطابقة حرفيًا.
    if (flat || (!base && opt.alpha !== undefined && opt.alpha < 1)) {
      const tx = (mmRuntime.W / 2 + 8) / mmRuntime.cam.focal, ty = (mmRuntime.H / 2 + 8) / mmRuntime.cam.focal;
      let lf = true, rt = true, ab = true, bl = true, ok = true;
      for (let i = 0; i < n; i++) {
        const z = mmRuntime._qz[i];
        if (z <= mmRuntime.NEAR) { ok = false; break; }
        const sx = mmRuntime._qx[i] / z, sy = mmRuntime._qy[i] / z;
        if (sx >= -tx) lf = false;
        if (sx <= tx) rt = false;
        if (sy <= ty) ab = false;
        if (sy >= -ty) bl = false;
        if (!lf && !rt && !ab && !bl) break;
      }
      if (ok && (lf || rt || ab || bl)) return;
    }
    mmRuntime.GLR.pushF(wp, nrm, col, L, opt, base, flat, depth); return;
  }
  let m = 0;
  for (let i = 0; i < n; i++) {
    const j = i + 1 === n ? 0 : i + 1;
    const az = mmRuntime._qz[i], bz = mmRuntime._qz[j];
    const ai = az >= mmRuntime.NEAR, bi = bz >= mmRuntime.NEAR;
    if (ai) { mmRuntime._ox[m] = mmRuntime._qx[i]; mmRuntime._oy[m] = mmRuntime._qy[i]; mmRuntime._oz[m] = az; m++; }
    if (ai !== bi) {
      const t = (mmRuntime.NEAR - az) / (bz - az);
      mmRuntime._ox[m] = mmRuntime._qx[i] + (mmRuntime._qx[j] - mmRuntime._qx[i]) * t; mmRuntime._oy[m] = mmRuntime._qy[i] + (mmRuntime._qy[j] - mmRuntime._qy[i]) * t; mmRuntime._oz[m] = mmRuntime.NEAR; m++;
    }
  }
  if (m < 3) return;
  let f;
  if (mmRuntime.fpN < mmRuntime.facePool.length) f = mmRuntime.facePool[mmRuntime.fpN]; else { f = { s: [] }; mmRuntime.facePool.push(f); }
  const s = f.s; s.length = 0;
  let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
  const pcx = mmRuntime.cam.px, pcy = mmRuntime.cam.py, fo = mmRuntime.cam.focal;
  for (let i = 0; i < m; i++) {
    const x = pcx + fo * mmRuntime._ox[i] / mmRuntime._oz[i], y = pcy - fo * mmRuntime._oy[i] / mmRuntime._oz[i];
    s.push(x, y);
    if (x < mnx) mnx = x; if (x > mxx) mxx = x;
    if (y < mny) mny = y; if (y > mxy) mxy = y;
  }
  // برة الشاشة خالص أو أصغر من نقطة: ما نرسمهوش
  if (mxx < -4 || mnx > mmRuntime.W + 4 || mxy < -4 || mny > mmRuntime.H + 4) return;
  if ((mxx - mnx) < 0.35 && (mxy - mny) < 0.35) return;
  mmRuntime.fpN++;
  f.d = base ? 1e9 : depth + (opt.bias || 0);
  f.c = rgbOf(col); f.L = L;
  f.g = (mxy - mny) > 7 ? (opt.grad ? 0.80 : (nrm && Math.abs(nrm[1]) < 0.5 && (mxy - mny) > 12 ? 0.9 : 0)) : 0;
  f.up = !!(nrm && nrm[1] > 0.8 && (mxx - mnx) > 9 && (mxy - mny) > 4);
  f.y0 = mny; f.y1 = mxy; f.w = mxx - mnx; f.h = mxy - mny;
  f.a = opt.alpha === undefined ? 1 : opt.alpha;
  f.em = opt.emis || 0;
  f.txt = null;
  f.lg = f.em ? 0 : lampGain(cx, cy, cz, nrm);
  f.fg = Math.min(0.20, Math.max(0, (depth - 7) / 60));
  f.ed = opt.noedge ? 0 : 1;
  mmRuntime.curList.push(f);
}

function faceRGB(f, k) {
  const L = f.L, c = f.c, lg = f.lg * 0.62;
  let r = c[0] * (L[0] * k + lg * 1.0), g2 = c[1] * (L[1] * k + lg * 0.88), b = c[2] * (L[2] * k + lg * 0.66);
  if (f.em) { r += f.em * 255; g2 += f.em * 255; b += f.em * 255; }
  const fg = f.fg;
  if (fg > 0.001) { r += (mmRuntime.FOG[0] - r) * fg; g2 += (mmRuntime.FOG[1] - g2) * fg; b += (mmRuntime.FOG[2] - b) * fg; }
  return 'rgb(' + (r < 0 ? 0 : r > 255 ? 255 : r | 0) + ',' + (g2 < 0 ? 0 : g2 > 255 ? 255 : g2 | 0) + ',' + (b < 0 ? 0 : b > 255 ? 255 : b | 0) + ')';
}

function box(cx, cy, cz, sx, sy, sz, yaw, col, opt) {
    const { tfp, tfa, regionLight, lightAt } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; yaw = tfa(yaw); }
  opt = opt || {};
  const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
  const hx = sx / 2, hy = sy / 2, hz = sz / 2, V = [];
  for (let i = 0; i < 8; i++) {
    const lx = (i & 1 ? hx : -hx), ly = (i & 2 ? hy : -hy), lz = (i & 4 ? hz : -hz);
    V.push([cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c]);
  }
  const region = opt.region === undefined ? regionLight(cx) : opt.region;
  for (const f of mmRuntime.BOX_FACES) {
    if (f.n[1] < 0 && !opt.bottom) continue;
    const wn = [f.n[0] * c + f.n[2] * s, f.n[1], -f.n[0] * s + f.n[2] * c];
    pushFace([V[f.i[0]], V[f.i[1]], V[f.i[2]], V[f.i[3]]], wn, col, lightAt(wn, region), { grad: opt.grad && f.n[1] === 0, stroke: opt.stroke, alpha: opt.alpha, emis: opt.emis, bias: opt.bias, noedge: opt.noedge });
  }
}

// شكل مخروطي (للجسم والأرجل): قاعدة أكبر أو أصغر من القمة
function frustum(cx, cy, cz, sxB, szB, sxT, szT, sy, yaw, col, opt) {
    const { tfp, tfa, regionLight, lightAt } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; yaw = tfa(yaw); }
  opt = opt || {};
  const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
  const yb = cy - sy / 2, yt = cy + sy / 2;
  const V = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [ux, uz] of corners) V.push([cx + ux * sxB / 2 * c + uz * szB / 2 * s, yb, cz - ux * sxB / 2 * s + uz * szB / 2 * c]);
  for (const [ux, uz] of corners) V.push([cx + ux * sxT / 2 * c + uz * szT / 2 * s, yt, cz - ux * sxT / 2 * s + uz * szT / 2 * c]);
  const region = opt.region === undefined ? regionLight(cx) : opt.region;
  const sides = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  for (const q of sides) {
    const pts = [V[q[0]], V[q[1]], V[q[2]], V[q[3]]];
    const nn = mmRuntime.norm(mmRuntime.cross(mmRuntime.sub(pts[1], pts[0]), mmRuntime.sub(pts[2], pts[0])));
    const mid = [(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2, (pts[0][2] + pts[2][2]) / 2];
    const outward = mmRuntime.dot(nn, mmRuntime.sub(mid, [cx, cy, cz])) > 0 ? nn : [-nn[0], -nn[1], -nn[2]];
    pushFace(pts, outward, col, lightAt(outward, region), { grad: opt.grad, stroke: opt.stroke });
  }
  const top = [V[4], V[5], V[6], V[7]];
  pushFace(top, [0, 1, 0], col, lightAt([0, 1, 0], region), {});
  if (opt.bottom) pushFace([V[3], V[2], V[1], V[0]], [0, -1, 0], col, lightAt([0, -1, 0], region), {});
}

// كورة/بيضة مبسطة
function ball(cx, cy, cz, rx, ry, rz, col, opt) {
    const { tfp, regionLight, lightAt } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; }
  opt = opt || {};
  const seg = Math.round((opt.seg || 9) * 1.7), rings = Math.round((opt.rings || 4) * 1.8);
  const lat0 = opt.lat0 === undefined ? -Math.PI / 2 : opt.lat0;
  const lat1 = opt.lat1 === undefined ? Math.PI / 2 : opt.lat1;
  const region = opt.region === undefined ? regionLight(cx) : opt.region;
  const pt = (i, j) => {
    const lon = (i / seg) * Math.PI * 2, lat = lat0 + (lat1 - lat0) * (j / rings);
    const cl = Math.cos(lat), sl = Math.sin(lat);
    return [cx + Math.cos(lon) * cl * rx, cy + sl * ry, cz + Math.sin(lon) * cl * rz];
  };
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < seg; i++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
      const mid = [(a[0] + b[0] + c[0] + d[0]) / 4 - cx, (a[1] + b[1] + c[1] + d[1]) / 4 - cy, (a[2] + b[2] + c[2] + d[2]) / 4 - cz];
      const nn = mmRuntime.norm([mid[0] / (rx * rx), mid[1] / (ry * ry), mid[2] / (rz * rz)]);
      pushFace([a, b, c, d], nn, col, lightAt(nn, region), { grad: opt.grad, stroke: opt.stroke, emis: opt.emis, bias: opt.bias, noedge: opt.noedge });
    }
  }
}

// ظل ناعم على الأرض (3 طبقات)
function shadowEllipse(cx, cz, rx, rz, alpha) {
    const { tfp } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; }
  const n = 20, ring = (k, a) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; pts.push([cx + Math.cos(t) * rx * k, 0.012, cz + Math.sin(t) * rz * k]); }
    pushFace(pts, null, [0, 0, 0], [1, 1, 1], { alpha: a });
  };
  if (mmRuntime.GLR.on) { ring(1.2, alpha * 0.30); ring(0.8, alpha * 0.55); return; }
  ring(1.30, alpha * 0.22);
  ring(1.14, alpha * 0.32);
  ring(0.98, alpha * 0.42);
  ring(0.82, alpha * 0.5);
  ring(0.64, alpha * 0.6);
  ring(0.44, alpha * 0.7);
}

// صندوق بأي زاوية (لما الأطراف تتلوى)
function boxR(cx, cy, cz, sx, sy, sz, yaw, pitch, roll, col, opt) {
    const { tfp, tfa, regionLight, lightAt } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; yaw = tfa(yaw); }
  opt = opt || {};
  const hx = sx / 2, hy = sy / 2, hz = sz / 2, V = [];
  for (let i = 0; i < 8; i++) {
    const r = mmRuntime.rot([(i & 1 ? hx : -hx), (i & 2 ? hy : -hy), (i & 4 ? hz : -hz)], yaw || 0, pitch || 0, roll || 0);
    V.push([cx + r[0], cy + r[1], cz + r[2]]);
  }
  const region = opt.region === undefined ? regionLight(cx) : opt.region;
  for (const f of mmRuntime.BOX_FACES) {
    if (f.n[1] < 0 && !opt.bottom) continue;
    const wn = mmRuntime.rot(f.n, yaw || 0, pitch || 0, roll || 0);
    pushFace([V[f.i[0]], V[f.i[1]], V[f.i[2]], V[f.i[3]]], wn, col, lightAt(wn, region), { grad: opt.grad && Math.abs(f.n[1]) > 0.5, stroke: opt.stroke, alpha: opt.alpha, emis: opt.emis, bias: opt.bias, noedge: opt.noedge });
  }
}

// أسطوانة رأسية ناعمة (علب وزجاجات): ضلوع كتير + غطاء
function cylY(cx, cy, cz, rb, rt, h, col, opt) {
    const { tfp, regionLight, lightAt } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; }
  opt = opt || {};
  const seg = opt.seg || 24, region = opt.region === undefined ? regionLight(cx) : opt.region;
  const yb = cy, yt = cy + h;
  const P = (i, r, y) => { const a = i / seg * Math.PI * 2; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
  for (let i = 0; i < seg; i++) {
    const am = (i + 0.5) / seg * Math.PI * 2, nn = [Math.cos(am), 0.15 * (rb - rt) / Math.max(h, 1e-3) * 4, Math.sin(am)];
    pushFace([P(i, rb, yb), P(i + 1, rb, yb), P(i + 1, rt, yt), P(i, rt, yt)], nn, col, lightAt(nn, region), { grad: opt.grad, noedge: true, bias: opt.bias });
  }
  if (!opt.notop) { const top = []; for (let i = 0; i < seg; i++) top.push(P(i, rt, yt)); pushFace(top.reverse(), [0, 1, 0], opt.topCol || col, lightAt([0, 1, 0], region), { bias: opt.bias }); }
}

  return {
    init() {
// ---------- الأوجه ----------
mmRuntime.faces = [];
mmRuntime.bgFaces = [];
mmRuntime.curList = mmRuntime.faces;
mmRuntime.texts = [];
mmRuntime.baseMode = false;
// أوجه معاد استخدامها (من غير ما نعمل كائنات جديدة كل فريم)
mmRuntime.facePool = [];
mmRuntime.fpN = 0;
mmRuntime._ox = new Float64Array(40);
mmRuntime._oy = new Float64Array(40);
mmRuntime._oz = new Float64Array(40);
mmRuntime._qx = new Float64Array(40);
mmRuntime._qy = new Float64Array(40);
mmRuntime._qz = new Float64Array(40);
mmRuntime.hexCache = Object.create(null);
// نجف المحل: كل لمبة بتنور اللي حواليها
mmRuntime.LAMPS = [];
[[-14,-10],[-6,-10],[0,-6],[-14,-3],[-6,-3],[6,-8],[13,-8],[-8,6],[2,8],[12,8]].forEach((q) => mmRuntime.LAMPS.push([q[0], 3.1, q[1], 0.9]));
mmRuntime.FOG = [150, 128, 100];
// لون الوش بعد الإضاءة (لمبات + ضباب خفيف)
mmRuntime._fc = [0, 0, 0];
mmRuntime.BOX_FACES = [
  { i: [1, 3, 7, 5], n: [1, 0, 0] }, { i: [0, 2, 6, 4], n: [-1, 0, 0] },
  { i: [2, 3, 7, 6], n: [0, 1, 0] }, { i: [4, 5, 7, 6], n: [0, 0, 1] },
  { i: [0, 1, 3, 2], n: [0, 0, -1] }, { i: [0, 1, 5, 4], n: [0, -1, 0] },
];
mmRuntime.vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
mmRuntime.vmid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
mmRuntime.wbox = box;
    },
  };
}
