// بيئة المحل والمخزن والرفوف.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_environment(mmRuntime) {
  mmRuntime.drawEnvironment = drawEnvironment;

function drawEnvironment(g, carrying) {
    const { syncBays, drawOutsideBase, drawDoorLeaves, drawOutsideDyn, drawNorthStreet, lightAt, pushFace, northWallPieces, textRatio, label3, slotItem, clockNow, stageRect, drawProduct, shadowEllipse, tfOn, tfOff, drawNorthGlass, drawTill, drawManagement, drawTill2, doorP, recvShelfP } = mmRuntime;
  mmRuntime.LX0 = mmRuntime.X0; mmRuntime.CURG = g; syncBays(g);   // الحدود من جدول المراحل؛ المخزن ملحق برة البيع
  mmRuntime.baseMode = true; drawOutsideBase(g, mmRuntime.ENV.cz); mmRuntime.baseMode = false;
  drawDoorLeaves();
  drawOutsideDyn(g, mmRuntime.ENV.cz, false);   // الداخل والمخزن يترسموا دايمًا والحيطان بعمق تحجب الصح
  if (mmRuntime.ENV.cz === 3) drawNorthStreet(g);
  else { mmRuntime.baseMode = true; drawNorthStreet(g); mmRuntime.baseMode = false; }
  const LU = lightAt([0, 1, 0], 1);
  mmRuntime.baseMode = true;
  const quadF = (p0, p1, p2, p3, n, col, L, o) => pushFace([p0, p1, p2, p3], n, col, L, o || {});
  const _gfx = mmRuntime.gfx || {}, _det = _gfx.preset === 'low' ? 0 : (_gfx.preset === 'medium' || _gfx.preset === 'auto') ? 1 : 2;
  const _tile = mmRuntime.GFX_TILE || {};
  const sstep = (e0, e1, x) => { const t = mmRuntime.clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  // الأرضية: بلاط بفواصل وتظليل عند الحيطان
  if (mmRuntime.GLR.on) {
    // الأرضية على شكل بقع 4×4 متر بدل كواد واحد ضخم (الكواد الضخم بيتقص غلط عند حدود الكاميرا
    // ويسيب فراغ بيبان بلون السما عند الحيطة). الشيدر بيستخدم إحداثيات العالم فالبلاط متصل مفيش فواصل.
    for (let fx0 = mmRuntime.LX0; fx0 < mmRuntime.X1 - 0.001; fx0 += 4) {
      const fx1 = Math.min(mmRuntime.X1, fx0 + 4);
      for (let fz0 = mmRuntime.Z0; fz0 < mmRuntime.Z1 - 0.001; fz0 += 4) {
        const fz1 = Math.min(mmRuntime.Z1, fz0 + 4);
        if (!mmRuntime.sphereVisible((fx0 + fx1) / 2, 0, (fz0 + fz1) / 2, 2.9, 0)) continue;
        const _alt = ((Math.round((fx0 - mmRuntime.LX0) / 4) + Math.round((fz0 - mmRuntime.Z0) / 4)) & 1) === 1;
        quadF([fx0, 0, fz0], [fx1, 0, fz0], [fx1, 0, fz1], [fx0, 0, fz1], [0, 1, 0], mmRuntime.hex(_alt ? mmRuntime.v2Floor(g).b : mmRuntime.v2Floor(g).a), LU, { tex: _alt ? _tile.floorB : _tile.floor, uvWorld: 1 / 1.5, rough: _det === 2 ? 0.24 : _det === 1 ? 0.32 : 0.6, noedge: true });
      }
    }
  }
  else for (let ix = mmRuntime.LX0; ix < mmRuntime.X1; ix++) {
    for (let iz = mmRuntime.Z0; iz < mmRuntime.Z1; iz++) {
      if (!mmRuntime.sphereVisible(ix + 0.5, 0, iz + 0.5, 0.72, 0)) continue;
      const store = false;
      const chk = ((ix + iz) & 1) === 0;
      const base = mmRuntime.hex(store ? (chk ? mmRuntime.C_CONC_A : mmRuntime.C_CONC_B) : (chk ? mmRuntime.v2Floor(g).a : mmRuntime.v2Floor(g).b));
      const mx = ix + 0.5, mz = iz + 0.5;
      const dW = Math.min(mx - mmRuntime.LX0, mmRuntime.X1 - mx, mz - mmRuntime.Z0, mmRuntime.Z1 - mz);
      let ao = 0.70 + 0.30 * sstep(0.2, 1.7, dW);
      if (mx > mmRuntime.openX1(g) || mz > mmRuntime.openZ1(g)) ao *= 0.78;
      const j = (0.965 + mmRuntime.hash(ix * 31 + iz * 17) * 0.07) * ao;
      const gr = store ? [150, 154, 158] : [210, 208, 202];
      quadF([ix, 0, iz], [ix + 1, 0, iz], [ix + 1, 0, iz + 1], [ix, 0, iz + 1], [0, 1, 0], gr, [LU[0] * ao, LU[1] * ao, LU[2] * ao], { noedge: true });
      const e = 0.028;
      quadF([ix + e, 0.004, iz + e], [ix + 1 - e, 0.004, iz + e], [ix + 1 - e, 0.004, iz + 1 - e], [ix + e, 0.004, iz + 1 - e], [0, 1, 0], base, [LU[0] * j, LU[1] * j, LU[2] * j], { noedge: true });
      // لمعة بسيطة على بعض البلاط
      if (!store && mmRuntime.hash(ix * 7 + iz * 13) > 0.42) {
        quadF([ix + 0.12, 0.006, iz + 0.14], [ix + 0.62, 0.006, iz + 0.14], [ix + 0.5, 0.006, iz + 0.3], [ix + 0.06, 0.006, iz + 0.3], [0, 1, 0], [255, 255, 250], [1, 1, 1], { alpha: 0.13, noedge: true });
      }
      // عروق رخام خفيفة
      if (!store && mmRuntime.hash(ix * 23 + iz * 5) > 0.5) {
        const vh = mmRuntime.hash(ix * 5 + iz * 11), vz0 = iz + 0.08 + mmRuntime.hash(ix * 3 + iz * 19) * 0.45;
        quadF([ix + 0.08 + vh * 0.25, 0.005, vz0], [ix + 0.9, 0.005, vz0 + 0.16 + vh * 0.3], [ix + 0.9, 0.005, vz0 + 0.175 + vh * 0.3], [ix + 0.08 + vh * 0.25, 0.005, vz0 + 0.015], [0, 1, 0], [198, 196, 190], [LU[0] * 0.97, LU[1] * 0.97, LU[2] * 0.97], { noedge: true });
      }
    }
  }
  // بقع زيت في المخزن
  const stain = (x, z, r, a) => {
    const pts = [];
    for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2, k = 0.8 + 0.25 * mmRuntime.hash(i * 3.1 + x); pts.push([x + Math.cos(t) * r * k, 0.007, z + Math.sin(t) * r * 0.7 * k]); }
    pushFace(pts, null, [30, 28, 26], [1, 1, 1], { alpha: a, noedge: true });
  };
  // الحيطة الشمالية الداخلية بنفس فتحات الواجهة. ديناميكية عمدًا: في WebGL بتكتب عمق
  // وتحجب العربيات والناس غير من الزجاج، وفي Canvas قطعها الصغيرة بتتفرز مع باقي المشهد.
  const nBack = [0, 0, 1];
  const lb = lightAt(nBack, 1);
  const gL = mmRuntime.GATE.x - mmRuntime.GATE.half, gR = mmRuntime.GATE.x + mmRuntime.GATE.half;
  mmRuntime.baseMode = false;
  northWallPieces().forEach((pc, pi) => {
    const wall = mmRuntime.hex(pi & 1 ? '#f6f4ee' : '#efede5');
    const segI = (y0, y1, col, zz, o) => quadF([pc.a, y0, zz == null ? mmRuntime.Z0 : zz], [pc.b, y0, zz == null ? mmRuntime.Z0 : zz], [pc.b, y1, zz == null ? mmRuntime.Z0 : zz], [pc.a, y1, zz == null ? mmRuntime.Z0 : zz], nBack, col, lb, o || { grad: true, noedge: true, tex: mmRuntime.GFX_TILE ? mmRuntime.GFX_TILE.wall : undefined, uvWorld: 1 / 1.2, rough: 0.9 });
    if (pc.kind === 'gate') segI(mmRuntime.GATE.h, mmRuntime.WALL_H, wall);
    else if (pc.kind === 'window') { segI(0, mmRuntime.NORTH_WIN_Y[0], wall); segI(mmRuntime.NORTH_WIN_Y[1], mmRuntime.WALL_H, wall); segI(0, mmRuntime.NORTH_WIN_Y[0], mmRuntime.hex(mmRuntime.C_WAIN), mmRuntime.Z0 + 0.01); }
    else {
      segI(0, mmRuntime.WALL_H, wall); segI(0, 0.95, mmRuntime.hex(mmRuntime.C_WAIN), mmRuntime.Z0 + 0.01);
      for (let y = 0.2; y < 0.95; y += 0.25) segI(y, y + 0.02, [150, 150, 144], mmRuntime.Z0 + 0.012, { alpha: 0.3, noedge: true });
      segI(0.95, 1.06, mmRuntime.hex(mmRuntime.v2Theme(g).accent), mmRuntime.Z0 + 0.012, { noedge: true });
    }
    if (pc.kind !== 'gate') { segI(2.58, 2.74, mmRuntime.hex(mmRuntime.v2Theme(g).accent), mmRuntime.Z0 + 0.012, { noedge: true }); segI(2.74, 2.79, mmRuntime.hex('#f4f2ec'), mmRuntime.Z0 + 0.012, { noedge: true }); }
  });
  quadF([gL, mmRuntime.GATE.h - 0.12, mmRuntime.Z0 + 0.012], [gR, mmRuntime.GATE.h - 0.12, mmRuntime.Z0 + 0.012], [gR, mmRuntime.GATE.h, mmRuntime.Z0 + 0.012], [gL, mmRuntime.GATE.h, mmRuntime.Z0 + 0.012], nBack, mmRuntime.hex(mmRuntime.v2Theme(g).accent), lb, { noedge: true });
  mmRuntime.baseMode = false;   // حيطة المخزن/المحل الغربية ديناميكية: تحجب باب وكراتين المخزن إلا من فتحتها
  // الحيطة الغربية فيها باب المخزن الداخلي
  const nL = [1, 0, 0], ll = lightAt(nL, 1);
  const DZ0 = mmRuntime.FD0, DZ1 = mmRuntime.FD1, DH = mmRuntime.FDH;
  const wseg = (za, zb, y0, y1, col, xx) => { const n = Math.max(1, Math.ceil(Math.abs(zb - za) / 0.8)); for (let k = 0; k < n; k++) { const u = za + (zb - za) * k / n, v = za + (zb - za) * (k + 1) / n; quadF([xx == null ? mmRuntime.LX0 : xx, y0, u], [xx == null ? mmRuntime.LX0 : xx, y0, v], [xx == null ? mmRuntime.LX0 : xx, y1, v], [xx == null ? mmRuntime.LX0 : xx, y1, u], nL, col, ll, { grad: true, noedge: true, tex: y1 <= 0.96 ? _tile.wainscot : _tile.wallPanel, uvWorld: 1 / 1.2, rough: 0.9 }); } };
  wseg(mmRuntime.Z0, DZ0, 0, mmRuntime.WALL_H, mmRuntime.hex(mmRuntime.C_WALL2)); wseg(DZ1, mmRuntime.Z1, 0, mmRuntime.WALL_H, mmRuntime.hex(mmRuntime.C_WALL2)); wseg(DZ0, DZ1, DH, mmRuntime.WALL_H, mmRuntime.hex(mmRuntime.C_WALL2));
  wseg(mmRuntime.Z0, DZ0, 0, 0.95, mmRuntime.hex(mmRuntime.C_WAIN), mmRuntime.LX0 + 0.012); wseg(DZ1, mmRuntime.Z1, 0, 0.95, mmRuntime.hex(mmRuntime.C_WAIN), mmRuntime.LX0 + 0.012);
  wseg(mmRuntime.Z0, DZ0, 0.95, 1.06, mmRuntime.hex(mmRuntime.v2Theme(g).accent), mmRuntime.LX0 + 0.014); wseg(DZ1, mmRuntime.Z1, 0.95, 1.06, mmRuntime.hex(mmRuntime.v2Theme(g).accent), mmRuntime.LX0 + 0.014);
  // الباب نفسه: متحرك (drawDoorLeaves)
  mmRuntime.boxShape(mmRuntime.LX0 - 0.04, DH / 2, DZ0 + 0.05, 0.08, DH, 0.1, 0, '#e8e8e4');
  mmRuntime.boxShape(mmRuntime.LX0 - 0.04, DH / 2, DZ1 - 0.05, 0.08, DH, 0.1, 0, '#e8e8e4');
  mmRuntime.boxShape(mmRuntime.LX0 - 0.04, DH, (DZ0 + DZ1) / 2, 0.08, 0.1, DZ1 - DZ0, 0, '#e8e8e4');
  // سجادة
  quadF([mmRuntime.LX0 + 0.05, 0.02, DZ0 + 0.05], [mmRuntime.LX0 + 1.5, 0.02, DZ0 + 0.05], [mmRuntime.LX0 + 1.5, 0.02, DZ1 - 0.05], [mmRuntime.LX0 + 0.05, 0.02, DZ1 - 0.05], [0, 1, 0], mmRuntime.hex('#a0251e'), [0.95, 0.95, 0.95], {});
  quadF([mmRuntime.LX0 + 0.14, 0.022, DZ0 + 0.14], [mmRuntime.LX0 + 1.4, 0.022, DZ0 + 0.14], [mmRuntime.LX0 + 1.4, 0.022, DZ1 - 0.14], [mmRuntime.LX0 + 0.14, 0.022, DZ1 - 0.14], [0, 1, 0], mmRuntime.hex(mmRuntime.v2Theme(g).accent), [0.95, 0.95, 0.95], { noedge: true });
  // شعاع شمس من الباب على الأرض
  quadF([mmRuntime.LX0, 0.016, DZ0 + 0.1], [mmRuntime.LX0 + 4.6, 0.016, DZ0 - 0.9], [mmRuntime.LX0 + 4.6, 0.016, DZ1 - 1.0], [mmRuntime.LX0, 0.016, DZ1 - 0.1], [0, 1, 0], [255, 244, 214], [1, 1, 1], { alpha: 0.13, noedge: true });
  quadF([mmRuntime.LX0, 0.017, DZ0 + 0.5], [mmRuntime.LX0 + 3.2, 0.017, DZ0 - 0.1], [mmRuntime.LX0 + 3.2, 0.017, DZ1 - 1.4], [mmRuntime.LX0, 0.017, DZ1 - 0.5], [0, 1, 0], [255, 244, 214], [1, 1, 1], { alpha: 0.10, noedge: true });

  mmRuntime.baseMode = true;
  // حيطة اليمين
  const nR = [-1, 0, 0], lr = lightAt(nR, 0.85);
  quadF([mmRuntime.X1, 0, mmRuntime.Z0], [mmRuntime.X1, 0, mmRuntime.Z1], [mmRuntime.X1, mmRuntime.WALL_H, mmRuntime.Z1], [mmRuntime.X1, mmRuntime.WALL_H, mmRuntime.Z0], nR, mmRuntime.hex('#eeece4'), lr, { grad: true, noedge: true, tex: mmRuntime.GFX_TILE ? mmRuntime.GFX_TILE.wall : undefined, uvWorld: 1 / 1.2, rough: 0.9 });
  quadF([mmRuntime.X1, 0, mmRuntime.Z0], [mmRuntime.X1, 0, mmRuntime.Z1], [mmRuntime.X1, 0.95, mmRuntime.Z1], [mmRuntime.X1, 0.95, mmRuntime.Z0], nR, mmRuntime.hex('#d9d9d2'), lr, { noedge: true, tex: _tile.wainscot, uvWorld: 1 / 1.2, rough: 0.85 });
  quadF([mmRuntime.X1, 0.95, mmRuntime.Z0], [mmRuntime.X1, 0.95, mmRuntime.Z1], [mmRuntime.X1, 1.06, mmRuntime.Z1], [mmRuntime.X1, 1.06, mmRuntime.Z0], nR, mmRuntime.hex(mmRuntime.v2Theme(g).accent), lr, { noedge: true });

  { // وزرات (skirting) وحماية زوايا وأعمدة حائط خفيفة
    const sk = mmRuntime.hex('#4c4f52'), skO = { noedge: true, rough: 0.7 };
    quadF([mmRuntime.LX0, 0, mmRuntime.Z0 + 0.02], [mmRuntime.X1, 0, mmRuntime.Z0 + 0.02], [mmRuntime.X1, 0.12, mmRuntime.Z0 + 0.02], [mmRuntime.LX0, 0.12, mmRuntime.Z0 + 0.02], nBack, sk, lb, skO);
    quadF([mmRuntime.X1 - 0.02, 0, mmRuntime.Z0], [mmRuntime.X1 - 0.02, 0, mmRuntime.Z1], [mmRuntime.X1 - 0.02, 0.12, mmRuntime.Z1], [mmRuntime.X1 - 0.02, 0.12, mmRuntime.Z0], nR, sk, lr, skO);
    quadF([mmRuntime.X1, 0, mmRuntime.Z1 - 0.03], [mmRuntime.LX0, 0, mmRuntime.Z1 - 0.03], [mmRuntime.LX0, 0.12, mmRuntime.Z1 - 0.03], [mmRuntime.X1, 0.12, mmRuntime.Z1 - 0.03], [0, 0, -1], sk, ll, skO);
    if (_det >= 1) for (let px3 = Math.ceil(mmRuntime.LX0 / 4.8) * 4.8; px3 < mmRuntime.X1 - 0.4; px3 += 4.8) {
      mmRuntime.boxShape(px3, mmRuntime.WALL_H / 2, mmRuntime.Z1 - 0.07, 0.34, mmRuntime.WALL_H, 0.12, 0, '#e6e3d8', { grad: true, rough: 0.9 });
      mmRuntime.boxShape(px3, 0.5, mmRuntime.Z1 - 0.14, 0.38, 1.0, 0.03, 0, '#8f9296', { noedge: true, rough: 0.6, metal: 0.4 });
    }
    for (const [cx3, cz3] of [[mmRuntime.X1 - 0.05, mmRuntime.Z0 + 0.05], [mmRuntime.X1 - 0.05, mmRuntime.Z1 - 0.05], [mmRuntime.LX0 + 0.05, mmRuntime.Z1 - 0.05]])
      mmRuntime.boxShape(cx3, 0.65, cz3, 0.09, 1.3, 0.09, 0, '#6d7074', { rough: 0.55, metal: 0.5 });
  }
  // شريط أحمر على الحيطة اليمين + لافتة قسم
  quadF([mmRuntime.X1 - 0.012, 2.58, mmRuntime.Z0], [mmRuntime.X1 - 0.012, 2.58, mmRuntime.Z1], [mmRuntime.X1 - 0.012, 2.74, mmRuntime.Z1], [mmRuntime.X1 - 0.012, 2.74, mmRuntime.Z0], nR, mmRuntime.hex(mmRuntime.v2Theme(g).accent), lr, { noedge: true });
  quadF([mmRuntime.X1 - 0.02, 1.7, 4.6], [mmRuntime.X1 - 0.02, 1.7, 2.6], [mmRuntime.X1 - 0.02, 2.3, 2.6], [mmRuntime.X1 - 0.02, 2.3, 4.6], nR, mmRuntime.hex(mmRuntime.v2Theme(g).accent), lr, { noedge: true });
  // شريط أقسام ملوّن أعلى الحيطة اللي ورا (ستايل هايبر)
  const PEND_LBL = [];
  {
    const cats = [['#d64541', 'بقالة جافة'], ['#3f86b8', 'مشروبات وألبان'], ['#a8423c', 'لحوم وجبن']]; // أقسام التخزين الفعلية dry/drink/meat
    const gap = 0.22, m0 = 0.75, m1 = 0.75;
    const bw = ((mmRuntime.X1 - mmRuntime.LX0) - m0 - m1 - gap * (cats.length - 1)) / cats.length;
    const y0 = 3.95, y1 = 4.68, padX = 0.15, padY = 0.15;
    for (let ci = 0; ci < cats.length; ci++) {
      const bx0 = mmRuntime.LX0 + m0 + ci * (bw + gap), bc = cats[ci];
      quadF([bx0, y0, mmRuntime.Z0 + 0.012], [bx0 + bw, y0, mmRuntime.Z0 + 0.012], [bx0 + bw, y1, mmRuntime.Z0 + 0.012], [bx0, y1, mmRuntime.Z0 + 0.012], nBack, mmRuntime.hex(bc[0]), lb, { grad: true, noedge: true });
      // حجم الخط بيتحسب من عرض النص الفعلي عشان يدخل جوه اللوحة بهامش ١٥ سم من كل ناحية
      const rat = textRatio(bc[1], true) + 0.4;
      const sz = Math.min(0.40, (bw - 2 * padX) / rat, (y1 - y0) - 2 * padY);
      PEND_LBL.push([bx0 + bw / 2, (y0 + y1) / 2, mmRuntime.Z0 + 0.055, bc[1], sz, 0, bw - 0.18, (y1-y0)-0.10]);
    }
  }
  // لوحة الأسعار (سبورة) على الحيطة الشمال
  {
    const bz0 = -4.5, bz1 = -2.1, by0 = 1.1, by1 = 2.5, bx = mmRuntime.LX0 + 0.025;
    quadF([bx, by0 - 0.07, bz0 - 0.07], [bx, by0 - 0.07, bz1 + 0.07], [bx, by1 + 0.07, bz1 + 0.07], [bx, by1 + 0.07, bz0 - 0.07], nL, mmRuntime.hex('#6b4a2a'), ll, { noedge: true });
    quadF([bx + 0.004, by0, bz0], [bx + 0.004, by0, bz1], [bx + 0.004, by1, bz1], [bx + 0.004, by1, bz0], nL, mmRuntime.hex('#22302c'), [0.95, 0.97, 0.95], { grad: true, noedge: true });
    const zc = (bz0 + bz1) / 2;
    label3([bx + 0.05, by1 - 0.14, zc], 'أسعار النهارده', 0.16, '#f7e9a8', { plane:true, yaw:Math.PI/2, w:2.1, h:0.22 });
    const un = [], _seen = new Set(); for (let s = 0; s < mmRuntime.NS; s++) { const it = slotItem(g, s); if (it && !_seen.has(it.id)) { _seen.add(it.id); un.push(it); } }
    un.slice(0, 8).forEach((it, i) => label3([bx + 0.05, by1 - 0.34 - i * 0.16, zc], it.name + '  ' + g.prices[it.id] + ' ج', 0.115, '#f4efe2', { plane:true, yaw:Math.PI/2, w:2.1, h:0.15 }));
  }
  // لوحات فوق الباب الداخلي للمخزن
  // السقف والحيطة اللي ورا اللاعب
  const LC = [0.98, 0.95, 0.88];
  quadF([mmRuntime.LX0, mmRuntime.WALL_H, mmRuntime.Z0], [mmRuntime.X1, mmRuntime.WALL_H, mmRuntime.Z0], [mmRuntime.X1, mmRuntime.WALL_H, mmRuntime.Z1], [mmRuntime.LX0, mmRuntime.WALL_H, mmRuntime.Z1], [0, -1, 0], mmRuntime.hex('#e2e3de'), LC, { noedge: true, tex: _tile.ceiling, uvWorld: 1 / 1.2, rough: 0.95 });
  // شبكة السقف المعلّق (خطوط رمادية خفيفة)
  for (let gx = Math.ceil(mmRuntime.LX0); gx < mmRuntime.X1; gx += 1.2) quadF([gx - 0.015, mmRuntime.WALL_H - 0.005, mmRuntime.Z0], [gx + 0.015, mmRuntime.WALL_H - 0.005, mmRuntime.Z0], [gx + 0.015, mmRuntime.WALL_H - 0.005, mmRuntime.Z1], [gx - 0.015, mmRuntime.WALL_H - 0.005, mmRuntime.Z1], [0, -1, 0], mmRuntime.hex('#b9bab2'), [0.82, 0.82, 0.8], { noedge: true });
  for (let gz = mmRuntime.Z0 + 1.1; gz < mmRuntime.Z1; gz += 1.1) quadF([mmRuntime.LX0, mmRuntime.WALL_H - 0.005, gz - 0.015], [mmRuntime.X1, mmRuntime.WALL_H - 0.005, gz - 0.015], [mmRuntime.X1, mmRuntime.WALL_H - 0.005, gz + 0.015], [mmRuntime.LX0, mmRuntime.WALL_H - 0.005, gz + 0.015], [0, -1, 0], mmRuntime.hex('#b9bab2'), [0.82, 0.82, 0.8], { noedge: true });
  // كشافات نيون طوية في السقف (سوبر ماركت حديث)
  for (const bx of [-4.6, -2.2, 0.2, 2.6, 5.0, 7.4, 9.8, 12.2, 14.0]) {
    quadF([bx - 0.14, mmRuntime.WALL_H - 0.10, mmRuntime.Z0 + 0.3], [bx + 0.14, mmRuntime.WALL_H - 0.10, mmRuntime.Z0 + 0.3], [bx + 0.14, mmRuntime.WALL_H - 0.10, mmRuntime.Z1 - 0.3], [bx - 0.14, mmRuntime.WALL_H - 0.10, mmRuntime.Z1 - 0.3], [0, -1, 0], mmRuntime.hex('#e2e2dc'), [0.85, 0.85, 0.83], { noedge: true });
    quadF([bx - 0.09, mmRuntime.WALL_H - 0.115, mmRuntime.Z0 + 0.45], [bx + 0.09, mmRuntime.WALL_H - 0.115, mmRuntime.Z0 + 0.45], [bx + 0.09, mmRuntime.WALL_H - 0.115, mmRuntime.Z1 - 0.45], [bx - 0.09, mmRuntime.WALL_H - 0.115, mmRuntime.Z1 - 0.45], [0, -1, 0], [255, 253, 240], [1.35, 1.35, 1.3], { noedge: true });
  }
  // وحدات تكييف على السقف
  for (const ax of [-3.4, 1.8, 6.4, 11.6]) {
    quadF([ax - 0.5, mmRuntime.WALL_H - 0.06, 2.1], [ax + 0.5, mmRuntime.WALL_H - 0.06, 2.1], [ax + 0.5, mmRuntime.WALL_H - 0.06, 2.9], [ax - 0.5, mmRuntime.WALL_H - 0.06, 2.9], [0, -1, 0], mmRuntime.hex('#c9cbc9'), [0.8, 0.8, 0.78], { noedge: true });
    quadF([ax - 0.34, mmRuntime.WALL_H - 0.075, 2.32], [ax + 0.34, mmRuntime.WALL_H - 0.075, 2.32], [ax + 0.34, mmRuntime.WALL_H - 0.075, 2.68], [ax - 0.34, mmRuntime.WALL_H - 0.075, 2.68], [0, -1, 0], mmRuntime.hex('#9aa0a2'), [0.7, 0.7, 0.68], { noedge: true });
  }
  // مواسير وكمرات مكشوفة على السقف (ستايل هايبر ماركت)
  {
    const PY = mmRuntime.WALL_H - 0.62;
    for (const pz of [2.6, 5.0, 7.2]) {
      mmRuntime.boxShape((mmRuntime.LX0 + mmRuntime.X1) / 2, PY, pz, mmRuntime.X1 - mmRuntime.LX0 - 0.3, 0.17, 0.17, 0, '#b7bec6', {});
      mmRuntime.boxShape((mmRuntime.LX0 + mmRuntime.X1) / 2, PY - 0.14, pz, mmRuntime.X1 - mmRuntime.LX0 - 0.3, 0.09, 0.05, 0, '#99a1a9', { noedge: true });
      for (let hx2 = mmRuntime.LX0 + 1.6; hx2 < mmRuntime.X1 - 0.4; hx2 += 5.2) mmRuntime.boxShape(hx2, (PY + mmRuntime.WALL_H - 0.1) / 2 + 0.05, pz, 0.045, mmRuntime.WALL_H - 0.1 - PY, 0.045, 0, '#8f979f', { noedge: true });
    }
    for (let tx2 = mmRuntime.LX0 + 2.4; tx2 < mmRuntime.X1 - 0.4; tx2 += 3.6) mmRuntime.boxShape(tx2, mmRuntime.WALL_H - 0.3, (mmRuntime.Z0 + mmRuntime.Z1) / 2, 0.15, 0.24, mmRuntime.Z1 - mmRuntime.Z0 - 0.2, 0, '#a9b1b9', {});
  }
  if (_det >= 1) { // فتحات تكييف بشرائح + خط رشاشات حريق
    for (const ax of [-3.4, 1.8, 6.4, 11.6]) for (let k = 0; k < 5; k++)
      quadF([ax - 0.32, mmRuntime.WALL_H - 0.085, 2.36 + k * 0.07], [ax + 0.32, mmRuntime.WALL_H - 0.085, 2.36 + k * 0.07], [ax + 0.32, mmRuntime.WALL_H - 0.085, 2.40 + k * 0.07], [ax - 0.32, mmRuntime.WALL_H - 0.085, 2.40 + k * 0.07], [0, -1, 0], mmRuntime.hex('#6e767c'), [0.75, 0.75, 0.74], { noedge: true, rough: 0.6, metal: 0.4 });
    mmRuntime.boxShape((mmRuntime.LX0 + mmRuntime.X1) / 2, mmRuntime.WALL_H - 0.34, 3.8, mmRuntime.X1 - mmRuntime.LX0 - 0.4, 0.06, 0.06, 0, '#b03a30', { rough: 0.5, metal: 0.3 });
    if (_det >= 2) for (let sx3 = mmRuntime.LX0 + 1.8; sx3 < mmRuntime.X1 - 0.6; sx3 += 3.6) {
      mmRuntime.boxShape(sx3, mmRuntime.WALL_H - 0.42, 3.8, 0.035, 0.12, 0.035, 0, '#8a8f94', { noedge: true, metal: 0.6, rough: 0.4 });
      mmRuntime.boxShape(sx3, mmRuntime.WALL_H - 0.50, 3.8, 0.11, 0.025, 0.11, 0, '#c8ccd0', { noedge: true, metal: 0.7, rough: 0.35 });
    }
  }
  // ألواح إضاءة في السقف
  mmRuntime.LAMPS.forEach((lp, li) => {
    const broken = g.maint && g.maint.lamp === li, flick = broken && Math.sin(clockNow() * 2.2 + li) > 0.86;
    quadF([lp[0] - 0.95, mmRuntime.WALL_H - 0.14, lp[2] - 0.42], [lp[0] + 0.95, mmRuntime.WALL_H - 0.14, lp[2] - 0.42], [lp[0] + 0.95, mmRuntime.WALL_H - 0.14, lp[2] + 0.42], [lp[0] - 0.95, mmRuntime.WALL_H - 0.14, lp[2] + 0.42], [0, -1, 0], broken ? (flick ? [120, 105, 80] : [52, 52, 58]) : [255, 252, 238], broken ? [0.7, 0.7, 0.7] : [1.35, 1.35, 1.3], { noedge: true });
    mmRuntime.boxShape(lp[0], mmRuntime.WALL_H - 0.115, lp[2] - 0.46, 2.0, 0.05, 0.07, 0, '#c9cbc9', { rough: 0.5, metal: 0.45 });
    mmRuntime.boxShape(lp[0], mmRuntime.WALL_H - 0.115, lp[2] + 0.46, 2.0, 0.05, 0.07, 0, '#c9cbc9', { rough: 0.5, metal: 0.45 });
    mmRuntime.boxShape(lp[0] - 0.99, mmRuntime.WALL_H - 0.115, lp[2], 0.07, 0.05, 0.92, 0, '#c9cbc9', { rough: 0.5, metal: 0.45 });
    mmRuntime.boxShape(lp[0] + 0.99, mmRuntime.WALL_H - 0.115, lp[2], 0.07, 0.05, 0.92, 0, '#c9cbc9', { rough: 0.5, metal: 0.45 });
    if (broken) { mmRuntime.boxShape(lp[0], mmRuntime.WALL_H - 0.28, lp[2], 0.5, 0.08, 0.18, 0, '#3a3a40', {}); }
  });
  const nF = [0, 0, -1], lfk = [0.97, 0.94, 0.9];
  quadF([mmRuntime.X1, 0, mmRuntime.Z1], [mmRuntime.LX0, 0, mmRuntime.Z1], [mmRuntime.LX0, mmRuntime.WALL_H, mmRuntime.Z1], [mmRuntime.X1, mmRuntime.WALL_H, mmRuntime.Z1], nF, mmRuntime.hex(mmRuntime.C_WALL2), lfk, { grad: true, noedge: true, tex: mmRuntime.GFX_TILE ? mmRuntime.GFX_TILE.wall : undefined, uvWorld: 1 / 1.2, rough: 0.9 });
  quadF([mmRuntime.X1, 0, mmRuntime.Z1 - 0.01], [mmRuntime.LX0, 0, mmRuntime.Z1 - 0.01], [mmRuntime.LX0, 0.95, mmRuntime.Z1 - 0.01], [mmRuntime.X1, 0.95, mmRuntime.Z1 - 0.01], nF, mmRuntime.hex(mmRuntime.C_WAIN), lfk, { noedge: true, tex: _tile.wainscot, uvWorld: 1 / 1.2, rough: 0.85 });
  quadF([mmRuntime.X1, 0.95, mmRuntime.Z1 - 0.01], [mmRuntime.LX0, 0.95, mmRuntime.Z1 - 0.01], [mmRuntime.LX0, 1.06, mmRuntime.Z1 - 0.01], [mmRuntime.X1, 1.06, mmRuntime.Z1 - 0.01], nF, mmRuntime.hex(mmRuntime.v2Theme(g).accent), lfk, { noedge: true });
  // لافتة اسم المحل: لوحة على الحيطة الجنوبية (بعد حيطة الجنوب عشان تترسم فوقها)
  {
    const ln2 = [0, 0, -1], lS = lightAt(ln2, 1.0), zS = mmRuntime.Z1 - 0.012;
    const sx0 = -3.9, sx1 = 3.9, sy0 = 2.66, sy1 = 3.74;
    quadF([sx0, sy0, zS], [sx1, sy0, zS], [sx1, sy1, zS], [sx0, sy1, zS], ln2, mmRuntime.hex(mmRuntime.v2Theme(g).dark), lS, { noedge: true });
    quadF([sx0 + 0.11, sy0 + 0.11, zS - 0.004], [sx1 - 0.11, sy0 + 0.11, zS - 0.004], [sx1 - 0.11, sy1 - 0.11, zS - 0.004], [sx0 + 0.11, sy1 - 0.11, zS - 0.004], ln2, mmRuntime.hex(mmRuntime.v2Theme(g).accent), lS, { grad: true, noedge: true });
    const ttl = mmRuntime.v2ShopName(g);
    const rr = textRatio(ttl, true) + 0.4;
    const sz2 = Math.min(0.62, ((sx1 - sx0) - 0.8) / rr, (sy1 - sy0) - 0.55);
    PEND_LBL.push([0, (sy0 + sy1) / 2, zS - 0.06, ttl, sz2, Math.PI, (sx1-sx0)-0.45, (sy1-sy0)-0.30]);
  }
  mmRuntime.baseMode = false;
  // اللوحات بتترسم بعد الأساس (المرور الأساسي للنص كان بيقصّها)
  for (const q of PEND_LBL) label3([q[0], q[1], q[2]], q[3], q[4], '#ffffff', { plane:true, yaw:q[5]||0, w:q[6]||2, h:q[7]||0.5 });

  // فواصل المرحلة: حيطة عادية نضيفة شبه حيطان المحل، من غير خشب ولا يافطة ولا كتابة.
  // معلومات التوسعة في قائمة الإدارة بس. التصادم والمنطق من stageRect زي ما هم.
  {
    const R = stageRect(g);
    if (R.x1 < mmRuntime.X1 - 0.001) {
      mmRuntime.boxShape(R.x1, mmRuntime.WALL_H / 2, (mmRuntime.Z0 + R.z1) / 2, 0.18, mmRuntime.WALL_H, R.z1 - mmRuntime.Z0, 0, mmRuntime.C_WALL2, { grad: true, noedge: true });
      mmRuntime.boxShape(R.x1 - 0.10, 0.475, (mmRuntime.Z0 + R.z1) / 2, 0.02, 0.95, R.z1 - mmRuntime.Z0, 0, mmRuntime.C_WAIN, { noedge: true });
    }
    if (R.z1 < mmRuntime.Z1 - 0.001) {
      mmRuntime.boxShape((mmRuntime.X0 + R.x1) / 2, mmRuntime.WALL_H / 2, R.z1, R.x1 - mmRuntime.X0, mmRuntime.WALL_H, 0.18, 0, mmRuntime.C_WALL2, { grad: true, noedge: true });
      mmRuntime.boxShape((mmRuntime.X0 + R.x1) / 2, 0.475, R.z1 - 0.10, R.x1 - mmRuntime.X0, 0.95, 0.02, 0, mmRuntime.C_WAIN, { noedge: true });
    }
  }
  // الرفوف والتلاجات (كل وحدة = منتجين، ومكانها حر)
  function drawBay(b, px) {
    const bt = g.bays[b], sx = px != null ? px : mmRuntime.bayX(b), sl = mmRuntime.lvl(g, 'shelf');
    if (!bt || (px == null && !mmRuntime.bayPlaced(g, b) && g.hold !== b)) return;   // غير الموضوع بيترسم في منطقة الاستلام بره بس (px)؛ المحمول يعدّي لعلامة مكانه تحت
    if (px == null && g.hold === b) {
      mmRuntime.boxShape(sx, 0.012, 0.55, 1.22, 0.02, 0.82, 0, '#d8d8d2', { noedge: true });
      mmRuntime.boxShape(sx, 0.022, 0.55, 1.08, 0.02, 0.68, 0, '#ecebe5', { noedge: true });
      
      return;
    }
    const fr = bt !== 'shelf', fcol = bt === 'juice' ? '#3f86b8' : '#a8423c';
    // LOD بعيد: خطوط خشب/أسلاك تلاجة أرفع من بكسل بعد 18م، بتتخطى بس
    const _wc = mmRuntime.tfp(sx, 0.55);
    const bayFar = Math.hypot(_wc[0] - mmRuntime.cam.p[0], _wc[1] - mmRuntime.cam.p[2]) > 18;
    // v2-24: إطار رف/تلاجة مجرّد من البضاعة المخبوزة (B) خلف flag؛
    // اللافتات والأسعار والحرارة إجرائية فوقه، والمنتجات مخزون حقيقي بس.
    const useModel = !!(mmRuntime.MODELS_ON && mmRuntime.drawModel);
    if (fr && useModel) {
      mmRuntime.drawModel('fridge_frame', sx, 0, 0.54, 0, 0.67, 1.02, 1,
        { region: 1, cacheId: 'fridge:' + bt, glassAlpha: 0.18, recolor: { '33,89,185': fcol } });
      // إطارات أبواب زجاج ومقابض ولمعة حسب الجودة فوق هيكل الموديل
      const _ga = _det === 2 ? 0.13 : _det === 1 ? 0.18 : 0.24;
      mmRuntime.boxShape(sx, 1.04, 0.975, 1.14, 1.78, 0.012, 0, '#d6ecf7', { alpha: _ga, noedge: true, rough: 0.08, metal: 0.1 });
      if (_det >= 1) quadF([sx - 0.42, 0.35, 0.985], [sx - 0.05, 0.35, 0.985], [sx + 0.30, 1.78, 0.985], [sx - 0.07, 1.78, 0.985], [0, 0, 1], [255, 255, 255], [1, 1, 1], { alpha: _det === 2 ? 0.10 : 0.06, noedge: true });
      mmRuntime.boxShape(sx, 1.04, 0.99, 0.05, 1.84, 0.04, 0, '#5d6d78', { rough: 0.35, metal: 0.65 });
      mmRuntime.boxShape(sx - 0.10, 1.05, 1.03, 0.04, 0.8, 0.05, 0, '#e2ebf0', { rough: 0.25, metal: 0.75 });
      mmRuntime.boxShape(sx + 0.10, 1.05, 1.03, 0.04, 0.8, 0.05, 0, '#e2ebf0', { rough: 0.25, metal: 0.75 });
      mmRuntime.boxShape(sx, 0.09, 0.96, 1.24, 0.18, 0.05, 0, '#46525c', { rough: 0.5, metal: 0.5 });
      mmRuntime.boxShape(sx, 1.99, 0.90, 1.08, 0.03, 0.03, 0, '#eaf7ff', { emis: 0.6, noedge: true });
      mmRuntime.boxShape(sx + 0.42, 2.12, 0.965, 0.34, 0.16, 0.025, 0, '#101820', {});
      label3([sx + 0.42, 2.12, 0.985], (g.maint && g.maint.fridge) ? '9°C !' : '3°C', 0.11, (g.maint && g.maint.fridge) ? '#ff9a86' : '#7ee0ff', { plane: true, yaw: 0, w: 0.30, h: 0.13 });
      label3([sx - 0.28, 2.12, 0.965], bt === 'juice' ? '❄ عصاير' : '❄ لحوم وجبن', 0.12, '#ffffff', { plane: true, yaw: 0, w: 0.72, h: 0.16 });
    } else if (fr) {
      // تلاجة ستانلس حقيقية: هيكل معدن، ضهر داخلي فاتح، أرفف سلك، زجاج، مقابض، تهوية وحرارة — صفر خشب
      mmRuntime.boxShape(sx, 1.04, 0.17, 1.24, 2.08, 0.09, 0, '#d7e2e8', { grad: true });
      for (let k = 0; k < (bayFar ? 0 : 7); k++) mmRuntime.boxShape(sx - 0.48 + k * 0.16, 1.04, 0.225, 0.018, 1.82, 0.012, 0, '#aebec8', { noedge: true });
      mmRuntime.boxShape(sx - 0.62, 1.04, 0.52, 0.09, 2.12, 0.82, 0, '#9fb0bc', { grad: true });
      mmRuntime.boxShape(sx + 0.62, 1.04, 0.52, 0.09, 2.12, 0.82, 0, '#9fb0bc', { grad: true });
      mmRuntime.boxShape(sx, 2.12, 0.52, 1.34, 0.12, 0.86, 0, '#7f929f', { grad: true });
      mmRuntime.boxShape(sx, 0.10, 0.52, 1.30, 0.20, 0.84, 0, '#5d6d78', { grad: true });
      mmRuntime.boxShape(sx - 0.67, 1.04, 0.52, 0.03, 1.95, 0.76, 0, fcol, {}); mmRuntime.boxShape(sx + 0.67, 1.04, 0.52, 0.03, 1.95, 0.76, 0, fcol, {});
      [0.42, 0.95, 1.48].forEach((by) => {
        for (let k = 0; k < (bayFar ? 0 : 9); k++) mmRuntime.boxShape(sx - 0.52 + k * 0.13, by, 0.55, 0.018, 0.025, 0.68, 0, '#c7d3db', { noedge: true, bias: 0.2 });
        mmRuntime.boxShape(sx, by, 0.24, 1.16, 0.03, 0.035, 0, '#8fa2af', { bias: 0.2 });
        mmRuntime.boxShape(sx, by - 0.005, 0.905, 1.18, 0.07, 0.035, 0, fcol, { bias: 0.2 });
        mmRuntime.boxShape(sx, by + 0.07, 0.30, 1.08, 0.025, 0.025, 0, '#eaf7ff', { emis: 0.55, noedge: true });   // نور داخلي
      });
      mmRuntime.boxShape(sx, 1.04, 0.968, 1.16, 1.82, 0.015, 0, '#d6ecf7', { alpha: 0.20, noedge: true });
      mmRuntime.boxShape(sx, 1.04, 0.985, 0.045, 1.86, 0.035, 0, '#718593', {});
      mmRuntime.boxShape(sx - 0.10, 1.05, 1.02, 0.035, 0.78, 0.045, 0, '#e2ebf0', {}); mmRuntime.boxShape(sx + 0.10, 1.05, 1.02, 0.035, 0.78, 0.045, 0, '#e2ebf0', {});   // مقابض
      for (let k = 0; k < (bayFar ? 0 : 6); k++) mmRuntime.boxShape(sx - 0.42 + k * 0.17, 0.10, 0.955, 0.11, 0.025, 0.02, 0, '#26313a', { noedge: true });   // تهوية
      mmRuntime.boxShape(sx + 0.42, 2.12, 0.965, 0.34, 0.16, 0.025, 0, '#101820', {});
      label3([sx + 0.42, 2.12, 0.985], (g.maint && g.maint.fridge) ? '9°C !' : '3°C', 0.11, (g.maint && g.maint.fridge) ? '#ff9a86' : '#7ee0ff', { plane: true, yaw: 0, w: 0.30, h: 0.13 });
      label3([sx - 0.28, 2.12, 0.965], bt === 'juice' ? '❄ عصاير' : '❄ لحوم وجبن', 0.12, '#ffffff', { plane: true, yaw: 0, w: 0.72, h: 0.16 });
    } else if (useModel) {
      mmRuntime.drawModel('shelf_frame', sx, 0, 0.55, 0, 0.82, 1.14, 1.55,
        { region: 1, cacheId: 'shelf_frame', recolor: { '218,218,225': '#c9b18c' } });
      for (const ex of [-0.64, 0.64]) {
        mmRuntime.boxShape(sx + ex, 1.04, 0.92, 0.07, 2.08, 0.07, 0, '#7d838a', { rough: 0.35, metal: 0.7 });
        mmRuntime.boxShape(sx + ex, 1.04, 0.18, 0.07, 2.08, 0.07, 0, '#7d838a', { rough: 0.35, metal: 0.7 });
        mmRuntime.boxShape(sx + ex, 0.06, 0.55, 0.10, 0.12, 0.86, 0, '#5d6166', { rough: 0.5, metal: 0.55 });
      }
      for (const ry of [0.20, 0.83, 1.45]) {
        mmRuntime.boxShape(sx, ry, 0.94, 1.24, 0.055, 0.03, 0, '#e8e4d8', { rough: 0.45, metal: 0.3, bias: 0.1 });
        mmRuntime.boxShape(sx, ry + 0.035, 0.945, 1.24, 0.018, 0.032, 0, mmRuntime.v2Theme(g).accent, { noedge: true, bias: 0.1 });
      }
      mmRuntime.boxShape(sx, 2.14, 0.55, 1.34, 0.07, 0.88, 0, '#8a5a2b', { grad: true, rough: 0.65 });
    } else {
    for (let k = 0; k < 6; k++) {
      mmRuntime.boxShape(sx - 0.51 + k * 0.204, 1.02, 0.16, 0.19, 2.04, 0.07, 0, k % 2 ? '#a9713d' : '#96622f', { grad: true });
      if (!bayFar) {
        mmRuntime.boxShape(sx - 0.56 + k * 0.204 + (k % 3) * 0.035, 1.02, 0.205, 0.018, 1.9, 0.012, 0, '#68401d', { noedge: true });
        mmRuntime.boxShape(sx - 0.43 + k * 0.204, 0.55 + (k % 3) * 0.55, 0.208, 0.055, 0.09, 0.012, 0, '#5e3a1a', { noedge: true });
      }
    }
    mmRuntime.boxShape(sx - 0.6, 1.02, 0.5, 0.09, 2.08, 0.80, 0, '#835322', { grad: true });
    mmRuntime.boxShape(sx + 0.6, 1.02, 0.5, 0.09, 2.08, 0.80, 0, '#835322', { grad: true });
    for (const px2 of [-0.62, 0.62]) for (const pz2 of [0.14, 0.88]) mmRuntime.boxShape(sx + px2, 1.04, pz2, 0.11, 2.14, 0.11, 0, '#68401d', { grad: true });
    mmRuntime.boxShape(sx, 0.10, 0.52, 1.28, 0.20, 0.82, 0, '#7a4d20', { grad: true });
    [0.42, 0.95, 1.48].forEach((by, ti) => {
      const o = [0.2, 0.05, -0.1][ti];
      for (let k = 0; k < 4; k++) mmRuntime.boxShape(sx, by, 0.22 + k * 0.20 + o, 1.2, 0.075, 0.185, 0, k % 2 ? '#c08a4e' : '#b27a3f', { grad: true, bias: 0.2 });
      for (let k = 0; k < (bayFar ? 0 : 5); k++) mmRuntime.boxShape(sx - 0.42 + (k % 2) * 0.22, by + 0.043, 0.27 + k * 0.14 + o, 0.62 - (k % 3) * 0.12, 0.008, 0.016, 0, '#7a4d20', { noedge: true, bias: 0.2 });
      mmRuntime.boxShape(sx, by + 0.055, 0.935 + o, 1.2, 0.09, 0.035, 0, '#8a5a2b', { bias: 0.1 });
      mmRuntime.boxShape(sx, by + 0.03, 0.93 + o, 1.16, 0.075, 0.012, 0, '#f6f0e2', { bias: 0.1 });
    });
    for (let k = 0; k < 4; k++) mmRuntime.boxShape(sx, 2.08, 0.22 + k * 0.20, 1.34, 0.09, 0.19, 0, k % 2 ? '#a9713d' : '#96622f', { grad: true, bias: 0.2 });
    mmRuntime.boxShape(sx, 2.08, 0.94, 1.34, 0.11, 0.05, 0, '#68401d', { grad: true });
    }
    const TOFF = fr ? [0, 0, 0] : [0.2, 0.05, -0.1];
    if (sl && !fr) mmRuntime.boxShape(sx, 2.3, 0.44, 1.34, 0.5, 0.07, 0, sl >= 2 ? '#f4c430' : '#c0c8d0', {});
    mmRuntime.boxShape(sx, 1.99, 0.9, 1.2, 0.035, 0.02, 0, fr ? '#ffffff' : '#fff6d8', { bias: 0.3, noedge: true });
    const tiers = [0.47, 1.0, 1.53], cap = mmRuntime.capOf(g);
    for (let sd = 0; sd < 2; sd++) {
      const s = b * 2 + sd, it = slotItem(g, s), hx = sx + (sd ? 0.3 : -0.3);
      if (!it) { mmRuntime.boxShape(hx, 1.0, 0.96, 0.42, 0.20, 0.025, 0, '#e7e0cf', {}); label3([hx, 1.0, 0.98], 'فاضي', 0.12, '#6b5a45', { plane:true, yaw:0, w:0.36, h:0.16 }); continue; }
      const stock = mmRuntime.secOf(g, s).stock;   // القسم ده بس
      mmRuntime.boxShape(hx, 2.3, 0.5, 0.56, 0.4, 0.1, 0, it.color, {});
      label3([hx, 2.3, 0.56], it.id, 0.27, '#fff', { kind:'icon', plane:true, yaw:0, w:0.48, h:0.35 });
      if (useModel) {
        // العدد المرئي = مخزون القسم الفعلي حرفيًا (لا تمثيل نسبي):
        // أخذ/تفريغ/تعبئة ينعكس فورًا في نفس الإطار.
        const tiersM = fr ? [0.74, 1.15, 1.56] : [0.16, 0.79, 1.41];
        for (const slot of mmRuntime.shelfSlots(stock))
          drawProduct(mmRuntime.IDX[it.id], hx + slot.dx, tiersM[slot.tier] + 0.02, 0.52 + slot.dz, slot.k, 1);
      } else {
        const vis = stock <= 0 ? 0 : Math.max(1, Math.round(stock / cap * 6));
        for (let n = 0; n < vis; n++) { const tk = Math.min(2, Math.floor(n / 2)); drawProduct(mmRuntime.IDX[it.id], hx - 0.13 + (n % 2) * 0.26, tiers[tk] + 0.05, 0.52 + TOFF[tk], 1.0, 1); }
      }
      const pr2 = g.prices[it.id] != null ? g.prices[it.id] : it.price;
      mmRuntime.boxShape(hx, 1.86, 0.982, 0.56, 0.30, 0.015, 0, '#f6efdd', { bias: 0.1 });
      mmRuntime.boxShape(hx, 1.995, 0.982, 0.56, 0.03, 0.015, 0, '#d94a3a', { noedge: true });
      label3([hx, 1.925, 0.995], it.name, 0.095, '#3a2a1c', { plane:true, yaw:0, w:0.50, h:0.13 });
      label3([hx, 1.80, 0.995], pr2 + ' ج', 0.12, pr2 > it.price * 1.3 ? '#a3281c' : '#1f6b3a', { plane:true, yaw:0, w:0.48, h:0.15 });
      if (stock === 0) { mmRuntime.boxShape(hx, 0.86, 0.93, 0.5, 0.2, 0.04, 0, '#e5383b', {}); mmRuntime.boxShape(hx, 0.86, 0.96, 0.34, 0.05, 0.02, 0, '#fff', {}); }
    }
    shadowEllipse(sx, 0.62, 0.6, 0.34, 0.1);
  }
  // قصّ frustum لكل رف (رئيسي+مرآة+هامش ظل) بدل قصّ مسافة كان بيبني كل
  // رفوف المحل الموسع في كل إطار مهما كانت الكاميرا باصة فين.
  for (let b = 0; b < mmRuntime.NB; b++) {
    if (g.hold !== b && !mmRuntime.sphereVisible(mmRuntime.bayX(b), 1.1, mmRuntime.bayZ(b), 1.05, 2.6)) continue;
    tfOn(mmRuntime.bayX(b), 0.55, mmRuntime.bayA(b), 0, mmRuntime.bayZ(b) - 0.55); drawBay(b); tfOff();
  }
  // رفوف/تلاجات واصلة مستنية في منطقة الاستلام بره (وشها للشارع)، لحد ما تتشال وتدخل
  for (const b of (g.unplaced || [])) {
    if (g.hold === b) continue;
    const q = recvShelfP(g, b);
    if (!mmRuntime.sphereVisible(q[0], 1.1, q[1], 1.05, 2.6)) continue;
    tfOn(q[0], 0.55, Math.PI, 0, q[1] - 0.55); drawBay(b, q[0]); tfOff();
  }

  // لوحات معلقة فوق الممر (لافتات اقسام)
  {
    const hang = (x, z, txt, col) => {
      mmRuntime.boxShape(x - 0.62, 4.06, z, 0.045, 1.46, 0.045, 0, '#9a9a94', { noedge: true });
      mmRuntime.boxShape(x + 0.62, 4.06, z, 0.045, 1.46, 0.045, 0, '#9a9a94', { noedge: true });
      mmRuntime.boxShape(x, 3.02, z, 1.75, 0.62, 0.07, 0, col, { grad: true });
      mmRuntime.boxShape(x, 2.68, z, 1.75, 0.06, 0.07, 0, '#ffffff', { noedge: true });
      label3([x, 3.02, z + 0.042], txt, 0.28, '#ffffff', { plane:true, yaw:0, w:1.58, h:0.50 }); label3([x, 3.02, z - 0.042], txt, 0.28, '#ffffff', { plane:true, yaw:Math.PI, w:1.58, h:0.50 });
    };
    const _R = stageRect(g), hangIn = (x, z, t, c) => { if (x < _R.x1 - 0.5 && z < _R.z1 - 0.5 && mmRuntime.sphereVisible(x, 3.4, z, 1.15, 2.6)) hang(x, z, t, c); };
    hangIn(-4, 6, 'بقالة جافة', '#d64541'); hangIn(6.5, 6, 'مشروبات وألبان', '#3f86b8');
    hangIn(-12.5, 12, 'لحوم وجبن', '#a8423c');
  }
  drawNorthGlass(g);
  // ------- بوابة المدخل الشمالي -------
  {
    mmRuntime.boxShape(gL - 0.12, mmRuntime.GATE.h / 2, mmRuntime.Z0 + 0.1, 0.24, mmRuntime.GATE.h, 0.26, 0, '#b9bfc4', { grad: true });
    mmRuntime.boxShape(gR + 0.12, mmRuntime.GATE.h / 2, mmRuntime.Z0 + 0.1, 0.24, mmRuntime.GATE.h, 0.26, 0, '#b9bfc4', { grad: true });
    mmRuntime.boxShape(mmRuntime.GATE.x, mmRuntime.GATE.h + 0.09, mmRuntime.Z0 + 0.1, mmRuntime.GATE.half * 2 + 0.5, 0.18, 0.3, 0, '#b9bfc4', { grad: true });
    mmRuntime.boxShape(mmRuntime.GATE.x, mmRuntime.GATE.h + 0.03, mmRuntime.Z0 + 0.1, mmRuntime.GATE.half * 2 + 0.5, 0.05, 0.34, 0, '#ffd700', { noedge: true });
    quadF([gL, 0.014, mmRuntime.Z0 + 0.4], [gR, 0.014, mmRuntime.Z0 + 0.4], [gR, 0.014, mmRuntime.Z0 + 3.4], [gL, 0.014, mmRuntime.Z0 + 3.4], [0, 1, 0], mmRuntime.hex('#a0251e'), [0.95, 0.95, 0.95], {});
    quadF([gL + 0.15, 0.016, mmRuntime.Z0 + 0.55], [gR - 0.15, 0.016, mmRuntime.Z0 + 0.55], [gR - 0.15, 0.016, mmRuntime.Z0 + 3.25], [gL + 0.15, 0.016, mmRuntime.Z0 + 3.25], [0, 1, 0], mmRuntime.hex(mmRuntime.v2Theme(g).accent), [0.95, 0.95, 0.95], { noedge: true });
    // لافتة اسم المحل فوق البوابة: لوحة حمرا بدل نص طاير
    {
      const gx0 = mmRuntime.GATE.x - 2.1, gx1 = mmRuntime.GATE.x + 2.1, gy0 = mmRuntime.GATE.h + 0.26, gy1 = mmRuntime.GATE.h + 0.88;
      quadF([gx0, gy0, mmRuntime.Z0 + 0.02], [gx1, gy0, mmRuntime.Z0 + 0.02], [gx1, gy1, mmRuntime.Z0 + 0.02], [gx0, gy1, mmRuntime.Z0 + 0.02], nBack, mmRuntime.hex(mmRuntime.v2Theme(g).dark), lb, { noedge: true });
      quadF([gx0 + 0.08, gy0 + 0.08, mmRuntime.Z0 + 0.026], [gx1 - 0.08, gy0 + 0.08, mmRuntime.Z0 + 0.026], [gx1 - 0.08, gy1 - 0.08, mmRuntime.Z0 + 0.026], [gx0 + 0.08, gy1 - 0.08, mmRuntime.Z0 + 0.026], nBack, mmRuntime.hex(mmRuntime.v2Theme(g).accent), lb, { grad: true, noedge: true });
      const rrg = textRatio(mmRuntime.v2ShopName(g), true) + 0.4;
      const szg = Math.min(0.44, ((gx1 - gx0) - 0.5) / rrg, (gy1 - gy0) - 0.26);
      label3([mmRuntime.GATE.x, (gy0 + gy1) / 2, mmRuntime.Z0 + 0.055], mmRuntime.v2ShopName(g), szg, '#ffffff', { plane:true, yaw:0, w:3.85, h:0.48 });
    }
  }

  // ------- الكاشير -------
  if (mmRuntime.sphereVisible(mmRuntime.TILL_X, 1.1, mmRuntime.TILL_Z, 2.7, 2.6)) drawTill(g);
  if (mmRuntime.sphereVisible(mmRuntime.MGMT_X, 1.2, mmRuntime.MGMT_Z, 2.2, 2.6)) drawManagement(g);
  if (mmRuntime.lvl(g, 'till2') && mmRuntime.sphereVisible(mmRuntime.TILL2_X, 1.1, mmRuntime.TILL2_Z, 2.7, 2.6)) drawTill2(g);

  {
    const fx = mmRuntime.FRIDGE.x, fz = mmRuntime.FRIDGE.z, on = !!(g.phase === 'playing' && g.nearPC), pulse = g.blink;
    if (mmRuntime.sphereVisible(fx, 0.9, fz, 0.95, 2.0)) {
    // تلاجة على الحيطة الشمال
    mmRuntime.boxShape(fx, 0.8, fz, 0.5, 1.6, 0.7, 0, '#dfe6ea', { grad: true });
    mmRuntime.boxShape(fx + 0.26, 1.1, fz - 0.2, 0.03, 0.5, 0.05, 0, '#8a949c', { noedge: true });
    mmRuntime.boxShape(fx + 0.26, 0.55, fz - 0.2, 0.03, 0.3, 0.05, 0, '#8a949c', { noedge: true });
    mmRuntime.boxShape(fx + 0.255, 0.95, fz, 0.012, 0.02, 0.68, 0, '#9aa6ae', { noedge: true });
    shadowEllipse(fx + 0.1, fz, 0.5, 0.5, 0.12);
    }
  }
  if (mmRuntime.lvl(g, 'island') && mmRuntime.sphereVisible(mmRuntime.ISLAND.x, 1.0, mmRuntime.ISLAND.z, 2.3, 2.6)) {
    const ix = mmRuntime.ISLAND.x, iz = mmRuntime.ISLAND.z;
    mmRuntime.boxShape(ix, 0.45, iz, mmRuntime.ISLAND.hw * 2, 0.9, mmRuntime.ISLAND.hd * 2 - 0.04, 0, '#8a5a2b', { grad: true });
    mmRuntime.boxShape(ix, 0.93, iz, mmRuntime.ISLAND.hw * 2 + 0.1, 0.07, mmRuntime.ISLAND.hd * 2 + 0.08, 0, mmRuntime.C_WOOD_L, { grad: true, bias: 0.15 });
    for (let k = 0; k < 6; k++) {
      mmRuntime.boxShape(ix - 0.84 + k * 0.336, 1.06, iz, 0.29, 0.18, 0.5, 0, mmRuntime.ITEMS[k].color, { grad: true });
      drawProduct(k, ix - 0.84 + k * 0.336, 1.15, iz, 1.0, 1);
    }
    mmRuntime.boxShape(ix - 0.95, 1.5, iz, 0.05, 1.0, 0.05, 0, '#6b625a', {});
    mmRuntime.boxShape(ix + 0.95, 1.5, iz, 0.05, 1.0, 0.05, 0, '#6b625a', {});
    mmRuntime.boxShape(ix, 1.92, iz, 1.9, 0.34, 0.06, 0, '#c0392b', {});
    label3([ix, 1.92, iz + 0.04], 'عروض اليوم', 0.22, '#fff', { plane:true, yaw:0, w:1.72, h:0.29 }); label3([ix, 1.92, iz - 0.04], 'عروض اليوم', 0.22, '#fff', { plane:true, yaw:Math.PI, w:1.72, h:0.29 });
    shadowEllipse(ix, iz, 1.2, 0.55, 0.16);
  }
  // ===== منطقة الاستلام بره المحل: ساحة مرسومة على الرصيف غرب البوابة =====
  if (mmRuntime.sphereVisible(mmRuntime.RECV.x, 1.2, mmRuntime.RECV.z, 5.3, 2.6)) {
    const RV = mmRuntime.RECV, x0 = RV.x - RV.hw, x1 = RV.x + RV.hw, z0 = RV.z - RV.hd, z1 = RV.z + RV.hd;
    // أرضية الساحة وحدودها الصفرا وخطوط مائلة عند المدخل الشرقي
    mmRuntime.boxShape(RV.x, 0.02, RV.z, RV.hw * 2, 0.04, RV.hd * 2, 0, '#b9b3a4', { grad: true, noedge: true });
    for (const [bx, bz, bw, bd] of [[RV.x, z0 + 0.06, RV.hw * 2, 0.12], [RV.x, z1 - 0.06, RV.hw * 2, 0.12], [x0 + 0.06, RV.z, 0.12, RV.hd * 2], [x1 - 0.06, RV.z, 0.12, RV.hd * 2]])
      mmRuntime.boxShape(bx, 0.045, bz, bw, 0.03, bd, 0, '#f4c430', { noedge: true });
    for (let k = 0; k < 5; k++) mmRuntime.boxShape(x1 - 0.35 - k * 0.42, 0.045, z0 + 0.32, 0.55, 0.03, 0.13, 0.7, '#f4c430', { noedge: true });
    // فاصل بين ركن الرفوف (غرب) وركن الكراتين (شرق) + باليتات خشب تحت الكراتين
    mmRuntime.boxShape(-8.45, 0.045, RV.z, 0.09, 0.03, RV.hd * 2 - 0.2, 0, '#ffffff', { noedge: true });
    for (let r2 = 0; r2 < 3; r2++) mmRuntime.boxShape(-5.92, 0.055, -15.8 - r2 * 0.6, 4.5, 0.05, 0.40, 0, '#a97c50', { grad: true });
    // مخاريط على أركان الساحة
    for (const [cx2, cz2] of [[x0 + 0.25, z0 + 0.25], [x1 - 0.25, z0 + 0.25], [x0 + 0.25, z1 - 0.25], [x1 - 0.25, z1 - 0.25]]) {
      mmRuntime.boxShape(cx2, 0.16, cz2, 0.20, 0.32, 0.20, 0, '#e86a17', { grad: true });
      mmRuntime.boxShape(cx2, 0.20, cz2, 0.215, 0.07, 0.215, 0, '#ffffff', { noedge: true });
    }
    // يافطة على حيطة المحل فوق الساحة + لافتات الركنين (وشها للشارع)
    mmRuntime.boxShape(RV.x, 2.86, mmRuntime.Z0 - 0.14, 4.6, 0.62, 0.10, 0, '#173d35', { grad: true });
    label3([RV.x, 2.86, mmRuntime.Z0 - 0.21], '🚚 منطقة الاستلام', 0.34, '#ffffff', { plane:true, yaw:Math.PI, w:4.3, h:0.5 });
    mmRuntime.boxShape(-10.75, 2.32, mmRuntime.Z0 - 0.13, 2.5, 0.36, 0.08, 0, '#6b4423', { grad: true });
    label3([-10.75, 2.32, mmRuntime.Z0 - 0.19], 'رفوف وتلاجات', 0.19, '#ffffff', { plane:true, yaw:Math.PI, w:2.3, h:0.3 });
    mmRuntime.boxShape(-5.92, 2.32, mmRuntime.Z0 - 0.13, 1.7, 0.36, 0.08, 0, '#6b4423', { grad: true });
    label3([-5.92, 2.32, mmRuntime.Z0 - 0.19], 'بضاعة', 0.19, '#ffffff', { plane:true, yaw:Math.PI, w:1.5, h:0.3 });
  }
  for (const it of mmRuntime.ITEMS) {
    if (!(g.door[it.id] > 0)) continue;
    // خانة كرتونة مميزة لكل صنف واصل في ركن البضاعة بره، معروض أو لسه مالوش قسم
    const dp = doorP(g, it.id), x = dp[0], PZ = dp[1], Y = dp[2], cn = Math.ceil((g.door[it.id] || 0) / mmRuntime.E.cartonSize);
    if (!mmRuntime.sphereVisible(x, Y, PZ, 0.5, 2.0)) continue;
    mmRuntime.boxShape(x, Y, PZ, 0.40, 0.38, 0.42, 0, '#c8955a', { grad: true });
    mmRuntime.boxShape(x, Y + 0.20, PZ, 0.42, 0.04, 0.44, 0, '#a9743d', {});
    mmRuntime.boxShape(x, Y, PZ - 0.215, 0.24, 0.22, 0.012, 0, it.color, { noedge: true });
    label3([x, Y + 0.04, PZ - 0.225], it.id, 0.13, '#fff', { kind:'icon', plane:true, yaw:Math.PI, w:0.20, h:0.17 });
    label3([x, Y - 0.13, PZ - 0.225], '‪×' + cn + '‬', 0.10, '#fff', { plane:true, yaw:Math.PI, w:0.20, h:0.12 });
    if (Y < 0.5) shadowEllipse(x, PZ, 0.26, 0.26, 0.14);
  }
  if (mmRuntime.ENV.ov) drawOutsideDyn(g, 0, true);
}

  return {
    init() {

    },
  };
}
