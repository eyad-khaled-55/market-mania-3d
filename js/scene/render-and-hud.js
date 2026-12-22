// تجميع المشهد وHUD.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_render(mmRuntime) {
  mmRuntime.draw = draw;
  mmRuntime.makeVignette = makeVignette;
  mmRuntime.updateHud = updateHud;

// كاش مراجع DOM وكتابات مشروطة: الـDOM بيتبني مرة واحدة، فالمرجع ثابت طول العمر.
const _hudEls = {};
function hudEl(id) { return _hudEls[id] || (_hudEls[id] = mmRuntime.$(id)); }
function setText(el, v) { if (el.textContent !== v) el.textContent = v; }
function setDisp(el, v) { if (el.style.display !== v) el.style.display = v; }
// lowItems مرة واحدة في الإطار (draw + updateHud بيشاركوها)
let _hudFrame = 0, _lowFrame = -1, _lowN = 0;
let _lampArr = null;   // مصفوفة لمبات ثابتة للرندرر، الشدة بس بتتحدث
function lowN() { if (_lowFrame !== _hudFrame) { _lowFrame = _hudFrame; _lowN = mmRuntime.lowItems().length; } return _lowN; }

function draw() {
    const { viewPose, fitCam, computeAim, drawEnvironment, drawV2World, drawHoldGhost, shadowEllipse, slotItem, bayP, pushRing, pileP, doorP, guideTarget, holdPose, holdSpotFree, cashierAssignments, drawPerson, smoothTo, projPt, drawProduct, drawTillFx, drawTillScreen, drawFaces, drawTexts, drawAim, drawHands, drawGuide, drawV2Rain } = mmRuntime;
    _hudFrame++; mmRuntime._gtCache = undefined;
    mmRuntime.faces.length = 0; mmRuntime.fpN = 0; mmRuntime.texts.length = 0; mmRuntime.bgStrokes.length = 0;
    const _threeOn = !!(mmRuntime.threeView && mmRuntime.threeView.active);
    if (mmRuntime.GLR.on && !_threeOn) mmRuntime.GLR.begin();
    viewPose(); fitCam(); mmRuntime._clk = mmRuntime.clock;
    { const cy0 = mmRuntime.cam.p[1]; mmRuntime.ENV.ov = cy0 > 5; mmRuntime.ENV.cz = (mmRuntime.ENV.ov || cy0 > 2.6) ? 0 : mmRuntime.zoneOf(mmRuntime.cam.p[0], mmRuntime.cam.p[2]); }
    computeAim();
    mmRuntime.ctx.setTransform(mmRuntime.dpr, 0, 0, mmRuntime.dpr, 0, 0);
    if (mmRuntime.GLR.on || _threeOn) mmRuntime.ctx.clearRect(0, 0, mmRuntime.W, mmRuntime.H); else { mmRuntime.ctx.fillStyle = mmRuntime.bgGrad; mmRuntime.ctx.fillRect(0, 0, mmRuntime.W, mmRuntime.H); }
    mmRuntime.curList = mmRuntime.faces;
    // v2-25 photoreal: Three.js draws the 3D world under this transparent
    // overlay; bubbles/floats/aim/hands/guide/HUD stay the original 2D code
    // and all input (tillClick/scanUnit/payWith, touch, keyboard) is unchanged.
    if (mmRuntime.threeView && mmRuntime.threeView.active) {
      if (mmRuntime.holdBay >= 0 && (mmRuntime.g.phase !== 'playing' || !mmRuntime.g.bays[mmRuntime.holdBay])) { mmRuntime.holdBay = -1; mmRuntime.g.hold = null; }
      mmRuntime._gtCache = guideTarget();
      mmRuntime.threeView.render();
      for (const a of mmRuntime.actors) {
        if (!mmRuntime.zoneVisible(mmRuntime.zoneOf(a.x, a.z))) continue;
        if ((mmRuntime.ENV.ov || mmRuntime.zoneOf(a.x, a.z) === mmRuntime.ENV.cz) && a.state !== 'leave') {
          const q = projPt([a.x, 1.92 * a.scale, a.z]);
          if (q.d > mmRuntime.NEAR && q.x > -90 && q.x < mmRuntime.W + 90 && q.y > -90 && q.y < mmRuntime.H + 90) {
            if (a.kind && a.kind !== 'normal') {
              const tg = mmRuntime.KIND_TAG[a.kind];
              mmRuntime.texts.push({ x: q.x, y: q.y - 0.34 * q.s * 1.05 - 9, text: tg[0], size: Math.max(11, 0.19 * q.s), color: a.state === 'flee' && Math.floor(mmRuntime.clock * 5) % 2 ? '#ffffff' : tg[1], kind: 'text', bold: true, alpha: 1 });
            }
            mmRuntime.texts.push({ x: q.x, y: q.y, item: a.itemId, qty: a.basket[0] ? a.basket[0].qty : a.qty, size: 0.34 * q.s, kind: 'bubble', pat: a.patience });
          }
        }
      }
      for (const f of mmRuntime.floats) {
        if (!mmRuntime.ENV.ov && mmRuntime.zoneOf(f.x, f.z) !== mmRuntime.ENV.cz) continue;
        const q = projPt([f.x, f.y + f.t * 0.9, f.z]);
        if (q.d < mmRuntime.NEAR) continue;
        mmRuntime.texts.push({ x: q.x, y: q.y, text: f.text, size: Math.max(11, 0.32 * q.s), color: f.color, kind: 'text', bold: true, alpha: 1 - f.t / 1.1 });
      }
      if (!mmRuntime.photoMode) drawTexts();
      if (!mmRuntime.photoMode) { drawAim(); if (!window.__nohands) drawHands(); drawGuide(); }
      if (mmRuntime.stick && mmRuntime.g.phase === 'playing' && !mmRuntime.photoMode) {
        mmRuntime.ctx.strokeStyle = 'rgba(255,255,255,.45)'; mmRuntime.ctx.lineWidth = 2.5;
        mmRuntime.ctx.beginPath(); mmRuntime.ctx.arc(mmRuntime.stick.ox, mmRuntime.stick.oy, 40, 0, 7); mmRuntime.ctx.stroke();
        const dx = mmRuntime.stick.x - mmRuntime.stick.ox, dy = mmRuntime.stick.y - mmRuntime.stick.oy, l = Math.min(40, Math.hypot(dx, dy)), an = Math.atan2(dy, dx);
        mmRuntime.ctx.fillStyle = 'rgba(255,255,255,.6)';
        mmRuntime.ctx.beginPath(); mmRuntime.ctx.arc(mmRuntime.stick.ox + Math.cos(an) * l, mmRuntime.stick.oy + Math.sin(an) * l, 15, 0, 7); mmRuntime.ctx.fill();
      }
      drawV2Rain();
      if (mmRuntime.vignette) { mmRuntime.ctx.fillStyle = mmRuntime.vignette; mmRuntime.ctx.fillRect(0, 0, mmRuntime.W, mmRuntime.H); }
      updateHud();
      return;
    }

    if (mmRuntime.holdBay >= 0 && (mmRuntime.g.phase !== 'playing' || !mmRuntime.g.bays[mmRuntime.holdBay])) { mmRuntime.holdBay = -1; mmRuntime.g.hold = null; }
    drawEnvironment(mmRuntime.g, mmRuntime.player.carry); drawV2World();
    if (mmRuntime.holdBay >= 0 && mmRuntime.g.phase === 'playing') drawHoldGhost();
    for (const a of mmRuntime.actors) if (mmRuntime.zoneVisible(mmRuntime.zoneOf(a.x, a.z)) && mmRuntime.sphereVisible(a.x, 0, a.z, 0.5 * a.scale, 0)) shadowEllipse(a.x, a.z, 0.32 * a.scale, 0.26 * a.scale, 0.16);
    if (mmRuntime.g.phase === 'playing' && !mmRuntime.photoMode) {
      if (mmRuntime.player.carry) for (let i = 0; i < mmRuntime.NS; i++) {
        if (mmRuntime.canStock(mmRuntime.g, i, mmRuntime.player.carry)) { const _c = bayP(i >> 1, (i & 1) ? 0.3 : -0.3, 0.95); pushRing(_c[0], _c[1], 0.4, slotItem(mmRuntime.g, i) ? 'rgba(126,224,192,.95)' : 'rgba(126,224,192,.55)', 4); }
      }
      if (!mmRuntime.player.carry) { const _low = new Set(); for (let i = 0; i < mmRuntime.NS; i++) { const it = slotItem(mmRuntime.g, i); if (it && mmRuntime.secOf(mmRuntime.g, i).stock <= 1) _low.add(it.id); } _low.forEach((id) => { const _q = mmRuntime.g.store[id] > 0 ? pileP(mmRuntime.g, id) : mmRuntime.g.door[id] > 0 ? doorP(mmRuntime.g, id) : null; if (_q) pushRing(_q[0], _q[1], 0.3, 'rgba(96,196,255,.85)', 3); }); }
      if (mmRuntime.g.ev && mmRuntime.g.ev.type === 'fridge' && !mmRuntime.g.ev.done) pushRing(mmRuntime.FRIDGE.fix[0], mmRuntime.FRIDGE.fix[1], 0.62, 'rgba(255,120,100,' + (0.5 + 0.4 * Math.sin(mmRuntime.clock * 6)).toFixed(2) + ')', 4);
      { const gt = guideTarget(); mmRuntime._gtCache = gt; if (gt && gt.icon !== 'till') pushRing(gt.x, gt.z, 0.42, 'rgba(255,209,102,' + (0.55 + 0.35 * Math.sin(mmRuntime.clock * 6)).toFixed(2) + ')', 4); }
      if (mmRuntime.aim) pushRing(mmRuntime.aim.x, mmRuntime.aim.z, 0.4, 'rgba(61,220,132,' + (0.5 + 0.4 * Math.sin(mmRuntime.clock * 7)).toFixed(2) + ')', 4);
      if (mmRuntime.holdBay >= 0) { const _q = holdPose(); pushRing(_q.x, _q.z, 0.7, holdSpotFree() ? 'rgba(61,220,132,.95)' : 'rgba(229,56,59,.95)', 5); }
      const waiting = mmRuntime.actors.some((a) => a.state === 'queue' || a.state === 'atCounter');
      if (!mmRuntime.nearPC && !mmRuntime.ui.open && ((mmRuntime.g.tut && (mmRuntime.g.tut.step === 0 || mmRuntime.g.tut.step === 4)) || (lowN() > 0 && !mmRuntime.g.orders.length && !mmRuntime.g.courier && !mmRuntime.g.tut))) pushRing(mmRuntime.MGMT_SPOT[0], mmRuntime.MGMT_SPOT[1], 0.62, 'rgba(120,200,255,' + (0.5 + 0.4 * Math.sin(mmRuntime.clock * 5)).toFixed(2) + ')', 4);
      if (waiting && !mmRuntime.playerAtTill) pushRing(mmRuntime.SERVICE_SPOT[0], mmRuntime.SERVICE_SPOT[1], 0.56, 'rgba(255,209,102,' + (0.45 + 0.35 * Math.sin(mmRuntime.clock * 5)).toFixed(2) + ')', 3.5);
    }
    { const asg = cashierAssignments();
      // الكاشير واقف شمال الكاونتر ووشه جنوبًا ناحية الزبون والحزام والشاشة (اتجاه الشخص = (sin yaw, cos yaw))،
      // مش باصص شمال لبره المحل. الزاوية محسوبة من وقفته لمكان الزبون عشان تفضل صح لو اتحركت المحطة.
      const faceYaw = (spot, svc) => Math.atan2(svc[0] - spot[0], svc[1] - spot[1]);
      if (asg.second) drawPerson({
        x:mmRuntime.TILL2_SPOT[0],z:mmRuntime.TILL2_SPOT[1],yaw:faceYaw(mmRuntime.TILL2_SPOT, mmRuntime.SERVICE2),scale:1.04,phase:mmRuntime.clock*6,moving:false,hop:mmRuntime.g.c2.cust?Math.abs(Math.sin(mmRuntime.clock*10))*.04:0,
        skin:'#c98a5f',shirt:'#2a9d8f',pants:'#26324a',hair:'#1b1b1b',shoe:'#2a2a30',lash:1,style:'tee',tag:1,
        modelKind:'cashier',staff:1,animHint:mmRuntime.g.c2.cust?'Scan':'Idle',w:{off:mmRuntime.g.c2.cust?1:0},offerPulse:mmRuntime.g.c2.cust?.5+.5*Math.sin(mmRuntime.clock*6):0,hairStyle:'long',apron:'#f4efe2',longSleeve:true,mood:'happy',t:mmRuntime.clock,seed:2.2+asg.second.uid });
      if (asg.main && !mmRuntime.tillMode) drawPerson({   // القرب بس ما يخفيش الموظف وهو بيخدم
        x:mmRuntime.TILL_SPOT[0],z:mmRuntime.TILL_SPOT[1],yaw:faceYaw(mmRuntime.TILL_SPOT, mmRuntime.SERVICE_SPOT),scale:1.02,phase:mmRuntime.clock*6,moving:false,hop:mmRuntime.g.c1.cust?Math.abs(Math.sin(mmRuntime.clock*10))*.04:0,
        skin:'#dda173',shirt:'#457b9d',pants:'#26324a',hair:'#1b1b1b',shoe:'#2a2a30',style:'tee',tag:1,
        modelKind:'cashier',staff:1,animHint:mmRuntime.g.c1.cust?'Scan':'Idle',w:{off:mmRuntime.g.c1.cust?1:0},offerPulse:mmRuntime.g.c1.cust?.5+.5*Math.sin(mmRuntime.clock*6):0,hairStyle:'short',apron:'#f4efe2',longSleeve:true,mood:'happy',t:mmRuntime.clock,seed:7.7+asg.main.uid });
    }
    { let wi = -1;
    for (const w of mmRuntime.workers()) {
      if (w.role === 'cashier') continue;
      wi++;
      const a=mmRuntime.g.agents[w.uid]; if(!a) continue;
      // phase4: staff keep role identity colours, but faces/hair/skin/build
      // vary per worker instead of one cloned look per role.
      const wHair = ['short','buzz','sidepart','curly'][wi%4];
      const wSkin = ['#dda173','#c98a5f','#eab68d','#ad6f45'][wi%4];
      const look = w.role==='door' ? {skin:'#c98a5f',shirt:'#1d3557',pants:'#14213d',cap:'#14213d',style:'vest',apron:'#f2c200',beard:'stache',scale:1.06,build:1.12}
        : w.role==='organizer' ? {skin:wSkin,shirt:['#2a9d8f','#457b9d','#6a994e','#9d4edd'][wi%4],pants:'#39424e',apron:'#f4efe2',scale:.98,hairStyle:wHair,glasses:wi%3===1,build:.96+(wi%3)*.05}
        : {skin:wSkin,shirt:['#f3a712','#e4572e','#ffd166','#90be6d'][wi%4],pants:'#3b4a6b',cap:wi%2?'#2a9d8f':null,apron:'#f4efe2',scale:1,hairStyle:wHair,beard:wi%3===2?'stache':null,build:.98+(wi%4)*.04};
      drawPerson(Object.assign({animHint:a.st==='place'?'Stock':a.st==='pick'?'Pick':(a.qty>0&&a.moving)?'Carry':undefined,w:a.w,x:a.x,z:a.z,yaw:a.yaw,phase:a.phase,moving:a.moving,hop:a.st==='place'?Math.abs(Math.sin(mmRuntime.clock*9))*.03:0,stride:.6,
        hair:['#2b1b12','#1b1b1b','#3d2413','#211a14'][wi%4],shoe:'#26262b',hairStyle:'short',longSleeve:true,carry:a.qty>0?a.id:null,mood:w.role==='door'?'ok':'happy',t:mmRuntime.clock,seed:3.1+w.uid*1.37},look));
    } }
    if (mmRuntime.g.courier) { const c = mmRuntime.g.courier; const cw = c.w || (c.w = { mv: 1 }); smoothTo(cw, 'mv', c.moving ? 1 : 0, 1 / 60, 9 * 1); smoothTo(cw, 'car', c.st === 'in' ? 1 : 0, 1 / 60, 6); drawPerson({
      animHint:c.st==='in'?'Carry':undefined, w: cw, style: 'vest', apron: '#f2c200', stride: 0.62, x: c.x, z: c.z, yaw: c.yaw, scale: 1.0, phase: c.phase, moving: c.moving, hop: 0,
      skin: '#c98a5f', shirt: '#e4572e', pants: '#2d3047', hair: '#1b1b1b', shoe: '#26262b',
      hairStyle: 'short', cap: '#e4572e', beard: 'stache', carry: c.st === 'in' ? 'bread' : null, mood: 'happy', t: mmRuntime.clock, seed: 5.5,
    }); }
    for (const a of mmRuntime.actors) {
      if (!mmRuntime.zoneVisible(mmRuntime.zoneOf(a.x, a.z))) continue;
      const q0 = projPt([a.x, 1.0, a.z]);
      if (q0.d < mmRuntime.NEAR - 0.6 || q0.x < -mmRuntime.W * 0.5 || q0.x > mmRuntime.W * 1.5) continue;
      const busy = a.state === 'queue' || a.state === 'atCounter' || a.state === 'atCounter2' || a.state === 'shelfWait';
      const sway = 0;   // لا زحزحة جانبية تفصل الشخص عن سلته/عربيته أو مكانه في الطابور
      const drawYaw = a.yaw + (busy && !a.moving ? Math.sin(mmRuntime.clock * 0.8 + a.sway) * 0.035 : 0);
      drawPerson({
        animHint: a.state === 'flee' ? 'Run' : (a.kind === 'trolley' || a.cart) && a.moving ? 'PushCart'
          : a.state === 'shelfWait' ? 'Pick' : a.state === 'queue' ? 'Wait'
          : (a.state === 'atCounter' || a.state === 'atCounter2') ? 'Pay' : undefined,
        x: a.x, z: a.z, yaw: drawYaw,
        scale: a.scale, phase: a.phase, moving: a.moving, hop: Math.abs(Math.sin(mmRuntime.clock * 12)) * a.hop * 0.3,
        skin: a.skin, shirt: a.shirt, pants: a.pants, hair: a.hair, shoe: a.shoe,
        hairStyle: a.hairStyle, glasses: a.glasses, bag: a.bag, mood: a.mood || 'ok', cap: a.cap, carry: a.state === 'flee' && a.stolen ? a.stolen.id : null,
        lod: q0.d > 9 ? 2 : q0.d > 5.2 ? 1 : 0, w: a.w, headS: a.headS, build: a.build, stride: a.stride, style: a.style, elder: a.elder, cane: a.cane, beard: a.beard, lash: a.lash,
        inner: a.inner, stripe: a.stripe, skirt: a.skirt, pack: a.pack, eye: a.eye, offerPulse: a.offerPulse, offerItem: a.offerItem,
        offerCol: a.basket && a.basket[0] ? mmRuntime.ITEMS[mmRuntime.IDX[a.basket[0].id]].color : null, look: Math.sin(mmRuntime.clock * 0.6 + a.seed) * 0.6,
        basket: (a.kind !== 'trolley' && !a.cart && (a.hasBasket || (a.basket && a.basket.length))) ? a.basket : null, basketOn: !!(a.kind !== 'trolley' && !a.cart && (a.hasBasket || (a.basket && a.basket.length))),
        t: mmRuntime.clock, seed: a.seed,
      });
      if ((a.kind === 'trolley' || a.cart) && a.state !== 'atCounter' && a.state !== 'atCounter2') {
        const cx = a.x + Math.sin(drawYaw) * 0.78, cz = a.z + Math.cos(drawYaw) * 0.78;
        if (!(mmRuntime.drawModel && mmRuntime.drawModel('cart', cx, 0, cz, drawYaw, 1, 1, 1, { region: 1, cacheId: 'cart' }))) {
          mmRuntime.wbox(cx, 0.52, cz, 0.62, 0.52, 0.92, drawYaw, '#b8c3cc', { grad: true });
          mmRuntime.wbox(cx, 0.26, cz, 0.5, 0.05, 0.8, drawYaw, '#8e9aa6', {});
          mmRuntime.wbox(a.x + Math.sin(drawYaw) * 0.38, 0.9, a.z + Math.cos(drawYaw) * 0.38, 0.6, 0.05, 0.05, drawYaw, '#6b7782', {});
        }
        let ci = 0; (a.basket || []).forEach((b) => { for (let u = 0; u < Math.min(b.qty, 3); u++) { mmRuntime.wbox(cx + (ci % 2 - 0.5) * 0.22, 0.86 + Math.floor(ci / 4) * 0.12, cz + ((ci >> 1) % 2 - 0.5) * 0.3, 0.18, 0.16, 0.24, drawYaw, mmRuntime.ITEMS[mmRuntime.IDX[b.id]].color, {}); ci++; } });
      }
      if ((mmRuntime.ENV.ov || mmRuntime.zoneOf(a.x, a.z) === mmRuntime.ENV.cz) && a.state !== 'leave') {
        const q = projPt([a.x + sway, 1.92 * a.scale, a.z]);
        if (q.d > mmRuntime.NEAR && q.x > -90 && q.x < mmRuntime.W + 90 && q.y > -90 && q.y < mmRuntime.H + 90) {
          if (a.kind && a.kind !== 'normal') {
            const tg = mmRuntime.KIND_TAG[a.kind];
            mmRuntime.texts.push({ x: q.x, y: q.y - 0.34 * q.s * 1.05 - 9, text: tg[0], size: Math.max(11, 0.19 * q.s), color: a.state === 'flee' && Math.floor(mmRuntime.clock * 5) % 2 ? '#ffffff' : tg[1], kind: 'text', bold: true, alpha: 1 });
          }
          mmRuntime.texts.push({ x: q.x, y: q.y, item: a.itemId, qty: a.basket[0] ? a.basket[0].qty : a.qty, size: 0.34 * q.s, kind: 'bubble', pat: a.patience });
        }
      }
    }
    if (window.__prodLineup) { const o = window.__prodLineup; mmRuntime.ITEMS.forEach((it, i) => drawProduct(i, o[0] + (i % 12) * 0.28, o[1], o[2] + Math.floor(i / 12) * 0.3, 1.6, undefined)); }
    if (window.__lineup) window.__lineup.forEach((P) => drawPerson(Object.assign({ t: mmRuntime.clock, seed: 1, scale: 1, hop: 0, phase: 0, moving: false, yaw: 0, x: 0, z: 0 }, P)));
    drawTillFx(); drawTillScreen();
    if (mmRuntime.GLR.on) {
      if (!_lampArr) _lampArr = mmRuntime.LAMPS.map((l) => [l[0], mmRuntime.WALL_H - 0.5, l[2], l[3] * 0.46]);
      for (let li = 0; li < _lampArr.length; li++) _lampArr[li][3] = (mmRuntime.g.maint && mmRuntime.g.maint.lamp === li) ? 0 : mmRuntime.LAMPS[li][3] * 0.46;
      if (mmRuntime.gfxSync) mmRuntime.gfxSync(); mmRuntime.GLR.render({ gfx: mmRuntime.gfx, cam: mmRuntime.cam, W: mmRuntime.W, H: mmRuntime.H, LX0: mmRuntime.LX0, X1: mmRuntime.X1, Z0: mmRuntime.Z0, Z1: mmRuntime.Z1, time: mmRuntime.clock, q: mmRuntime.qLevel || 0, day: mmRuntime.clamp(1 - mmRuntime.g.timeLeft / mmRuntime.CONFIG.daySeconds, 0, 1), lamps: _lampArr });
    } else {
    mmRuntime.faces.sort((x, y) => y.d - x.d);
    let nb = 0;
    while (nb < mmRuntime.faces.length && mmRuntime.faces[nb].d >= 1e8) nb++;
    drawFaces(mmRuntime.faces, 0, nb, mmRuntime.qLevel || 0);
    for (const s of mmRuntime.bgStrokes) {
      mmRuntime.ctx.beginPath();
      let pen = false;
      for (let i = 0; i < s.pts.length; i += 2) {
        const x = s.pts[i], y = s.pts[i + 1];
        if (x !== x) { pen = false; continue; }
        if (pen) mmRuntime.ctx.lineTo(x, y); else { mmRuntime.ctx.moveTo(x, y); pen = true; }
      }
      mmRuntime.ctx.strokeStyle = s.color; mmRuntime.ctx.lineWidth = s.w; mmRuntime.ctx.lineJoin = 'round'; mmRuntime.ctx.lineCap = 'round'; mmRuntime.ctx.stroke();
    }
    drawFaces(mmRuntime.faces, nb, mmRuntime.faces.length, mmRuntime.qLevel || 0);
    }
    for (const f of mmRuntime.floats) {
      if (!mmRuntime.ENV.ov && mmRuntime.zoneOf(f.x, f.z) !== mmRuntime.ENV.cz) continue;
      const q = projPt([f.x, f.y + f.t * 0.9, f.z]);
      if (q.d < mmRuntime.NEAR) continue;
      mmRuntime.texts.push({ x: q.x, y: q.y, text: f.text, size: Math.max(11, 0.32 * q.s), color: f.color, kind: 'text', bold: true, alpha: 1 - f.t / 1.1 });
    }
    if (!mmRuntime.photoMode) drawTexts();
    if (!mmRuntime.photoMode) { drawAim(); if (!window.__nohands) drawHands(); drawGuide(); }
    if (mmRuntime.stick && mmRuntime.g.phase === 'playing' && !mmRuntime.photoMode) {
      mmRuntime.ctx.strokeStyle = 'rgba(255,255,255,.45)'; mmRuntime.ctx.lineWidth = 2.5;
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.arc(mmRuntime.stick.ox, mmRuntime.stick.oy, 40, 0, 7); mmRuntime.ctx.stroke();
      const dx = mmRuntime.stick.x - mmRuntime.stick.ox, dy = mmRuntime.stick.y - mmRuntime.stick.oy, l = Math.min(40, Math.hypot(dx, dy)), an = Math.atan2(dy, dx);
      mmRuntime.ctx.fillStyle = 'rgba(255,255,255,.6)';
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.arc(mmRuntime.stick.ox + Math.cos(an) * l, mmRuntime.stick.oy + Math.sin(an) * l, 15, 0, 7); mmRuntime.ctx.fill();
    }
    drawV2Rain();
    if (mmRuntime.vignette) { mmRuntime.ctx.fillStyle = mmRuntime.vignette; mmRuntime.ctx.fillRect(0, 0, mmRuntime.W, mmRuntime.H); }
    updateHud();
  }

function makeVignette() {
    const gd = mmRuntime.ctx.createRadialGradient(mmRuntime.W / 2, mmRuntime.H * 0.52, Math.min(mmRuntime.W, mmRuntime.H) * 0.25, mmRuntime.W / 2, mmRuntime.H * 0.52, Math.max(mmRuntime.W, mmRuntime.H) * 0.78);
    gd.addColorStop(0, 'rgba(0,0,0,0)');
    gd.addColorStop(1, 'rgba(10,6,3,0.42)');
    mmRuntime.vignette = gd;
  }

function updateHud() {
    const { ensureV2, updateClock, holdSpotFree, poseProblem, holdPose, renderShop, freeRoam, pointerLocked, goalProg, goalText } = mmRuntime;
    setText(hudEl('mm-coins'), mmRuntime.runMode === 'sandbox' ? '🪙 ∞' : '🪙 ' + mmRuntime.g.coins);
    { const ce = hudEl('mm-coins'); if (ce) ce.classList.toggle('neg', mmRuntime.runMode !== 'sandbox' && mmRuntime.g.coins < 0);
      setText(hudEl('mm-today'), mmRuntime.runMode === 'sandbox' ? '📈 تجربة حرة' : '📈 +' + (mmRuntime.g.dayCoins || 0) + ' ج · 🧾 ' + (mmRuntime.g.served || 0)); }
    { const v = ensureV2(mmRuntime.g); setText(hudEl('mm-day'), (mmRuntime.runMode === 'sandbox' ? '🧪 تجربة' : mmRuntime.runMode === 'daily' ? '📅 التحدي' : 'اليوم ' + mmRuntime.g.day) + ' · ⭐' + v.rep.toFixed(1) + ' ' + mmRuntime.V2_WEATHER[v.weather].ico); }
    setText(hudEl('mm-angry'), mmRuntime.runMode === 'sandbox' ? '😡 ' + mmRuntime.sbAngry + ' · حر بلا غرامة' : '😡 ' + mmRuntime.g.walkouts + ' · ' + (mmRuntime.g.walkouts % mmRuntime.CONFIG.walkoutGroup) + '/' + mmRuntime.CONFIG.walkoutGroup + ' للخصم');
    updateClock();
    {
      mmRuntime.nearPOS = mmRuntime.g.phase === 'playing' && Math.hypot(mmRuntime.player.x - mmRuntime.TILL_SPOT[0], mmRuntime.player.z - mmRuntime.TILL_SPOT[1]) < 1.25; mmRuntime.nearMgmt = mmRuntime.g.phase === 'playing' && Math.hypot(mmRuntime.player.x - mmRuntime.MGMT_SPOT[0], mmRuntime.player.z - mmRuntime.MGMT_SPOT[1]) < 1.25; mmRuntime.nearPC = mmRuntime.nearMgmt; mmRuntime.g.nearPC = mmRuntime.nearPC;
      const show = mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open && !mmRuntime.paused && !mmRuntime.tillMode && (mmRuntime.nearPOS || mmRuntime.nearMgmt);
      setDisp(hudEl('mm-tillexit'), mmRuntime.tillMode && mmRuntime.g.phase === 'playing' ? 'block' : 'none');
      const warn = (lowN() > 0 && !mmRuntime.g.orders.length && !mmRuntime.g.courier && !mmRuntime.g.tut) || (!!mmRuntime.g.tut && (mmRuntime.g.tut.step === 0 || mmRuntime.g.tut.step === 4)) || (mmRuntime.g.till && (mmRuntime.g.till.state === 'pay' || mmRuntime.g.till.state === 'change'));
      const lab = show ? (mmRuntime.nearPOS ? '🧾 اقف على الكاشير (F)' : '🛠️ افتح التطويرات والإدارة') : '';
      if (mmRuntime.pbtn.dataset.w !== (warn ? '1' : '0')) { mmRuntime.pbtn.dataset.w = warn ? '1' : '0'; mmRuntime.pbtn.classList.toggle('warn', warn); }
      if (mmRuntime.pbtn.dataset.l !== lab) { mmRuntime.pbtn.dataset.l = lab; mmRuntime.pbtn.innerHTML = lab; mmRuntime.pbtn.style.display = show ? 'block' : 'none'; }
    }
    {
      const showA = mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open && !mmRuntime.paused && (!!mmRuntime.aim || mmRuntime.holdBay >= 0);
      const labA = !showA ? '' : mmRuntime.aim && mmRuntime.aim.kind === 'sign' ? (mmRuntime.g.shopOpen ? '🔴 اقلب اليافطة: مغلق (E)' : '🟢 اقلب اليافطة: مفتوح (E)') : mmRuntime.aim && mmRuntime.aim.kind === 'broom' ? (mmRuntime.g.broomHeld ? '🧹 رجّع المقشة (E)' : '🧹 خد المقشة (E)') : mmRuntime.aim && mmRuntime.aim.kind === 'maint' ? '🔧 صلّح بـ ' + mmRuntime.MAINT_COST[mmRuntime.aim.what] + ' ج (E)' : mmRuntime.aim && mmRuntime.aim.kind === 'v2clean' ? (mmRuntime.cleanJob ? '🧹 بيكنس…' : mmRuntime.g.broomHeld ? '🧹 اكنس (E)' : '🧹 هات المقشة الأول') : mmRuntime.aim && mmRuntime.aim.kind === 'v2collect' ? '🛵 اجمع ' + mmRuntime.ITEMS[mmRuntime.IDX[mmRuntime.aim.id]].name + ' للطلب' : mmRuntime.aim && mmRuntime.aim.kind === 'v2deliver' ? '🛵 سلّم الطلب للمندوب' : mmRuntime.holdBay >= 0 ? (holdSpotFree() ? '✋ حط الرف هنا (E)' + (mmRuntime.holdNew && mmRuntime.g.unplaced.length ? ' · متبقي ' + mmRuntime.g.unplaced.length : '') : '🚫 ' + poseProblem(mmRuntime.holdBay, holdPose())) : mmRuntime.aim.kind === 'grab' ? '✋ شيل الرف ' + mmRuntime.BAY_TYPES[mmRuntime.g.bays[mmRuntime.aim.bay]].name : (mmRuntime.aim.kind === 'door' ? (mmRuntime.DS[mmRuntime.aim.door].want ? '🚪 اقفل الباب' : '🚪 افتح الباب') : mmRuntime.aim.kind === 'pick' ? '📦 شيل كرتونة ' + mmRuntime.ITEMS[mmRuntime.IDX[mmRuntime.aim.id]].name : mmRuntime.aim.kind === 'place' ? '🛒 حطها على رف ' + mmRuntime.ITEMS[mmRuntime.IDX[mmRuntime.aim.id]].name : '📥 رجّعها للمخزن');
      if (mmRuntime.abtn.dataset.l !== labA) { mmRuntime.abtn.dataset.l = labA; mmRuntime.abtn.innerHTML = labA; mmRuntime.abtn.style.display = showA ? 'block' : 'none'; }
      setDisp(hudEl('mm-rotb'), mmRuntime.holdBay >= 0 && mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open ? 'block' : 'none');
      setDisp(hudEl('mm-rotlb'), mmRuntime.holdBay >= 0 && mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open ? 'block' : 'none');
      setDisp(hudEl('mm-canb'), mmRuntime.holdBay >= 0 && mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open ? 'block' : 'none');
      setText(hudEl('mm-canb'), mmRuntime.holdNew ? '⏸ وقّف الوضع' : '↩ رجّعه');
    }
    {   // ب-8: تقدم paying ما بيظهرش في pos/home، فمش في التوقيع — لا إعادة بناء إدارة 10 مرات/ثانية
      const T2 = mmRuntime.g.till, ps = [T2.state, T2.cust ? T2.cust.qid : 0, T2.scanI, (T2.units || []).length, T2.total, T2.want, T2.method, T2.tender, T2.change, T2.given, T2.err > 0 ? 1 : 0, mmRuntime.actors.filter((a) => a.state === 'queue' || a.state === 'toQueue').length, mmRuntime.g.served].join('|');
      if (ps !== mmRuntime.lastPosSig) { mmRuntime.lastPosSig = ps; if (mmRuntime.ui.open && mmRuntime.ui.mode === 'day' && mmRuntime.g.phase === 'playing' && (mmRuntime.ui.tab === 'pos' || mmRuntime.ui.tab === 'home')) renderShop(); }
    }
    // ب-8: التلميح بيتحسب 4 مرات/ثانية بس (فروعه بتمسح زباين/أقسام)،
    // والنص المعروض بيتحدث بنفس المعدل — تأخير أقصاه ربع ثانية.
    if (mmRuntime._hintAt != null && mmRuntime.clock - mmRuntime._hintAt < 0.25 && mmRuntime._hintTxt != null && mmRuntime.g.phase === 'playing' && !mmRuntime.g.tut && !mmRuntime.ui.open && !mmRuntime.paused && !mmRuntime.tillMode) {
      setDisp(mmRuntime.hintEl, mmRuntime._hintTxt ? 'block' : 'none');
      setText(mmRuntime.hintEl, mmRuntime._hintTxt);
    } else {
    mmRuntime._hintAt = mmRuntime.clock;
    let hint = '';
    if (mmRuntime.g.phase === 'playing') {
      const T = mmRuntime.g.till;
      if (mmRuntime.g.closing) hint = '🔒 قفلنا الساعة ٩ · خلّص آخر الزباين الأول';
      else if (!mmRuntime.g.shopOpen && mmRuntime.holdBay < 0 && !mmRuntime.player.carry) hint = '🔴 المحل مغلق · رص ورتّب براحتك، وبعدين اقلب يافطة «مفتوح» عند الباب (E)';
      else if (mmRuntime.actors.some((a) => a.state === 'flee')) hint = '🚨 حرامي هارب بالبضاعة · اجري وراه وقرّب منه!';
      else if (mmRuntime.g.ev && mmRuntime.g.ev.type === 'fridge' && !mmRuntime.g.ev.done) hint = mmRuntime.g.ev.fixing ? '🔧 بتصلّح التلاجة… ' + Math.round(100 * mmRuntime.g.ev.fix / mmRuntime.CONFIG.events.fridgeFix) + '%' : '🧊 التلاجة عطلانة · روح جنبها (الحيطة الشمال ورا) وقف ٣ ثواني';
      else if (T.state === 'pay') hint = 'الزبون اختار ' + mmRuntime.PAYN[T.want || 'cash'][0] + ' ' + mmRuntime.PAYN[T.want || 'cash'][1] + ' · روح للكاشير الفيزيائي ودوس F';
      else if (T.state === 'change') hint = 'الزبون دفع ' + T.tender + ' ج · طلّع الباقي ' + T.change + ' ج من الدرج عند الكاشير الفيزيائي';
      else if (T.state === 'scan') hint = 'روح للكاشير ودوس F، وبعدين دوس كل منتج نفسه على السير';
      else if (ensureV2(mmRuntime.g).online.some((o) => o.st === 'ready')) hint = '🛵 الطلب الأونلاين جاهز · سلّمه للمندوب عند الباب';
      else if (ensureV2(mmRuntime.g).online.some((o) => o.st === 'active')) hint = '🛵 اجمع أصناف الطلب من الرفوف المعلّمة بالأزرق';
      else if (ensureV2(mmRuntime.g).online.some((o) => o.st === 'pending')) hint = '🛵 فيه طلب أونلاين مستني في كمبيوتر الإدارة';
      else if (mmRuntime.actors.some((a) => a.state === 'queue' || a.state === 'atCounter') && !mmRuntime.playerAtTill) hint = 'فيه زبون مستني على الكاشير';
      else if (mmRuntime.holdBay >= 0) hint = mmRuntime.holdNew ? 'شايل رف جديد · متبقي في قائمة الوضع ' + mmRuntime.g.unplaced.length + ' · اللي بعده ييجي تلقائيًا' : 'شايل رف · امشي للمكان الجديد وبعدين دوس «حط الرف هنا»';
      else if (mmRuntime.player.carry) hint = 'شايل كرتونة ' + mmRuntime.ITEMS[mmRuntime.IDX[mmRuntime.player.carry]].name + ' (' + mmRuntime.player.carryQty + ') · حطها في أي قسم مناسب فاضي أو عبّي قسمها';
      else if (mmRuntime.unlocked().some((it) => mmRuntime.sectionsOf(mmRuntime.g, it.id).some((s) => mmRuntime.secOf(mmRuntime.g, s).stock === 0) && (mmRuntime.g.store[it.id] > 0 || mmRuntime.g.door[it.id] > 0))) hint = 'فيه قسم فضي · هات كرتونته من المخزن أو منطقة الاستلام بره';
      else if (mmRuntime.unlocked().some((it) => mmRuntime.shelfStock(mmRuntime.g, it.id) === 0)) hint = 'صنف خلص من كل أقسامه ومفيش بضاعة · روح لمكتب الإدارة 🛠️ واطلب من المورد 🚚';
      else if (mmRuntime.ITEMS.some((it) => mmRuntime.g.door[it.id] > 0)) hint = 'وصلت طلبية في منطقة الاستلام بره المحل 🚚 · هاتها ورصها على أي أقسام مناسبة';
      else hint = 'الزباين بياخدوا حاجتهم لوحدهم · استناهم على الكاشير';
    }
    if (mmRuntime.g.tut || mmRuntime.ui.open || mmRuntime.paused || mmRuntime.tillMode) hint = '';
    mmRuntime._hintTxt = hint;
    setDisp(mmRuntime.hintEl, hint ? 'block' : 'none');
    setText(mmRuntime.hintEl, hint);
    }
    const inPlay = mmRuntime.g.phase === 'playing';
    setDisp(mmRuntime.gearEl, inPlay && !mmRuntime.ui.open && !mmRuntime.paused && !mmRuntime.tillMode ? 'block' : 'none');
    setDisp(mmRuntime.mouseHintEl, freeRoam() && !pointerLocked() && !!mmRuntime.canvas.requestPointerLock && (mmRuntime.mouseSeen || (window.matchMedia && window.matchMedia('(pointer:fine)').matches)) ? 'block' : 'none');
    {
      const ev = mmRuntime.g.ev; let ch = '', cc = '';
      if (inPlay && !mmRuntime.ui.open && !mmRuntime.paused && ev && !ev.done) {
        const C = mmRuntime.CONFIG.events;
        if (ev.type === 'fridge') { cc = 'bad'; ch = '🧊 التلاجة عطلانة · ' + Math.ceil(ev.left) + 'ث<i><b style="width:' + Math.round(100 * mmRuntime.clamp(ev.fix / C.fridgeFix, 0, 1)) + '%"></b></i>' + (ev.tech > 0 ? '<small>الفني جاي · ' + Math.ceil(ev.tech) + 'ث</small>' : '<button' + (mmRuntime.g.coins < C.techCost ? ' disabled style="opacity:.5"' : '') + '>🔧 كلّم فني · ' + C.techCost + ' ج</button>'); }
        else if (ev.type === 'hike') { cc = 'bad'; ch = '📈 المورد غالي ٥٠٪ النهاردة'; }
        else if (ev.type === 'promo') { cc = 'good'; ch = '🎉 يوم عروض · ' + Math.ceil(ev.left) + 'ث'; }
      }
      if (mmRuntime.evcEl.dataset.h !== ch + cc) { mmRuntime.evcEl.dataset.h = ch + cc; mmRuntime.evcEl.innerHTML = ch; mmRuntime.evcEl.className = 'mm-evc ' + cc; mmRuntime.evcEl.style.display = ch ? 'block' : 'none'; }
    }
    // التعليم
    const tutShow = !!mmRuntime.g.tut && inPlay && !mmRuntime.ui.open && !mmRuntime.paused;
    setDisp(mmRuntime.tutEl, tutShow ? 'flex' : 'none');
    if (tutShow) {
      const tn = (mmRuntime.g.tut.step + 1) + '/6', tt = mmRuntime.TUT[mmRuntime.g.tut.step];
      setText(hudEl('mm-tutn'), tn);
      setText(hudEl('mm-tutt'), tt);
    }
    // الهدف
    const goalShow = inPlay && !mmRuntime.ui.open && !mmRuntime.paused && mmRuntime.g.goal;
    setDisp(mmRuntime.goalEl, goalShow ? 'block' : 'none');
    if (goalShow) {
      const gp = goalProg(), gl = mmRuntime.g.goal;
      const html = '🎯 ' + (gl.done ? 'الهدف اتحقق ✅' : goalText(gl)) + '<small>' + (gl.done ? (gl.reward ? '+' + gl.reward + ' ج اتضافت' : 'حققت الهدف') : gp.txt + (gl.reward ? ' · 🪙' + gl.reward : '')) + '</small><i><b style="width:' + Math.round(100 * mmRuntime.clamp(gl.done ? 1 : gp.v / gp.t, 0, 1)) + '%"></b></i>';
      if (mmRuntime.goalEl.dataset.h !== html) { mmRuntime.goalEl.dataset.h = html; mmRuntime.goalEl.innerHTML = html; }
      { const gc = (gl.done ? 'd' : '') + (gl.failed && !gl.done ? 'f' : ''); if (mmRuntime.goalEl.dataset.c !== gc) { mmRuntime.goalEl.dataset.c = gc; mmRuntime.goalEl.classList.toggle('done', !!gl.done); mmRuntime.goalEl.classList.toggle('fail', !!gl.failed && !gl.done); } }
    }
  }

  return {
    init() {

    },
  };
}
