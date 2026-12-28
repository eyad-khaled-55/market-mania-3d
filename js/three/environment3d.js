// v2-25 photoreal — store environment: PBR floor/walls, glass facade,
// ceiling + lights, partitions by expansion stage, storage annex,
// street, receiving yard, signs (shop name/theme/floor customization
// read from game state). Rebuilt only when envSignature changes.
import * as THREE from 'three';
import { mat, MAT, box, cyl, plane, pbrMaterial, signMaterial } from './materials.js';

function wallBox(parent, x, y, z, sx, sy, sz, material) {
  const m = box(parent, x, y, z, sx, sy, sz, material);
  m.castShadow = false;
  return m;
}

export function buildEnvironment(mm, snap) {
  const g = snap.g, R = snap.stage, SR = snap.stor;
  const theme = snap.theme, accent = mat(theme.accent, 0.55, 0.05);
  const root = new THREE.Group();
  const X0 = mm.X0, X1 = mm.X1, Z0 = mm.Z0, Z1 = mm.Z1, H = mm.WALL_H;
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;

  // ---- floors ----
  const floorMat = pbrMaterial('floor', snap.floor.a, W / 1.5, D / 1.5, 0.55);
  floorMat.roughness = 0.32; floorMat.envMapIntensity = 0.8;
  // v2-28: segmented floor so the PBR displacement map has vertices to move
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D, 80, 56), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  root.add(floor);
  root.userData.floorMat = floorMat;
  // storage concrete
  plane(root, (SR.x0 + SR.x1) / 2, 0.004, (SR.z0 + SR.z1) / 2, SR.x1 - SR.x0, SR.z1 - SR.z0,
    mat('#aeb6bd', 0.9), { rx: -Math.PI / 2 });
  // street: sidewalk / asphalt / far sidewalk / ground
  plane(root, cx, -0.02, Z0 - 14, 150, 60, mat('#9aa48e', 1), { rx: -Math.PI / 2 });
  plane(root, cx, 0.001, Z0 - 1.35, W + 14, 2.7, mat('#c9c5ba', 0.95), { rx: -Math.PI / 2 });
  plane(root, cx, 0.002, Z0 - 5.65, W + 22, 5.9, mat('#34383f', 0.95), { rx: -Math.PI / 2 });
  plane(root, cx, 0.001, Z0 - 9.4, W + 22, 1.6, mat('#c2beb2', 0.95), { rx: -Math.PI / 2 });
  for (let x = X0 - 8; x < X1 + 8; x += 3)
    plane(root, x, 0.012, Z0 - 5.65, 1.55, 0.14, mat('#f5dc82', 0.8), { rx: -Math.PI / 2 });
  for (let i = 0; i < 7; i++) // zebra crossing at gate
    plane(root, 0, 0.013, Z0 - 3.3 - i * 0.78, 3.1, 0.4, mat('#eceae2', 0.85), { rx: -Math.PI / 2 });
  // south parking asphalt
  plane(root, cx, 0.001, Z1 + 6, W + 20, 9, mat('#3a3e45', 0.95), { rx: -Math.PI / 2 });
  plane(root, cx, 0.002, Z1 + 1.4, W + 8, 2.6, mat('#c9c5ba', 0.95), { rx: -Math.PI / 2 });

  // ---- walls (plaster PBR) ----
  const wallMat = pbrMaterial('wall', '#f3f0e8', 8, 2, 1);
  const wallMat2 = pbrMaterial('wall', '#e9e6da', 8, 2, 1);
  const wains = mat('#c9cdc9', 0.85);
  const wins = mm.northWindows ? mm.northWindows() : [[X0 + 1, -3.2], [3.2, X1 - 1]];
  const gL = mm.GATE.x - mm.GATE.half, gR = mm.GATE.x + mm.GATE.half;
  const winY = mm.NORTH_WIN_Y || [0.42, 2.42];
  // north wall segments with gate + window openings
  const bounds = [X0, wins[0][0], wins[0][1], gL, gR, wins[1][0], wins[1][1], X1]
    .filter((x, i, a) => x >= X0 && x <= X1 && a.indexOf(x) === i).sort((a, b) => a - b);
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i], b = bounds[i + 1], mid = (a + b) / 2, w = b - a;
    if (w < 0.01) continue;
    const kind = mid > gL && mid < gR ? 'gate' : wins.some((q) => mid > q[0] && mid < q[1]) ? 'window' : 'solid';
    if (kind === 'gate') {
      wallBox(root, mid, (mm.GATE.h + H) / 2, Z0, w, H - mm.GATE.h, 0.18, wallMat);
    } else if (kind === 'window') {
      wallBox(root, mid, winY[0] / 2, Z0, w, winY[0], 0.18, wallMat);
      wallBox(root, mid, (winY[1] + H) / 2, Z0, w, H - winY[1], 0.18, wallMat);
    } else {
      wallBox(root, mid, H / 2, Z0, w, H, 0.18, wallMat);
      wallBox(root, mid, 0.475, Z0 + 0.10, w, 0.95, 0.03, wains);
      wallBox(root, mid, 1.0, Z0 + 0.11, w, 0.11, 0.03, accent);
      wallBox(root, mid, 2.66, Z0 + 0.11, w, 0.16, 0.03, accent);
    }
    if (kind !== 'gate') wallBox(root, mid, H - 0.16, Z0 - 0.02, w, 0.32, 0.24, accent);
  }
  // north glass + mullions
  const glass = MAT.glass();
  for (const [a, b] of wins) {
    plane(root, (a + b) / 2, (winY[0] + winY[1]) / 2, Z0 - 0.02, b - a, winY[1] - winY[0], glass);
    const n = Math.max(2, Math.round((b - a) / 1.55));
    for (let i = 0; i <= n; i++)
      box(root, a + (b - a) * i / n, (winY[0] + winY[1]) / 2, Z0 - 0.02, 0.075, winY[1] - winY[0] + 0.1, 0.13, MAT.chrome());
    box(root, (a + b) / 2, winY[0] - 0.04, Z0 - 0.02, b - a + 0.12, 0.09, 0.16, MAT.chrome());
    box(root, (a + b) / 2, winY[1] + 0.04, Z0 - 0.02, b - a + 0.12, 0.09, 0.16, MAT.chrome());
    box(root, (a + b) / 2, 1.42, Z0 - 0.02, b - a, 0.045, 0.10, MAT.chrome());
  }
  // gate frame + carpet + sign above gate (inside) + facade sign (outside)
  for (const sd of [-1, 1])
    box(root, mm.GATE.x + sd * (mm.GATE.half + 0.12), mm.GATE.h / 2, Z0, 0.24, mm.GATE.h, 0.3, MAT.steel());
  box(root, mm.GATE.x, mm.GATE.h + 0.09, Z0, mm.GATE.half * 2 + 0.5, 0.18, 0.34, MAT.steel());
  plane(root, 0, 0.014, Z0 + 1.85, 4.5, 3.0, mat('#8e1f18', 0.95), { rx: -Math.PI / 2 });
  plane(root, 0, 0.018, Z0 + 1.85, 4.2, 2.7, accent, { rx: -Math.PI / 2 });
  const gateSign = plane(root, 0, mm.GATE.h + 0.58, Z0 + 0.12, 4.2, 0.62,
    signMaterial(snap.shopName, theme.accent));
  gateSign.castShadow = false;
  box(root, 0, 3.78, Z0 - 0.22, 5.7, 0.78, 0.12, accent);
  plane(root, 0, 3.78, Z0 - 0.29, 5.5, 0.66, signMaterial(snap.shopName, theme.accent), { yaw: Math.PI });
  box(root, 0, 3.28, Z0 - 0.55, 5.4, 0.08, 1.0, mat(theme.dark, 0.7)); // awning
  // open/closed hanging sign
  const open = snap.shopOpen;
  box(root, 1.79, 1.88, Z0 + 0.02, 0.94, 0.58, 0.055, mat(open ? '#137a4a' : '#b42318', 0.6));
  plane(root, 1.79, 1.88, Z0 + 0.055, 0.86, 0.5,
    signMaterial(open ? 'مفتوح' : 'مغلق', '#fffaf0', open ? '#137a4a' : '#b42318', open ? 'OPEN' : 'CLOSED'));
  plane(root, 1.79, 1.88, Z0 - 0.015, 0.86, 0.5,
    signMaterial(open ? 'مفتوح' : 'مغلق', '#fffaf0', open ? '#137a4a' : '#b42318', open ? 'OPEN' : 'CLOSED'),
    { yaw: Math.PI });

  // west wall (storage door opening), east + south walls
  const DZ0 = mm.FD0, DZ1 = mm.FD1, DH = mm.FDH;
  wallBox(root, X0, H / 2, (Z0 + DZ0) / 2, 0.18, H, DZ0 - Z0, wallMat2);
  wallBox(root, X0, H / 2, (DZ1 + Z1) / 2, 0.18, H, Z1 - DZ1, wallMat2);
  wallBox(root, X0, (DH + H) / 2, (DZ0 + DZ1) / 2, 0.18, H - DH, DZ1 - DZ0, wallMat2);
  wallBox(root, X0 + 0.10, 0.475, (Z0 + DZ0) / 2, 0.03, 0.95, DZ0 - Z0, wains);
  wallBox(root, X0 + 0.10, 0.475, (DZ1 + Z1) / 2, 0.03, 0.95, Z1 - DZ1, wains);
  wallBox(root, X0 + 0.11, 1.0, (Z0 + DZ0) / 2, 0.03, 0.11, DZ0 - Z0, accent);
  wallBox(root, X0 + 0.11, 1.0, (DZ1 + Z1) / 2, 0.03, 0.11, Z1 - DZ1, accent);
  box(root, X0 + 0.06, 2.72, (DZ0 + DZ1) / 2, 0.07, 0.42, 1.35, mat('#173d35', 0.7));
  plane(root, X0 + 0.11, 2.72, (DZ0 + DZ1) / 2, 1.25, 0.36,
    signMaterial('📦 المخزن', '#173d35'), { yaw: Math.PI / 2 });
  plane(root, X0 + 0.75, 0.016, (DZ0 + DZ1) / 2, 1.5, DZ1 - DZ0, mat('#8e1f18', 0.95), { rx: -Math.PI / 2 });
  wallBox(root, X1, H / 2, cz, 0.18, H, D, wallMat);
  wallBox(root, X1 - 0.10, 0.475, cz, 0.03, 0.95, D, wains);
  wallBox(root, X1 - 0.11, 1.0, cz, 0.03, 0.11, D, accent);
  wallBox(root, X1 - 0.11, 2.66, cz, 0.03, 0.16, D, accent);
  wallBox(root, cx, H / 2, Z1, W, H, 0.18, wallMat2);
  wallBox(root, cx, 0.475, Z1 - 0.10, W, 0.95, 0.03, wains);
  wallBox(root, cx, 1.0, Z1 - 0.11, W, 0.11, 0.03, accent);
  // south shop sign (inside, name + theme)
  box(root, 0, 3.2, Z1 - 0.08, 7.8, 1.08, 0.1, mat(theme.dark, 0.65));
  plane(root, 0, 3.2, Z1 - 0.14, 7.5, 0.92, signMaterial(snap.shopName, theme.accent), { yaw: Math.PI });
  // south facade glass (outside)
  plane(root, cx, 1.45, Z1 + 0.16, W - 0.3, 2.1, glass);
  for (let x = X0 + 0.2; x < X1; x += 1.32)
    box(root, x, 1.45, Z1 + 0.16, 0.07, 2.3, 0.1, MAT.plasticWhite());
  box(root, cx, H - 0.15, Z1 + 0.16, W + 0.1, 0.3, 0.12, accent);
  plane(root, 1.0, 3.2, Z1 + 0.24, 5.6, 0.7, signMaterial(snap.shopName, '#f6f4ee', theme.accent));

  // category bands on north wall + price board on west wall
  const cats = [['#d64541', 'بقالة جافة'], ['#3f86b8', 'مشروبات وألبان'], ['#a8423c', 'لحوم وجبن']];
  cats.forEach(([col, txt], i) => {
    const bw = (W - 1.94) / 3, bx = X0 + 0.75 + bw / 2 + i * (bw + 0.22);
    plane(root, bx, 4.32, Z0 + 0.12, bw, 0.73, signMaterial(txt, col));
  });
  {
    const board = box(root, X0 + 0.06, 1.8, -3.3, 0.06, 1.5, 2.5, mat('#22302c', 0.85));
    board.castShadow = false;
    const lines = [];
    const seen = new Set();
    for (const b of snap.bays) for (const s of b.sections)
      if (s.stocked && !seen.has(s.itemId)) { seen.add(s.itemId); lines.push(s); }
    const txt = lines.slice(0, 6).map((s) => {
      const it = mm.ITEMS[mm.IDX[s.itemId]];
      return it.name + ' ' + s.price + 'ج';
    }).join(' · ');
    plane(root, X0 + 0.10, 1.8, -3.3, 2.35, 1.35,
      signMaterial('أسعار النهارده', '#22302c', '#f7e9a8', txt || 'أهلًا بيك'), { yaw: Math.PI / 2 });
  }

  // ---- ceiling + lights ----
  const ceil = plane(root, cx, H, cz, W, D, mat('#e4e5df', 0.95), { rx: Math.PI / 2 });
  ceil.receiveShadow = false;
  for (let x = Math.ceil(X0); x < X1; x += 2.4)
    box(root, x, H - 0.03, cz, 0.05, 0.05, D, mat('#b9bab2', 0.8), { shadow: false });
  for (let z = Z0 + 1.2; z < Z1; z += 2.2)
    box(root, cx, H - 0.03, z, W, 0.05, 0.05, mat('#b9bab2', 0.8), { shadow: false });
  root.userData.lampPanels = [];
  (mm.LAMPS || []).forEach((lp, li) => {
    const broken = g.maint && g.maint.lamp === li;
    box(root, lp[0], H - 0.10, lp[2], 2.0, 0.07, 0.92, mat('#c9cbc9', 0.5, 0.45), { shadow: false });
    const panel = box(root, lp[0], H - 0.145, lp[2], 1.9, 0.03, 0.84,
      mat(broken ? '#3a3a40' : '#fffdf2', 0.4, 0,
        { emissive: broken ? '#000000' : '#fff6da', emissiveIntensity: broken ? 0 : 1.6, fresh: true }),
      { shadow: false });
    root.userData.lampPanels.push(panel);
  });
  for (const ax of [-3.4, 1.8, 6.4, 11.6]) // AC units
    box(root, ax, H - 0.16, 2.5, 1.0, 0.22, 0.8, mat('#c9cbc9', 0.6, 0.3), { shadow: false });

  // ---- expansion partitions ----
  if (R.x1 < X1 - 0.001) {
    wallBox(root, R.x1, H / 2, (Z0 + R.z1) / 2, 0.18, H, R.z1 - Z0, wallMat2);
    wallBox(root, R.x1 - 0.10, 0.475, (Z0 + R.z1) / 2, 0.03, 0.95, R.z1 - Z0, wains);
  }
  if (R.z1 < Z1 - 0.001) {
    wallBox(root, (X0 + R.x1) / 2, H / 2, R.z1, R.x1 - X0, H, 0.18, wallMat2);
    wallBox(root, (X0 + R.x1) / 2, 0.475, R.z1 - 0.10, R.x1 - X0, 0.95, 0.03, wains);
  }

  // ---- storage annex ----
  const RH = mm.ROOM_H || 3.2;
  wallBox(root, SR.x0, RH / 2, (SR.z0 + SR.z1) / 2, 0.18, RH, SR.z1 - SR.z0, wallMat2);
  wallBox(root, (SR.x0 + X0) / 2, RH / 2, SR.z0, X0 - SR.x0, RH, 0.18, wallMat2);
  wallBox(root, (SR.x0 + X0) / 2, RH / 2, SR.z1, X0 - SR.x0, RH, 0.18, wallMat2);
  plane(root, (SR.x0 + X0) / 2, RH, (SR.z0 + SR.z1) / 2, X0 - SR.x0, SR.z1 - SR.z0,
    mat('#e8e6de', 0.95), { rx: Math.PI / 2 });
  for (const lz of [SR.z0 + 1.8, (SR.z0 + SR.z1) / 2, SR.z1 - 1.8])
    box(root, (SR.x0 + X0) / 2, RH - 0.08, lz, X0 - SR.x0 - 1.2, 0.05, 0.7,
      mat('#fffdf2', 0.4, 0, { emissive: '#fff6da', emissiveIntensity: 1.2 }), { shadow: false });
  plane(root, (SR.x0 + X0) / 2, 2.82, SR.z0 + 0.12, 1.5, 0.38, signMaterial('المخزن', '#173d35'));

  // ---- receiving yard ----
  if (mm.RECV) {
    const RV = mm.RECV;
    plane(root, RV.x, 0.02, RV.z, RV.hw * 2, RV.hd * 2, mat('#b9b3a4', 0.95), { rx: -Math.PI / 2 });
    const yel = mat('#f4c430', 0.8);
    plane(root, RV.x, 0.03, RV.z - RV.hd + 0.06, RV.hw * 2, 0.12, yel, { rx: -Math.PI / 2 });
    plane(root, RV.x, 0.03, RV.z + RV.hd - 0.06, RV.hw * 2, 0.12, yel, { rx: -Math.PI / 2 });
    plane(root, RV.x - RV.hw + 0.06, 0.03, RV.z, 0.12, RV.hd * 2, yel, { rx: -Math.PI / 2 });
    plane(root, RV.x + RV.hw - 0.06, 0.03, RV.z, 0.12, RV.hd * 2, yel, { rx: -Math.PI / 2 });
    for (let r = 0; r < 3; r++)
      box(root, -5.92, 0.055, -15.8 - r * 0.6, 4.5, 0.05, 0.4, mat('#a97c50', 0.9));
    for (const [px, pz] of [[RV.x - RV.hw + 0.25, RV.z - RV.hd + 0.25], [RV.x + RV.hw - 0.25, RV.z - RV.hd + 0.25],
                            [RV.x - RV.hw + 0.25, RV.z + RV.hd - 0.25], [RV.x + RV.hw - 0.25, RV.z + RV.hd - 0.25]]) {
      cyl(root, px, 0.17, pz, 0.03, 0.14, 0.34, mat('#e86a17', 0.7));
      cyl(root, px, 0.20, pz, 0.085, 0.105, 0.08, mat('#ffffff', 0.7));
    }
    box(root, RV.x, 2.86, Z0 - 0.16, 4.6, 0.62, 0.1, mat('#173d35', 0.7));
    plane(root, RV.x, 2.86, Z0 - 0.22, 4.4, 0.52, signMaterial('🚚 منطقة الاستلام', '#173d35'), { yaw: Math.PI });
  }

  // ---- street buildings / trees / lamps ----
  const cols = ['#d9b48f', '#b8c7d4', '#e2c9a8', '#c7a6a0', '#aebfa9', '#d6c2dc'];
  for (let i = 0; i < 7; i++) {
    const x = -18 + i * 6.2, h = 5.2 + (i % 3) * 1.3;
    box(root, x, h / 2, Z0 - 12.2, 5.5, h, 2.4, mat(cols[i % cols.length], 0.95));
    box(root, x, 1.05, Z0 - 10.95, 4.4, 2.1, 0.08, mat(i % 2 ? '#31556e' : '#6e3d31', 0.8));
    for (let yy = 2.8; yy < h - 0.5; yy += 1.25) for (let xx = -1.7; xx <= 1.7; xx += 1.7)
      plane(root, x + xx, yy, Z0 - 10.98, 0.82, 0.82,
        mat('#bfe0ea', 0.25, 0.1, { emissive: '#8fb8c8', emissiveIntensity: 0.25 }));
  }
  for (const x of [-14.8, 8, 14]) {
    cyl(root, x, 0.75, Z0 - 2.25, 0.09, 0.12, 1.5, mat('#6b4a2a', 0.95));
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 10), mat('#2f7d4f', 0.95));
    crown.position.set(x, 2.0, Z0 - 2.25); crown.scale.y = 1.1; crown.castShadow = true; root.add(crown);
    const crown2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 9), mat('#3a9159', 0.95));
    crown2.position.set(x + 0.45, 1.7, Z0 - 2.1); crown2.castShadow = true; root.add(crown2);
  }
  for (const x of [-2.8, 10.6, 16.6]) {
    cyl(root, x, 1.65, Z0 - 2.45, 0.04, 0.05, 3.3, MAT.steelDark());
    box(root, x, 3.38, Z0 - 2.75, 0.12, 0.1, 0.72, MAT.steelDark());
    box(root, x, 3.30, Z0 - 3.05, 0.3, 0.1, 0.45,
      mat('#fff3c4', 0.4, 0, { emissive: '#ffe9a8', emissiveIntensity: 1.4 }), { shadow: false });
  }

  // ---- decor customization ----
  const decor = mm.ensureV2 ? mm.ensureV2(g).custom.decor : 'none';
  if (decor === 'plants' || decor === 'premium') {
    for (const px of [-3.1, 3.1]) {
      cyl(root, px, 0.3, Z0 - 0.75, 0.34, 0.27, 0.6, mat('#a85b32', 0.9));
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 9), mat('#2f7d4f', 0.95));
      bush.position.set(px, 0.85, Z0 - 0.75); bush.castShadow = true; root.add(bush);
    }
  }
  if (decor === 'lights' || decor === 'premium') {
    const bulbCols = ['#ffd166', '#ff8fab', '#7ee0c0', '#8ecae6'];
    for (let i = 0; i < 18; i++) {
      const x = -4.5 + i * 0.53, y = 3.05 - Math.sin(i / 17 * Math.PI) * 0.22;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6),
        mat(bulbCols[i % 4], 0.4, 0, { emissive: bulbCols[i % 4], emissiveIntensity: 1.6 }));
      b.position.set(x, y, Z0 - 0.5); root.add(b);
    }
  }
  if (decor === 'premium')
    box(root, 0, 4.28, Z0 - 0.2, 6.2, 0.14, 0.14, mat('#c9a227', 0.3, 0.9));

  // ---- island / fridge decor / carts row / broom ----
  if (mm.lvl && mm.lvl(g, 'island')) {
    const ix = mm.ISLAND.x, iz = mm.ISLAND.z;
    box(root, ix, 0.45, iz, mm.ISLAND.hw * 2, 0.9, mm.ISLAND.hd * 2 - 0.04, mat('#8a5a2b', 0.85));
    box(root, ix, 0.93, iz, mm.ISLAND.hw * 2 + 0.1, 0.07, mm.ISLAND.hd * 2 + 0.08, mat('#d0a06a', 0.8));
    box(root, ix - 0.95, 1.5, iz, 0.05, 1.0, 0.05, MAT.steelDark());
    box(root, ix + 0.95, 1.5, iz, 0.05, 1.0, 0.05, MAT.steelDark());
    box(root, ix, 1.92, iz, 1.9, 0.34, 0.06, mat('#c0392b', 0.6));
    plane(root, ix, 1.92, iz + 0.04, 1.8, 0.3, signMaterial('عروض اليوم', '#c0392b'));
    plane(root, ix, 1.92, iz - 0.04, 1.8, 0.3, signMaterial('عروض اليوم', '#c0392b'), { yaw: Math.PI });
    root.userData.island = [ix, iz];
  }
  if (mm.FRIDGE) {
    const fx = mm.FRIDGE.x, fz = mm.FRIDGE.z;
    box(root, fx, 0.8, fz, 0.5, 1.6, 0.7, mat('#dfe6ea', 0.35, 0.6));
    box(root, fx + 0.26, 1.1, fz - 0.2, 0.03, 0.5, 0.05, MAT.chrome());
    box(root, fx + 0.26, 0.55, fz - 0.2, 0.03, 0.3, 0.05, MAT.chrome());
  }
  if (mm.lvl && mm.lvl(g, 'carts') && mm.CARTS_SPOT) {
    for (let k = 0; k < 4; k++) {
      const cz2 = mm.CARTS_SPOT[1] - 1.05 + k * 0.7;
      box(root, mm.CARTS_SPOT[0], 0.55, cz2, 0.58, 0.5, 0.62, mat('#aebac4', 0.35, 0.8, { opacity: 0.92 }));
      box(root, mm.CARTS_SPOT[0], 0.92, cz2 + 0.36, 0.58, 0.05, 0.05, mat('#c0392b', 0.5, 0.2));
      for (const dx of [-0.24, 0.24]) for (const dz of [-0.24, 0.24])
        cyl(root, mm.CARTS_SPOT[0] + dx, 0.09, cz2 + dz, 0.09, 0.09, 0.05, mat('#22262c', 0.7), { rz: Math.PI / 2 });
    }
  }
  if (!g.broomHeld && mm.BROOM_SPOT) {
    const broom = new THREE.Group();
    cyl(broom, 0, 0.75, 0, 0.023, 0.023, 1.5, mat('#9a6a35', 0.85));
    box(broom, 0, 0.10, 0, 0.34, 0.20, 0.10, mat('#c9a13c', 0.95));
    broom.position.set(mm.BROOM_SPOT[0], 0, mm.BROOM_SPOT[1]);
    broom.rotation.z = 0.1;
    root.add(broom);
  }
  // hanging aisle signs (only where stage is open)
  const hang = (x, z, txt, col) => {
    if (x > R.x1 - 0.5 || z > R.z1 - 0.5) return;
    box(root, x - 0.62, 4.06, z, 0.045, 1.46, 0.045, MAT.steelDark(), { shadow: false });
    box(root, x + 0.62, 4.06, z, 0.045, 1.46, 0.045, MAT.steelDark(), { shadow: false });
    box(root, x, 3.02, z, 1.75, 0.62, 0.07, mat(col, 0.6));
    plane(root, x, 3.02, z + 0.045, 1.65, 0.54, signMaterial(txt, col));
    plane(root, x, 3.02, z - 0.045, 1.65, 0.54, signMaterial(txt, col), { yaw: Math.PI });
  };
  hang(-4, 6, 'بقالة جافة', '#d64541');
  hang(6.5, 6, 'مشروبات وألبان', '#3f86b8');
  hang(-12.5, 12, 'لحوم وجبن', '#a8423c');
  return root;
}

// Animated doors: gate leaves follow DS.gate.o, storage leaf DS.shop.o.
export function buildDoors(mm) {
  const root = new THREE.Group();
  const glass = MAT.glass();
  const leaves = [];
  const mkLeaf = (w) => {
    const leaf = new THREE.Group();
    plane(leaf, 0, mm.GATE.h / 2, 0, w, mm.GATE.h - 0.16, glass);
    box(leaf, -w / 2 + 0.035, mm.GATE.h / 2, 0, 0.07, mm.GATE.h - 0.08, 0.09, MAT.chrome());
    box(leaf, w / 2 - 0.035, mm.GATE.h / 2, 0, 0.07, mm.GATE.h - 0.08, 0.09, MAT.chrome());
    box(leaf, 0, 0.10, 0, w, 0.10, 0.09, MAT.chrome());
    box(leaf, 0, mm.GATE.h - 0.10, 0, w, 0.10, 0.09, MAT.chrome());
    box(leaf, 0, 1.08, 0, w - 0.12, 0.055, 0.07, MAT.chrome());
    root.add(leaf);
    return leaf;
  };
  const fixedL = mkLeaf(1.18); fixedL.position.set(-1.79, 0, mm.Z0 - 0.02);
  const fixedR = mkLeaf(1.18); fixedR.position.set(1.79, 0, mm.Z0 - 0.02);
  const slideL = mkLeaf(1.18); slideL.position.set(-0.59, 0, mm.Z0 + 0.05);
  const slideR = mkLeaf(1.18); slideR.position.set(0.59, 0, mm.Z0 + 0.05);
  leaves.push(slideL, slideR);
  // storage wooden door, hinged at FD0
  const hinge = new THREE.Group();
  hinge.position.set(mm.X0, 0, mm.FD0 + 0.06);
  const w = mm.FD1 - mm.FD0 - 0.12;
  for (let k = 0; k < 6; k++)
    box(hinge, 0, mm.FDH / 2, (k + 0.5) * w / 6, 0.07, mm.FDH - 0.06, w / 6 - 0.016,
      mat(k % 2 ? '#96622f' : '#835322', 0.85));
  box(hinge, 0.05, 1.02, w - 0.16, 0.05, 0.2, 0.14, mat('#d9b36c', 0.35, 0.8));
  root.add(hinge);
  root.userData.update = () => {
    const go = (mm.DS && mm.DS.gate.o) || 0, sh = go * 1.18;
    slideL.position.x = -0.59 - sh;
    slideR.position.x = 0.59 + sh;
    const so = (mm.DS && mm.DS.shop.o) || 0;
    hinge.rotation.y = so * 1.85;
  };
  return root;
}

export function buildDirt(mm) {
  const root = new THREE.Group();
  const v = mm.ensureV2 ? mm.ensureV2(mm.g) : { dirt: [] };
  for (const d of v.dirt || []) {
    if (d.kind === 'spill') {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.34, 18),
        mat('#5a4632', 0.25, 0, { opacity: 0.75 }));
      m.rotation.x = -Math.PI / 2; m.position.set(d.x, 0.012, d.z);
      m.scale.set(1.25, 0.8, 1); root.add(m);
      const m2 = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14),
        mat('#7a5c3e', 0.2, 0, { opacity: 0.7 }));
      m2.rotation.x = -Math.PI / 2; m2.position.set(d.x + 0.3, 0.013, d.z + 0.18); root.add(m2);
    } else {
      box(root, d.x, 0.05, d.z, 0.26, 0.1, 0.2, mat('#cbb99a', 0.95), { yaw: d.id * 1.3 });
      const ballM = new THREE.Mesh(new THREE.SphereGeometry(0.07, 9, 7), mat('#e8e2d2', 0.95));
      ballM.position.set(d.x + 0.22, 0.06, d.z - 0.12); ballM.castShadow = true; root.add(ballM);
      cyl(root, d.x - 0.24, 0.05, d.z + 0.15, 0.035, 0.035, 0.16, mat('#3f86b8', 0.4, 0.5),
        { rz: Math.PI / 2, yaw: d.id });
    }
  }
  return root;
}
