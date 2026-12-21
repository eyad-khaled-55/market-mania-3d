// التصادم والمشي والملاحة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_navigation(mmRuntime) {
  mmRuntime.inRect = inRect;
  mmRuntime.rectCorners = rectCorners;
  mmRuntime.rectHit = rectHit;
  mmRuntime.fixedRects = fixedRects;
  mmRuntime.reservedRects = reservedRects;
  mmRuntime.queueLaneRects = queueLaneRects;
  mmRuntime.bayBlock = bayBlock;
  mmRuntime.syncRoom = syncRoom;
  mmRuntime.outWalk = outWalk;
  mmRuntime.walkable = walkable;
  mmRuntime.nearest = nearest;
  mmRuntime.addFloat = addFloat;
  mmRuntime.navBuild = navBuild;
  mmRuntime.navFree = navFree;
  mmRuntime.navNearest = navNearest;
  mmRuntime.navPath = navPath;
  mmRuntime.navRoute = navRoute;
  mmRuntime.navClear = navClear;
  mmRuntime.solidAt = solidAt;
  mmRuntime.segClear = segClear;
  mmRuntime.slideTo = slideTo;

function inRect(x, z, cx, cz, hw, hd, a) { const c = Math.cos(a || 0), sn = Math.sin(a || 0), dx = x - cx, dz = z - cz; return Math.abs(dx * c - dz * sn) < hw && Math.abs(dx * sn + dz * c) < hd; }

function rectCorners(cx, cz, hw, hd, a) { const c = Math.cos(a || 0), sn = Math.sin(a || 0); return [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map((q) => [cx + q[0] * c + q[1] * sn, cz - q[0] * sn + q[1] * c]); }

function rectHit(A, B) {   // SAT لمستطيلين بأي اتجاه [x,z,hw,hd,a]
    const ca = rectCorners(A[0], A[1], A[2], A[3], A[4]), cb = rectCorners(B[0], B[1], B[2], B[3], B[4]);
    for (const a of [A[4] || 0, B[4] || 0]) for (const ax of [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]]) {
      const pa = ca.map((q) => q[0] * ax[0] + q[1] * ax[1]), pb = cb.map((q) => q[0] * ax[0] + q[1] * ax[1]);
      if (Math.max.apply(null, pa) <= Math.min.apply(null, pb) || Math.max.apply(null, pb) <= Math.min.apply(null, pa)) return false;
    } return true;
  }

function fixedRects() {
    const r = [[mmRuntime.TILL_X, mmRuntime.TILL_Z, mmRuntime.TILL_W / 2 + 0.08, mmRuntime.TILL_D / 2 + 0.08, 0, 'الكاشير'], [mmRuntime.MGMT_X, mmRuntime.MGMT_Z, mmRuntime.MGMT_W / 2 + 0.08, mmRuntime.MGMT_D / 2 + 0.08, 0, 'كمبيوتر الإدارة'], [mmRuntime.FRIDGE.x, mmRuntime.FRIDGE.z, 0.4, 0.5, 0, 'التلاجة']];
    if (mmRuntime.lvl(mmRuntime.g, 'till2')) r.push([mmRuntime.TILL2_X, mmRuntime.TILL2_Z, mmRuntime.TILL_W / 2 + 0.08, mmRuntime.TILL_D / 2 + 0.08, 0, 'الكاشير التاني']);
    if (mmRuntime.lvl(mmRuntime.g, 'island')) r.push([mmRuntime.ISLAND.x, mmRuntime.ISLAND.z, mmRuntime.ISLAND.hw + 0.08, mmRuntime.ISLAND.hd + 0.08, 0, 'قسم العروض']);
    if (mmRuntime.lvl(mmRuntime.g, 'carts')) r.push([mmRuntime.CARTS_SPOT[0], mmRuntime.CARTS_SPOT[1], 0.42, 1.45, 0, 'عربات التسوق']);
    return r;
  }

// بصمات ترقيات مستقبلية لسه ما اتشرتش (G3): مكانها محجوز فلا رف يتحط فوقها
// ثم تتداخل معه عند الشراء. اللي اتشرى فعلًا في fixedRects بنفس الأبعاد.
function reservedRects() {
    const r = [];
    if (!mmRuntime.lvl(mmRuntime.g, 'till2')) r.push([mmRuntime.TILL2_X, mmRuntime.TILL2_Z, mmRuntime.TILL_W / 2 + 0.08, mmRuntime.TILL_D / 2 + 0.08, 0, 'الكاشير التاني']);
    if (!mmRuntime.lvl(mmRuntime.g, 'island')) r.push([mmRuntime.ISLAND.x, mmRuntime.ISLAND.z, mmRuntime.ISLAND.hw + 0.08, mmRuntime.ISLAND.hd + 0.08, 0, 'قسم العروض']);
    if (!mmRuntime.lvl(mmRuntime.g, 'carts')) r.push([mmRuntime.CARTS_SPOT[0], mmRuntime.CARTS_SPOT[1], 0.42, 1.45, 0, 'عربات التسوق']);
    return r;
  }

// ممرات الطابورين كاملة (G4): كل نقطة وقوف أساسية وإضافية مربع محمي، بما فيها
// الذيل الأفقي وصف اللف الراجع وطابور الكاشير التاني قبل شرائه. نص العرض
// ٠٫١٩م: التلاجة الافتراضية عند (-11,-9.5) واقفة أصلًا على بعد ٠٫١٩٥م من
// خط طابور التاني، فأوسع من كده يخلي مكانها القانوني ممنوعًا ويمنع شراء
// الكاشير التاني في لعبة جديدة؛ رف يغطي نقطة وقوف أو يقرب منها أكتر يترفض.
function queueLaneRects() {
    const r = [];
    for (const p of mmRuntime.QUEUE_SPOTS.concat(mmRuntime.QUEUE_EXTRA)) r.push([p[0], p[1], 0.19, 0.19, 0, 'طابور الكاشير']);
    for (const p of mmRuntime.QUEUE2_SPOTS.concat(mmRuntime.QUEUE2_EXTRA)) r.push([p[0], p[1], 0.19, 0.19, 0, 'طابور الكاشير التاني']);
    return r;
  }

function bayBlock(x, z) {
    // رفض مسافة سريع قبل حسابات الدوران: أغلب الرفوف بعيدة عن النقطة.
    for (let b = 0; b < mmRuntime.NB; b++) {
      if (!mmRuntime.bayPlaced(mmRuntime.g, b) || mmRuntime.g.hold === b) continue;
      const cx = mmRuntime.bayX(b), cz = mmRuntime.bayZ(b), dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz > 1.69) continue;
      if (inRect(x, z, cx, cz, mmRuntime.BAY_HW + mmRuntime.PR, mmRuntime.BAY_HD + mmRuntime.PR, mmRuntime.bayA(b))) return true;
    }
    return false;
  }

function syncRoom() {
    const { syncBays } = mmRuntime; mmRuntime.LX0 = mmRuntime.X0; mmRuntime.CURG = mmRuntime.g; mmRuntime.FRIDGE.x = mmRuntime.LX0 + 0.25; mmRuntime.FRIDGE.fix[0] = mmRuntime.LX0 + 1.0; syncBays(mmRuntime.g); }

function outWalk(x, z) {
    const { storRect, slotItem, pileP } = mmRuntime;
    const SR = storRect(mmRuntime.g), R0 = SR.x0;
    if (x <= R0 - 0.55 && x >= R0 - 2.9 && z >= mmRuntime.Z0 - 8.25 && z <= mmRuntime.Z1) return true;
    if (z >= mmRuntime.FD0 + 0.32 && z <= mmRuntime.FD1 - 0.32 && x >= mmRuntime.LX0 - 0.7 && x < mmRuntime.LX0 + 0.55) return mmRuntime.DS.shop.o > 0.55 || x < mmRuntime.LX0 - 0.22 || x > mmRuntime.LX0 + 0.22;
    if (x >= R0 + 0.5 && x <= mmRuntime.LX0 - 0.35 && z >= SR.z0 + 0.5 && z <= SR.z1 - 0.5) {
      for (const it of mmRuntime.pileItems(mmRuntime.g)) { const q = pileP(mmRuntime.g, it.id); if (Math.abs(x - q[0]) < 0.42 && Math.abs(z - q[1]) < 0.48) return false; }   // صفوف الرفوف بس؛ الممرات والممر الشرقي للباب فاضيين
      return true;
    }
    return false;
  }

function walkable(x, z) {
    const { storRect, stageRect } = mmRuntime;
    const _SR = storRect(mmRuntime.g), _R = stageRect(mmRuntime.g);
    if (x <= _SR.x0 - 0.55 && x >= _SR.x0 - 2.9 && z >= mmRuntime.Z0 - 8.25 && z <= mmRuntime.Z1) return true;
    if (z < mmRuntime.Z0 + 0.6) {
      if (z <= mmRuntime.Z0 - 0.45) {
        if (!(x >= _SR.x0 - 2.9 && x <= mmRuntime.X1 - 0.45 && z >= mmRuntime.Z0 - 8.25)) return false;
        // منطقة الاستلام بره: الرفوف الواصلة وكراتينها أجسام حقيقية ما تعديش من خلالها
        const { doorP, recvShelfP } = mmRuntime;
        for (const b of (mmRuntime.g.unplaced || [])) { if (mmRuntime.g.hold === b) continue; const q = recvShelfP(mmRuntime.g, b); if (Math.abs(x - q[0]) < mmRuntime.BAY_HW + mmRuntime.PR && Math.abs(z - q[1]) < mmRuntime.BAY_HD + mmRuntime.PR) return false; }
        for (const it of mmRuntime.ITEMS) if ((mmRuntime.g.door[it.id] || 0) > 0) { const q = doorP(mmRuntime.g, it.id); if (Math.abs(x - q[0]) < 0.24 + mmRuntime.PR && Math.abs(z - q[1]) < 0.24 + mmRuntime.PR) return false; }
        return true;
      }
      return Math.abs(x - mmRuntime.GATE.x) < 1.12;
    }
    if (x < mmRuntime.LX0 + 0.55) return outWalk(x, z);
    if (x > _R.x1 - (_R.x1 < mmRuntime.X1 ? 0.38 : 0.55) || z > _R.z1 - (_R.z1 < mmRuntime.Z1 ? 0.38 : 0.55)) return false;
    if (Math.abs(x - mmRuntime.MGMT_X) < mmRuntime.MGMT_W / 2 + 0.06 + mmRuntime.PR && Math.abs(z - mmRuntime.MGMT_Z) < mmRuntime.MGMT_D / 2 + 0.06 + mmRuntime.PR) return false;
    if (bayBlock(x, z)) return false;
    if (Math.abs(x - mmRuntime.TILL_X) < mmRuntime.TILL_W / 2 + 0.06 + mmRuntime.PR && Math.abs(z - mmRuntime.TILL_Z) < mmRuntime.TILL_D / 2 + 0.06 + mmRuntime.PR) return false;
    if (mmRuntime.lvl(mmRuntime.g, 'till2') && Math.abs(x - mmRuntime.TILL2_X) < mmRuntime.TILL_W / 2 + 0.06 + mmRuntime.PR && Math.abs(z - mmRuntime.TILL2_Z) < mmRuntime.TILL_D / 2 + 0.06 + mmRuntime.PR) return false;
    if (mmRuntime.lvl(mmRuntime.g, 'till2') && mmRuntime.g.staff.cashier && Math.hypot(x - mmRuntime.TILL2_SPOT[0], z - mmRuntime.TILL2_SPOT[1]) < 0.62) return false;
    if (mmRuntime.g.staff.door && Math.hypot(x - mmRuntime.GUARD_SPOT[0], z - mmRuntime.GUARD_SPOT[1]) < 0.55) return false;
    if (mmRuntime.lvl(mmRuntime.g, 'island') && Math.abs(x - mmRuntime.ISLAND.x) < mmRuntime.ISLAND.hw + 0.05 + mmRuntime.PR && Math.abs(z - mmRuntime.ISLAND.z) < mmRuntime.ISLAND.hd + 0.05 + mmRuntime.PR) return false;
    if (mmRuntime.lvl(mmRuntime.g, 'carts') && Math.abs(x - mmRuntime.CARTS_SPOT[0]) < 0.42 + mmRuntime.PR && Math.abs(z - mmRuntime.CARTS_SPOT[1]) < 1.45 + mmRuntime.PR) return false;
    for (let i = 0; i < mmRuntime.RECTS.length; i++) { const r = mmRuntime.RECTS[i]; if (Math.abs(x - r[0]) < r[2] + mmRuntime.PR && Math.abs(z - r[1]) < r[3] + mmRuntime.PR) return false; }
    return true;
  }

// جسم صلب فعلي (G5/G6، مرحلة 3): أبعاد الأشياء نفسها بهامش جسم صغير، من غير
// بقع الأشخاص (وقفة الحارس/الكاشير التاني) ومن غير هامش اللاعب الكبير PR اللي
// بيخلي نقطة خدمة الكاشير نفسها «غير قابلة للمشي». ده اللي الحركة والدفع
// ممنوعين يخترقوه: رفوف، كاشير/إدارة/تلاجة/جزيرة/عربات، حوائط المحل والفواصل
// وباب المخزن وبوابة الشارع، رفوف مخزن المخزن، ورفوف/كراتين الاستلام بره.
function solidAt(x, z, pad) {
    const { storRect, stageRect, doorP, recvShelfP, pileP } = mmRuntime;
    const p = pad == null ? 0.12 : pad, SR = storRect(mmRuntime.g), R = stageRect(mmRuntime.g);
    for (let b = 0; b < mmRuntime.NB; b++) {
      if (!mmRuntime.bayPlaced(mmRuntime.g, b)) continue;
      const cx = mmRuntime.bayX(b), cz = mmRuntime.bayZ(b), dx = x - cx, dz = z - cz, rr = 1.05 + p;
      if (dx * dx + dz * dz > rr * rr) continue;
      if (inRect(x, z, cx, cz, mmRuntime.BAY_HW + p, mmRuntime.BAY_HD + p, mmRuntime.bayA(b))) return true;
    }
    const rects = [[mmRuntime.TILL_X, mmRuntime.TILL_Z, mmRuntime.TILL_W / 2, mmRuntime.TILL_D / 2],
      [mmRuntime.MGMT_X, mmRuntime.MGMT_Z, mmRuntime.MGMT_W / 2, mmRuntime.MGMT_D / 2],
      [mmRuntime.FRIDGE.x, mmRuntime.FRIDGE.z, 0.4, 0.5]];
    if (mmRuntime.lvl(mmRuntime.g, 'till2')) rects.push([mmRuntime.TILL2_X, mmRuntime.TILL2_Z, mmRuntime.TILL_W / 2, mmRuntime.TILL_D / 2]);
    if (mmRuntime.lvl(mmRuntime.g, 'island')) rects.push([mmRuntime.ISLAND.x, mmRuntime.ISLAND.z, mmRuntime.ISLAND.hw, mmRuntime.ISLAND.hd]);
    if (mmRuntime.lvl(mmRuntime.g, 'carts')) rects.push([mmRuntime.CARTS_SPOT[0], mmRuntime.CARTS_SPOT[1], 0.42, 1.45]);
    for (const r of rects) if (Math.abs(x - r[0]) < r[2] + p && Math.abs(z - r[1]) < r[3] + p) return true;
    for (const r of mmRuntime.RECTS) if (Math.abs(x - r[0]) < r[2] + p && Math.abs(z - r[1]) < r[3] + p) return true;
    const doorGap = z > mmRuntime.FD0 + p && z < mmRuntime.FD1 - p;
    if (z >= mmRuntime.Z0 && x >= mmRuntime.LX0) {   // جوه المحل
      if (x > R.x1 - p || z > R.z1 - p) return true;   // فاصل المرحلة/حيطة خارجية
      if (z < mmRuntime.Z0 + p && Math.abs(x - mmRuntime.GATE.x) >= 1.12 - p) return true;   // الحيطة الشمالية إلا البوابة
      if (x < mmRuntime.LX0 + p && !doorGap) return true;   // الحيطة الغربية إلا باب المخزن
    } else if (z >= mmRuntime.Z0 && x < mmRuntime.LX0) {   // مخزن أو غرب المحل
      if (x > mmRuntime.LX0 - p && !doorGap) return true;
      if (x >= SR.x0 && z >= SR.z0 && z <= SR.z1) {
        if (x < SR.x0 + p || z < SR.z0 + p || z > SR.z1 - p) return true;
        for (const it of mmRuntime.pileItems(mmRuntime.g)) { const q = pileP(mmRuntime.g, it.id); if (Math.abs(x - q[0]) < 0.23 + p && Math.abs(z - q[1]) < 0.31 + p) return true; }
      }
    } else {   // بره شمال المحل: حيطة شمالية إلا البوابة، ورفوف/كراتين الاستلام
      if (z > mmRuntime.Z0 - p && x >= mmRuntime.LX0 && Math.abs(x - mmRuntime.GATE.x) >= 1.12 - p) return true;
      for (const b of (mmRuntime.g.unplaced || [])) { if (mmRuntime.g.hold === b) continue; const q = recvShelfP(mmRuntime.g, b); if (Math.abs(x - q[0]) < mmRuntime.BAY_HW + p && Math.abs(z - q[1]) < mmRuntime.BAY_HD + p) return true; }
      for (const it of mmRuntime.ITEMS) if ((mmRuntime.g.door[it.id] || 0) > 0) { const q = doorP(mmRuntime.g, it.id); if (Math.abs(x - q[0]) < 0.24 + p && Math.abs(z - q[1]) < 0.24 + p) return true; }
    }
    return false;
  }

// المقطع كله فاضي من الأجسام الصلبة؟ نقطة البداية مستثناة عشان اللي واقف
// أصلًا جوه جسم (حفظ قديم) يقدر يخرج، والنهاية لازم تكون فاضية.
function segClear(ax, az, bx, bz, pad) {
    const d = Math.hypot(bx - ax, bz - az), st = Math.max(1, Math.ceil(d / 0.1));
    for (let k = 1; k <= st; k++) { const t = k / st; if (solidAt(ax + (bx - ax) * t, az + (bz - az) * t, pad)) return false; }
    return true;
  }

// خطوة منزلقة: الكاملة لو فاضية، وإلا محور واحد فاضي، وإلا الوقوف. اللي
// واقف أصلًا جوه جسم صلب (حفظ قديم/رف اتحط جنبه) يخرج بخطوات ما تعمّقش
// الاختراق: درجة الخلوص بتتحسن أو تثبت، لا تسوء أبدًا.
function slideTo(o, nx, nz, pad) {
    const p = pad == null ? 0.12 : pad;
    if (!solidAt(o.x, o.z, p)) {
      if (!solidAt(nx, nz, p)) { o.x = nx; o.z = nz; return true; }
      if (!solidAt(nx, o.z, p)) { o.x = nx; return true; }
      if (!solidAt(o.x, nz, p)) { o.z = nz; return true; }
      return false;
    }
    const score = (x, z) => { for (let i = 0; i <= 4; i++) if (solidAt(x, z, p * i / 4)) return i; return 5; };
    const cur = score(o.x, o.z), cand = [[nx, nz], [nx, o.z], [o.x, nz]];
    for (const c of cand) if (score(c[0], c[1]) > cur) { o.x = c[0]; o.z = c[1]; return true; }
    for (const c of cand) if (score(c[0], c[1]) === cur && (c[0] !== o.x || c[1] !== o.z)) { o.x = c[0]; o.z = c[1]; return true; }
    return false;
  }

function nearest(list, xf, px, range) {
    let bi = -1, bd = range;
    list.forEach((_, i) => { const d = Math.abs(px - xf(i)); if (d < bd) { bd = d; bi = i; } });
    return bi;
  }

function addFloat(x, y, z, text, color) { mmRuntime.floats.push({ x: x, y: y, z: z, text: text, t: 0, color: color || '#ffd166' }); }

function navBuild() {
    const { stageRect } = mmRuntime;
    const c = mmRuntime.NAV.c;
    mmRuntime.NAV.nx = Math.floor((mmRuntime.X1 - 0.7 - mmRuntime.NAV.x0) / c) + 1; mmRuntime.NAV.nz = Math.floor((mmRuntime.Z1 - 0.7 - mmRuntime.NAV.z0) / c) + 1;
    const blk = new Uint8Array(mmRuntime.NAV.nx * mmRuntime.NAV.nz);
    const mark = (cx, cz, hw, hd) => {
      const i0 = Math.max(0, Math.floor((cx - hw - mmRuntime.NAV.x0) / c)), i1 = Math.min(mmRuntime.NAV.nx - 1, Math.floor((cx + hw - mmRuntime.NAV.x0) / c));
      const j0 = Math.max(0, Math.floor((cz - hd - mmRuntime.NAV.z0) / c)), j1 = Math.min(mmRuntime.NAV.nz - 1, Math.floor((cz + hd - mmRuntime.NAV.z0) / c));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blk[j * mmRuntime.NAV.nx + i] = 1;
    };
    for (let b = 0; b < mmRuntime.NB; b++) {
      if (!mmRuntime.bayPlaced(mmRuntime.g, b) || mmRuntime.g.hold === b) continue;
      const cx = mmRuntime.bayX(b), cz = mmRuntime.bayZ(b);
      // نفس الخلايا بالضبط، بس في نطاق الرف المحلي بدل الشبكة كلها لكل رف
      const i0 = Math.max(0, Math.floor((cx - 1.4 - mmRuntime.NAV.x0) / c)), i1 = Math.min(mmRuntime.NAV.nx - 1, Math.ceil((cx + 1.4 - mmRuntime.NAV.x0) / c));
      const j0 = Math.max(0, Math.floor((cz - 1.4 - mmRuntime.NAV.z0) / c)), j1 = Math.min(mmRuntime.NAV.nz - 1, Math.ceil((cz + 1.4 - mmRuntime.NAV.z0) / c));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = mmRuntime.NAV.x0 + i * c, z = mmRuntime.NAV.z0 + j * c; if (Math.abs(x - cx) < 1.4 && Math.abs(z - cz) < 1.4 && inRect(x, z, cx, cz, mmRuntime.BAY_HW + 0.16, mmRuntime.BAY_HD + 0.16, mmRuntime.bayA(b))) blk[j * mmRuntime.NAV.nx + i] = 1; }
    }
    { const R = stageRect(mmRuntime.g); for (let j = 0; j < mmRuntime.NAV.nz; j++) for (let i = 0; i < mmRuntime.NAV.nx; i++) if (mmRuntime.NAV.x0 + i * c > R.x1 - 0.35 || mmRuntime.NAV.z0 + j * c > R.z1 - 0.35) blk[j * mmRuntime.NAV.nx + i] = 1; }
    // هامش جسم ٠٫١٦ زي الرفوف (G5): مسار الملاحة ما يلامسش ركن كاشير/جزيرة
    // فيعلّق الانزلاق على الجسم الصلب عند الركن
    mark(mmRuntime.TILL_X, mmRuntime.TILL_Z, mmRuntime.TILL_W / 2 + 0.16, mmRuntime.TILL_D / 2 + 0.16); mark(mmRuntime.MGMT_X, mmRuntime.MGMT_Z, mmRuntime.MGMT_W / 2 + 0.16, mmRuntime.MGMT_D / 2 + 0.16);
    if (mmRuntime.lvl(mmRuntime.g, 'till2')) mark(mmRuntime.TILL2_X, mmRuntime.TILL2_Z, mmRuntime.TILL_W / 2 + 0.16, mmRuntime.TILL_D / 2 + 0.16); if (mmRuntime.lvl(mmRuntime.g, 'carts')) mark(mmRuntime.CARTS_SPOT[0], mmRuntime.CARTS_SPOT[1], 0.42 + 0.16, 1.45 + 0.16);
    mark(mmRuntime.FRIDGE.fix[0], mmRuntime.FRIDGE.fix[1], 0.9, 0.55);
    if (mmRuntime.lvl(mmRuntime.g, 'island')) mark(mmRuntime.ISLAND.x, mmRuntime.ISLAND.z, mmRuntime.ISLAND.hw + 0.16, mmRuntime.ISLAND.hd + 0.16);
    mmRuntime.NAV.blk = blk; mmRuntime.NAV.ready = true;
  }

function navFree(i, j) { return i >= 0 && j >= 0 && i < mmRuntime.NAV.nx && j < mmRuntime.NAV.nz && !mmRuntime.NAV.blk[j * mmRuntime.NAV.nx + i]; }

function navNearest(i, j) {
    if (navFree(i, j)) return [i, j];
    for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      if (navFree(i + di, j + dj)) return [i + di, j + dj];
    }
    return null;
  }

function navPath(sx, sz, tx, tz) { return navRoute(sx, sz, tx, tz).pts; }

// نفس ملاحة navPath لكن بحالة وصول صريحة (G5): ok=false يعني الهدف غير
// قابل للوصول أو واقف جوه جسم صلب، فالمستدعي يقف/يعيد التخطيط بدل ما
// يمشي خطًا مستقيمًا عبر رف أو يمسك/يرص من بعيد.
function navRoute(sx, sz, tx, tz) {
    const { stageRect } = mmRuntime;
    const rawTx = tx, rawTz = tz;
    if (tz >= mmRuntime.Z0) { const R = stageRect(mmRuntime.g); tx = mmRuntime.clamp(tx, mmRuntime.X0 + 0.7, R.x1 - 0.55); tz = mmRuntime.clamp(tz, mmRuntime.Z0 + 0.7, R.z1 - 0.55); }   // مفيش مسار احتياطي يعدّي فاصل
    const sg = mmRuntime.navSig();
    if (!mmRuntime.NAV.ready || mmRuntime.NAV.sig !== sg) { navBuild(); mmRuntime.NAV.sig = sg; }
    const a0 = navNearest(mmRuntime.navI(sx), mmRuntime.navJ(sz)), b0 = navNearest(mmRuntime.navI(tx), mmRuntime.navJ(tz));
    const startPt = a0 ? [mmRuntime.NAV.x0 + a0[0] * mmRuntime.NAV.c, mmRuntime.NAV.z0 + a0[1] * mmRuntime.NAV.c] : [sx, sz];
    if (!a0 || !b0) return { pts: [startPt], ok: false };
    const W = mmRuntime.NAV.nx, H = mmRuntime.NAV.nz, from = a0[1] * W + a0[0], to = b0[1] * W + b0[0];
    if (from === to) return solidAt(rawTx, rawTz) ? { pts: [startPt], ok: false } : { pts: [[rawTx, rawTz]], ok: true };
    if (!mmRuntime.NAV.prev || mmRuntime.NAV.prev.length !== W * H) mmRuntime.NAV.prev = new Int32Array(W * H);
    const prev = mmRuntime.NAV.prev; prev.fill(-1);
    prev[from] = from;
    const q = [from]; let qi = 0;
    while (qi < q.length) {
      const cur = q[qi++];
      if (cur === to) break;
      const ci = cur % W, cj = (cur - ci) / W;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = ci + di, nj = cj + dj;
        if (!navFree(ni, nj)) continue;
        const nx2 = nj * W + ni;
        if (prev[nx2] !== -1) continue;
        prev[nx2] = cur; q.push(nx2);
      }
    }
    if (prev[to] === -1) return { pts: [startPt], ok: false };   // يقف مكانه بدل المشي عبر حيطان
    const cells = [];
    for (let c = to; c !== from; c = prev[c]) cells.push(c);
    cells.reverse();
    // اختصار المسار: نشيل النقط اللي مش محتاجة
    const pts = cells.map((c) => { const i = c % W, j = (c - i) / W; return [mmRuntime.NAV.x0 + i * mmRuntime.NAV.c, mmRuntime.NAV.z0 + j * mmRuntime.NAV.c]; });
    if (!pts.length) return { pts: [[tx, tz]], ok: !solidAt(rawTx, rawTz) };
    const out = []; let ci = 0;
    while (ci < pts.length - 1) {
      let k = pts.length - 1;
      for (; k > ci; k--) { if (navClear(pts[ci][0], pts[ci][1], pts[k][0], pts[k][1])) break; }
      if (k <= ci) k = ci + 1;
      out.push(pts[k]); ci = k;
    }
    // هدف جوه جسم صلب (رف قديم فوق نقطة وقوف): يقف عند أقرب خلية فاضية
    // بدل ما يدخل الجسم، وok=false عشان المستدعي ما يعتبرهاش وصولًا كاملًا
    if (solidAt(rawTx, rawTz)) return { pts: out, ok: false };
    out.push([rawTx, rawTz]);
    return { pts: out, ok: true };
  }

function navClear(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), st = Math.max(1, Math.ceil(d / 0.35));
    for (let k = 1; k <= st; k++) { const t = k / st; if (!navFree(mmRuntime.navI(ax + (bx - ax) * t), mmRuntime.navJ(az + (bz - az) * t))) return false; }
    return true;
  }

  return {
    init() {
// مستطيلات الأغراض اللي مينفعش تمشي جواها: [مركز x, مركز z, نص العرض, نص العمق]
mmRuntime.RECTS = [];
mmRuntime.PR = 0.28;
// نص قطر اللاعب
mmRuntime.BAY_HW = 0.68;
mmRuntime.BAY_HD = 0.46;
// ===== شبكة مسارات للزباين على مقاس 80×60 =====
mmRuntime.NAV = { c: 0.5, x0: mmRuntime.X0 + 0.7, z0: mmRuntime.Z0 + 0.7, nx: 0, nz: 0, blk: null, ready: false };
mmRuntime.navI = (x) => Math.max(0, Math.min(mmRuntime.NAV.nx - 1, Math.round((x - mmRuntime.NAV.x0) / mmRuntime.NAV.c)));
mmRuntime.navJ = (z) => Math.max(0, Math.min(mmRuntime.NAV.nz - 1, Math.round((z - mmRuntime.NAV.z0) / mmRuntime.NAV.c)));
// بصمة رقمية مزدوجة بدل سلسلة طويلة بـtoFixed لكل رف في كل navRoute
mmRuntime.navSig = () => {
  const g = mmRuntime.g;
  let h1 = 2166136261, h2 = 5381;
  const mix = (v) => { h1 = Math.imul(h1 ^ v, 16777619); h2 = (Math.imul(h2, 33) ^ v) | 0; };
  mix(mmRuntime.stageOf(g)); mix(mmRuntime.lvl(g, 'island')); mix(mmRuntime.lvl(g, 'till2'));
  mix(mmRuntime.lvl(g, 'carts')); mix((g.hold == null ? -1 : g.hold) + 2);
  for (let i = 0; i < g.bays.length; i++) {
    if (!mmRuntime.bayPlaced(g, i)) { mix(0); continue; }
    mix(Math.round(mmRuntime.bayX(i) * 100)); mix(Math.round(mmRuntime.bayZ(i) * 100));
    mix(Math.round(mmRuntime.bayA(i) * 100));
  }
  return h1 + ':' + h2;
};
    },
  };
}
