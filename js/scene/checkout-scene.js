// الكاشير الفيزيائي والإدارة والشاشات في المشهد.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_checkoutScene(mmRuntime) {
  mmRuntime.tillUnits = tillUnits;
  mmRuntime.tillUnitLayout = tillUnitLayout;
  mmRuntime.posButtons = posButtons;
  mmRuntime.pcQuad = pcQuad;
  mmRuntime.regQuad = regQuad;
  mmRuntime.drawManagement = drawManagement;
  mmRuntime.drawTill = drawTill;
  mmRuntime.clockNow = clockNow;
  mmRuntime.drawTill2 = drawTill2;

function tillUnits(g) { const T = g.till; return T.units && T.units.length ? T.units : (T.cust ? (T.cust.basket || []).flatMap((bb) => Array.from({ length: bb.qty }, () => ({ id: bb.id, scanned: false }))) : []); }

function tillUnitLayout(g) {   // مصدر واحد للرسم وشعاع اللمس: كل الوحدات، فهرس أصلي، خانات ثابتة مهما اتمسح
  const units = tillUnits(g), n = units.length; if (!n) return [];
  const cols = n <= 6 ? 3 : n <= 12 ? 4 : n <= 20 ? 5 : 6, rows = Math.ceil(n / cols);
  const x0 = mmRuntime.BELT_X0 + 0.08, x1 = mmRuntime.BELT_X1 - 0.08, z0 = mmRuntime.TILL_Z - 0.40, z1 = mmRuntime.TILL_Z + 0.44;
  const cw = (x1 - x0) / cols, cd = (z1 - z0) / rows;
  return units.map((u, i) => { const c = i % cols, r = Math.floor(i / cols);
    return { i: i, unit: u, x: x0 + (c + 0.5) * cw, z: z0 + (r + 0.5) * cd, y: 1.19, w: Math.min(0.26, cw * 0.80), d: Math.min(0.24, cd * 0.80), h: 0.20, cw: cw, cd: cd }; });
}

function posButtons(g) {   // مستطيلات منطقية ٣٢٠×٢٠٠ واحدة لرسم الشاشة الفيزيائية ولمسها
  const T = g.till, out = [];
  if (T.state === 'pay' && T.cust) {
    const names = { cash: '💵 كاش', card: '💳 كارت', wallet: '📱 محفظة' };
    mmRuntime.CONFIG.pay.forEach((m, i) => out.push({ id: 'pay:' + m, x: 8 + i * 104, y: 132, w: 96, h: 56, label: names[m], want: T.want === m, disabled: !(g.pos && g.pos.accept[m]) }));
  } else if (T.state === 'change' && T.cust) {
    const bs = [['chg:1','+1'],['chg:5','+5'],['chg:10','+10'],['chg:20','+20'],['chg:50','+50'],['chg:100','+100'],['chg:clr','↺ مسح'],['chg:all','الكل ' + T.change],['chg:ok','✓ OK']];
    bs.forEach((b, i) => out.push({ id: b[0], x: 8 + (i % 3) * 104, y: 84 + Math.floor(i / 3) * 38, w: 96, h: 35, label: b[1], want: b[0] === 'chg:ok' }));
  }
  return out;
}

function pcQuad() {
  const zs = mmRuntime.MGMT_Z - 0.052, xp = mmRuntime.PC_X;
  return [[xp - 0.47, 1.76, zs], [xp + 0.47, 1.76, zs], [xp + 0.47, 1.20, zs], [xp - 0.47, 1.20, zs]];
}

function regQuad() {
  // شاشة فيزيائية كبيرة وشها للكاشير شمال الكاونتر؛ شمال الصورة من مكانه هو +x
  const zs = mmRuntime.TILL_Z + 0.10, xr = mmRuntime.REG_X;
  return [[xr + 0.65, 2.08, zs], [xr - 0.65, 2.08, zs], [xr - 0.65, 1.27, zs], [xr + 0.65, 1.27, zs]];
}

function drawManagement(g) {
  const x = mmRuntime.MGMT_X, z = mmRuntime.MGMT_Z;
  // مكتب إدارة كامل ملتصق بالحيطة الشمالية، منفصل عن الكاشير والبوابة
  mmRuntime.boxShape(x, 0.45, z, mmRuntime.MGMT_W, 0.9, mmRuntime.MGMT_D, 0, '#6f4a2d', { grad: true });
  mmRuntime.boxShape(x, 0.94, z, mmRuntime.MGMT_W + 0.14, 0.09, mmRuntime.MGMT_D + 0.14, 0, '#b9824a', { grad: true });
  mmRuntime.boxShape(x - 0.82, 0.48, z + mmRuntime.MGMT_D / 2 + 0.018, 0.68, 0.68, 0.035, 0, '#54351f', {});
  mmRuntime.boxShape(x + 0.82, 0.48, z + mmRuntime.MGMT_D / 2 + 0.018, 0.68, 0.68, 0.035, 0, '#54351f', {});
  mmRuntime.shadowEllipse(x, z + 0.15, 1.35, 0.58, 0.18);
  // شاشة على قاعدة فوق سطح المكتب مباشرة + كيبورد وماوس وكيسة
  mmRuntime.boxShape(x, 1.48, z - 0.10, 1.04, 0.68, 0.08, 0, '#20262e', { grad: true });
  mmRuntime.boxShape(x, 1.10, z - 0.10, 0.18, 0.24, 0.13, 0, '#39424c', {});
  mmRuntime.boxShape(x, 1.005, z - 0.08, 0.52, 0.045, 0.30, 0, '#39424c', {});
  mmRuntime.pushFace(pcQuad(), [0, 0, 1], [10, 20, 30], [1, 1, 1], {});
  mmRuntime.boxShape(x, 1.01, z + 0.24, 0.72, 0.035, 0.24, 0, '#252b32', {});
  for (let k = 0; k < 3; k++) mmRuntime.boxShape(x, 1.035, z + 0.17 + k * 0.07, 0.64, 0.012, 0.032, 0, '#4b5662', { noedge: true });
  mmRuntime.boxShape(x + 0.52, 1.02, z + 0.24, 0.11, 0.05, 0.17, 0, '#39424c', {});
  mmRuntime.boxShape(x - 0.92, 1.22, z - 0.08, 0.24, 0.46, 0.38, 0, '#242b33', { grad: true });
  mmRuntime.boxShape(x - 0.92, 1.34, z + 0.12, 0.05, 0.05, 0.012, 0, '#6fe3a0', { noedge: true, emis: 0.5 });
  mmRuntime.boxShape(x + 0.92, 1.03, z + 0.05, 0.34, 0.07, 0.42, 0.08, '#f2ead8', {});
  // لافتة على الحيطة نفسها، مش نص طاير
  mmRuntime.boxShape(x, 2.94, mmRuntime.Z0 + 0.055, 2.25, 0.48, 0.07, 0, '#173d5c', { grad: true });
  mmRuntime.label3([x, 2.94, mmRuntime.Z0 + 0.098], 'التطويرات والإدارة', 0.29, '#ffffff', { plane: true, yaw: 0, w: 2.08, h: 0.40 });
  mmRuntime.boxShape(x, 2.60, mmRuntime.Z0 + 0.045, 1.55, 0.20, 0.05, 0, '#12877a', {});
  mmRuntime.label3([x, 2.60, mmRuntime.Z0 + 0.078], 'كمبيوتر الإدارة', 0.15, '#ffffff', { plane: true, yaw: 0, w: 1.42, h: 0.18 });
}

function drawTill(g) {
  const T = g.till, tx = mmRuntime.TILL_X, tz = mmRuntime.TILL_Z, fz = tz + mmRuntime.TILL_D / 2, bz = tz - mmRuntime.TILL_D / 2;
  const xr = mmRuntime.REG_X;
  // كاونتر كاشير واحد واضح: الزبون جنوبه والكاشير شماله
  mmRuntime.boxShape(tx, 0.48, tz, mmRuntime.TILL_W, 0.96, mmRuntime.TILL_D, 0, '#f0efe9', { grad: true });
  mmRuntime.boxShape(tx, 0.64, fz + 0.02, mmRuntime.TILL_W * 0.97, 0.56, 0.03, 0, mmRuntime.v2Theme(g).accent, {});
  mmRuntime.boxShape(tx, 0.98, tz, mmRuntime.TILL_W + 0.14, 0.09, mmRuntime.TILL_D + 0.14, 0, '#f7f6f2', { grad: true });
  mmRuntime.boxShape(tx, 0.92, tz, mmRuntime.TILL_W + 0.16, 0.03, mmRuntime.TILL_D + 0.16, 0, '#d5d4ce', {});
  mmRuntime.shadowEllipse(tx, tz, mmRuntime.TILL_W * 0.62, 0.72, 0.18);
  // سير المنتجات غرب جهاز القراءة
  const bl = mmRuntime.BELT_X1 - mmRuntime.BELT_X0, bcx = (mmRuntime.BELT_X0 + mmRuntime.BELT_X1) / 2, beltZ = tz + 0.02;
  mmRuntime.boxShape(bcx, 1.045, beltZ, bl + 0.1, 0.06, 1.02, 0, '#3b4148', { grad: true });
  mmRuntime.boxShape(bcx, 1.082, beltZ, bl, 0.014, 0.92, 0, '#20242a', {});
  for (let k = 0; k < 12; k++) mmRuntime.boxShape(mmRuntime.BELT_X0 + (k + 0.5) * bl / 12, 1.093, beltZ, 0.025, 0.005, 0.88, 0, '#343b44', { noedge: true });
  mmRuntime.boxShape(bcx, 1.10, beltZ - 0.50, bl + 0.1, 0.11, 0.035, 0, '#d8dde2', {});
  mmRuntime.boxShape(bcx, 1.10, beltZ + 0.50, bl + 0.1, 0.11, 0.035, 0, '#d8dde2', {});
  if (g.maint && g.maint.belt) { mmRuntime.boxShape(bcx, 1.10, beltZ - 0.53, 0.7, 0.16, 0.03, 0, '#8a2b20', {}); mmRuntime.label3([bcx, 1.10, beltZ - 0.552], 'سير بطيء', 0.11, '#ffffff', { plane: true, yaw: Math.PI, w: 0.64, h: 0.14 }); }
  if (T.cust && ['scan', 'pay', 'change', 'paying'].includes(T.state)) {
    for (const q of tillUnitLayout(g)) {
      const it = mmRuntime.ITEMS[mmRuntime.IDX[q.unit.id]], slide = q.unit.scanned && T.lastScan === q.i && T.beam > 0 ? (0.55 - T.beam) * 0.10 : 0;
      const px = q.x + slide;
      mmRuntime.boxShape(px, q.y, q.z, q.w, q.h, q.d, 0, it.color, { grad: true });
      mmRuntime.boxShape(px, q.y + q.h / 2 + 0.004, q.z, q.w * 0.72, 0.008, q.d * 0.72, 0, q.unit.scanned ? '#2f9e5f' : '#ffffff', { noedge: true });
      mmRuntime.boxShape(px, q.y, q.z - q.d / 2 - 0.005, Math.min(0.11, q.w * 0.55), 0.11, 0.008, 0, '#ffffff', { noedge: true });
      mmRuntime.boxShape(px, q.y, q.z - q.d / 2 - 0.011, Math.min(0.075, q.w * 0.38), 0.075, 0.006, 0, '#151515', { noedge: true });
      mmRuntime.label3([px, q.y + 0.015, q.z - q.d / 2 - 0.02], q.unit.id, 0.085, '#fff', { kind: 'icon', plane: true, yaw: Math.PI, w: 0.13, h: 0.13 });
      if (q.unit.scanned) mmRuntime.boxShape(px, q.y - 0.055, q.z - q.d / 2 - 0.014, q.w * 0.8, 0.025, 0.008, 0, '#35d07f', { emis: 0.35, noedge: true });
    }
  }
  // جهاز QR/باركود ثابت على قاعدة + قارئ يدوي في حامل، وكلاهما على الكاونتر
  mmRuntime.boxShape(mmRuntime.SCAN_X, 1.06, beltZ, 0.34, 0.07, 0.36, 0, '#252b32', { grad: true });
  mmRuntime.boxShape(mmRuntime.SCAN_X, 1.105, beltZ, 0.24, 0.018, 0.26, 0, T.beam > 0 ? '#ff2d2d' : '#5b1220', { emis: T.beam > 0 ? 0.9 : 0.18 });
  mmRuntime.boxShape(mmRuntime.SCAN_X + 0.13, 1.28, beltZ + 0.15, 0.055, 0.42, 0.055, 0, '#39424c', {});
  mmRuntime.boxR(mmRuntime.SCAN_X + 0.02, 1.54, beltZ + 0.08, 0.30, 0.18, 0.24, 0, -0.38, 0, '#20262e', { grad: true });
  mmRuntime.boxR(mmRuntime.SCAN_X - 0.02, 1.50, beltZ - 0.015, 0.20, 0.11, 0.018, 0, -0.38, 0, T.beam > 0 ? '#ff3030' : '#7a1020', { emis: 0.75, noedge: true });
  mmRuntime.boxR(mmRuntime.SCAN_X + 0.02, 1.52, beltZ + 0.205, 0.20, 0.11, 0.018, 0, -0.38, 0, T.beam > 0 ? '#ff3030' : '#a11224', { emis: 0.65, noedge: true });
  mmRuntime.boxShape(mmRuntime.SCAN_X - 0.02, 1.68, beltZ + 0.08, 0.07, 0.035, 0.07, 0, T.beam > 0 ? '#4ade80' : '#ffd166', { emis: 0.7, noedge: true });
  if (T.beam > 0) {
    const q = tillUnitLayout(g).find((x) => x.i === T.lastScan) || { x: mmRuntime.BELT_X1 - 0.16, z: beltZ, y: 1.19 };
    mmRuntime.pushFace([[mmRuntime.SCAN_X - 0.02, 1.50, beltZ - 0.03], [mmRuntime.SCAN_X + 0.08, 1.50, beltZ - 0.03], [q.x + 0.08, q.y + 0.08, q.z + 0.08], [q.x - 0.08, q.y + 0.08, q.z - 0.08]], null, [255, 35, 35], [1, 1, 1], { alpha: 0.48, unlit: true, noedge: true });
    mmRuntime.boxShape(q.x, q.y + 0.10, q.z, 0.035, 0.035, 0.30, 0, '#ff2020', { emis: 1, noedge: true });
  }
  // كمبيوتر POS مستقل: قاعدة على الكاونتر، شاشة، كيبورد، درج وطابعة
  mmRuntime.boxShape(xr, 1.08, tz + 0.08, 0.92, 0.12, 0.58, 0, '#30373f', { grad: true });
  mmRuntime.boxShape(xr, 1.675, tz + 0.16, 1.40, 0.91, 0.09, 0, '#20262e', { grad: true });
  mmRuntime.boxShape(xr, 1.17, tz + 0.18, 0.18, 0.20, 0.14, 0, '#39424c', {});
  mmRuntime.boxShape(xr, 1.075, tz + 0.20, 0.52, 0.045, 0.32, 0, '#39424c', {});
  mmRuntime.pushFace(regQuad(), [0, 0, -1], [10, 20, 30], [1, 1, 1], {});
  mmRuntime.boxShape(xr, 1.06, tz - 0.28, 0.72, 0.04, 0.24, 0, '#252b32', {});
  for (let r2 = 0; r2 < 3; r2++) for (let k = 0; k < 8; k++) mmRuntime.boxShape(xr - 0.31 + k * 0.088, 1.09, tz - 0.35 + r2 * 0.07, 0.065, 0.014, 0.05, 0, k === 7 ? '#2a9d8f' : '#4b5662', { noedge: true });
  const ledCol = T.led === 'red' ? '#ff5a5a' : T.led === 'amber' ? '#ffb703' : '#4ade80';
  mmRuntime.boxShape(xr - 0.62, 1.10, tz + 0.34, 0.07, 0.16, 0.07, 0, '#39424c', {});
  mmRuntime.boxR(xr - 0.62, 1.25, tz + 0.34, 0.22, 0.06, 0.30, 0, 0.35, 0, '#20262e', { grad: true });
  mmRuntime.boxShape(xr - 0.62, 1.30, tz + 0.27, 0.06, 0.025, 0.05, 0, ledCol, { emis: 0.7, noedge: true });
  mmRuntime.boxShape(-7.22, 1.14, tz - 0.22, 0.30, 0.22, 0.28, 0, '#4a5560', { grad: true });
  mmRuntime.boxShape(-7.22, 1.27, tz - 0.22, 0.22, 0.02, 0.09, 0, '#dfe6ec', {});
  if (T.receipt > 0.02) mmRuntime.boxShape(-7.22, 1.29 + T.receipt * 0.18, tz - 0.22, 0.20, T.receipt * 0.36, 0.018, 0, '#fbf7ee', {});
  const dr = T.drawer || 0;
  mmRuntime.boxShape(xr, 0.88, bz - 0.02 - dr * 0.30, 0.82, 0.10, 0.38, 0, '#d9d9d2', { grad: true });
  if (dr > 0.15) for (let n = 0; n < 5; n++) mmRuntime.boxShape(xr - 0.32 + n * 0.16, 0.945, bz - 0.02 - dr * 0.30, 0.12, 0.02, 0.26, 0, n % 2 ? '#8ecae6' : '#c9a227', {});
  // لافتة معلقة بأسلاك، والكتابة على وجهي اللوحة فقط
  mmRuntime.boxShape(tx - 0.72, 3.35, tz, 0.035, 1.25, 0.035, 0, '#555b62', { noedge: true });
  mmRuntime.boxShape(tx + 0.72, 3.35, tz, 0.035, 1.25, 0.035, 0, '#555b62', { noedge: true });
  mmRuntime.boxShape(tx, 2.66, tz, 1.85, 0.44, 0.07, 0, mmRuntime.v2Theme(g).accent, { grad: true });
  mmRuntime.label3([tx, 2.66, tz + 0.042], 'الكاشير', 0.27, '#ffffff', { plane: true, yaw: 0, w: 1.68, h: 0.37 });
  mmRuntime.label3([tx, 2.66, tz - 0.042], 'الكاشير', 0.27, '#ffffff', { plane: true, yaw: Math.PI, w: 1.68, h: 0.37 });
  for (let i = 1; i < Math.min(6, mmRuntime.QUEUE_SPOTS.length); i++) {
    const p = mmRuntime.QUEUE_SPOTS[i];
    mmRuntime.pushFace([[p[0] - 0.22, 0.014, p[1] - 0.1], [p[0] + 0.22, 0.014, p[1] - 0.1], [p[0] + 0.22, 0.014, p[1] + 0.1], [p[0] - 0.22, 0.014, p[1] + 0.1]], null, [255, 226, 150], [1, 1, 1], { alpha: 0.45 });
  }
}

function clockNow() { return mmRuntime._clk; }

function drawTill2(g) {
  const tx = mmRuntime.TILL2_X, tz = mmRuntime.TILL2_Z, fz = tz - mmRuntime.TILL_D / 2, bz = tz + mmRuntime.TILL_D / 2, c2 = g.c2;
  mmRuntime.boxShape(tx, 0.48, tz, mmRuntime.TILL_W, 0.96, mmRuntime.TILL_D, 0, '#f0efe9', { grad: true });
  mmRuntime.boxShape(tx, 0.64, fz - 0.02, mmRuntime.TILL_W * 0.96, 0.56, 0.03, 0, '#3a3f46', {});
  mmRuntime.boxShape(tx, 0.98, tz, mmRuntime.TILL_W + 0.14, 0.09, mmRuntime.TILL_D + 0.14, 0, '#f7f6f2', { grad: true });
  mmRuntime.shadowEllipse(tx, tz, 1.05, 0.72, 0.18);
  mmRuntime.boxShape(tx, 1.5, tz + 0.05, 0.9, 0.62, 0.08, 0, '#262d35', { grad: true });
  mmRuntime.boxShape(tx, 1.5, tz + 0.0, 0.8, 0.52, 0.02, 0, c2 && c2.cust ? '#2f7d4f' : '#14365a', {});
  mmRuntime.boxShape(tx, 1.15, tz + 0.05, 0.16, 0.3, 0.16, 0, '#39424c', {});
  mmRuntime.boxShape(tx - 0.5, 1.06, bz - 0.22, 0.26, 0.1, 0.2, 0, '#39424c', { grad: true });
  mmRuntime.boxShape(tx - 0.5, 1.12, bz - 0.22, 0.2, 0.02, 0.14, 0, c2 && c2.cust && c2.t % 0.5 < 0.25 ? '#ff4d4d' : '#8fe3c8', {});
  mmRuntime.boxShape(tx, 2.62, tz - 0.22, 1.9, 0.36, 0.06, 0, mmRuntime.v2Theme(g).accent, {});
  mmRuntime.label3([tx, 2.62, tz - 0.255], 'كاشير ٢', 0.27, '#ffffff', { plane: true, yaw: Math.PI, w: 1.7, h: 0.31 }); mmRuntime.label3([tx, 2.62, tz - 0.185], 'كاشير ٢', 0.27, '#ffffff', { plane: true, yaw: 0, w: 1.7, h: 0.31 });
  mmRuntime.boxShape(tx, 2.85, tz - 0.22, 0.03, 0.3, 0.03, 0, '#4a4a4a');
  const p = mmRuntime.SERVICE2;
  mmRuntime.pushFace([[p[0] - 0.22, 0.014, p[1] - 0.1], [p[0] + 0.22, 0.014, p[1] - 0.1], [p[0] + 0.22, 0.014, p[1] + 0.1], [p[0] - 0.22, 0.014, p[1] + 0.1]], null, [255, 226, 150], [1, 1, 1], { alpha: 0.45 });
}

  return {
    init() {
// ---------- بناء المحل ----------
mmRuntime.C_WALL = '#f4f2ec';
mmRuntime.C_WALL2 = '#eceadf';
mmRuntime.C_WAIN = '#d9d9d2';
mmRuntime.C_TRIM = '#c53028';
mmRuntime.C_WOOD = '#b9824a';
mmRuntime.C_WOOD_D = '#8a5a2b';
mmRuntime.C_WOOD_L = '#d0a06a';
mmRuntime.C_FLOOR_A = '#f7f5f0';
mmRuntime.C_FLOOR_B = '#ebe9e3';
mmRuntime.C_CONC_A = '#c3cad0';
mmRuntime.C_CONC_B = '#b6bec6';
// إحداثيات عالمية صريحة: لا تحويل دوران حوالين الكاونتر يزوّح الأجهزة بعيدًا عنه.
mmRuntime.PC_X = mmRuntime.MGMT_X;
mmRuntime.REG_X = -4.35;
mmRuntime.BELT_X0 = -7.32;
mmRuntime.BELT_X1 = -5.58;
mmRuntime.SCAN_X = -5.34;
mmRuntime._clk = 0;
    },
  };
}
