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

function basketUnits(c) { return c ? (c.basket || []).flatMap((bb) => Array.from({ length: bb.qty }, () => ({ id: bb.id, scanned: false }))) : []; }
function tillUnits(g) { const T = g.till; return T.units && T.units.length ? T.units : basketUnits(T.cust); }
function autoBoxUnits(box) { return box && box.cust ? (box.units && box.units.length ? box.units : basketUnits(box.cust)) : []; }

function unitLayout(units, x0, x1, zc) {
  const n = units.length; if (!n) return [];
  const cols = n <= 6 ? 3 : n <= 12 ? 4 : n <= 20 ? 5 : 6, rows = Math.ceil(n / cols);
  const z0 = zc - 0.42, z1 = zc + 0.42;
  const cw = (x1 - x0) / cols, cd = (z1 - z0) / rows;
  // نفس مقياس نموذج الرف (k=1) تقريبًا، ويصغر موحّدًا مع الزحمة حتى لا تتداخل المنتجات.
  const scale = Math.max(0.62, Math.min(1.15, cw / 0.30, cd / 0.24));
  return units.map((u, i) => { const c = i % cols, r = Math.floor(i / cols);
    return { i: i, unit: u, x: x0 + (c + 0.5) * cw, z: z0 + (r + 0.5) * cd, y: 1.19, baseY: 1.09, scale: scale, w: Math.min(0.26, cw * 0.80), d: Math.min(0.24, cd * 0.80), h: 0.20, cw: cw, cd: cd }; });
}

function tillUnitLayout(g) {   // مصدر واحد للرسم وشعاع اللمس: كل الوحدات، فهرس أصلي، خانات ثابتة مهما اتمسح
  return unitLayout(tillUnits(g), mmRuntime.BELT_X0 + 0.08, mmRuntime.BELT_X1 - 0.08, mmRuntime.TILL_Z + 0.02);
}

// رسم وحدات حزام واحدة للاعب أو الموظف: نفس drawProduct بتاع الرفوف،
// والقطعة اللي الموظف بيمسحها دلوقتي بتتقدم ناحية القارئ (+x) مع تقدم زمنها.
function drawBeltUnits(layout, box) {
  const { drawProduct, tfOn, tfOff } = mmRuntime;
  const nextI = box ? layout.findIndex((q) => !q.unit.scanned) : -1;
  let frac = 0;
  if (box && nextI >= 0 && box.dur && box.scanDur && layout.length) {
    const per = box.scanDur / layout.length, elapsed = box.dur - Math.max(box.t, 0);
    frac = Math.max(0, Math.min(1, (elapsed - nextI * per) / per));
  }
  for (const q of layout) {
    let slide = 0;
    if (box) slide = q.i === nextI ? frac * Math.min(0.18, q.cw * 0.35) : (q.unit.scanned ? Math.min(0.06, q.cw * 0.12) : 0);
    else if (q.unit.scanned && mmRuntime.g.till.lastScan === q.i && mmRuntime.g.till.beam > 0) slide = (0.55 - mmRuntime.g.till.beam) * 0.10;
    const px = q.x + slide;
    // علامة المسح قاعدة خضراء رفيعة تحت المنتج، من غير ما تغطي شكله الحقيقي.
    if (q.unit.scanned) mmRuntime.boxShape(px, q.baseY + 0.004, q.z, q.w * 0.94, 0.008, q.d * 0.94, 0, '#2f9e5f', { emis: 0.22, noedge: true });
    else if (coDetail() && q.i === (box ? nextI : layout.findIndex((x) => !x.unit.scanned))) {
      const pulse = 0.35 + 0.25 * Math.sin((mmRuntime.clock || 0) * 6);
      mmRuntime.boxShape(px, q.baseY + 0.004, q.z, q.w * 1.02, 0.006, q.d * 1.02, 0, '#ffb703', { emis: pulse, noedge: true, alpha: 0.55 });
    }
    tfOn(px, q.z, Math.PI, 0, 0);
    drawProduct(mmRuntime.IDX[q.unit.id], px, q.baseY, q.z, q.scale, 1);
    tfOff();
  }
}


// v2-25 phase6: visual-only checkout detail. No sale/belt/payment logic here.
// Detail tiers follow the graphics preset: low keeps the essentials only
// (shadow/reflection already off there), medium/auto add trim, high/ultra
// add fine detail. Canvas consumes the same stream as flat color.
function coDetail() {
  const pr = mmRuntime.gfx && mmRuntime.gfx.preset;
  return pr === 'low' ? 0 : (pr === 'high' || pr === 'ultra') ? 2 : 1;
}
const CO_METAL = { rough: 0.35, metal: 0.85 };
const CO_PLASTIC = { rough: 0.55, metal: 0.05 };
const CO_GLASS = { rough: 0.12, metal: 0.4 };
// Counter dressing shared by both tills: front = customer side sign (+1/-1).
function coCounterTrim(g, tx, tz, front, open) {
  const d = coDetail(), accent = mmRuntime.v2Theme(g).accent;
  const fz = tz + front * (mmRuntime.TILL_D / 2);
  // kick plate + countertop metal edge (all tiers: identity of the counter)
  mmRuntime.boxShape(tx, 0.07, fz + front * 0.012, mmRuntime.TILL_W * 0.98, 0.14, 0.025, 0, '#3a4048', CO_METAL);
  mmRuntime.boxShape(tx, 1.035, tz, mmRuntime.TILL_W + 0.16, 0.035, mmRuntime.TILL_D + 0.16, 0, '#c8ccd2', CO_METAL);
  if (!d) return;
  // front service panels with accent inlay + under-counter LED strip
  for (let i = 0; i < 4; i++) {
    const px = tx - mmRuntime.TILL_W / 2 + (i + 0.5) * mmRuntime.TILL_W / 4;
    mmRuntime.boxShape(px, 0.52, fz + front * 0.016, mmRuntime.TILL_W / 4 - 0.09, 0.62, 0.03, 0, '#e8e6df', { grad: true, rough: 0.6 });
    mmRuntime.boxShape(px, 0.80, fz + front * 0.034, mmRuntime.TILL_W / 4 - 0.20, 0.045, 0.012, 0, accent, { noedge: true, emis: 0.12 });
  }
  mmRuntime.boxShape(tx, 0.965, fz + front * 0.03, mmRuntime.TILL_W * 0.96, 0.022, 0.014, 0, accent, { noedge: true, emis: 0.55 });
  // side end caps + bag rack with hanging bags at the bagging end
  for (const sx of [-1, 1])
    mmRuntime.boxShape(tx + sx * (mmRuntime.TILL_W / 2 + 0.03), 0.52, tz, 0.06, 0.96, mmRuntime.TILL_D * 0.94, 0, '#d9d7cf', { grad: true, rough: 0.6 });
  const bx = tx + mmRuntime.TILL_W / 2 - 0.28;
  mmRuntime.boxShape(bx, 1.22, tz - front * 0.34, 0.035, 0.36, 0.035, 0, '#8a929c', CO_METAL);
  mmRuntime.boxShape(bx, 1.40, tz - front * 0.34, 0.34, 0.03, 0.035, 0, '#8a929c', CO_METAL);
  for (let i = 0; i < 3; i++)
    mmRuntime.boxShape(bx - 0.11 + i * 0.11, 1.24, tz - front * 0.34, 0.085, 0.30, 0.018, 0,
      i === 1 ? accent : '#f4f1e6', { alpha: 0.92, rough: 0.8 });
  // lane status light: green when serving, amber when free
  const lx = tx - mmRuntime.TILL_W / 2 + 0.16;
  mmRuntime.boxShape(lx, 1.62, tz - front * 0.42, 0.035, 1.15, 0.035, 0, '#4a5158', CO_METAL);
  mmRuntime.boxShape(lx, 2.24, tz - front * 0.42, 0.13, 0.13, 0.13, 0, open ? '#2fbf71' : '#ffb703',
    { emis: 0.85, noedge: true });
  if (d < 2) return;
  // fine detail: panel screws, price-check shelf lip, divider bar on counter
  for (let i = 0; i < 8; i++)
    mmRuntime.boxShape(tx - mmRuntime.TILL_W / 2 + 0.18 + i * (mmRuntime.TILL_W - 0.36) / 7,
      0.24, fz + front * 0.036, 0.022, 0.022, 0.01, 0, '#9aa2ab', { ...CO_METAL, noedge: true });
  mmRuntime.boxShape(tx - 0.9, 1.09, tz + front * 0.44, 0.62, 0.035, 0.05, 0, accent, CO_PLASTIC);
  mmRuntime.boxShape(tx - 0.9, 1.16, tz + front * 0.44, 0.05, 0.10, 0.05, 0, '#f7f6f2', CO_PLASTIC);
}
// Belt dressing: metal rails, animated slats while serving (visual only,
// belt speed/logic untouched), end roller plate and hazard stripe.
function coBeltTrim(bcx, beltZ, bl, active) {
  const d = coDetail();
  for (const sz of [-1, 1])
    mmRuntime.boxShape(bcx, 1.135, beltZ + sz * 0.50, bl + 0.1, 0.03, 0.045, 0, '#aeb6bf', CO_METAL);
  if (!d) return;
  const step = bl / 12;
  const off = active ? ((mmRuntime.clock || 0) * 0.30) % step : 0;
  for (let k = 0; k < 12; k++)
    mmRuntime.boxShape(bcx - bl / 2 + ((k + 0.5) * step + off) % bl, 1.096, beltZ, 0.03, 0.006, 0.86, 0, '#454e58', { noedge: true, rough: 0.7 });
  mmRuntime.boxShape(bcx + bl / 2 + 0.045, 1.06, beltZ, 0.05, 0.10, 0.94, 0, '#59626c', CO_METAL);
  if (d < 2) return;
  for (let k = 0; k < 6; k++)
    mmRuntime.boxShape(bcx - bl / 2 + 0.08 + k * 0.09, 1.115, beltZ + 0.50, 0.045, 0.012, 0.05, 0,
      k % 2 ? '#20242a' : '#f4c430', { noedge: true });
}
// Customer-facing total display on a pole (visual; value mirrors till total).
function coCustomerDisplay(g, x, tz, front, total, label) {
  if (!coDetail()) return;
  mmRuntime.boxShape(x, 1.38, tz + front * 0.30, 0.04, 0.62, 0.04, 0, '#4a5158', CO_METAL);
  mmRuntime.boxShape(x, 1.78, tz + front * 0.30, 0.56, 0.30, 0.05, 0, '#20262e', { grad: true, ...CO_PLASTIC });
  mmRuntime.boxShape(x, 1.78, tz + front * 0.332, 0.48, 0.22, 0.012, 0, '#0d2b26', { emis: 0.35, noedge: true, ...CO_GLASS });
  if (total != null) mmRuntime.label3([x, 1.78, tz + front * 0.345], label + ' ' + total, 0.13, '#7dffc4',
    { plane: true, yaw: front > 0 ? 0 : Math.PI, w: 0.46, h: 0.18 });
}

function posButtons(g) {   // مستطيلات منطقية ٣٢٠×٢٠٠ واحدة لرسم الشاشة الفيزيائية ولمسها
  const T = g.till, out = [];
  if (T.state === 'pay' && T.cust) {
    const names = { cash: '💵 كاش', card: '💳 كارت', wallet: '📱 محفظة' };
    mmRuntime.CONFIG.pay.forEach((m, i) => out.push({ id: 'pay:' + m, x: 8 + i * 104, y: 132, w: 96, h: 56, label: names[m], want: T.want === m, disabled: !(g.pos && g.pos.accept[m]) }));
  } else if (T.state === 'change' && T.cust) {
    const bs = [['chg:1','+1'],['chg:5','+5'],['chg:10','+10'],['chg:20','+20'],['chg:50','+50'],['chg:100','+100'],['chg:clr','↺ مسح'],['chg:all','الكل ' + T.change],['chg:ok','✓ تأكيد']];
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
    const { shadowEllipse, pushFace, label3 } = mmRuntime;
  const x = mmRuntime.MGMT_X, z = mmRuntime.MGMT_Z;
  // مكتب إدارة كامل ملتصق بالحيطة الشمالية، منفصل عن الكاشير والبوابة
  mmRuntime.boxShape(x, 0.45, z, mmRuntime.MGMT_W, 0.9, mmRuntime.MGMT_D, 0, '#6f4a2d', { grad: true });
  mmRuntime.boxShape(x, 0.94, z, mmRuntime.MGMT_W + 0.14, 0.09, mmRuntime.MGMT_D + 0.14, 0, '#b9824a', { grad: true });
  mmRuntime.boxShape(x - 0.82, 0.48, z + mmRuntime.MGMT_D / 2 + 0.018, 0.68, 0.68, 0.035, 0, '#54351f', {});
  mmRuntime.boxShape(x + 0.82, 0.48, z + mmRuntime.MGMT_D / 2 + 0.018, 0.68, 0.68, 0.035, 0, '#54351f', {});
  shadowEllipse(x, z + 0.15, 1.35, 0.58, 0.18);
  // شاشة على قاعدة فوق سطح المكتب مباشرة + كيبورد وماوس وكيسة
  mmRuntime.boxShape(x, 1.48, z - 0.10, 1.04, 0.68, 0.08, 0, '#20262e', { grad: true });
  mmRuntime.boxShape(x, 1.10, z - 0.10, 0.18, 0.24, 0.13, 0, '#39424c', {});
  mmRuntime.boxShape(x, 1.005, z - 0.08, 0.52, 0.045, 0.30, 0, '#39424c', {});
  pushFace(pcQuad(), [0, 0, 1], [10, 20, 30], [1, 1, 1], {});
  mmRuntime.boxShape(x, 1.01, z + 0.24, 0.72, 0.035, 0.24, 0, '#252b32', {});
  for (let k = 0; k < 3; k++) mmRuntime.boxShape(x, 1.035, z + 0.17 + k * 0.07, 0.64, 0.012, 0.032, 0, '#4b5662', { noedge: true });
  mmRuntime.boxShape(x + 0.52, 1.02, z + 0.24, 0.11, 0.05, 0.17, 0, '#39424c', {});
  mmRuntime.boxShape(x - 0.92, 1.22, z - 0.08, 0.24, 0.46, 0.38, 0, '#242b33', { grad: true });
  mmRuntime.boxShape(x - 0.92, 1.34, z + 0.12, 0.05, 0.05, 0.012, 0, '#6fe3a0', { noedge: true, emis: 0.5 });
  mmRuntime.boxShape(x + 0.92, 1.03, z + 0.05, 0.34, 0.07, 0.42, 0.08, '#f2ead8', {});
  // لافتة على الحيطة نفسها، مش نص طاير
  mmRuntime.boxShape(x, 2.94, mmRuntime.Z0 + 0.055, 2.25, 0.48, 0.07, 0, '#173d5c', { grad: true });
  label3([x, 2.94, mmRuntime.Z0 + 0.098], 'التطويرات والإدارة', 0.29, '#ffffff', { plane: true, yaw: 0, w: 2.08, h: 0.40 });
  mmRuntime.boxShape(x, 2.60, mmRuntime.Z0 + 0.045, 1.55, 0.20, 0.05, 0, '#12877a', {});
  label3([x, 2.60, mmRuntime.Z0 + 0.078], 'كمبيوتر الإدارة', 0.15, '#ffffff', { plane: true, yaw: 0, w: 1.42, h: 0.18 });
}

function drawTill(g) {
    const { shadowEllipse, label3, boxR, pushFace, drawProduct, tfOn, tfOff } = mmRuntime;
  const T = g.till, tx = mmRuntime.TILL_X, tz = mmRuntime.TILL_Z, fz = tz + mmRuntime.TILL_D / 2, bz = tz - mmRuntime.TILL_D / 2;
  const xr = mmRuntime.REG_X;
  // كاونتر كاشير واحد واضح: الزبون جنوبه والكاشير شماله
  // v2-24 هجين: جسم الكاونتر موديل محوّل (عرضه/عمقه مضبوطين على TILL_W/D
  // والحزام غرب والريجستر شرق زي اللعبة)، والحزام والشاشة والقارئ إجرائيون
  // فوقه بنفس إحداثيات اللمس والبيع — لا حسابات ولا مخزون اتغيروا.
  if (!(mmRuntime.drawModel && mmRuntime.drawModel('checkout', tx, 0, tz, 0,
        mmRuntime.TILL_W / 2.02, 1, mmRuntime.TILL_D / 0.62, { region: 1, cacheId: 'checkout' }))) {
    mmRuntime.boxShape(tx, 0.48, tz, mmRuntime.TILL_W, 0.96, mmRuntime.TILL_D, 0, '#f0efe9', { grad: true });
    mmRuntime.boxShape(tx, 0.64, fz + 0.02, mmRuntime.TILL_W * 0.97, 0.56, 0.03, 0, mmRuntime.v2Theme(g).accent, {});
    mmRuntime.boxShape(tx, 0.98, tz, mmRuntime.TILL_W + 0.14, 0.09, mmRuntime.TILL_D + 0.14, 0, '#f7f6f2', { grad: true });
    mmRuntime.boxShape(tx, 0.92, tz, mmRuntime.TILL_W + 0.16, 0.03, mmRuntime.TILL_D + 0.16, 0, '#d5d4ce', {});
  }
  shadowEllipse(tx, tz, mmRuntime.TILL_W * 0.62, 0.72, 0.18);
  coCounterTrim(g, tx, tz, 1, !!(T.cust || (g.c1 && g.c1.cust)));
  // سير المنتجات غرب جهاز القراءة
  const bl = mmRuntime.BELT_X1 - mmRuntime.BELT_X0, bcx = (mmRuntime.BELT_X0 + mmRuntime.BELT_X1) / 2, beltZ = tz + 0.02;
  mmRuntime.boxShape(bcx, 1.045, beltZ, bl + 0.1, 0.06, 1.02, 0, '#3b4148', { grad: true });
  mmRuntime.boxShape(bcx, 1.082, beltZ, bl, 0.014, 0.92, 0, '#20242a', {});
  for (let k = 0; k < 12; k++) mmRuntime.boxShape(mmRuntime.BELT_X0 + (k + 0.5) * bl / 12, 1.093, beltZ, 0.025, 0.005, 0.88, 0, '#343b44', { noedge: true });
  mmRuntime.boxShape(bcx, 1.10, beltZ - 0.50, bl + 0.1, 0.11, 0.035, 0, '#d8dde2', {});
  mmRuntime.boxShape(bcx, 1.10, beltZ + 0.50, bl + 0.1, 0.11, 0.035, 0, '#d8dde2', {});
  if (g.maint && g.maint.belt) { mmRuntime.boxShape(bcx, 1.10, beltZ - 0.53, 0.7, 0.16, 0.03, 0, '#8a2b20', {}); label3([bcx, 1.10, beltZ - 0.552], 'سير بطيء', 0.11, '#ffffff', { plane: true, yaw: Math.PI, w: 0.64, h: 0.14 }); }
  // الحزام للاعب لو هو اللي بيخدم، وإلا لزبون الكاشير الموظف (g.c1) — أولوية اللاعب زي ما هي
  const emp1 = !T.cust && g.c1 && g.c1.cust ? g.c1 : null;
  const beltLayout = T.cust && ['scan', 'pay', 'change', 'paying'].includes(T.state) ? tillUnitLayout(g)
    : emp1 ? unitLayout(autoBoxUnits(emp1), mmRuntime.BELT_X0 + 0.08, mmRuntime.BELT_X1 - 0.08, beltZ) : [];
  coBeltTrim(bcx, beltZ, bl, beltLayout.length > 0);
  if (beltLayout.length) drawBeltUnits(beltLayout, emp1);
  coCustomerDisplay(g, xr + 0.95, tz, 1, T.cust ? T.total : null, 'الإجمالي');
  const beamOn = T.beam > 0 || (emp1 && emp1.beam > 0), beamI = emp1 ? emp1.lastScan : T.lastScan;
  // جهاز QR/باركود ثابت على قاعدة + قارئ يدوي في حامل، وكلاهما على الكاونتر
  mmRuntime.boxShape(mmRuntime.SCAN_X, 1.06, beltZ, 0.34, 0.07, 0.36, 0, '#252b32', { grad: true });
  mmRuntime.boxShape(mmRuntime.SCAN_X, 1.105, beltZ, 0.24, 0.018, 0.26, 0, beamOn ? '#ff2d2d' : '#5b1220', { emis: beamOn ? 0.9 : 0.18 });
  mmRuntime.boxShape(mmRuntime.SCAN_X + 0.13, 1.28, beltZ + 0.15, 0.055, 0.42, 0.055, 0, '#39424c', {});
  boxR(mmRuntime.SCAN_X + 0.02, 1.54, beltZ + 0.08, 0.30, 0.18, 0.24, 0, -0.38, 0, '#20262e', { grad: true });
  boxR(mmRuntime.SCAN_X - 0.02, 1.50, beltZ - 0.015, 0.20, 0.11, 0.018, 0, -0.38, 0, beamOn ? '#ff3030' : '#7a1020', { emis: 0.75, noedge: true });
  boxR(mmRuntime.SCAN_X + 0.02, 1.52, beltZ + 0.205, 0.20, 0.11, 0.018, 0, -0.38, 0, beamOn ? '#ff3030' : '#a11224', { emis: 0.65, noedge: true });
  mmRuntime.boxShape(mmRuntime.SCAN_X - 0.02, 1.68, beltZ + 0.08, 0.07, 0.035, 0.07, 0, beamOn ? '#4ade80' : '#ffd166', { emis: 0.7, noedge: true });
  if (beamOn) {
    const q = beltLayout.find((x) => x.i === beamI) || { x: mmRuntime.BELT_X1 - 0.16, z: beltZ, y: 1.19 };
    pushFace([[mmRuntime.SCAN_X - 0.02, 1.50, beltZ - 0.03], [mmRuntime.SCAN_X + 0.08, 1.50, beltZ - 0.03], [q.x + 0.08, q.y + 0.08, q.z + 0.08], [q.x - 0.08, q.y + 0.08, q.z - 0.08]], null, [255, 35, 35], [1, 1, 1], { alpha: 0.48, unlit: true, noedge: true });
    mmRuntime.boxShape(q.x, q.y + 0.10, q.z, 0.035, 0.035, 0.30, 0, '#ff2020', { emis: 1, noedge: true });
  }
  // كمبيوتر POS مستقل: قاعدة على الكاونتر، شاشة، كيبورد، درج وطابعة
  mmRuntime.boxShape(xr, 1.08, tz + 0.08, 0.92, 0.12, 0.58, 0, '#30373f', { grad: true });
  mmRuntime.boxShape(xr, 1.675, tz + 0.16, 1.40, 0.91, 0.09, 0, '#20262e', { grad: true });
  mmRuntime.boxShape(xr, 1.17, tz + 0.18, 0.18, 0.20, 0.14, 0, '#39424c', {});
  mmRuntime.boxShape(xr, 1.075, tz + 0.20, 0.52, 0.045, 0.32, 0, '#39424c', {});
  pushFace(regQuad(), [0, 0, -1], [10, 20, 30], [1, 1, 1], {});
  if (coDetail()) {
    mmRuntime.boxShape(xr, 2.16, tz + 0.16, 1.46, 0.05, 0.11, 0, '#39424c', CO_PLASTIC);
    mmRuntime.boxShape(xr, 1.19, tz + 0.16, 1.46, 0.05, 0.11, 0, '#39424c', CO_PLASTIC);
    mmRuntime.boxShape(xr + 0.58, 2.02, tz + 0.10, 0.05, 0.05, 0.02, 0, '#4ade80', { emis: 0.8, noedge: true });
  }
  mmRuntime.boxShape(xr, 1.06, tz - 0.28, 0.72, 0.04, 0.24, 0, '#252b32', {});
  for (let r2 = 0; r2 < 3; r2++) for (let k = 0; k < 8; k++) mmRuntime.boxShape(xr - 0.31 + k * 0.088, 1.09, tz - 0.35 + r2 * 0.07, 0.065, 0.014, 0.05, 0, k === 7 ? '#2a9d8f' : '#4b5662', { noedge: true });
  const ledCol = T.led === 'red' ? '#ff5a5a' : T.led === 'amber' ? '#ffb703' : '#4ade80';
  mmRuntime.boxShape(xr - 0.62, 1.10, tz + 0.34, 0.07, 0.16, 0.07, 0, '#39424c', {});
  boxR(xr - 0.62, 1.25, tz + 0.34, 0.22, 0.06, 0.30, 0, 0.35, 0, '#20262e', { grad: true });
  mmRuntime.boxShape(xr - 0.62, 1.30, tz + 0.27, 0.06, 0.025, 0.05, 0, ledCol, { emis: 0.7, noedge: true });
  mmRuntime.boxShape(-7.22, 1.14, tz - 0.22, 0.30, 0.22, 0.28, 0, '#4a5560', { grad: true });
  mmRuntime.boxShape(-7.22, 1.27, tz - 0.22, 0.22, 0.02, 0.09, 0, '#dfe6ec', {});
  if (T.receipt > 0.02) mmRuntime.boxShape(-7.22, 1.29 + T.receipt * 0.18, tz - 0.22, 0.20, T.receipt * 0.36, 0.018, 0, '#fbf7ee', {});
  const dr = T.drawer || 0;
  mmRuntime.boxShape(xr, 0.88, bz - 0.02 - dr * 0.30, 0.82, 0.10, 0.38, 0, '#d9d9d2', { grad: true });
  if (dr > 0.15) for (let n = 0; n < 5; n++) mmRuntime.boxShape(xr - 0.32 + n * 0.16, 0.945, bz - 0.02 - dr * 0.30, 0.12, 0.02, 0.26, 0, n % 2 ? '#8ecae6' : '#c9a227', { rough: 0.85 });
  if (dr > 0.15 && coDetail() === 2) for (let n = 0; n < 6; n++)
    mmRuntime.cylY(xr - 0.30 + (n % 3) * 0.09, 0.962, bz - 0.10 - dr * 0.30 + Math.floor(n / 3) * 0.12, 0.032, 0.032, 0.012, '#d8b13a', { ...CO_METAL, seg: 10 });
  // لافتة معلقة بأسلاك، والكتابة على وجهي اللوحة فقط
  mmRuntime.boxShape(tx - 0.72, 3.35, tz, 0.035, 1.25, 0.035, 0, '#555b62', { noedge: true });
  mmRuntime.boxShape(tx + 0.72, 3.35, tz, 0.035, 1.25, 0.035, 0, '#555b62', { noedge: true });
  mmRuntime.boxShape(tx, 2.66, tz, 1.85, 0.44, 0.07, 0, mmRuntime.v2Theme(g).accent, { grad: true });
  label3([tx, 2.66, tz + 0.042], 'الكاشير', 0.27, '#ffffff', { plane: true, yaw: 0, w: 1.68, h: 0.37 });
  label3([tx, 2.66, tz - 0.042], 'الكاشير', 0.27, '#ffffff', { plane: true, yaw: Math.PI, w: 1.68, h: 0.37 });
  for (let i = 1; i < Math.min(6, mmRuntime.QUEUE_SPOTS.length); i++) {
    const p = mmRuntime.QUEUE_SPOTS[i];
    pushFace([[p[0] - 0.22, 0.014, p[1] - 0.1], [p[0] + 0.22, 0.014, p[1] - 0.1], [p[0] + 0.22, 0.014, p[1] + 0.1], [p[0] - 0.22, 0.014, p[1] + 0.1]], null, [255, 226, 150], [1, 1, 1], { alpha: 0.45 });
  }
}

function clockNow() { return mmRuntime._clk; }

function drawTill2(g) {
    const { shadowEllipse, label3, pushFace } = mmRuntime;
  const tx = mmRuntime.TILL2_X, tz = mmRuntime.TILL2_Z, fz = tz - mmRuntime.TILL_D / 2, bz = tz + mmRuntime.TILL_D / 2, c2 = g.c2;
  if (!(mmRuntime.drawModel && mmRuntime.drawModel('checkout', tx, 0, tz, 0,
        mmRuntime.TILL_W / 2.02, 1, mmRuntime.TILL_D / 0.62, { region: 1, cacheId: 'checkout' }))) {
    mmRuntime.boxShape(tx, 0.48, tz, mmRuntime.TILL_W, 0.96, mmRuntime.TILL_D, 0, '#f0efe9', { grad: true });
    mmRuntime.boxShape(tx, 0.64, fz - 0.02, mmRuntime.TILL_W * 0.96, 0.56, 0.03, 0, '#3a3f46', {});
    mmRuntime.boxShape(tx, 0.98, tz, mmRuntime.TILL_W + 0.14, 0.09, mmRuntime.TILL_D + 0.14, 0, '#f7f6f2', { grad: true });
  }
  shadowEllipse(tx, tz, 1.05, 0.72, 0.18);
  coCounterTrim(g, tx, tz, -1, !!(c2 && c2.cust));
  mmRuntime.boxShape(tx, 1.5, tz + 0.05, 0.9, 0.62, 0.08, 0, '#262d35', { grad: true });
  mmRuntime.boxShape(tx, 1.5, tz + 0.0, 0.8, 0.52, 0.02, 0, c2 && c2.cust ? '#2f7d4f' : '#14365a', {});
  mmRuntime.boxShape(tx, 1.15, tz + 0.05, 0.16, 0.3, 0.16, 0, '#39424c', {});
  // سير الكاشير التاني غرب الشاشة، ومنتجات زبون الموظف عليه بنفس drawProduct
  const b2x0 = tx - 1.72, b2x1 = tx - 0.62, b2cx = (b2x0 + b2x1) / 2, b2z = tz + 0.02;
  mmRuntime.boxShape(b2cx, 1.045, b2z, (b2x1 - b2x0) + 0.08, 0.06, 1.02, 0, '#3b4148', { grad: true });
  mmRuntime.boxShape(b2cx, 1.082, b2z, b2x1 - b2x0, 0.014, 0.92, 0, '#20242a', {});
  for (let k = 0; k < 6; k++) mmRuntime.boxShape(b2x0 + (k + 0.5) * (b2x1 - b2x0) / 6, 1.093, b2z, 0.025, 0.005, 0.88, 0, '#343b44', { noedge: true });
  mmRuntime.boxShape(b2cx, 1.10, b2z - 0.50, (b2x1 - b2x0) + 0.08, 0.11, 0.035, 0, '#d8dde2', {});
  mmRuntime.boxShape(b2cx, 1.10, b2z + 0.50, (b2x1 - b2x0) + 0.08, 0.11, 0.035, 0, '#d8dde2', {});
  coBeltTrim(b2cx, b2z, b2x1 - b2x0, !!(c2 && c2.cust));
  if (c2 && c2.cust) drawBeltUnits(unitLayout(autoBoxUnits(c2), b2x0 + 0.06, b2x1 - 0.06, b2z), c2);
  coCustomerDisplay(g, tx + 0.95, tz, -1, c2 && c2.cust ? c2.total : null, 'الإجمالي');
  if (coDetail()) {
    // keyboard, cash drawer front, receipt printer, card terminal (till2 parity)
    mmRuntime.boxShape(tx, 1.06, tz + 0.34, 0.66, 0.04, 0.22, 0, '#252b32', CO_PLASTIC);
    for (let r2 = 0; r2 < 3; r2++) for (let k = 0; k < 7; k++)
      mmRuntime.boxShape(tx - 0.27 + k * 0.09, 1.09, tz + 0.28 + r2 * 0.06, 0.065, 0.014, 0.045, 0,
        k === 6 ? '#2a9d8f' : '#4b5662', { noedge: true });
    mmRuntime.boxShape(tx, 0.88, bz + 0.02, 0.78, 0.10, 0.04, 0, '#d9d9d2', { grad: true, rough: 0.5 });
    mmRuntime.boxShape(tx, 0.88, bz + 0.045, 0.30, 0.025, 0.012, 0, '#8a929c', CO_METAL);
    mmRuntime.boxShape(tx + 0.72, 1.14, tz + 0.30, 0.28, 0.20, 0.26, 0, '#4a5560', { grad: true, ...CO_PLASTIC });
    mmRuntime.boxShape(tx + 0.72, 1.26, tz + 0.30, 0.20, 0.02, 0.08, 0, '#dfe6ec', {});
    if (c2 && c2.cust) mmRuntime.boxShape(tx + 0.72, 1.36, tz + 0.30, 0.18, 0.20, 0.016, 0, '#fbf7ee', { rough: 0.9 });
    mmRuntime.boxShape(tx - 0.62, 1.10, tz - 0.34, 0.07, 0.16, 0.07, 0, '#39424c', CO_PLASTIC);
    mmRuntime.boxShape(tx - 0.62, 1.26, tz - 0.34, 0.20, 0.05, 0.28, 0, '#20262e', { grad: true, ...CO_PLASTIC });
    mmRuntime.boxShape(tx - 0.62, 1.30, tz - 0.40, 0.13, 0.02, 0.16, 0,
      c2 && c2.cust ? '#7dffc4' : '#3a6ea5', { emis: 0.5, noedge: true, ...CO_GLASS });
  }
  mmRuntime.boxShape(tx - 0.5, 1.06, bz - 0.22, 0.26, 0.1, 0.2, 0, '#39424c', { grad: true });
  mmRuntime.boxShape(tx - 0.5, 1.12, bz - 0.22, 0.2, 0.02, 0.14, 0, c2 && c2.beam > 0 ? '#ff4d4d' : '#8fe3c8', { emis: c2 && c2.beam > 0 ? 0.8 : 0.2 });
  mmRuntime.boxShape(tx, 2.62, tz - 0.22, 1.9, 0.36, 0.06, 0, mmRuntime.v2Theme(g).accent, {});
  label3([tx, 2.62, tz - 0.255], 'كاشير ٢', 0.27, '#ffffff', { plane: true, yaw: Math.PI, w: 1.7, h: 0.31 }); label3([tx, 2.62, tz - 0.185], 'كاشير ٢', 0.27, '#ffffff', { plane: true, yaw: 0, w: 1.7, h: 0.31 });
  mmRuntime.boxShape(tx, 2.85, tz - 0.22, 0.03, 0.3, 0.03, 0, '#4a4a4a');
  const p = mmRuntime.SERVICE2;
  pushFace([[p[0] - 0.22, 0.014, p[1] - 0.1], [p[0] + 0.22, 0.014, p[1] - 0.1], [p[0] + 0.22, 0.014, p[1] + 0.1], [p[0] - 0.22, 0.014, p[1] + 0.1]], null, [255, 226, 150], [1, 1, 1], { alpha: 0.45 });
  for (let i = 1; i < Math.min(6, mmRuntime.QUEUE2_SPOTS.length); i++) {   // علامات طابور التاني زي الرئيسي
    const q = mmRuntime.QUEUE2_SPOTS[i];
    pushFace([[q[0] - 0.22, 0.014, q[1] - 0.1], [q[0] + 0.22, 0.014, q[1] - 0.1], [q[0] + 0.22, 0.014, q[1] + 0.1], [q[0] - 0.22, 0.014, q[1] + 0.1]], null, [255, 226, 150], [1, 1, 1], { alpha: 0.45 });
  }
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
