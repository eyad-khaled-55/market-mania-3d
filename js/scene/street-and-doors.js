// الشارع والأبواب والزجاج والمناطق.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_street(mmRuntime) {
  mmRuntime.northWallPieces = northWallPieces;
  mmRuntime.drawNorthGlass = drawNorthGlass;
  mmRuntime.drawOutsideBase = drawOutsideBase;
  mmRuntime.drawOutsideDyn = drawOutsideDyn;
  mmRuntime.drawDoorLeaves = drawDoorLeaves;
  mmRuntime.stepDoors = stepDoors;
  mmRuntime.drawNorthStreet = drawNorthStreet;

function northWallPieces() {
  const wins = mmRuntime.northWindows(), gL = mmRuntime.GATE.x - mmRuntime.GATE.half, gR = mmRuntime.GATE.x + mmRuntime.GATE.half;
  const bounds = [mmRuntime.LX0, wins[0][0], wins[0][1], gL, gR, wins[1][0], wins[1][1], mmRuntime.X1]
    .filter((x, i, a) => x >= mmRuntime.LX0 && x <= mmRuntime.X1 && a.indexOf(x) === i).sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i], b = bounds[i + 1]; if (b - a < 0.001) continue;
    const mid = (a + b) / 2;
    const kind = mid > gL && mid < gR ? 'gate' : wins.some((w) => mid > w[0] && mid < w[1]) ? 'window' : 'solid';
    const n = Math.max(1, Math.ceil((b - a) / 0.8));   // قطع صغيرة: عمق Canvas painter يفضل مظبوط من الزوايا
    for (let k = 0; k < n; k++) out.push({ a: a + (b - a) * k / n, b: a + (b - a) * (k + 1) / n, kind: kind });
  }
  return out;
}

function drawNorthGlass(g) {
    const { pushFace, label3 } = mmRuntime;
  const nz = [0, 0, -1], np = [0, 0, 1], z = mmRuntime.Z0 - 0.04;
  const pane = (a, b, y0, y1, zz) => {
    // وجهين صريحين بدل normal واحد يتقص من ناحية؛ ألفا خفيفة والزجاج في مرور الشفافية بعد المعتم
    pushFace([[b, y0, zz], [a, y0, zz], [a, y1, zz], [b, y1, zz]], nz, [190, 225, 238], [1, 1, 1], { alpha: 0.12, noedge: true });
    pushFace([[a, y0, zz], [b, y0, zz], [b, y1, zz], [a, y1, zz]], np, [190, 225, 238], [1, 1, 1], { alpha: 0.10, noedge: true });
  };
  for (const [a, b] of mmRuntime.northWindows()) {
    const n = Math.max(2, Math.round((b - a) / 1.55));
    for (let i = 0; i < n; i++) pane(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, mmRuntime.NORTH_WIN_Y[0], mmRuntime.NORTH_WIN_Y[1], z);
    for (let i = 0; i <= n; i++) mmRuntime.boxShape(a + (b - a) * i / n, (mmRuntime.NORTH_WIN_Y[0] + mmRuntime.NORTH_WIN_Y[1]) / 2, z, 0.075, mmRuntime.NORTH_WIN_Y[1] - mmRuntime.NORTH_WIN_Y[0] + 0.10, 0.13, 0, '#dfe5e8', { grad: true });
    mmRuntime.boxShape((a + b) / 2, mmRuntime.NORTH_WIN_Y[0] - 0.035, z, b - a + 0.12, 0.09, 0.16, 0, '#dfe5e8', { grad: true });
    mmRuntime.boxShape((a + b) / 2, mmRuntime.NORTH_WIN_Y[1] + 0.035, z, b - a + 0.12, 0.09, 0.16, 0, '#dfe5e8', { grad: true });
    mmRuntime.boxShape((a + b) / 2, 1.42, z, b - a, 0.045, 0.10, 0, '#cfd8dc', { noedge: true });
  }
  // بوابة ٤ ضلف: ثابتين على الجناب ومتحركين في النص بيقفلوا فعليًا مع اليافطة
  const go = mmRuntime.DS.gate.o, sh = go * 1.18;
  for (const [a, b, zz] of [[-2.38, -1.20, mmRuntime.Z0 - 0.02], [1.20, 2.38, mmRuntime.Z0 - 0.02], [-1.18 - sh, -sh, mmRuntime.Z0 + 0.05], [sh, 1.18 + sh, mmRuntime.Z0 + 0.05]]) {
    pane(a, b, 0.08, mmRuntime.GATE.h - 0.08, zz);
    mmRuntime.boxShape(a + 0.035, mmRuntime.GATE.h / 2, zz, 0.07, mmRuntime.GATE.h - 0.08, 0.09, 0, '#aeb7bf', { grad: true });
    mmRuntime.boxShape(b - 0.035, mmRuntime.GATE.h / 2, zz, 0.07, mmRuntime.GATE.h - 0.08, 0.09, 0, '#aeb7bf', { grad: true });
    mmRuntime.boxShape((a + b) / 2, 0.10, zz, b - a, 0.10, 0.09, 0, '#aeb7bf', {});
    mmRuntime.boxShape((a + b) / 2, mmRuntime.GATE.h - 0.10, zz, b - a, 0.10, 0.09, 0, '#aeb7bf', {});
    mmRuntime.boxShape((a + b) / 2, 1.08, zz, b - a - 0.12, 0.055, 0.07, 0, '#c8d0d5', { noedge: true });
  }
  // يافطة مفتوح/مغلق معلّقة على الضلفة الثابتة اليمين، وشين من جوه وبره
  { const open = !g || g.shopOpen !== false, sx = 1.79;
    mmRuntime.boxShape(sx - 0.34, 2.38, mmRuntime.Z0 + 0.02, 0.025, 0.42, 0.025, 0, '#39424c', { noedge: true });
    mmRuntime.boxShape(sx + 0.34, 2.38, mmRuntime.Z0 + 0.02, 0.025, 0.42, 0.025, 0, '#39424c', { noedge: true });
    mmRuntime.boxShape(sx, 1.88, mmRuntime.Z0 + 0.02, 0.94, 0.58, 0.055, 0, open ? '#137a4a' : '#b42318', { grad: true });
    mmRuntime.boxShape(sx, 1.88, mmRuntime.Z0 + 0.055, 0.84, 0.48, 0.012, 0, '#fffaf0', { noedge: true });
    mmRuntime.boxShape(sx, 1.88, mmRuntime.Z0 - 0.015, 0.84, 0.48, 0.012, 0, '#fffaf0', { noedge: true });
    label3([sx, 1.94, mmRuntime.Z0 + 0.07], open ? 'مفتوح' : 'مغلق', 0.30, open ? '#137a4a' : '#b42318', { plane: true, yaw: 0, w: 0.78, h: 0.34 });
    label3([sx, 1.94, mmRuntime.Z0 - 0.03], open ? 'مفتوح' : 'مغلق', 0.30, open ? '#137a4a' : '#b42318', { plane: true, yaw: Math.PI, w: 0.78, h: 0.34 });
    label3([sx, 1.66, mmRuntime.Z0 + 0.07], open ? 'OPEN' : 'CLOSED', 0.11, '#5b4a38', { plane: true, yaw: 0, w: 0.62, h: 0.14 });
    label3([sx, 1.66, mmRuntime.Z0 - 0.03], open ? 'OPEN' : 'CLOSED', 0.11, '#5b4a38', { plane: true, yaw: Math.PI, w: 0.62, h: 0.14 });
  }
}

function drawOutsideBase(g, cz) {
    const { storRect, pushFace, lightAt, label3 } = mmRuntime;
  const L = mmRuntime.LX0 - mmRuntime.SG, SR = storRect(g), R0 = SR.x0, A = SR.z0, D = SR.z1, H = mmRuntime.ROOM_H, T = mmRuntime.ROOM_T, dx = L - 1.1;
  const Q = (a, b, c, d, n, col, Lc, o) => pushFace([a, b, c, d], n, col, Lc, o || { noedge: true });
  const dayFrac = mmRuntime.clamp(1 - ((g && g.timeLeft) || mmRuntime.CONFIG.daySeconds) / mmRuntime.CONFIG.daySeconds, 0, 1);
  const sky = mmRuntime.mixc(mmRuntime.mixc([186, 222, 247], [246, 166, 105], mmRuntime.clamp((dayFrac - 0.48) / 0.34, 0, 1)), [42, 52, 92], mmRuntime.clamp((dayFrac - 0.82) / 0.18, 0, 1)), SK = [1.12, 1.12, 1.12];
  Q([L - 70, 0.0, -70], [L - 70, 0.0, 80], [L - 70, 70, 80], [L - 70, 70, -70], null, sky, SK, { mat: 4 });
  Q([L - 70, 0.0, -70], [L + 90, 0.0, -70], [L + 90, 70, -70], [L - 70, 70, -70], null, sky, SK, { mat: 4 });
  Q([L - 70, 0.0, 80], [L + 90, 0.0, 80], [L + 90, 70, 80], [L - 70, 70, 80], null, sky, SK, { mat: 4 });
  Q([L + 90, 0.0, -70], [L + 90, 0.0, 80], [L + 90, 70, 80], [L + 90, 70, -70], null, sky, SK, { mat: 4 });
  Q([L - 70, 70, -70], [L + 90, 70, -70], [L + 90, 70, 80], [L - 70, 70, 80], null, sky, SK, { mat: 4 });
  const LU = lightAt([0, 1, 0], 1.0);
  // أرض: عشب ورا، رصيف، أسفلت
  Q([L - 70, -0.03, -70], [L + 90, -0.03, -70], [L + 90, -0.03, 80], [L - 70, -0.03, 80], [0, 1, 0], [168, 166, 160], LU);
  Q([L - 70, 0.003, 3.6], [mmRuntime.LX0, 0.003, 3.6], [mmRuntime.LX0, 0.003, 8.5], [L - 70, 0.003, 8.5], [0, 1, 0], [205, 203, 196], LU);
  Q([L - 70, 0.004, mmRuntime.Z1 + 0.1], [L + 40, 0.004, mmRuntime.Z1 + 0.1], [L + 40, 0.004, mmRuntime.Z1 + 0.35], [L - 70, 0.004, mmRuntime.Z1 + 0.35], [0, 1, 0], [232, 230, 224], LU);
  Q([mmRuntime.LX0 - 0.2, 0.0045, mmRuntime.Z1 + 0.1], [mmRuntime.X1 + 6, 0.0045, mmRuntime.Z1 + 0.1], [mmRuntime.X1 + 6, 0.0045, mmRuntime.Z1 + 2.8], [mmRuntime.LX0 - 0.2, 0.0045, mmRuntime.Z1 + 2.8], [0, 1, 0], [214, 212, 206], LU);
  Q([mmRuntime.LX0 - 0.2, 0.005, mmRuntime.Z1 + 2.8], [mmRuntime.X1 + 6, 0.005, mmRuntime.Z1 + 2.8], [mmRuntime.X1 + 6, 0.005, mmRuntime.Z1 + 3.05], [mmRuntime.LX0 - 0.2, 0.005, mmRuntime.Z1 + 3.05], [0, 1, 0], [228, 226, 220], LU);
  // أسفلت الجراج
  Q([L - 70, 0.003, mmRuntime.Z1 + 3.1], [L + 90, 0.003, mmRuntime.Z1 + 3.1], [L + 90, 0.003, mmRuntime.Z1 + 10], [L - 70, 0.003, mmRuntime.Z1 + 10], [0, 1, 0], [56, 59, 65], LU);
  for (let x = L - 60; x < L + 70; x += 3.2) Q([x, 0.006, mmRuntime.Z1 + 6.4], [x + 1.6, 0.006, mmRuntime.Z1 + 6.4], [x + 1.6, 0.006, mmRuntime.Z1 + 6.52], [x, 0.006, mmRuntime.Z1 + 6.52], [0, 1, 0], [238, 226, 150], LU);
  // ===== المخزن الملحق: أوضة برة مساحة البيع، بابها الوحيد داخلي في حيطة المحل الغربية =====
  const nz = [0, 0, -1], np = [0, 0, 1], nxp = [1, 0, 0], nxm = [-1, 0, 0];
  const lRoom = 0.95, wl = (n, reg) => lightAt(n, reg);
  for (let ix = 0; ix < Math.ceil(SR.w); ix++) for (let iz = 0; iz < Math.ceil(D - A); iz++) {
    const x0 = R0 + ix, x1 = Math.min(L, x0 + 1), z0 = A + iz, z1 = Math.min(D, z0 + 1), j = (0.96 + mmRuntime.hash(ix * 5 + iz * 11) * 0.06) * lRoom;
    Q([x0 + 0.02, 0.004, z0 + 0.02], [x1 - 0.02, 0.004, z0 + 0.02], [x1 - 0.02, 0.004, z1 - 0.02], [x0 + 0.02, 0.004, z1 - 0.02], [0, 1, 0], ((ix + iz) & 1) ? [188, 194, 199] : [176, 183, 190], [LU[0] * j, LU[1] * j, LU[2] * j], { noedge: true, tex: mmRuntime.GFX_TILE ? mmRuntime.GFX_TILE.concrete : undefined, uvWorld: 1 / 1.5, rough: 0.55 });
  }
  mmRuntime.baseMode = false;   // كل حيطان المخزن معتمة بعمق حقيقي (WebGL) وقطع صغيرة لفرز Canvas
  Q([R0, H, A], [L, H, A], [L, H, D], [R0, H, D], [0, -1, 0], [240, 238, 230], [1.0, 1.0, 0.97], { noedge: true, tex: mmRuntime.GFX_TILE ? mmRuntime.GFX_TILE.ceiling : undefined, uvWorld: 1 / 1.2, rough: 0.95 });
  for (const lz of [A + 1.8, (A + D) / 2, D - 1.8]) {
    mmRuntime.boxShape((R0 + L) / 2, H - 0.035, lz - 0.54, L - R0 - 2.3, 0.05, 0.07, 0, '#c9cbc9', { rough: 0.5, metal: 0.45 });
    mmRuntime.boxShape((R0 + L) / 2, H - 0.035, lz + 0.54, L - R0 - 2.3, 0.05, 0.07, 0, '#c9cbc9', { rough: 0.5, metal: 0.45 });
  }
  for (let lx = R0 + 0.6; lx < L - 0.4; lx += 1.6)
    Q([lx, 0.008, (A + D) / 2 - 0.55], [lx + 0.8, 0.008, (A + D) / 2 - 0.55], [lx + 0.8, 0.008, (A + D) / 2 - 0.43], [lx, 0.008, (A + D) / 2 - 0.43], [0, 1, 0], [244, 196, 48], [0.95, 0.95, 0.9], { noedge: true, alpha: 0.75 });
  for (const lz of [A + 1.8, (A + D) / 2, D - 1.8]) Q([R0 + 1.2, H - 0.02, lz - 0.5], [L - 1.2, H - 0.02, lz - 0.5], [L - 1.2, H - 0.02, lz + 0.5], [R0 + 1.2, H - 0.02, lz + 0.5], [0, -1, 0], [255, 252, 238], [1.25, 1.25, 1.2]);
  const segX = (xa, xb, fn) => { const n = Math.max(1, Math.ceil(Math.abs(xb - xa) / 0.8)); for (let k = 0; k < n; k++) fn(xa + (xb - xa) * k / n, xa + (xb - xa) * (k + 1) / n); };
  const _wt = (y1) => mmRuntime.GFX_TILE ? (y1 <= 0.96 ? mmRuntime.GFX_TILE.wainscot : mmRuntime.GFX_TILE.wallPanel) : undefined;
  const wallZ = (zz, n, xa, xb, y0, y1, col) => segX(xa, xb, (u, v) => Q(n[2] > 0 ? [u, y0, zz] : [v, y0, zz], n[2] > 0 ? [v, y0, zz] : [u, y0, zz], n[2] > 0 ? [v, y1, zz] : [u, y1, zz], n[2] > 0 ? [u, y1, zz] : [v, y1, zz], n, col, wl(n, 1.0), { noedge: true, grad: true, tex: _wt(y1), uvWorld: 1 / 1.2, rough: 0.9 }));
  const wallX = (xx, n, za, zb, y0, y1, col) => segX(za, zb, (u, v) => Q(n[0] > 0 ? [xx, y0, u] : [xx, y0, v], n[0] > 0 ? [xx, y0, v] : [xx, y0, u], n[0] > 0 ? [xx, y1, v] : [xx, y1, u], n[0] > 0 ? [xx, y1, u] : [xx, y1, v], n, col, wl(n, 1.0), { noedge: true, grad: true, tex: _wt(y1), uvWorld: 1 / 1.2, rough: 0.9 }));
  // جوه: شمال وجنوب وغرب مصمتة، والشرقية المشتركة فيها فتحة الباب الداخلي بس
  wallZ(A, np, R0, L, 0, H, [231, 226, 212]); wallZ(A + 0.012, np, R0, L, 0, 0.95, [138, 150, 162]); wallZ(A + 0.014, np, R0, L, 0.95, 1.03, [42, 157, 143]);
  wallZ(D, nz, R0, L, 0, H, [231, 226, 212]); wallZ(D - 0.012, nz, R0, L, 0, 0.95, [138, 150, 162]); wallZ(D - 0.014, nz, R0, L, 0.95, 1.03, [42, 157, 143]);
  wallX(R0, nxp, A, D, 0, H, [226, 221, 207]); wallX(R0 + 0.012, nxp, A, D, 0, 0.95, [138, 150, 162]);
  wallX(L - 0.02, nxm, A, mmRuntime.FD0, 0, H, [228, 223, 209]); wallX(L - 0.02, nxm, mmRuntime.FD1, D, 0, H, [228, 223, 209]); wallX(L - 0.02, nxm, mmRuntime.FD0, mmRuntime.FD1, mmRuntime.FDH, H, [228, 223, 209]);
  // بره: جسم ملحق بالمبنى من غير أي باب أو شباك شارع
  wallZ(A - T, nz, R0 - T, L, 0, H + 0.18, [236, 235, 229]); wallZ(D + T, np, R0 - T, L, 0, H + 0.18, [236, 235, 229]);
  wallX(R0 - T, nxm, A - T, D + T, 0, H + 0.18, [232, 231, 225]);
  wallX(R0 - T - 0.012, nxm, A - T, D + T, 0, 0.5, [205, 205, 198]); wallX(R0 - T - 0.012, nxm, A - T, D + T, H - 0.24, H + 0.18, mmRuntime.hex(mmRuntime.v2Theme(g).accent));
  wallZ(D + T + 0.012, np, R0 - T, L, H - 0.24, H + 0.18, mmRuntime.hex(mmRuntime.v2Theme(g).accent)); wallZ(A - T - 0.012, nz, R0 - T, L, H - 0.24, H + 0.18, mmRuntime.hex(mmRuntime.v2Theme(g).accent));
  Q([R0 - T, H + 0.18, A - T], [L, H + 0.18, A - T], [L, H + 0.18, D + T], [R0 - T, H + 0.18, D + T], [0, 1, 0], [96, 100, 106], LU, { noedge: true });
  mmRuntime.baseMode = true;
  // ===== الواجهة الجنوبية الزجاج (الواجهة الطويلة على الشارع زي الخريطة) =====
  {
    const fsZ = mmRuntime.Z1 + 0.15, lfs = wl(np, 1.06);
    const fs = (xa, xb, y0, y1, col, o) => Q([xa, y0, fsZ], [xb, y0, fsZ], [xb, y1, fsZ], [xa, y1, fsZ], np, col, lfs, o || { noedge: true });
    // هيكل أبيض
    fs(mmRuntime.LX0, mmRuntime.X1, 0, mmRuntime.WALL_H, [244, 243, 238]);
    fs(mmRuntime.LX0, mmRuntime.X1, 0, 0.35, [213, 213, 207]);
    // شريط زجاج عريض بفواصل بيضا
    Q([mmRuntime.LX0 + 0.15, 0.45, fsZ + 0.01], [mmRuntime.X1 - 0.15, 0.45, fsZ + 0.01], [mmRuntime.X1 - 0.15, 2.5, fsZ + 0.01], [mmRuntime.LX0 + 0.15, 2.5, fsZ + 0.01], np, [198, 224, 234], [1.04, 1.06, 1.06], { noedge: true, alpha: 0.92 });
    Q([mmRuntime.LX0 + 0.35, 0.5, fsZ + 0.02], [mmRuntime.X1 - 0.6, 0.5, fsZ + 0.02], [mmRuntime.X1 - 1.3, 2.3, fsZ + 0.02], [mmRuntime.LX0 + 0.9, 2.3, fsZ + 0.02], np, [255, 255, 255], [1, 1, 1], { noedge: true, alpha: 0.14 });
    for (let mx = mmRuntime.LX0 + 0.15; mx < mmRuntime.X1 - 0.1; mx += 1.32) fs(mx, mx + 0.07, 0.35, 2.62, [240, 240, 236]);
    fs(mmRuntime.LX0, mmRuntime.X1, 1.42, 1.49, [240, 240, 236]);
    fs(mmRuntime.LX0, mmRuntime.X1, 2.55, 2.68, [240, 240, 236]);
    // لمحة بضاعة ورا الزجاج (رفوف مضيئة)
    for (let wx = mmRuntime.LX0 + 0.7; wx < mmRuntime.X1 - 1.0; wx += 2.1) {
      fs(wx, wx + 1.15, 0.6, 0.78, [226, 205, 165]);
      fs(wx + 0.1, wx + 0.45, 0.78, 1.14, [214, 84, 70]);
      fs(wx + 0.55, wx + 0.95, 0.78, 1.1, [84, 140, 96]);
      fs(wx + 0.2, wx + 1.05, 1.2, 1.38, [235, 226, 200]);
    }
    // الكورنيش الأحمر فوق الواجهة كلها
    fs(mmRuntime.LX0 - 0.05, mmRuntime.X1 + 0.05, mmRuntime.WALL_H - 0.3, mmRuntime.WALL_H, mmRuntime.hex(mmRuntime.v2Theme(g).accent));
    // لافتة المحل الكبيرة في النص
    fs(-1.8, 3.8, 2.85, 3.55, [246, 244, 238]);
    fs(-1.8, 3.8, 3.47, 3.55, mmRuntime.hex(mmRuntime.v2Theme(g).accent));
    fs(-1.8, 3.8, 2.85, 2.93, mmRuntime.hex(mmRuntime.v2Theme(g).accent));
    if (cz === 1) label3([1.0, 3.2, fsZ + 0.04], mmRuntime.v2ShopName(g), 0.40, mmRuntime.v2Theme(g).accent, { plane:true, yaw:0, w:5.25, h:0.54 });
  }
  // ===== واجهة المحل الغربية من برة: مصمتة ديناميكية، والمخزن الملحق مغطي النص =====
  mmRuntime.baseMode = false;
  { const fcX = mmRuntime.LX0 - 0.2, lf = wl(nxm, 1.05);
    const fp = (za, zb, y0, y1, col) => { const n = Math.max(1, Math.ceil(Math.abs(zb - za) / 0.8)); for (let k = 0; k < n; k++) { const u = za + (zb - za) * k / n, v = za + (zb - za) * (k + 1) / n; Q([fcX, y0, v], [fcX, y0, u], [fcX, y1, u], [fcX, y1, v], nxm, col, lf, { noedge: true, grad: true }); } };
    fp(mmRuntime.Z0, A, 0, mmRuntime.WALL_H, [244, 243, 238]); fp(D, mmRuntime.Z1, 0, mmRuntime.WALL_H, [244, 243, 238]);
    fp(mmRuntime.Z0, A, 0, 0.35, [213, 213, 207]); fp(D, mmRuntime.Z1, 0, 0.35, [213, 213, 207]);
    fp(mmRuntime.Z0, A, mmRuntime.WALL_H - 0.32, mmRuntime.WALL_H, mmRuntime.hex(mmRuntime.v2Theme(g).accent)); fp(D, mmRuntime.Z1, mmRuntime.WALL_H - 0.32, mmRuntime.WALL_H, mmRuntime.hex(mmRuntime.v2Theme(g).accent));
    // شبابيك عرض مقفولة على الحيطة (زجاج على سطح مصمت، مش باب)
    for (const [za, zb] of [[D + 0.8, mmRuntime.Z1 - 0.8]]) {
      Q([fcX - 0.02, 0.5, zb], [fcX - 0.02, 0.5, za], [fcX - 0.02, 2.35, za], [fcX - 0.02, 2.35, zb], nxm, [150, 190, 205], [1.02, 1.04, 1.04], { noedge: true });
      for (let mz = za; mz <= zb + 0.01; mz += 1.15) mmRuntime.boxShape(fcX - 0.04, 1.42, mz, 0.06, 1.95, 0.07, 0, '#e8ecec', {});
      mmRuntime.boxShape(fcX - 0.04, 2.4, (za + zb) / 2, 0.06, 0.09, zb - za + 0.1, 0, '#e8ecec', {});
      mmRuntime.boxShape(fcX - 0.04, 0.45, (za + zb) / 2, 0.06, 0.09, zb - za + 0.1, 0, '#e8ecec', {});
    }
  }
  mmRuntime.baseMode = true;
}

function drawOutsideDyn(g, cz, ov) {
    const { storRect, slotItem, pileP, label3, shadowEllipse } = mmRuntime;
  const L = mmRuntime.LX0 - mmRuntime.SG, SR = storRect(g), R0 = SR.x0, D = SR.z1;
  { // دايمًا: حيطان المخزن الديناميكية تحجبها من أي منطقة غلط
    const region2 = 0.95, stBoards = 2 + mmRuntime.lvl(g, 'store');
    for (const it of mmRuntime.pileItems(g)) {
      // خانة رف مخزن مميزة لكل صنف في الكتالوج، معروض أو لسه مالوش قسم؛
      // المستوى التاني فوق الأول، واللافتة بالأيقونة والعدد من الناحيتين
      const pp = pileP(g, it.id), px = pp[0], pz = pp[1], Y = pp[2], n = Math.ceil((g.store[it.id] || 0) / mmRuntime.E.cartonSize);
      if (!mmRuntime.sphereVisible(px, Y, pz, 0.7, 2.0)) continue;
      mmRuntime.boxShape(px, Y - 0.30, pz, 0.46, 0.04, 0.62, 0, '#a9b4bf', { region: region2, grad: true, rough: 0.45, metal: 0.55 });
      mmRuntime.boxShape(px, Y - 0.335, pz + 0.30, 0.48, 0.07, 0.045, 0, '#d96c1e', { region: region2, rough: 0.5, metal: 0.35 });
      mmRuntime.boxShape(px, Y - 0.335, pz - 0.30, 0.48, 0.07, 0.045, 0, '#d96c1e', { region: region2, rough: 0.5, metal: 0.35 });
      for (const dx2 of [-0.21, 0.21]) for (const dz2 of [-0.28, 0.28]) mmRuntime.boxShape(px + dx2, Y, pz + dz2, 0.045, 0.92, 0.045, 0, '#3f6d8e', { region: region2, rough: 0.45, metal: 0.5 });
      if (n > 0) {
        mmRuntime.boxShape(px, Y - 0.05, pz, 0.36, 0.40, 0.50, 0, '#c8955a', { region: region2, grad: true, rough: 0.9 });
        mmRuntime.boxShape(px, Y + 0.16, pz, 0.37, 0.03, 0.10, 0, '#e3d3ae', { region: region2, noedge: true }); // شريط لاصق
        mmRuntime.boxShape(px, Y - 0.05, pz + 0.255, 0.30, 0.03, 0.012, 0, '#a9743d', { region: region2, noedge: true });
        mmRuntime.boxShape(px, Y - 0.05, pz - 0.255, 0.30, 0.03, 0.012, '#a9743d', { region: region2, noedge: true });
        mmRuntime.boxShape(px, Y - 0.05, pz + 0.26, 0.22, 0.22, 0.02, 0, it.color, { region: region2 });
        mmRuntime.boxShape(px, Y - 0.05, pz - 0.26, 0.22, 0.22, 0.02, 0, it.color, { region: region2 });
        if (n >= 2) mmRuntime.boxShape(px, Y + 0.28, pz, 0.32, 0.22, 0.44, 0, '#d6a56a', { region: region2, grad: true });
      }
      for (const sd2 of [1, -1]) {
        mmRuntime.boxShape(px, Y + 0.42, pz + sd2 * 0.30, 0.42, 0.34, 0.03, 0, '#26313a', { region: region2 });
        label3([px, Y + 0.36, pz + sd2 * 0.325], it.id, 0.14, '#fff', { kind:'icon', plane:true, yaw: sd2 > 0 ? 0 : Math.PI, w:0.32, h:0.20 });
        label3([px, Y + 0.52, pz + sd2 * 0.325], n > 0 ? '‪×' + n + '‬' : 'فاضي', 0.11, n > 0 ? '#fff' : '#ffb3a3', { plane:true, yaw: sd2 > 0 ? 0 : Math.PI, w:0.34, h:0.15 });
      }
      if (Y < 1) shadowEllipse(px, pz + 0.02, 0.24, 0.36, 0.18);
    }
    mmRuntime.boxShape((R0 + L) / 2, 2.82, SR.z0 + 0.045, 1.5, 0.38, 0.05, 0, '#173d35', {}); label3([(R0 + L) / 2, 2.82, SR.z0 + 0.078], 'المخزن', 0.25, '#ffffff', { plane:true, yaw:0, w:1.35, h:0.32 });
  }
}

function drawDoorLeaves() {
    const { label3 } = mmRuntime;
  // باب واحد خشبي في فتحة الحيطة المشتركة نفسها: من المحل للمخزن الملحق، لا باب شارع تاني
  const DH = mmRuntime.FDH, A = mmRuntime.DS.shop.o * 1.85;
  const hx = mmRuntime.LX0, hz = mmRuntime.FD0 + 0.06, w = mmRuntime.FD1 - mmRuntime.FD0 - 0.12, ux = -Math.sin(A), uz = Math.cos(A), yaw = -A;
  const part = (t0, t1, y0, y1, th, col, o) => { const tm = (t0 + t1) / 2; mmRuntime.boxShape(hx + ux * tm, (y0 + y1) / 2, hz + uz * tm, th, y1 - y0, t1 - t0, yaw, col, o || { noedge: true }); };
  for (let k = 0; k < 6; k++) part(k * w / 6 + 0.008, (k + 1) * w / 6 - 0.008, 0.03, DH - 0.03, 0.07, k % 2 ? '#96622f' : '#835322', { grad: true });
  for (let k = 0; k < 6; k++) for (const gy of [0.35, 1.15, 1.95]) part(k * w / 6 + 0.05 + (k % 3) * 0.035, k * w / 6 + 0.075 + (k % 3) * 0.035, gy, gy + 0.55, 0.082, '#5e3a1a');
  part(0, w, 0.22, 0.34, 0.09, '#68401d'); part(0, w, DH - 0.36, DH - 0.24, 0.09, '#68401d'); part(0, w, 1.08, 1.16, 0.085, '#68401d');
  part(w - 0.20, w - 0.11, 0.92, 1.12, 0.14, '#d9b36c');
  // يافطة مخزن على الحيطة فوق الباب من ناحية المحل
  mmRuntime.boxShape(mmRuntime.LX0 + 0.06, 2.72, (mmRuntime.FD0 + mmRuntime.FD1) / 2, 0.07, 0.42, 1.35, 0, '#173d35', { grad: true });
  label3([mmRuntime.LX0 + 0.11, 2.72, (mmRuntime.FD0 + mmRuntime.FD1) / 2], '📦 المخزن', 0.26, '#ffffff', { plane: true, yaw: Math.PI / 2, w: 1.22, h: 0.35 });
}

function stepDoors(dt, g, actors, player) {
  const near = (o, cx, cz, r) => o && Math.abs(o.x - cx) < r && Math.abs(o.z - cz) < r;
  const mv = [].concat(actors, Object.values(g.agents || {}));
  let auto = false; for (const a of mv) if (near(a, mmRuntime.LX0, mmRuntime.ENTRY_Z, 1.6)) auto = true;
  const k = Math.min(1, dt * 7);
  mmRuntime.DS.shop.o += (((mmRuntime.DS.shop.want || auto) ? 1 : 0) - mmRuntime.DS.shop.o) * k; mmRuntime.DS.store = mmRuntime.DS.shop;
  // بوابة الشارع: مفتوحة مع اليافطة؛ وهي مغلقة بتفتح لحظيًا لخروج اللي جوه أو مرور اللاعب بس
  let pass = near(player, 0, mmRuntime.Z0, 2.4) || (g.courier && near(g.courier, 0, mmRuntime.Z0, 2.4));
  for (const a of actors) if (near(a, 0, mmRuntime.Z0, 2.4)) pass = true;
  mmRuntime.DS.gate.want = g.shopOpen !== false || pass;
  mmRuntime.DS.gate.o += ((mmRuntime.DS.gate.want ? 1 : 0) - mmRuntime.DS.gate.o) * Math.min(1, dt * 5);
  if (mmRuntime.DS.shop.o < 0.01 && !mmRuntime.DS.shop.want && !auto) mmRuntime.DS.shop.o = 0;
}

function drawNorthStreet(g) {
    const { pushFace, label3, ball } = mmRuntime;
  const Q = (a,b,c,d,n,col,o) => pushFace([a,b,c,d], n, col, [1.05,1.05,1.05], o || { noedge:true });
  const up=[0,1,0], nz=[0,0,-1];
  // رصيف المحل، طريق باتجاهين، رصيف مقابل
  Q([mmRuntime.LX0-3,0.012,mmRuntime.Z0-2.7],[mmRuntime.X1+3,0.012,mmRuntime.Z0-2.7],[mmRuntime.X1+3,0.012,mmRuntime.Z0+0.05],[mmRuntime.LX0-3,0.012,mmRuntime.Z0+0.05],up,[205,203,196]);
  Q([mmRuntime.LX0-8,0.014,mmRuntime.Z0-8.6],[mmRuntime.X1+8,0.014,mmRuntime.Z0-8.6],[mmRuntime.X1+8,0.014,mmRuntime.Z0-2.7],[mmRuntime.LX0-8,0.014,mmRuntime.Z0-2.7],up,[52,56,64]);
  Q([mmRuntime.LX0-8,0.016,mmRuntime.Z0-10.2],[mmRuntime.X1+8,0.016,mmRuntime.Z0-10.2],[mmRuntime.X1+8,0.016,mmRuntime.Z0-8.6],[mmRuntime.LX0-8,0.016,mmRuntime.Z0-8.6],up,[196,194,188]);
  for(let x=mmRuntime.LX0-7;x<mmRuntime.X1+7;x+=3) Q([x,0.022,mmRuntime.Z0-5.72],[x+1.55,0.022,mmRuntime.Z0-5.72],[x+1.55,0.022,mmRuntime.Z0-5.58],[x,0.022,mmRuntime.Z0-5.58],up,[245,220,130]);
  for(let i=0;i<7;i++){const z=mmRuntime.Z0-3.15-i*0.78;Q([-1.55,0.023,z-0.38],[1.55,0.023,z-0.38],[1.55,0.023,z],[-1.55,0.023,z],up,[238,238,232]);}
  // واجهة المحل الشمالية: نفس فتحات الشبابيك والبوابة اللي في الحيطة الداخلية بالظبط،
  // لا حيطة مصمتة ورا «زجاج» أزرق ولا سطح معتم. القطع المعتمة ديناميكية من الشارع فبتكتب عمق.
  const seg=(a,b,y0,y1,col)=>Q([b,y0,mmRuntime.Z0-0.08],[a,y0,mmRuntime.Z0-0.08],[a,y1,mmRuntime.Z0-0.08],[b,y1,mmRuntime.Z0-0.08],nz,col,{noedge:true,grad:true});
  for(const pc of northWallPieces()){
    if(pc.kind==='gate') seg(pc.a,pc.b,mmRuntime.GATE.h,mmRuntime.WALL_H,[242,240,233]);
    else if(pc.kind==='window'){ seg(pc.a,pc.b,0,mmRuntime.NORTH_WIN_Y[0],[232,231,224]); seg(pc.a,pc.b,mmRuntime.NORTH_WIN_Y[1],mmRuntime.WALL_H,[242,240,233]); }
    else seg(pc.a,pc.b,0,mmRuntime.WALL_H,[242,240,233]);
    seg(pc.a,pc.b,mmRuntime.WALL_H-0.32,mmRuntime.WALL_H,mmRuntime.hex(mmRuntime.v2Theme(g).accent));
  }
  mmRuntime.boxShape(mmRuntime.GATE.x-mmRuntime.GATE.half-0.1,mmRuntime.GATE.h/2,mmRuntime.Z0-0.12,0.2,mmRuntime.GATE.h,0.22,0,'#aeb7bf',{grad:true});
  mmRuntime.boxShape(mmRuntime.GATE.x+mmRuntime.GATE.half+0.1,mmRuntime.GATE.h/2,mmRuntime.Z0-0.12,0.2,mmRuntime.GATE.h,0.22,0,'#aeb7bf',{grad:true});
  mmRuntime.boxShape(0,3.72,mmRuntime.Z0-0.16,5.6,0.72,0.10,0,mmRuntime.v2Theme(g).accent,{grad:true});
  label3([0,3.72,mmRuntime.Z0-0.22],mmRuntime.v2ShopName(g),0.42,'#ffffff',{plane:true,yaw:Math.PI,w:5.25,h:0.60});
  mmRuntime.boxShape(0,3.22,mmRuntime.Z0-0.55,5.4,0.10,1.0,0,mmRuntime.v2Theme(g).dark,{grad:true});
  // مباني ومحلات الناحية التانية + شجر وكشافات
  const cols=['#d9b48f','#b8c7d4','#e2c9a8','#c7a6a0','#aebfa9','#d6c2dc'];
  for(let i=0;i<7;i++){
    const x=-18+i*6.2,h=5.2+(i%3)*1.3;
    mmRuntime.boxShape(x,h/2,mmRuntime.Z0-12.2,5.5,h,2.4,0,cols[i%cols.length],{grad:true});
    mmRuntime.boxShape(x,1.05,mmRuntime.Z0-10.92,4.4,2.1,0.08,0,i%2?'#31556e':'#6e3d31',{});
    for(let yy=2.8;yy<h-0.5;yy+=1.25) for(let xx=-1.7;xx<=1.7;xx+=1.7) mmRuntime.boxShape(x+xx,yy,mmRuntime.Z0-10.95,0.82,0.82,0.06,0,'#bfe0ea',{noedge:true});
  }
  // الشجر والكشافات بره منطقة الاستلام (x -13..-3.4) عشان الساحة تفضل فاضية للتسليم
  for(const x of [-14.8,8,14]){
    mmRuntime.boxShape(x,0.75,mmRuntime.Z0-2.25,0.16,1.5,0.16,0,'#6b4a2a',{});
    ball(x,1.95,mmRuntime.Z0-2.25,0.72,0.82,0.72,'#2f7d4f',{seg:8,rings:4});
  }
  for(const x of [-2.8,10.6,16.6]){
    mmRuntime.boxShape(x,1.65,mmRuntime.Z0-2.45,0.07,3.3,0.07,0,'#39424c',{});
    mmRuntime.boxShape(x,3.38,mmRuntime.Z0-2.75,0.12,0.10,0.72,0,'#39424c',{});
    ball(x,3.30,mmRuntime.Z0-3.05,0.17,0.10,0.24,'#fff3c4',{seg:7,rings:3,emis:0.45});
  }
}

  return {
    init() {
    const { storRect } = mmRuntime;
// ---------- الشارع والمخزن (أوضة برة جنب المحل) ----------
mmRuntime.ROOM_H = 3.2;
mmRuntime.ROOM_T = 0.2;
mmRuntime.RDW = 0.8;
// مخزن ملحق بمراحل storRect، برة مساحة البيع
mmRuntime.FD0 = -7.3;
mmRuntime.FD1 = -5.7;
mmRuntime.FDH = 2.35;
mmRuntime.ENV = { cz: 0, ov: false };
mmRuntime.SG = 0;
// مفيش شارع: المخزن أوضة ملحقة بالمبنى وبابها الداخلي في حيطة المحل الغربية
mmRuntime.DS = { shop: { o: 0, want: false }, store: { o: 0, want: false }, gate: { o: 1, want: true } };
mmRuntime.roomDX = () => mmRuntime.LX0 - mmRuntime.SG - 1.1;
mmRuntime.zoneOf = (x, z) => { const R = storRect(mmRuntime.CURG || {}); return z < mmRuntime.Z0 ? 3 : x >= mmRuntime.LX0 ? 0 : (z >= R.z0 - 0.15 && z < R.z1 + 0.15 && x >= R.x0 - 0.15 ? 2 : 1); };
// المحل والشارع الشمالي منطقة بصرية واحدة حوالين الزجاج الحقيقي؛ الحيطان المعتمة نفسها
// بتكتب عمق وبتحجب اللي وراها، فمش محتاجين نخفي الداخل أو الناس بالفلترة.
mmRuntime.zoneVisible = (z) => true;
// الحيطان المعتمة الديناميكية بعمق هي اللي تحجب، مش فلترة مناطق تخفي الداخل
mmRuntime.NORTH_WIN_Y = [0.42, 2.42];
mmRuntime.northWindows = () => [[mmRuntime.LX0 + 1, -3.2], [3.2, mmRuntime.X1 - 1]];
    },
  };
}
