// v2-25 photoreal — shelf/fridge bays + storage cartons.
// Frames are merged geometry instanced per bay type; products are
// instanced per item with visible count == section stock exactly;
// price tags/headers are canvas textures from live price/name.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, MAT, box, plane, priceTagMaterial, signMaterial, cartonMaterial } from './materials.js';
import { ProductInstances } from './products3d.js';
import { shelfUnitSlots } from './state-adapter.js';

function part(geo, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.applyMatrix4(new THREE.Matrix4().makeScale(sx, sy, sz));
  g.applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, z));
  const n = g.attributes.position.count, col = new THREE.Color(color);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.65, envMapIntensity: 0.7 });
const frameCache = new Map();

function frameGeometry(type, accent) {
  const key = type + accent;
  if (frameCache.has(key)) return frameCache.get(key);
  const parts = [];
  const fr = type !== 'shelf';
  const fcol = type === 'juice' ? '#3f86b8' : '#a8423c';
  if (!fr) {
    // metal gondola: uprights, perforated back, 3 boards, base, top
    for (const ex of [-0.62, 0.62]) {
      parts.push(part(B(0.07, 2.08, 0.07), '#7d838a', ex, 1.04, 0.37));
      parts.push(part(B(0.07, 2.08, 0.07), '#7d838a', ex, 1.04, -0.37));
      parts.push(part(B(0.10, 0.12, 0.86), '#5d6166', ex, 0.06, 0));
      parts.push(part(B(0.05, 1.95, 0.72), '#c9b18c', ex * 1.03, 1.04, 0));
    }
    parts.push(part(B(1.24, 2.04, 0.05), '#e3ded2', 0, 1.02, -0.39));
    for (let k = 0; k < 9; k++)
      parts.push(part(B(0.018, 1.9, 0.012), '#b7ad9c', -0.52 + k * 0.13, 1.02, -0.36));
    for (const by of [0.42, 0.95, 1.48]) {
      parts.push(part(B(1.2, 0.045, 0.78), '#d8d3c6', 0, by, 0.02));
      parts.push(part(B(1.24, 0.055, 0.03), '#e8e4d8', 0, by + 0.01, 0.40));
      parts.push(part(B(1.24, 0.018, 0.032), accent, 0, by + 0.045, 0.405));
    }
    parts.push(part(B(1.28, 0.20, 0.82), '#6e6257', 0, 0.10, 0));
    parts.push(part(B(1.34, 0.07, 0.88), '#8a5a2b', 0, 2.14, 0));
  } else {
    // stainless fridge: body, interior, wire shelves, glass door frame
    parts.push(part(B(1.24, 2.08, 0.09), '#d7e2e8', 0, 1.04, -0.38));
    for (const ex of [-0.62, 0.62]) {
      parts.push(part(B(0.09, 2.12, 0.82), '#9fb0bc', ex, 1.04, 0));
      parts.push(part(B(0.03, 1.95, 0.76), fcol, ex * 1.08, 1.04, 0));
    }
    parts.push(part(B(1.34, 0.12, 0.86), '#7f929f', 0, 2.12, 0));
    parts.push(part(B(1.30, 0.20, 0.84), '#5d6d78', 0, 0.10, 0));
    for (const by of [0.42, 0.95, 1.48]) {
      for (let k = 0; k < 9; k++)
        parts.push(part(B(0.018, 0.025, 0.68), '#c7d3db', -0.52 + k * 0.13, by, 0));
      parts.push(part(B(1.18, 0.07, 0.035), fcol, 0, by - 0.005, 0.36));
      parts.push(part(B(1.08, 0.025, 0.025), '#eaf7ff', 0, by + 0.07, -0.25));
    }
    parts.push(part(B(0.045, 1.86, 0.035), '#718593', 0, 1.04, 0.44));
    parts.push(part(B(0.035, 0.78, 0.045), '#e2ebf0', -0.10, 1.05, 0.47));
    parts.push(part(B(0.035, 0.78, 0.045), '#e2ebf0', 0.10, 1.05, 0.47));
    parts.push(part(B(1.24, 0.18, 0.05), '#46525c', 0, 0.09, 0.42));
    for (let k = 0; k < 6; k++)
      parts.push(part(B(0.11, 0.025, 0.02), '#26313a', -0.42 + k * 0.17, 0.10, 0.45));
    parts.push(part(B(0.34, 0.16, 0.025), '#101820', 0.42, 2.12, 0.42));
  }
  const geo = mergeGeometries(parts, false);
  frameCache.set(key, geo);
  return geo;
}

export class BaysView {
  constructor(parent) {
    this.parent = parent;
    this.group = new THREE.Group(); parent.add(this.group);
    this.products = new ProductInstances(parent);
    this.sig = null;
  }
  rebuild(mm, snap) {
    this.group.clear();
    const accent = snap.theme.accent;
    const byType = new Map();
    const units = [];
    const tiersShelf = [0.47, 1.0, 1.53], tiersFridge = [0.47, 1.0, 1.53];
    for (const bay of snap.bays) {
      if (bay.held) { // floor marker where it was; ghost follows hold pose in view
        plane(this.group, bay.x, 0.015, bay.z, 1.3, 0.9, mat('#d8d8d2', 0.9),
          { rx: -Math.PI / 2, yaw: 0 }).rotation.z = -bay.a;
        continue;
      }
      if (!byType.has(bay.type)) byType.set(bay.type, []);
      byType.get(bay.type).push(bay);
      const cos = Math.cos(bay.a), sin = Math.sin(bay.a);
      const toWorld = (dx, dz) => [bay.x + dx * cos + dz * sin, bay.z - dx * sin + dz * cos];
      // glass door for fridges
      if (bay.type !== 'shelf') {
        const [gx, gz] = toWorld(0, 0.43);
        const glass = plane(this.group, gx, 1.04, gz, 1.16, 1.82, MAT.glass(), { yaw: bay.a });
        glass.castShadow = false;
        const [tx, tz] = toWorld(0.42, 0.445);
        const broken = snap.g.maint && snap.g.maint.fridge;
        plane(this.group, tx, 2.12, tz, 0.32, 0.14,
          signMaterial(broken ? '9°C !' : '3°C', '#101820', broken ? '#ff9a86' : '#7ee0ff'), { yaw: bay.a });
        const [lx, lz] = toWorld(-0.28, 0.44);
        plane(this.group, lx, 2.12, lz, 0.72, 0.16,
          signMaterial(bay.type === 'juice' ? '❄ عصاير' : '❄ لحوم وجبن',
            bay.type === 'juice' ? '#3f86b8' : '#a8423c'), { yaw: bay.a });
      }
      for (const sec of bay.sections) {
        const hx = sec.side ? 0.3 : -0.3;
        const item = sec.itemId ? mm.ITEMS[mm.IDX[sec.itemId]] : null;
        // header sign with item identity
        const [hxw, hzw] = toWorld(hx, -0.05);
        if (item && sec.stocked) {
          box(this.group, hxw, 2.32, hzw, 0.56, 0.4, 0.08, mat(item.color, 0.6), { yaw: bay.a });
          const [fx, fz] = toWorld(hx, 0.0);
          plane(this.group, fx, 2.32, fz, 0.52, 0.36,
            signMaterial(item.emoji + ' ' + item.name, item.color), { yaw: bay.a });
          // price tag
          const [px, pz] = toWorld(hx, 0.46);
          plane(this.group, px, 1.82, pz, 0.56, 0.30,
            priceTagMaterial(item, sec.price, sec.stock === 0), { yaw: bay.a });
          // products: exactly stock units in fixed slots
          const tiers = bay.type === 'shelf' ? tiersShelf : tiersFridge;
          for (const slot of shelfUnitSlots(mm, sec.stock)) {
            const [ux, uz] = toWorld(hx + slot.dx, slot.dz - 0.03);
            units.push({ item, x: ux, y: tiers[slot.tier], z: uz, yaw: bay.a, k: slot.k });
          }
        } else {
          const [px, pz] = toWorld(hx, 0.46);
          plane(this.group, px, 1.0, pz, 0.42, 0.2,
            signMaterial('فاضي', '#e7e0cf', '#6b5a45'), { yaw: bay.a });
        }
      }
    }
    // instanced frames per type
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(),
      e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    for (const [type, list] of byType) {
      const inst = new THREE.InstancedMesh(frameGeometry(type, accent), frameMat, list.length);
      inst.castShadow = true; inst.receiveShadow = true; inst.frustumCulled = false;
      list.forEach((bay, i) => {
        e.set(0, bay.a, 0); q.setFromEuler(e); p.set(bay.x, 0, bay.z);
        m4.compose(p, q, s); inst.setMatrixAt(i, m4);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.group.add(inst);
    }
    this.productCount = this.products.set(mm, units);
    return this.productCount;
  }
}

// Storage rack cartons + receiving-yard cartons (counts from g.store/door).
export function buildCartons(mm, snap) {
  const root = new THREE.Group();
  const g = snap.g;
  const cartonSize = (mm.E && mm.E.cartonSize) || 6;
  for (const it of mm.pileItems ? mm.pileItems(g) : []) {
    const pp = mm.pileP(g, it.id), px = pp[0], pz = pp[1], Y = pp[2];
    const n = Math.ceil((g.store[it.id] || 0) / cartonSize);
    // rack uprights + board
    box(root, px, Y - 0.30, pz, 0.46, 0.04, 0.62, mat('#a9b4bf', 0.45, 0.55));
    box(root, px, Y - 0.335, pz + 0.30, 0.48, 0.07, 0.045, mat('#d96c1e', 0.5, 0.35));
    box(root, px, Y - 0.335, pz - 0.30, 0.48, 0.07, 0.045, mat('#d96c1e', 0.5, 0.35));
    for (const dx of [-0.21, 0.21]) for (const dz of [-0.28, 0.28])
      box(root, px + dx, Y, pz + dz, 0.045, 0.92, 0.045, mat('#3f6d8e', 0.45, 0.5));
    if (n > 0) {
      const cm = cartonMaterial(it, n);
      const c1 = box(root, px, Y - 0.05, pz, 0.36, 0.40, 0.50, MAT.cardboard());
      plane(root, px, Y - 0.05, pz + 0.256, 0.34, 0.38, cm);
      plane(root, px, Y - 0.05, pz - 0.256, 0.34, 0.38, cm, { yaw: Math.PI });
      if (n >= 2) box(root, px, Y + 0.28, pz, 0.32, 0.22, 0.44, mat('#d6a56a', 0.95));
    }
    for (const sd of [1, -1]) {
      box(root, px, Y + 0.42, pz + sd * 0.30, 0.42, 0.34, 0.03, mat('#26313a', 0.7));
      plane(root, px, Y + 0.42, pz + sd * 0.32, 0.4, 0.32,
        signMaterial(it.emoji + ' ' + it.name, '#26313a', '#ffffff', n > 0 ? '×' + n : 'فاضي'),
        { yaw: sd > 0 ? 0 : Math.PI });
    }
  }
  for (const it of mm.ITEMS) {
    if (!(g.door[it.id] > 0) || !mm.doorP) continue;
    const dp = mm.doorP(g, it.id), cn = Math.ceil((g.door[it.id] || 0) / cartonSize);
    box(root, dp[0], dp[2], dp[1], 0.40, 0.38, 0.42, MAT.cardboard());
    plane(root, dp[0], dp[2], dp[1] - 0.216, 0.36, 0.34, cartonMaterial(it, cn), { yaw: Math.PI });
    plane(root, dp[0], dp[2], dp[1] + 0.216, 0.36, 0.34, cartonMaterial(it, cn));
  }
  return root;
}
