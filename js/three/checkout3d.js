// v2-25 photoreal — checkout stations + management desk.
// Belt unit positions come from mm.tillUnitLayout (the same layout the
// original touch ray uses), POS/PC screens reuse mm.screenCanvas as a
// CanvasTexture on the exact regQuad/pcQuad planes, so the original
// tillClick -> scanUnit/payWith/changeAct input stays pixel-aligned.
import * as THREE from 'three';
import { mat, MAT, box, cyl, plane, signMaterial, trackTex } from './materials.js';
import { productMesh } from './products3d.js';

function counterTrim(parent, mm, tx, tz, front, accent, open) {
  box(parent, tx, 0.07, tz + front * (mm.TILL_D / 2 + 0.012), mm.TILL_W * 0.98, 0.14, 0.025, mat('#3a4048', 0.4, 0.8));
  box(parent, tx, 1.035, tz, mm.TILL_W + 0.16, 0.035, mm.TILL_D + 0.16, mat('#c8ccd2', 0.3, 0.85));
  for (let i = 0; i < 4; i++) {
    const px = tx - mm.TILL_W / 2 + (i + 0.5) * mm.TILL_W / 4;
    box(parent, px, 0.52, tz + front * (mm.TILL_D / 2 + 0.016), mm.TILL_W / 4 - 0.09, 0.62, 0.03, mat('#e8e6df', 0.6));
    box(parent, px, 0.80, tz + front * (mm.TILL_D / 2 + 0.034), mm.TILL_W / 4 - 0.20, 0.045, 0.012, mat(accent, 0.5, 0.1));
  }
  box(parent, tx, 0.965, tz + front * (mm.TILL_D / 2 + 0.03), mm.TILL_W * 0.96, 0.022, 0.014,
    mat(accent, 0.4, 0, { emissive: accent, emissiveIntensity: 0.55 }));
  const lx = tx - mm.TILL_W / 2 + 0.16;
  cyl(parent, lx, 1.62, tz - front * 0.42, 0.018, 0.018, 1.15, MAT.steelDark());
  box(parent, lx, 2.24, tz - front * 0.42, 0.13, 0.13, 0.13,
    mat(open ? '#2fbf71' : '#ffb703', 0.4, 0, { emissive: open ? '#2fbf71' : '#ffb703', emissiveIntensity: 0.9 }));
}

function belt(parent, x0, x1, z) {
  const bl = x1 - x0, bcx = (x0 + x1) / 2;
  box(parent, bcx, 1.045, z, bl + 0.1, 0.06, 1.02, mat('#3b4148', 0.6, 0.4));
  const beltMesh = box(parent, bcx, 1.082, z, bl, 0.014, 0.92, MAT.belt());
  for (let k = 0; k < 12; k++)
    box(parent, x0 + (k + 0.5) * bl / 12, 1.093, z, 0.025, 0.005, 0.88, mat('#343b44', 0.85), { shadow: false });
  for (const sz of [-1, 1]) {
    box(parent, bcx, 1.10, z + sz * 0.50, bl + 0.1, 0.11, 0.035, MAT.chrome());
    box(parent, bcx, 1.135, z + sz * 0.50, bl + 0.1, 0.03, 0.045, mat('#aeb6bf', 0.35, 0.85));
  }
  return beltMesh;
}

export class CheckoutView {
  constructor(parent, mm) {
    this.parent = parent; this.mm = mm;
    this.staticGroup = null; this.sig = null;
    this.dyn = new THREE.Group(); parent.add(this.dyn);
    this.unitPool = []; // {grp, itemId}
    this.unitPool2 = [];
    this.screenTex = {}; this.screenSig = {};
  }
  _screen(kind) {
    const cv = this.mm.screenCanvas(kind);
    if (!this.screenTex[kind]) {
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      this.screenTex[kind] = trackTex(t);
      this.screenSig[kind] = cv._sig;
    } else if (this.screenSig[kind] !== cv._sig) {
      this.screenSig[kind] = cv._sig;
      this.screenTex[kind].needsUpdate = true;
    }
    return this.screenTex[kind];
  }
  rebuildStatic(snap) {
    const mm = this.mm, g = snap.g, accent = snap.theme.accent;
    if (this.staticGroup) this.parent.remove(this.staticGroup);
    const root = new THREE.Group(); this.staticGroup = root; this.parent.add(root);
    const tx = mm.TILL_X, tz = mm.TILL_Z, xr = mm.REG_X;
    // main counter
    box(root, tx, 0.48, tz, mm.TILL_W, 0.96, mm.TILL_D, MAT.counter());
    box(root, tx, 0.64, tz + mm.TILL_D / 2 + 0.02, mm.TILL_W * 0.97, 0.56, 0.03, mat(accent, 0.55, 0.05));
    counterTrim(root, mm, tx, tz, 1, accent, !!(g.till.cust || (g.c1 && g.c1.cust)));
    belt(root, mm.BELT_X0, mm.BELT_X1, tz + 0.02);
    if (g.maint && g.maint.belt)
      plane(root, (mm.BELT_X0 + mm.BELT_X1) / 2, 1.10, tz - 0.53, 0.64, 0.14,
        signMaterial('سير بطيء', '#8a2b20'), { yaw: Math.PI });
    // scanner
    box(root, mm.SCAN_X, 1.06, tz + 0.02, 0.34, 0.07, 0.36, MAT.plasticDark());
    this.scanGlass = box(root, mm.SCAN_X, 1.105, tz + 0.02, 0.24, 0.018, 0.26,
      mat('#5b1220', 0.25, 0.2, { emissive: '#ff2d2d', emissiveIntensity: 0.25, fresh: true }));
    cyl(root, mm.SCAN_X + 0.13, 1.28, tz + 0.17, 0.028, 0.028, 0.42, mat('#39424c', 0.5, 0.5));
    const scanHead = box(root, mm.SCAN_X + 0.02, 1.54, tz + 0.10, 0.30, 0.18, 0.24, MAT.plasticDark());
    scanHead.rotation.x = -0.38;
    this.scanLed = box(root, mm.SCAN_X - 0.02, 1.68, tz + 0.10, 0.07, 0.035, 0.07,
      mat('#ffd166', 0.4, 0, { emissive: '#ffd166', emissiveIntensity: 0.8, fresh: true }), { shadow: false });
    // POS monitor on regQuad plane + base/keyboard/printer/terminal
    box(root, xr, 1.08, tz + 0.08, 0.92, 0.12, 0.58, mat('#30373f', 0.55, 0.2));
    box(root, xr, 1.675, tz + 0.16, 1.40, 0.91, 0.09, MAT.plasticDark());
    box(root, xr, 1.17, tz + 0.18, 0.18, 0.20, 0.14, mat('#39424c', 0.5, 0.4));
    const q4 = mm.regQuad();
    const regPlane = plane(root, xr, (q4[0][1] + q4[2][1]) / 2, q4[0][2],
      Math.abs(q4[0][0] - q4[1][0]), Math.abs(q4[0][1] - q4[2][1]),
      new THREE.MeshBasicMaterial({ map: this._screen('reg') }), { yaw: Math.PI });
    regPlane.castShadow = false;
    box(root, xr, 1.06, tz - 0.28, 0.72, 0.04, 0.24, MAT.plasticDark());
    for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++)
      box(root, xr - 0.31 + k * 0.088, 1.09, tz - 0.35 + r * 0.07, 0.065, 0.014, 0.05,
        mat(k === 7 ? '#2a9d8f' : '#4b5662', 0.6), { shadow: false });
    // receipt printer + paper (dynamic height)
    box(root, -7.22, 1.14, tz - 0.22, 0.30, 0.22, 0.28, mat('#4a5560', 0.55, 0.2));
    box(root, -7.22, 1.27, tz - 0.22, 0.22, 0.02, 0.09, mat('#dfe6ec', 0.8));
    this.receipt = box(root, -7.22, 1.29, tz - 0.22, 0.20, 0.02, 0.018, mat('#fbf7ee', 0.9), { shadow: false });
    // card terminal
    cyl(root, xr - 0.62, 1.10, tz + 0.34, 0.035, 0.035, 0.16, mat('#39424c', 0.5, 0.4));
    const term = box(root, xr - 0.62, 1.25, tz + 0.34, 0.22, 0.06, 0.30, MAT.plasticDark());
    term.rotation.x = 0.35;
    this.termLed = box(root, xr - 0.62, 1.30, tz + 0.27, 0.06, 0.025, 0.05,
      mat('#4ade80', 0.4, 0, { emissive: '#4ade80', emissiveIntensity: 0.8, fresh: true }), { shadow: false });
    // cash drawer (dynamic slide)
    this.drawer = new THREE.Group(); root.add(this.drawer);
    box(this.drawer, xr, 0.88, tz - mm.TILL_D / 2 - 0.02, 0.82, 0.10, 0.38, mat('#d9d9d2', 0.5, 0.4));
    for (let n = 0; n < 5; n++)
      box(this.drawer, xr - 0.32 + n * 0.16, 0.945, tz - mm.TILL_D / 2 - 0.02, 0.12, 0.02, 0.26,
        mat(n % 2 ? '#8ecae6' : '#c9a227', 0.85), { shadow: false });
    // customer total display
    cyl(root, xr + 0.95, 1.38, tz + 0.30, 0.02, 0.02, 0.62, MAT.steelDark());
    box(root, xr + 0.95, 1.78, tz + 0.30, 0.56, 0.30, 0.05, MAT.plasticDark());
    this.custDisplay = plane(root, xr + 0.95, 1.78, tz + 0.332, 0.48, 0.22,
      new THREE.MeshBasicMaterial({ color: '#0d2b26' }));
    this.custDisplaySig = null;
    // hanging sign + queue markers
    cyl(root, tx - 0.72, 3.35, tz, 0.018, 0.018, 1.25, MAT.steelDark());
    cyl(root, tx + 0.72, 3.35, tz, 0.018, 0.018, 1.25, MAT.steelDark());
    box(root, tx, 2.66, tz, 1.85, 0.44, 0.07, mat(accent, 0.55, 0.05));
    plane(root, tx, 2.66, tz + 0.045, 1.75, 0.38, signMaterial('الكاشير', accent));
    plane(root, tx, 2.66, tz - 0.045, 1.75, 0.38, signMaterial('الكاشير', accent), { yaw: Math.PI });
    for (let i = 1; i < Math.min(6, mm.QUEUE_SPOTS.length); i++) {
      const p = mm.QUEUE_SPOTS[i];
      plane(root, p[0], 0.014, p[1], 0.44, 0.2, mat('#ffe296', 0.8, 0, { opacity: 0.5 }), { rx: -Math.PI / 2 });
    }
    // ---- second till ----
    this.hasTill2 = !!(mm.lvl && mm.lvl(g, 'till2'));
    if (this.hasTill2) {
      const t2x = mm.TILL2_X, t2z = mm.TILL2_Z;
      box(root, t2x, 0.48, t2z, mm.TILL_W, 0.96, mm.TILL_D, MAT.counter());
      box(root, t2x, 0.64, t2z - mm.TILL_D / 2 - 0.02, mm.TILL_W * 0.96, 0.56, 0.03, mat('#3a3f46', 0.6));
      counterTrim(root, mm, t2x, t2z, -1, accent, !!(g.c2 && g.c2.cust));
      belt(root, t2x - 1.72, t2x - 0.62, t2z + 0.02);
      box(root, t2x, 1.5, t2z + 0.05, 0.9, 0.62, 0.08, mat('#262d35', 0.55, 0.2));
      this.till2Screen = plane(root, t2x, 1.5, t2z - 0.005, 0.8, 0.52,
        new THREE.MeshBasicMaterial({ color: '#14365a' }), { yaw: Math.PI });
      box(root, t2x, 1.15, t2z + 0.05, 0.16, 0.3, 0.16, mat('#39424c', 0.5, 0.4));
      box(root, t2x, 1.06, t2z + 0.34, 0.66, 0.04, 0.22, MAT.plasticDark());
      box(root, t2x, 0.88, t2z + mm.TILL_D / 2 + 0.02, 0.78, 0.10, 0.04, mat('#d9d9d2', 0.5, 0.4));
      box(root, t2x + 0.72, 1.14, t2z + 0.30, 0.28, 0.20, 0.26, mat('#4a5560', 0.55, 0.2));
      box(root, t2x + 0.72, 1.26, t2z + 0.30, 0.20, 0.02, 0.08, mat('#dfe6ec', 0.8));
      cyl(root, t2x - 0.62, 1.10, t2z - 0.34, 0.035, 0.035, 0.16, mat('#39424c', 0.5, 0.4));
      const term2 = box(root, t2x - 0.62, 1.26, t2z - 0.34, 0.20, 0.05, 0.28, MAT.plasticDark());
      term2.rotation.x = -0.35;
      box(root, t2x, 2.62, t2z - 0.22, 1.9, 0.36, 0.06, mat(accent, 0.55, 0.05));
      plane(root, t2x, 2.62, t2z - 0.26, 1.8, 0.32, signMaterial('كاشير ٢', accent), { yaw: Math.PI });
      plane(root, t2x, 2.62, t2z - 0.18, 1.8, 0.32, signMaterial('كاشير ٢', accent));
      cyl(root, t2x, 2.85, t2z - 0.22, 0.015, 0.015, 0.3, MAT.steelDark());
    }
    // ---- management desk + PC ----
    const mx = mm.MGMT_X, mz = mm.MGMT_Z;
    box(root, mx, 0.45, mz, mm.MGMT_W, 0.9, mm.MGMT_D, mat('#6f4a2d', 0.85));
    box(root, mx, 0.94, mz, mm.MGMT_W + 0.14, 0.09, mm.MGMT_D + 0.14, mat('#b9824a', 0.8));
    box(root, mx - 0.82, 0.48, mz + mm.MGMT_D / 2 + 0.018, 0.68, 0.68, 0.035, mat('#54351f', 0.85));
    box(root, mx + 0.82, 0.48, mz + mm.MGMT_D / 2 + 0.018, 0.68, 0.68, 0.035, mat('#54351f', 0.85));
    box(root, mx, 1.48, mz - 0.10, 1.04, 0.68, 0.08, MAT.plasticDark());
    box(root, mx, 1.10, mz - 0.10, 0.18, 0.24, 0.13, mat('#39424c', 0.5, 0.4));
    box(root, mx, 1.005, mz - 0.08, 0.52, 0.045, 0.30, mat('#39424c', 0.5, 0.4));
    const pq = mm.pcQuad();
    const pcPlane = plane(root, mx, (pq[0][1] + pq[2][1]) / 2, pq[0][2],
      Math.abs(pq[0][0] - pq[1][0]), Math.abs(pq[0][1] - pq[2][1]),
      new THREE.MeshBasicMaterial({ map: this._screen('pc') }));
    pcPlane.castShadow = false;
    box(root, mx, 1.01, mz + 0.24, 0.72, 0.035, 0.24, MAT.plasticDark());
    box(root, mx + 0.52, 1.02, mz + 0.24, 0.11, 0.05, 0.17, mat('#39424c', 0.5, 0.4));
    box(root, mx - 0.92, 1.22, mz - 0.08, 0.24, 0.46, 0.38, mat('#242b33', 0.6, 0.3));
    box(root, mx, 2.94, mm.Z0 + 0.10, 2.25, 0.48, 0.07, mat('#173d5c', 0.65));
    plane(root, mx, 2.94, mm.Z0 + 0.145, 2.15, 0.42, signMaterial('التطويرات والإدارة', '#173d5c'));
    this.regPlane = regPlane; this.pcPlane = pcPlane;
  }
  _units(pool, layout, scannedMark) {
    const mm = this.mm;
    layout.forEach((q, i) => {
      let slot = pool[i];
      if (!slot || slot.itemId !== q.unit.id) {
        if (slot) this.dyn.remove(slot.grp);
        const item = mm.ITEMS[mm.IDX[q.unit.id]];
        const grp = new THREE.Group();
        const pm = productMesh(mm, item, q.scale || 1);
        grp.add(pm);
        const mark = plane(grp, 0, 0.004, 0, 0.24, 0.22,
          mat('#2f9e5f', 0.5, 0, { emissive: '#2f9e5f', emissiveIntensity: 0.35, opacity: 0.9 }),
          { rx: -Math.PI / 2 });
        mark.visible = false;
        slot = { grp, itemId: q.unit.id, mark };
        pool[i] = slot;
        this.dyn.add(grp);
      }
      slot.grp.visible = true;
      slot.grp.position.set(q.x, q.baseY, q.z);
      slot.grp.rotation.y = Math.PI;
      slot.mark.visible = !!q.unit.scanned;
    });
    for (let i = layout.length; i < pool.length; i++) if (pool[i]) pool[i].grp.visible = false;
  }
  update(snap) {
    const mm = this.mm, g = snap.g, T = g.till;
    this._screen('reg'); this._screen('pc');
    if (this.regPlane) this.regPlane.material.map = this.screenTex.reg;
    if (this.pcPlane) this.pcPlane.material.map = this.screenTex.pc;
    // belt units: player till first, else main employee box (same as old)
    const emp1 = !T.cust && g.c1 && g.c1.cust ? g.c1 : null;
    let layout = [];
    if (T.cust && ['scan', 'pay', 'change', 'paying'].includes(T.state)) layout = mm.tillUnitLayout(g);
    else if (emp1) {
      const units = emp1.units && emp1.units.length ? emp1.units
        : (emp1.cust.basket || []).flatMap((b) => Array.from({ length: b.qty }, () => ({ id: b.id, scanned: false })));
      layout = mm.tillUnitLayout({ till: { cust: emp1.cust, units } });
    }
    this._units(this.unitPool, layout);
    this.beltLayout = layout;
    // second till units
    let layout2 = [];
    if (this.hasTill2 && g.c2 && g.c2.cust) {
      const units = g.c2.units && g.c2.units.length ? g.c2.units
        : (g.c2.cust.basket || []).flatMap((b) => Array.from({ length: b.qty }, () => ({ id: b.id, scanned: false })));
      const base = mm.tillUnitLayout({ till: { cust: g.c2.cust, units } });
      const dx = (mm.TILL2_X - 1.17) - (mm.BELT_X0 + mm.BELT_X1) / 2;
      layout2 = base.map((q) => Object.assign({}, q, { x: q.x + dx }));
      if (this.till2Screen) this.till2Screen.material.color.set('#2f7d4f');
    } else if (this.till2Screen) this.till2Screen.material.color.set('#14365a');
    this._units(this.unitPool2, layout2);
    // dynamic bits
    const beamOn = T.beam > 0 || (emp1 && emp1.beam > 0);
    if (this.scanGlass) this.scanGlass.material.emissiveIntensity = beamOn ? 1.6 : 0.25;
    if (this.scanLed) {
      const c = beamOn ? '#4ade80' : '#ffd166';
      this.scanLed.material.color.set(c); this.scanLed.material.emissive.set(c);
    }
    if (this.termLed) {
      const c = T.led === 'red' ? '#ff5a5a' : T.led === 'amber' ? '#ffb703' : '#4ade80';
      this.termLed.material.color.set(c); this.termLed.material.emissive.set(c);
    }
    if (this.drawer) this.drawer.position.z = -(T.drawer || 0) * 0.30;
    if (this.receipt) {
      const r = T.receipt || 0;
      this.receipt.visible = r > 0.02;
      this.receipt.scale.y = Math.max(0.02, r * 18);
      this.receipt.position.y = 1.29 + r * 0.18;
    }
    const totalSig = T.cust ? 'الإجمالي ' + T.total + ' ج' : 'جاهز ✓';
    if (this.custDisplay && this.custDisplaySig !== totalSig) {
      this.custDisplaySig = totalSig;
      this.custDisplay.material = new THREE.MeshBasicMaterial({
        map: signMaterial(totalSig, '#0d2b26', '#7dffc4').map });
    }
    // beam quad to last scanned unit
    if (this.beam) { this.dyn.remove(this.beam); this.beam = null; }
    if (beamOn && layout.length) {
      const q = layout.find((x) => x.i === (emp1 ? emp1.lastScan : T.lastScan)) || layout[layout.length - 1];
      const geo = new THREE.BufferGeometry();
      const z = mm.TILL_Z + 0.02;
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        mm.SCAN_X - 0.02, 1.50, z - 0.05, mm.SCAN_X + 0.08, 1.50, z - 0.05,
        q.x + 0.08, q.y + 0.08, q.z + 0.08, q.x - 0.08, q.y + 0.08, q.z - 0.08,
      ]), 3));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      this.beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: '#ff2323', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
      this.dyn.add(this.beam);
    }
  }
  // Raycast pick for hover highlight only; clicks stay on the original
  // tillClick path (scanUnit/payWith/changeAct) to avoid double actions.
  pickUnit(raycaster) {
    const groups = this.unitPool.filter((s) => s && s.grp.visible).map((s) => s.grp);
    const hits = raycaster.intersectObjects(groups, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !groups.includes(o)) o = o.parent;
    return o ? groups.indexOf(o) : null;
  }
}
