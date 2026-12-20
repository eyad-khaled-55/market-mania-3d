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
    const corridors = [[0, mmRuntime.Z0 + 1.8, 1.35, 1.9, 0, 'باب المحل'], [mmRuntime.LX0 + 1.05, mmRuntime.ENTRY_Z, 1.15, 1.05, 0, 'باب المخزن'], [mmRuntime.SERVICE_SPOT[0], -8.7, 0.72, 3.3, 0, 'طابور الكاشير'], ...(mmRuntime.lvl(mmRuntime.g, 'till2') ? [[mmRuntime.SERVICE2[0], -8.7, 0.72, 3.3, 0, 'طابور الكاشير التاني']] : []), [mmRuntime.MGMT_SPOT[0], mmRuntime.MGMT_SPOT[1], 0.75, 0.65, 0, 'وقفة الإدارة'], [mmRuntime.TILL_SPOT[0], mmRuntime.TILL_SPOT[1], 0.75, 0.6, 0, 'وقفة الكاشير']];
    for (const f of corridors) if (rectHit(R, f)) return 'كده هتسد ' + f[5];
    const c = Math.cos(q.a), sn = Math.sin(q.a), fx = q.x + 1.35 * sn, fz = q.z + 1.35 * c;
    if (fx < mmRuntime.LX0 + 0.35 || fx > mmRuntime.openX1(mmRuntime.g) - 0.35 || fz < mmRuntime.Z0 + 0.35 || fz > mmRuntime.openZ1(mmRuntime.g) - 0.35) return 'وش الرف لازق في حيطة · الزبون مش هيوصله';
    for (let i = 0; i < mmRuntime.NB; i++) { if (i === b || !mmRuntime.bayPlaced(mmRuntime.g, i)) continue; if (inRect(fx, fz, mmRuntime.bayX(i), mmRuntime.bayZ(i), mmRuntime.BAY_HW + 0.2, mmRuntime.BAY_HD + 0.2, mmRuntime.bayA(i))) return 'وش الرف مسدود برف تاني'; }
    for (const f of fixedRects()) if (inRect(fx, fz, f[0], f[1], f[2] + 0.15, f[3] + 0.15, f[4])) return 'وش الرف مسدود بـ' + f[5];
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
      const q = projPt([wx, wy, wz]);
      const vis = q.d > mmRuntime.NEAR && q.x > 8 && q.x < mmRuntime.W - 8 && q.y > 8 && q.y < mmRuntime.H - 8;
      best = cosA; bestPri = pri; pick = Object.assign({ px: vis ? q.x : -1, py: vis ? q.y : -1, ps: vis ? q.s : 40, on: vis }, obj);
    };
    let i, it;
    if (mmRuntime.holdBay >= 0) {
      // في إيدك رف · مفيش تصويب تاني · بتحطه بالزرار
    } else if (!mmRuntime.player.carry) {
      // كرتونة فيزيائية لكل صنف واصل أو في المخزن، معروض أو لسه مالوش قسم
      for (it of mmRuntime.ITEMS) {
        if ((mmRuntime.g.door[it.id] || 0) > 0) { const q = doorP(mmRuntime.g, it.id); cons(q[0], q[2], q[1], { kind: 'pick', pri: 3, id: it.id, src: mmRuntime.g.door, x: q[0], z: q[1], by: 0.35 }, 2.7); }
        if ((mmRuntime.g.store[it.id] || 0) > 0) { const q = pileP(mmRuntime.g, it.id); cons(q[0], q[2], q[1], { kind: 'pick', pri: 3, id: it.id, src: mmRuntime.g.store, x: q[0], z: q[1], by: 0.5 }, 2.0); }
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
      { const q = pileP(mmRuntime.g, id); cons(q[0], q[2], q[1], { kind: 'ret', pri: 6, id: id, src: mmRuntime.g.store, x: q[0], z: q[1], by: 0.5 }, 2.0); }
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
