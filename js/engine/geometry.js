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
  mmRuntime.sphereVisible = sphereVisible;

// قصّ frustum محافظ: الوجه/الجسم يترفض بس لو كل نقاطه برة نفس مستوى من
// مستويات الكادر. في WebGL نفس الهندسة بتخدم الظل (dyn) والانعكاس الأرضي
// (base+dyn)، فالرفض لازم يكون برة الرئيسي (بهامش إلقاء الظل للـdyn)
// وبرة كادر المرآة معًا، وإلا الظل/الانعكاس يختفي من الصورة.
function outsidePlanes(n, tx, ty, m, mirror) {
  const r1 = mmRuntime.cam.r[1], u1 = mmRuntime.cam.u[1], f1 = mmRuntime.cam.f[1];
  let lf = true, rt = true, ab = true, bl = true, bh = true;
  for (let i = 0; i < n; i++) {
    let x = mmRuntime._qx[i], y = mmRuntime._qy[i], z = mmRuntime._qz[i];
    if (mirror) { const d2 = 2 * mmRuntime._vy[i]; x -= d2 * r1; y -= d2 * u1; z -= d2 * f1; }
    if (x >= -tx * z - m) lf = false;
    if (x <= tx * z + m) rt = false;
    if (y <= ty * z + m) ab = false;
    if (y >= -ty * z - m) bl = false;
    if (z >= mmRuntime.NEAR - m) bh = false;
    if (!lf && !rt && !ab && !bl && !bh) return false;
  }
  return lf || rt || ab || bl || bh;
}

// جسم كامل (رف/شخص/كومة) برة الكادر والمرآة وهامش الظل؟ margin للظل بس.
function sphereVisible(cx, cy, cz, rad, margin) {
  const cam = mmRuntime.cam;
  const vx = cx - cam.p[0], vy = cy - cam.p[1], vz = cz - cam.p[2];
  const x = vx * cam.r[0] + vy * cam.r[1] + vz * cam.r[2];
  const y = vx * cam.u[0] + vy * cam.u[1] + vz * cam.u[2];
  const z = vx * cam.f[0] + vy * cam.f[1] + vz * cam.f[2];
  const tx = (mmRuntime.W / 2 + 8) / cam.focal, ty = (mmRuntime.H / 2 + 8) / cam.focal;
  const rx = rad * Math.sqrt(1 + tx * tx), ry = rad * Math.sqrt(1 + ty * ty);
  const m = margin || 0;
  const outMain = x < -tx * z - rx - m || x > tx * z + rx + m ||
    y > ty * z + ry + m || y < -ty * z - ry - m || z < mmRuntime.NEAR - rad - m;
  if (!outMain) return true;
  if (!mmRuntime.GLR.on) return false;   // Canvas: مفيش مرور انعكاس
  const d2 = 2 * vy;
  const mx = x - d2 * cam.r[1], my = y - d2 * cam.u[1], mz = z - d2 * cam.f[1];
  const outMirror = mx < -tx * mz - rx || mx > tx * mz + rx ||
    my > ty * mz + ry || my < -ty * mz - ry || mz < mmRuntime.NEAR - rad;
  return !outMirror;
}

// scratch معاد استخدامه لبناء الأشكال: pushFace بيستهلك النقاط فورًا
// (نسخ للإسقاط في Canvas وللـbuffer في WebGL) فمفيش احتفاظ بالمرجع.
const _V8 = Array.from({length:8},()=>[0,0,0]);
const _pts4 = [[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
const _wn = [0,0,0];
const _ring = Array.from({length:32},()=>[0,0,0]);
const _grid = [];
const _BLACK = [0, 0, 0], _ONE3 = [1, 1, 1];
function _gp(i){ while(_grid.length<=i) _grid.push([0,0,0]); return _grid[i]; }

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
    mmRuntime._qz[i] = z; mmRuntime._vy[i] = vy; depth += z; if (z > maxz) maxz = z;
  }
  depth /= n;
  if (mmRuntime.GLR.on ? maxz <= mmRuntime.NEAR : depth <= mmRuntime.NEAR) return;
  let flat = true;
  for (let i = 0; i < n; i++) if (wp[i][1] >= 0.03) { flat = false; break; }
  const base = mmRuntime.baseMode || opt.base || flat;
  const tx = (mmRuntime.W / 2 + 8) / mmRuntime.cam.focal, ty = (mmRuntime.H / 2 + 8) / mmRuntime.cam.focal;
  if (mmRuntime.GLR.on) {
    // قصّ frustum لكل الفئات مع احترام المرورات التانية (نفس تصنيف pushF):
    // flat وalpha غير-base للرئيسي بس؛ base للرئيسي+الانعكاس؛ dyn للظل+
    // الانعكاس+الرئيسي، فهامش 2.6م بيغطي إلقاء ظل جسم برة الكادر لجوه.
    if (flat || (!base && opt.alpha !== undefined && opt.alpha < 1)) {
      if (outsidePlanes(n, tx, ty, 0, false)) return;
    } else if (outsidePlanes(n, tx, ty, base ? 0.02 : 2.6, false) &&
               outsidePlanes(n, tx, ty, 0.02, true)) return;
    mmRuntime.GLR.pushF(wp, nrm, col, L, opt, base, flat, depth); return;
  }
  // Canvas: مرور واحد، فالقصّ قبل القصّ عند الـnear والإسقاط بيوفّر بناء الوجه كله.
  if (outsidePlanes(n, tx, ty, 0.02, false)) return;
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
  const hx = sx / 2, hy = sy / 2, hz = sz / 2, V = _V8;
  for (let i = 0; i < 8; i++) {
    const lx = (i & 1 ? hx : -hx), ly = (i & 2 ? hy : -hy), lz = (i & 4 ? hz : -hz);
    V[i][0] = cx + lx * c + lz * s; V[i][1] = cy + ly; V[i][2] = cz - lx * s + lz * c;
  }
  const region = opt.region === undefined ? regionLight(cx) : opt.region;
  for (const f of mmRuntime.BOX_FACES) {
    if (f.n[1] < 0 && !opt.bottom) continue;
    _wn[0] = f.n[0] * c + f.n[2] * s; _wn[1] = f.n[1]; _wn[2] = -f.n[0] * s + f.n[2] * c;
    _pts4[0] = V[f.i[0]]; _pts4[1] = V[f.i[1]]; _pts4[2] = V[f.i[2]]; _pts4[3] = V[f.i[3]];
    pushFace(_pts4, _wn, col, lightAt(_wn, region), { grad: opt.grad && f.n[1] === 0, stroke: opt.stroke, alpha: opt.alpha, emis: opt.emis, bias: opt.bias, noedge: opt.noedge, mat: opt.mat, rough: opt.rough, metal: opt.metal, tex: opt.tex, uvWorld: opt.uvWorld });
  }
}

// شكل مخروطي (للجسم والأرجل): قاعدة أكبر أو أصغر من القمة
function frustum(cx, cy, cz, sxB, szB, sxT, szT, sy, yaw, col, opt) {
    const { tfp, tfa, regionLight, lightAt } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; yaw = tfa(yaw); }
  opt = opt || {};
  const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0);
  const yb = cy - sy / 2, yt = cy + sy / 2;
  const V = _V8;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corners.forEach(([ux, uz], i) => { V[i][0] = cx + ux * sxB / 2 * c + uz * szB / 2 * s; V[i][1] = yb; V[i][2] = cz - ux * sxB / 2 * s + uz * szB / 2 * c; });
  corners.forEach(([ux, uz], i) => { V[i + 4][0] = cx + ux * sxT / 2 * c + uz * szT / 2 * s; V[i + 4][1] = yt; V[i + 4][2] = cz - ux * sxT / 2 * s + uz * szT / 2 * c; });
  const region = opt.region === undefined ? regionLight(cx) : opt.region;
  const sides = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  for (const q of sides) {
    _pts4[0] = V[q[0]]; _pts4[1] = V[q[1]]; _pts4[2] = V[q[2]]; _pts4[3] = V[q[3]];
    const a = _pts4[0], b = _pts4[1], d = _pts4[2];
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = d[0] - a[0], e2y = d[1] - a[1], e2z = d[2] - a[2];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const il = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= il; ny *= il; nz *= il;
    const mx = (a[0] + d[0]) / 2 - cx, my = (a[1] + d[1]) / 2 - cy, mz = (a[2] + d[2]) / 2 - cz;
    const sg = (nx * mx + ny * my + nz * mz) > 0 ? 1 : -1;
    _wn[0] = nx * sg; _wn[1] = ny * sg; _wn[2] = nz * sg;
    pushFace(_pts4, _wn, col, lightAt(_wn, region), { grad: opt.grad, stroke: opt.stroke, alpha: opt.alpha, emis: opt.emis, mat: opt.mat, rough: opt.rough, metal: opt.metal, tex: opt.tex, uvWorld: opt.uvWorld });
  }
  _pts4[0] = V[4]; _pts4[1] = V[5]; _pts4[2] = V[6]; _pts4[3] = V[7];
  _wn[0] = 0; _wn[1] = 1; _wn[2] = 0;
  pushFace(_pts4, _wn, col, lightAt(_wn, region), {});
  if (opt.bottom) { _pts4[0] = V[3]; _pts4[1] = V[2]; _pts4[2] = V[1]; _pts4[3] = V[0]; _wn[1] = -1; pushFace(_pts4, _wn, col, lightAt(_wn, region), {}); }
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
  const W1 = seg + 1;
  for (let j = 0; j <= rings; j++) {
    const lat = lat0 + (lat1 - lat0) * (j / rings), cl = Math.cos(lat), sl = Math.sin(lat);
    for (let i = 0; i <= seg; i++) {
      const lon = (i / seg) * Math.PI * 2, p = _gp(j * W1 + i);
      p[0] = cx + Math.cos(lon) * cl * rx; p[1] = cy + sl * ry; p[2] = cz + Math.sin(lon) * cl * rz;
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < seg; i++) {
      const a = _gp(j * W1 + i), b = _gp(j * W1 + i + 1), c = _gp((j + 1) * W1 + i + 1), d = _gp((j + 1) * W1 + i);
      let nx = ((a[0] + b[0] + c[0] + d[0]) / 4 - cx) / (rx * rx);
      let ny = ((a[1] + b[1] + c[1] + d[1]) / 4 - cy) / (ry * ry);
      let nz = ((a[2] + b[2] + c[2] + d[2]) / 4 - cz) / (rz * rz);
      const il = 1 / (Math.hypot(nx, ny, nz) || 1);
      _wn[0] = nx * il; _wn[1] = ny * il; _wn[2] = nz * il;
      _pts4[0] = a; _pts4[1] = b; _pts4[2] = c; _pts4[3] = d;
      pushFace(_pts4, _wn, col, lightAt(_wn, region), { grad: opt.grad, stroke: opt.stroke, alpha: opt.alpha, emis: opt.emis, bias: opt.bias, noedge: opt.noedge, mat: opt.mat, rough: opt.rough, metal: opt.metal, tex: opt.tex, uv: opt.tex !== undefined ? [[i/seg, j/rings],[(i+1)/seg, j/rings],[(i+1)/seg,(j+1)/rings],[i/seg,(j+1)/rings]] : undefined });
    }
  }
}

// ظل ناعم على الأرض (3 طبقات)
function shadowEllipse(cx, cz, rx, rz, alpha) {
    const { tfp } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; }
  const n = 20, ring = (k, a) => {
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, p = _ring[i]; p[0] = cx + Math.cos(t) * rx * k; p[1] = 0.012; p[2] = cz + Math.sin(t) * rz * k; }
    pushFace(_ring.slice(0, n), null, _BLACK, _ONE3, { alpha: a });
  };
  if (mmRuntime.GLR.on) { ring(1.2, alpha * 0.30); ring(0.8, alpha * 0.55); return; }
  if ((mmRuntime.qLevel || 0) >= 2) { ring(1.14, alpha * 0.32); ring(0.82, alpha * 0.5); ring(0.5, alpha * 0.65); return; }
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
  const hx = sx / 2, hy = sy / 2, hz = sz / 2, V = _V8;
  const rotInto = (x, y, z, out) => {
    if (roll) { const c = Math.cos(roll), s2 = Math.sin(roll), nx = x * c - y * s2; y = x * s2 + y * c; x = nx; }
    if (pitch) { const c = Math.cos(pitch), s2 = Math.sin(pitch), ny = y * c - z * s2; z = y * s2 + z * c; y = ny; }
    if (yaw) { const c = Math.cos(yaw), s2 = Math.sin(yaw), nx = x * c + z * s2; z = -x * s2 + z * c; x = nx; }
    out[0] = x; out[1] = y; out[2] = z;
  };
  for (let i = 0; i < 8; i++) {
    rotInto((i & 1 ? hx : -hx), (i & 2 ? hy : -hy), (i & 4 ? hz : -hz), V[i]);
    V[i][0] += cx; V[i][1] += cy; V[i][2] += cz;
  }
  const region = opt.region === undefined ? regionLight(cx) : opt.region;
  for (const f of mmRuntime.BOX_FACES) {
    if (f.n[1] < 0 && !opt.bottom) continue;
    rotInto(f.n[0], f.n[1], f.n[2], _wn);
    _pts4[0] = V[f.i[0]]; _pts4[1] = V[f.i[1]]; _pts4[2] = V[f.i[2]]; _pts4[3] = V[f.i[3]];
    pushFace(_pts4, _wn, col, lightAt(_wn, region), { grad: opt.grad && Math.abs(f.n[1]) > 0.5, stroke: opt.stroke, alpha: opt.alpha, emis: opt.emis, bias: opt.bias, noedge: opt.noedge, mat: opt.mat, rough: opt.rough, metal: opt.metal, tex: opt.tex, uvWorld: opt.uvWorld });
  }
}

// أسطوانة رأسية ناعمة (علب وزجاجات): ضلوع كتير + غطاء
function cylY(cx, cy, cz, rb, rt, h, col, opt) {
    const { tfp, regionLight, lightAt } = mmRuntime;
  if (mmRuntime.TF) { const _q = tfp(cx, cz); cx = _q[0]; cz = _q[1]; }
  opt = opt || {};
  const seg = opt.seg || 24, region = opt.region === undefined ? regionLight(cx) : opt.region;
  const yb = cy, yt = cy + h;
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const pb = _gp(i * 2), pt2 = _gp(i * 2 + 1);
    pb[0] = cx + ca * rb; pb[1] = yb; pb[2] = cz + sa * rb;
    pt2[0] = cx + ca * rt; pt2[1] = yt; pt2[2] = cz + sa * rt;
  }
  for (let i = 0; i < seg; i++) {
    const am = (i + 0.5) / seg * Math.PI * 2;
    _wn[0] = Math.cos(am); _wn[1] = 0.15 * (rb - rt) / Math.max(h, 1e-3) * 4; _wn[2] = Math.sin(am);
    _pts4[0] = _gp(i * 2); _pts4[1] = _gp(i * 2 + 2); _pts4[2] = _gp(i * 2 + 3); _pts4[3] = _gp(i * 2 + 1);
    pushFace(_pts4, _wn, col, lightAt(_wn, region), { grad: opt.grad, alpha: opt.alpha, emis: opt.emis, noedge: true, bias: opt.bias, mat: opt.mat, rough: opt.rough, metal: opt.metal, tex: opt.tex, uv: opt.tex !== undefined ? [[i/seg*(opt.uvRepeat||1),0],[(i+1)/seg*(opt.uvRepeat||1),0],[(i+1)/seg*(opt.uvRepeat||1),1],[i/seg*(opt.uvRepeat||1),1]] : undefined });
  }
  if (!opt.notop) {
    const top = [];
    for (let i = seg - 1; i >= 0; i--) top.push(_gp(i * 2 + 1));
    _wn[0] = 0; _wn[1] = 1; _wn[2] = 0;
    pushFace(top, _wn, opt.topCol || col, lightAt(_wn, region), { bias: opt.bias, mat: opt.mat, rough: opt.rough, metal: opt.metal, tex: opt.topTex });
  }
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
mmRuntime._vy = new Float64Array(40);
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
