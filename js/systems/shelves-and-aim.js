// وضع الرفوف الحر والتصويب للأفعال.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_shelves(mmRuntime) {
  mmRuntime.holdPose = holdPose;
  mmRuntime.holdTargetX = holdTargetX;
  mmRuntime.nearRow = nearRow;
  mmRuntime.poseProblem = poseProblem;
  mmRuntime.holdSpotFree = holdSpotFree;
  mmRuntime.startShelfQueue = startShelfQueue;
  mmRuntime.grabShelf = grabShelf;
  mmRuntime.rotateShelf = rotateShelf;
  mmRuntime.snap90 = snap90;
  mmRuntime.cancelShelf = cancelShelf;
  mmRuntime.rerouteActors = rerouteActors;
  mmRuntime.dropShelf = dropShelf;
  mmRuntime.drawHoldGhost = drawHoldGhost;
  mmRuntime.computeAim = computeAim;
  mmRuntime.aimClear = aimClear;
  mmRuntime.drawAim = drawAim;

// ---------- وضع حر حقيقي للرفوف: معاينة قدام اللاعب، لف ٩٠° بالظبط، من غير خانات ----------
// الزاوية دايمًا مضاعف ٩٠ (٠/٩٠/١٨٠/٢٧٠) فمفيش رف مايل أبدًا أثناء الحمل أو الوضع.
function snap90(a) { return (((Math.round((a || 0) / (Math.PI / 2)) % 4) + 4) % 4) * (Math.PI / 2); }

  function holdPose() { return { x: mmRuntime.player.x + Math.sin(mmRuntime.player.yaw) * 1.9, z: mmRuntime.player.z + Math.cos(mmRuntime.player.yaw) * 1.9, a: snap90(mmRuntime.holdA) }; }

function holdTargetX() { return holdPose().x; }

function nearRow() { return mmRuntime.holdBay >= 0; }

function poseProblem(b, q) {
    const { rectCorners, rectHit, fixedRects, inRect } = mmRuntime;
    const R = [q.x, q.z, mmRuntime.BAY_HW, mmRuntime.BAY_HD, q.a], cs = rectCorners(q.x, q.z, mmRuntime.BAY_HW, mmRuntime.BAY_HD, q.a);
    if (cs.some((c) => c[0] > mmRuntime.openX1(mmRuntime.g) - 0.10 || c[1] > mmRuntime.openZ1(mmRuntime.g) - 0.10)) return 'الجزء ده لسه مقفول · وسّع المحل من الإدارة الأول';
    if (cs.some((c) => c[0] < mmRuntime.LX0 + 0.10 || c[0] > mmRuntime.X1 - 0.10 || c[1] < mmRuntime.Z0 + 0.10 || c[1] > mmRuntime.Z1 - 0.10)) return 'الرف داخل في حيطة';
    for (let i = 0; i < mmRuntime.NB; i++) { if (i === b || !mmRuntime.bayPlaced(mmRuntime.g, i)) continue; if (rectHit(R, [mmRuntime.bayX(i), mmRuntime.bayZ(i), mmRuntime.BAY_HW + 0.03, mmRuntime.BAY_HD + 0.03, mmRuntime.bayA(i)])) return 'المكان ده واخده رف تاني'; }
    for (const f of fixedRects()) if (rectHit(R, f)) return 'الرف داخل في ' + f[5];
    // G3: بصمات ترقيات مستقبلية محجوزة قبل شرائها، فلا تداخل عند الشراء لاحقًا
    for (const f of mmRuntime.reservedRects()) if (rectHit(R, f)) return 'المكان ده محجوز لـ' + f[5] + ' لما تشتريه · سيبه فاضي';
    // G4: ممرات الطابورين كاملة محمية بما فيها الذيل الأفقي والإضافي
    const corridors = [[0, mmRuntime.Z0 + 1.8, 1.35, 1.9, 0, 'باب المحل'], [mmRuntime.LX0 + 1.05, mmRuntime.ENTRY_Z, 1.15, 1.05, 0, 'باب المخزن'], [mmRuntime.MGMT_SPOT[0], mmRuntime.MGMT_SPOT[1], 0.75, 0.65, 0, 'وقفة الإدارة'], [mmRuntime.TILL_SPOT[0], mmRuntime.TILL_SPOT[1], 0.75, 0.6, 0, 'وقفة الكاشير'], [mmRuntime.TILL2_SPOT[0], mmRuntime.TILL2_SPOT[1], 0.75, 0.6, 0, 'وقفة الكاشير التاني'], ...mmRuntime.queueLaneRects()];
    for (const f of corridors) if (rectHit(R, f)) return 'كده هتسد ' + f[5];
    const c = Math.cos(q.a), sn = Math.sin(q.a), fx = q.x + 1.35 * sn, fz = q.z + 1.35 * c;
    if (fx < mmRuntime.LX0 + 0.35 || fx > mmRuntime.openX1(mmRuntime.g) - 0.35 || fz < mmRuntime.Z0 + 0.35 || fz > mmRuntime.openZ1(mmRuntime.g) - 0.35) return 'وش الرف لازق في حيطة · الزبون مش هيوصله';
    for (let i = 0; i < mmRuntime.NB; i++) { if (i === b || !mmRuntime.bayPlaced(mmRuntime.g, i)) continue; if (inRect(fx, fz, mmRuntime.bayX(i), mmRuntime.bayZ(i), mmRuntime.BAY_HW + 0.2, mmRuntime.BAY_HD + 0.2, mmRuntime.bayA(i))) return 'وش الرف مسدود برف تاني'; }
    for (const f of fixedRects()) if (inRect(fx, fz, f[0], f[1], f[2] + 0.15, f[3] + 0.15, f[4])) return 'وش الرف مسدود بـ' + f[5];
    // الرف الجديد ما يسدش نقاط وقوف زبائن رف موضوع فعلًا
    for (let i = 0; i < mmRuntime.NB; i++) { if (i === b || !mmRuntime.bayPlaced(mmRuntime.g, i)) continue;
      for (const dx of [-0.42, 0.42]) { const wp = mmRuntime.bayP(i, dx, mmRuntime.WAIT_Z - 0.55);
        if (inRect(wp[0], wp[1], q.x, q.z, mmRuntime.BAY_HW + 0.30, mmRuntime.BAY_HD + 0.30, q.a)) return 'كده هتسد وقفة زبائن رف تاني'; } }
    // G3: فحص اتصال — الرف ما يقطعش الطريق من الباب للكاشيرين والإدارة وباب
    // المخزن ووشوش الرفوف الموضوعة، ووشه هو نفسه لازم يتوصل له من الباب.
    // المقارنة قبل/بعد: حفظ قديم فيه قطع أصلًا لا يمنع وضعًا لا يزيد القطع،
    // والرفوف القانونية القديمة لا تُنقل ولا تُحذف.
    return connectivityProblem(b, q);
  }

function connectivityProblem(b, q) {
    const { inRect, fixedRects, stageRect, bayP } = mmRuntime;
    const R = stageRect(mmRuntime.g), c = 0.5, x0 = mmRuntime.X0 + 0.7, z0 = mmRuntime.Z0 + 0.7;
    const nx = Math.floor((mmRuntime.X1 - 0.7 - x0) / c) + 1, nz = Math.floor((mmRuntime.Z1 - 0.7 - z0) / c) + 1;
    const cellOf = (p) => [Math.max(0, Math.min(nx - 1, Math.round((p[0] - x0) / c))), Math.max(0, Math.min(nz - 1, Math.round((p[1] - z0) / c)))];
    const blocked = (withCand) => {
      const blk = new Uint8Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++)
        if (x0 + i * c > R.x1 - 0.35 || z0 + j * c > R.z1 - 0.35) blk[j * nx + i] = 1;
      const mark = (cx, cz, hw, hd, a) => {
        const rad = Math.hypot(hw, hd) + 0.16;
        const i0 = Math.max(0, Math.floor((cx - rad - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((cx + rad - x0) / c));
        const j0 = Math.max(0, Math.floor((cz - rad - z0) / c)), j1 = Math.min(nz - 1, Math.ceil((cz + rad - z0) / c));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++)
          if (inRect(x0 + i * c, z0 + j * c, cx, cz, hw + 0.16, hd + 0.16, a || 0)) blk[j * nx + i] = 1;
      };
      for (const f of fixedRects().concat(mmRuntime.reservedRects())) mark(f[0], f[1], f[2], f[3], f[4]);
      for (let i = 0; i < mmRuntime.NB; i++) { if (i === b || !mmRuntime.bayPlaced(mmRuntime.g, i)) continue;
        mark(mmRuntime.bayX(i), mmRuntime.bayZ(i), mmRuntime.BAY_HW, mmRuntime.BAY_HD, mmRuntime.bayA(i)); }
      if (withCand) mark(q.x, q.z, mmRuntime.BAY_HW, mmRuntime.BAY_HD, q.a);
      return blk;
    };
    const reach = (blk) => {
      const seen = new Uint8Array(nx * nz), s = cellOf(mmRuntime.ENTRY_IN), start = s[1] * nx + s[0];
      if (blk[start]) return null;   // مدخل مسدود أصلًا بحفظ قديم: لا نحكم على الوضع الجديد
      const stack = [start]; seen[start] = 1;
      while (stack.length) { const cur = stack.pop(), ci = cur % nx, cj = (cur - ci) / nx;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = ci + di, nj = cj + dj;
          if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
          const n = nj * nx + ni; if (!blk[n] && !seen[n]) { seen[n] = 1; stack.push(n); } } }
      return seen;
    };
    const before = reach(blocked(false)), after = reach(blocked(true));
    if (!before || !after) return '';
    const ok = (seen, p) => { const [ci, cj] = cellOf(p);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
        if (seen[nj * nx + ni] && Math.hypot(x0 + ni * c - p[0], z0 + nj * c - p[1]) <= 0.55) return true; }
      return false; };
    const targets = [[mmRuntime.SERVICE_SPOT, 'الكاشير'], [mmRuntime.SERVICE2, 'الكاشير التاني'],
      [mmRuntime.MGMT_SPOT, 'كمبيوتر الإدارة'], [[mmRuntime.LX0 + 1.6, mmRuntime.ENTRY_Z], 'باب المخزن']];
    for (let i = 0; i < mmRuntime.NB; i++) { if (i === b || !mmRuntime.bayPlaced(mmRuntime.g, i)) continue;
      const fp = bayP(i, 0, mmRuntime.WAIT_Z - 0.55);
      if (fp[0] > mmRuntime.LX0 + 0.3 && fp[0] < R.x1 - 0.3 && fp[1] > mmRuntime.Z0 + 0.3 && fp[1] < R.z1 - 0.3)
        targets.push([fp, 'وش رف من الرفوف']); }
    for (const [p, label] of targets)
      if (ok(before, p) && !ok(after, p)) return 'كده هتقطع الطريق من الباب لـ' + label + ' · سيب ممر مفتوح';
    const front = [q.x + (mmRuntime.WAIT_Z - 0.55) * Math.sin(q.a), q.z + (mmRuntime.WAIT_Z - 0.55) * Math.cos(q.a)];
    if (!ok(after, front)) return 'وش الرف مش هيتوصل له من الباب · سيب ممر مفتوح قدام الوش';
    return '';
  }

function holdSpotFree() { return mmRuntime.holdBay >= 0 && !poseProblem(mmRuntime.holdBay, holdPose()); }

function startShelfQueue() {
    const { syncBays, toast } = mmRuntime;
    syncBays(mmRuntime.g);
    if (mmRuntime.g.phase !== 'playing' || mmRuntime.holdBay >= 0 || !mmRuntime.g.unplaced.length) return false;
    // الرفوف الواصلة مستنية في منطقة الاستلام بره المحل، مش بتظهر في إيدك جوه:
    // روح شيلها واحد واحد من الساحة وادخل بيها من البوابة.
    toast('🪵 ' + mmRuntime.g.unplaced.length + ' رف/تلاجة في منطقة الاستلام بره المحل غرب البوابة · روح شيلها واحد واحد وحطها جوه', 4200);
    return true;
  }

function grabShelf(b, isNew) {
    const { toast, snd } = mmRuntime;
    if (b < 0 || !mmRuntime.g.bays[b] || mmRuntime.player.carry || mmRuntime.holdBay >= 0) return false;
    mmRuntime.holdBay = b; mmRuntime.holdNew = !!isNew; mmRuntime.holdOld = Object.assign({}, mmRuntime.g.bplace[b]); mmRuntime.holdX0 = mmRuntime.bayX(b);
    // الجديد يبدأ مستقيمًا على أقرب ٩٠ لاتجاه اللاعب، والموضوع المايل من حفظ قديم يتظبط لأقرب ٩٠ أول ما يتشال
    mmRuntime.holdA = snap90(isNew ? mmRuntime.player.yaw + Math.PI : mmRuntime.bayA(b)); mmRuntime.g.hold = b; mmRuntime.player.cool = 0.3; mmRuntime.NAV.ready = false;
    toast((isNew ? '🪵 شيلت ' + mmRuntime.BAY_TYPES[mmRuntime.g.bays[b]].name + ' من منطقة الاستلام · في الساحة ' + mmRuntime.g.unplaced.length + ' · ادخل بيه من البوابة و' : '✋ شيلت الرف · ') + 'لفّه ٩٠° بزر ⟳/⟲ أو R/Q، وحطه بـ E', 3600); snd('pick'); return true;
  }

function rotateShelf(d) {
    const { snd } = mmRuntime; if (mmRuntime.holdBay < 0) return;
    mmRuntime.holdA = snap90(mmRuntime.holdA + ((d || 1) < 0 ? -1 : 1) * Math.PI / 2); snd('click', 0.5); }

function cancelShelf() {
    const { snd, toast, writeSave, syncBays } = mmRuntime;
    if (mmRuntime.holdBay < 0) return;
    if (mmRuntime.holdNew) {
      mmRuntime.holdBay = -1; mmRuntime.holdNew = false; mmRuntime.g.hold = null; mmRuntime.g.placementPaused = true; mmRuntime.NAV.ready = false; snd('click', 0.5);
      toast('⏸ رجّعته منطقة الاستلام بره · ' + mmRuntime.g.unplaced.length + ' رف مدفوع ومحفوظ في الساحة، شيلهم وقت ما تحب من غير دفع تاني', 3800); writeSave(); return;
    }
    mmRuntime.g.bplace[mmRuntime.holdBay] = mmRuntime.holdOld; syncBays(mmRuntime.g); mmRuntime.holdBay = -1; mmRuntime.g.hold = null; mmRuntime.NAV.ready = false; snd('click', 0.5);
  }

function rerouteActors() {
    const { waitPt, navPath } = mmRuntime;
    mmRuntime.NAV.ready = false;
    for (const a of mmRuntime.actors) {
      a.queuePath = null; a.exitPath = null;
      if (a.state === 'toShelf' || a.state === 'shelfWait') { if (!mmRuntime.slotItem(mmRuntime.g, a.sec) || mmRuntime.g.slots[a.sec] !== a.itemId) a.sec = mmRuntime.pickSection(mmRuntime.g, a.itemId, { x: a.x, z: a.z }); const wp = waitPt(a.sec, a.shelfOff, 0); a.route = navPath(a.x, a.z, wp[0], wp[1]); a.state = 'toShelf'; a.lookT = 0; }
    }
  }

function dropShelf() {
    const { toast, snd, syncBays, addFloat, writeSave } = mmRuntime;
    if (mmRuntime.holdBay < 0) return false;
    const q = holdPose(), bad = poseProblem(mmRuntime.holdBay, q);
    if (bad) { toast('🚫 ' + bad, 2400); snd('angry', 0.35); return false; }
    const b = mmRuntime.holdBay, wasNew = mmRuntime.holdNew; mmRuntime.g.bplace[b] = { x: +q.x.toFixed(3), z: +q.z.toFixed(3), a: snap90(q.a) };
    if (wasNew) mmRuntime.g.unplaced = mmRuntime.g.unplaced.filter((x) => x !== b);
    syncBays(mmRuntime.g);
    mmRuntime.holdBay = -1; mmRuntime.holdNew = false; mmRuntime.g.hold = null; rerouteActors(); snd('putbox');
    addFloat(q.x, 2.2, q.z, 'الرف اتحط هنا ✓', '#8be28b'); writeSave();
    if (wasNew && mmRuntime.g.unplaced.length && !mmRuntime.g.placementPaused) startShelfQueue();   // اللي بعده مستني في منطقة الاستلام بره
    return true;
  }

function drawHoldGhost() {
    const { rectCorners, label3 } = mmRuntime;
    const q = holdPose(), bad = poseProblem(mmRuntime.holdBay, q), col = bad ? '#e5383b' : '#3ddc84';
    mmRuntime.wbox(q.x, 1.04, q.z, mmRuntime.BAY_HW * 2, 2.08, mmRuntime.BAY_HD * 2, q.a, col, { alpha: 0.30, noedge: true });
    mmRuntime.wbox(q.x, 0.05, q.z, mmRuntime.BAY_HW * 2 + 0.12, 0.06, mmRuntime.BAY_HD * 2 + 0.12, q.a, col, { alpha: 0.75, noedge: true });
    for (const c of rectCorners(q.x, q.z, mmRuntime.BAY_HW, mmRuntime.BAY_HD, q.a)) mmRuntime.wbox(c[0], 1.04, c[1], 0.07, 2.12, 0.07, q.a, col, { noedge: true });
    const fx = q.x + Math.sin(q.a) * 0.85, fz = q.z + Math.cos(q.a) * 0.85;
    mmRuntime.wbox(fx, 0.16, fz, 0.55, 0.10, 0.42, q.a, '#ffd166', { alpha: 0.9, noedge: true });   // علامة وش الرف
    label3([q.x, 2.45, q.z], bad || '✓ ينفع هنا · الأصفر وش الرف', 0.20, bad ? '#ffb3a3' : '#bff5d8', {});
  }

// G19: حجب التصويب — الهدف الفيزيائي (كرتونة/رف/قسم) ما يتلقطش من ورا رف
// أو حيطة. المقطع بيقف قبل الهدف بـ0.55م عشان الهدف نفسه (كرتونة على رف
// مخزن/استلام أو وش قسم) ما يحجبش نفسه، وأي جسم صلب بين اللاعب والنقطة دي
// بيمنع التصويب. الأهداف اللي على حيطة/فوق (يافطة/باب/لمبة/مندوب) بره الفحص.
function aimClear(x, z) {
    if (!mmRuntime.segClear) return true;
    const dx = x - mmRuntime.player.x, dz = z - mmRuntime.player.z, d = Math.hypot(dx, dz);
    if (!(d > 0.3)) return true;
    const back = Math.min(0.55, d * 0.45);
    return mmRuntime.segClear(mmRuntime.player.x, mmRuntime.player.z, x - dx / d * back, z - dz / d * back, -0.02);
  }

function computeAim() {
    const { projPt, slotItem, doorP, pileP, bayP, slotOf, ensureMaint, v2ConsAim, recvShelfP } = mmRuntime;
    mmRuntime.aim = null;
    if (!mmRuntime.g || mmRuntime.g.phase !== 'playing' || mmRuntime.ui.open || mmRuntime.paused || mmRuntime.tillMode) return;
    let best = -2, bestPri = -1, pick = null;
    const cons = (wx, wy, wz, obj, reach) => {
      if (!obj.anyZone && mmRuntime.zoneOf(wx, wz) !== mmRuntime.ENV.cz) return;
      const vx = wx - mmRuntime.cam.p[0], vy = wy - mmRuntime.cam.p[1], vz = wz - mmRuntime.cam.p[2];
      if (Math.hypot(mmRuntime.player.x - wx, mmRuntime.player.z - wz) > reach) return;
      const len = Math.hypot(vx, vy, vz) || 1;
      const cosA = (vx * mmRuntime.cam.f[0] + vy * mmRuntime.cam.f[1] + vz * mmRuntime.cam.f[2]) / len;
      const pri = obj.pri || 2; if (cosA < (obj.minCos == null ? 0.50 : obj.minCos) || pri < bestPri || (pri === bestPri && cosA < best)) return;
      if (['pick', 'grab', 'place', 'ret', 'v2collect'].includes(obj.kind) && !aimClear(wx, wz)) return;   // G19: لا التقاط عبر رف/حيطة
      const q = projPt([wx, wy, wz]);
      const vis = q.d > mmRuntime.NEAR && q.x > 8 && q.x < mmRuntime.W - 8 && q.y > 8 && q.y < mmRuntime.H - 8;
      best = cosA; bestPri = pri; pick = Object.assign({ px: vis ? q.x : -1, py: vis ? q.y : -1, ps: vis ? q.s : 40, on: vis, reach: reach }, obj);
    };
    let i, it;
    if (mmRuntime.holdBay >= 0) {
      // في إيدك رف · مفيش تصويب تاني · بتحطه بالزرار
    } else if (!mmRuntime.player.carry) {
      // كرتونة فيزيائية لكل صنف واصل أو في المخزن، معروض أو لسه مالوش قسم
      for (it of mmRuntime.ITEMS) {
        if ((mmRuntime.g.door[it.id] || 0) > 0) { const q = doorP(mmRuntime.g, it.id); cons(q[0], q[2], q[1], { kind: 'pick', pri: 3, id: it.id, src: mmRuntime.g.door, srcName: 'door', x: q[0], z: q[1], by: 0.35 }, 2.7); }
        if ((mmRuntime.g.store[it.id] || 0) > 0) { const q = pileP(mmRuntime.g, it.id); cons(q[0], q[2], q[1], { kind: 'pick', pri: 3, id: it.id, src: mmRuntime.g.store, srcName: 'store', x: q[0], z: q[1], by: 0.5 }, 2.0); }
      }
      for (let b = 0; b < mmRuntime.NB; b++) { if (!mmRuntime.bayPlaced(mmRuntime.g, b)) continue; const cp = bayP(b, 0, 0.55); cons(cp[0], 1.0, cp[1], { kind: 'grab', pri: 2, bay: b, x: cp[0], z: cp[1], by: 0.95 }, 2.3); }
      // رفوف واصلة في منطقة الاستلام بره: تتشال من الساحة نفسها
      for (const b of (mmRuntime.g.unplaced || [])) { const q = recvShelfP(mmRuntime.g, b); cons(q[0], 1.0, q[1], { kind: 'grab', pri: 3, bay: b, isNew: true, x: q[0], z: q[1], by: 0.95 }, 2.7); }
    } else {
      // كل قسم موضوع مرشّح بنفس الأولوية، والأقرب لمركز الشاشة يكسب: كده
      // القسم الفاضي المناسب أو نفس الصنف يترص، والقسم الغلط (نوع تاني أو
      // صنف تاني أو مليان) يتصوّب عليه فعلًا ويترفض بسبب واضح، من غير ما
      // قسم مناسب جنبه يسرق الفعل ولا هو يسرق فعل مناسب مصوّب عليه.
      const id = mmRuntime.player.carry;
      for (i = 0; i < mmRuntime.NS; i++) {
        if (!mmRuntime.bayPlaced(mmRuntime.g, i >> 1)) continue;
        const cp = bayP(i >> 1, ((i & 1) ? 0.3 : -0.3), 0.95);
        cons(cp[0], 0.95, cp[1], { kind: 'place', pri: 6, minCos: 0.35, id: id, sec: i, bad: mmRuntime.sectionProblem(mmRuntime.g, i, id), x: cp[0], z: cp[1], by: 0.7 }, 2.0);
      }
      { const q = pileP(mmRuntime.g, id); cons(q[0], q[2], q[1], { kind: 'ret', pri: 6, id: id, src: mmRuntime.g.store, srcName: 'store', x: q[0], z: q[1], by: 0.5 }, 2.0); }
    }
    if (mmRuntime.holdBay < 0) {
      cons(mmRuntime.LX0, 1.2, mmRuntime.ENTRY_Z, { kind: 'door', pri: 4, door: 'shop', anyZone: true, x: mmRuntime.LX0, z: mmRuntime.ENTRY_Z }, 2.4);
      if (!mmRuntime.player.carry) cons(mmRuntime.BROOM_SPOT[0], 0.9, mmRuntime.BROOM_SPOT[1], { kind: 'broom', pri: 4, x: mmRuntime.BROOM_SPOT[0], z: mmRuntime.BROOM_SPOT[1] }, 2.2);
      { const m = ensureMaint();
        if (m.lamp >= 0 && mmRuntime.LAMPS[m.lamp]) cons(mmRuntime.LAMPS[m.lamp][0], 2.2, mmRuntime.LAMPS[m.lamp][2], { kind: 'maint', what: 'lamp', pri: 4, minCos: 0.1, x: mmRuntime.LAMPS[m.lamp][0], z: mmRuntime.LAMPS[m.lamp][2] }, 2.4);
        if (m.belt) cons(mmRuntime.TILL_X - 1.2, 1.0, mmRuntime.TILL_Z - 0.8, { kind: 'maint', what: 'belt', pri: 4, x: mmRuntime.TILL_X - 1.2, z: mmRuntime.TILL_Z - 0.8 }, 2.2);
        if (m.fridge) cons(mmRuntime.FRIDGE.fix[0], 1.0, mmRuntime.FRIDGE.fix[1], { kind: 'maint', what: 'fridge', pri: 4, x: mmRuntime.FRIDGE.fix[0], z: mmRuntime.FRIDGE.fix[1] }, 2.2);
      }
      cons(1.79, 1.88, mmRuntime.Z0, { kind: 'sign', pri: 5, anyZone: true, x: 1.79, z: mmRuntime.Z0 }, 3.0);
    }
    if (mmRuntime.holdBay < 0) v2ConsAim(cons);   // أولويات صريحة: الرص (٦) عمره ما يتسرق من طلب أونلاين (٤) أو نضافة (١)
    mmRuntime.aim = pick;
  }

function drawAim() {
    if (!mmRuntime.g || mmRuntime.g.phase !== 'playing' || mmRuntime.ui.open || mmRuntime.paused || mmRuntime.ovMix > 0.45) return;
    const cx = mmRuntime.W / 2, cy = mmRuntime.H / 2;
    mmRuntime.ctx.save();
    mmRuntime.ctx.fillStyle = mmRuntime.aim ? '#3ddc84' : 'rgba(255,255,255,.85)';
    mmRuntime.ctx.strokeStyle = 'rgba(0,0,0,.45)'; mmRuntime.ctx.lineWidth = Math.max(1, mmRuntime.dpr);
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.arc(cx, cy, mmRuntime.aim ? 3.4 : 2.6, 0, 7); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
    if (mmRuntime.aim && mmRuntime.aim.on) {
      const s2 = mmRuntime.clamp(mmRuntime.aim.ps * 0.5, 18, 74), pulse = 0.65 + 0.35 * Math.sin(mmRuntime.clock * 7);
      const grd = mmRuntime.ctx.createRadialGradient(mmRuntime.aim.px, mmRuntime.aim.py, 2, mmRuntime.aim.px, mmRuntime.aim.py, s2 * 1.35);
      grd.addColorStop(0, 'rgba(61,220,132,.30)'); grd.addColorStop(1, 'rgba(61,220,132,0)');
      mmRuntime.ctx.fillStyle = grd; mmRuntime.ctx.fillRect(mmRuntime.aim.px - s2 * 1.35, mmRuntime.aim.py - s2 * 1.35, s2 * 2.7, s2 * 2.7);
      mmRuntime.ctx.strokeStyle = 'rgba(61,220,132,' + pulse.toFixed(2) + ')'; mmRuntime.ctx.lineWidth = 3;
      const x0 = mmRuntime.aim.px - s2, x1 = mmRuntime.aim.px + s2, y0 = mmRuntime.aim.py - s2 * 0.8, y1 = mmRuntime.aim.py + s2 * 0.8, L = s2 * 0.4;
      mmRuntime.ctx.beginPath();
      [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach((c2) => {
        mmRuntime.ctx.moveTo(c2[0] + c2[2] * L, c2[1]); mmRuntime.ctx.lineTo(c2[0], c2[1]); mmRuntime.ctx.lineTo(c2[0], c2[1] + c2[3] * L);
      });
      mmRuntime.ctx.stroke();
      mmRuntime.ctx.font = '700 13px ' + mmRuntime.EMOJI_FONT; mmRuntime.ctx.textAlign = 'center'; mmRuntime.ctx.textBaseline = 'middle';
      mmRuntime.ctx.fillStyle = '#bff5d8';
      const nm = mmRuntime.aim.kind === 'broom' ? (mmRuntime.g.broomHeld ? 'رجّع المقشة' : 'المقشة') : mmRuntime.aim.kind === 'maint' ? 'صلّح ' + ({ lamp: 'اللمبة', belt: 'السير', fridge: 'التلاجة' }[mmRuntime.aim.what]) + ' · ' + mmRuntime.MAINT_COST[mmRuntime.aim.what] + ' ج' : mmRuntime.aim.kind === 'v2clean' ? (mmRuntime.g.broomHeld ? 'اكنس هنا' : 'محتاج المقشة') : mmRuntime.aim.kind === 'v2collect' ? 'طلب أونلاين: ' + mmRuntime.ITEMS[mmRuntime.IDX[mmRuntime.aim.id]].name : mmRuntime.aim.kind === 'v2deliver' ? 'مندوب الدليفري' : mmRuntime.aim.kind === 'sign' ? (mmRuntime.g.shopOpen ? 'يافطة: مفتوح' : 'يافطة: مغلق') : mmRuntime.aim.kind === 'door' ? 'باب المخزن' : mmRuntime.aim.kind === 'grab' ? 'رف ' + mmRuntime.BAY_TYPES[mmRuntime.g.bays[mmRuntime.aim.bay]].name : mmRuntime.aim.kind === 'place' ? (mmRuntime.aim.bad || (mmRuntime.slotItem(mmRuntime.g, mmRuntime.aim.sec) ? 'عبّي قسم ' + mmRuntime.ITEMS[mmRuntime.IDX[mmRuntime.aim.id]].name : 'حط ' + mmRuntime.ITEMS[mmRuntime.IDX[mmRuntime.aim.id]].name + ' هنا')) : 'كرتونة ' + mmRuntime.ITEMS[mmRuntime.IDX[mmRuntime.aim.id]].name;
      mmRuntime.ctx.fillText(nm, mmRuntime.aim.px, y1 + 14);
    }
    mmRuntime.ctx.restore();
  }

  return {
    init() {

    },
  };
}
