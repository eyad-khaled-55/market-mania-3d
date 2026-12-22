// v2-25 photoreal — 100 product identities as merged geometry + Arabic
// canvas labels. Same shape families/dimensions as js/scene/products.js
// (mm.PRODUCT_FAMILIES), so shelf/belt/basket/carried share one identity.
// Shelf units are InstancedMesh per item: visible count == stock exactly.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { labelMaterial } from './materials.js';

export const DIM = {
  loaf: [0.26, 0.15, 0.18, 0.9, 0], fruit: [0.14, 0.15, 0.14, 0.45, 0],
  carton: [0.10, 0.21, 0.10, 0.55, 0], pet: [0.075, 0.22, 0.075, 0.18, 0],
  glass: [0.07, 0.21, 0.07, 0.08, 0.05], sodacan: [0.066, 0.15, 0.066, 0.3, 0.8],
  can: [0.10, 0.11, 0.10, 0.35, 0.8], jar: [0.085, 0.13, 0.085, 0.12, 0.05],
  box: [0.15, 0.20, 0.055, 0.85, 0], sack: [0.15, 0.20, 0.08, 0.9, 0],
  bag: [0.13, 0.19, 0.06, 0.55, 0], pouch: [0.14, 0.19, 0.05, 0.4, 0.15],
  bar: [0.15, 0.09, 0.03, 0.5, 0.1], tube: [0.06, 0.16, 0.045, 0.45, 0],
  candle: [0.07, 0.16, 0.07, 0.6, 0], roll: [0.16, 0.06, 0.06, 0.3, 0.6],
  tray: [0.18, 0.085, 0.135, 0.35, 0], links: [0.17, 0.07, 0.12, 0.4, 0],
  cheese: [0.16, 0.11, 0.12, 0.5, 0], eggs: [0.19, 0.12, 0.14, 0.9, 0],
  tub: [0.11, 0.10, 0.11, 0.45, 0],
};

const cache = new Map(); // itemId -> {geo, mat, label:{w,h,y,z}, h}

function part(geo, color, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const m = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
    .premultiply(new THREE.Matrix4().makeTranslation(x, y, z));
  const s = new THREE.Matrix4().makeScale(sx, sy, sz);
  g.applyMatrix4(s); g.applyMatrix4(m);
  const n = g.attributes.position.count;
  const col = new THREE.Color(color);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const S = (r) => new THREE.SphereGeometry(r, 14, 10);
const C = (rt, rb, h, seg = 18) => new THREE.CylinderGeometry(rt, rb, h, seg);

export function productAsset(mm, item) {
  if (cache.has(item.id)) return cache.get(item.id);
  const idx = mm.IDX[item.id] || 0;
  const fam = (mm.PRODUCT_FAMILIES && mm.PRODUCT_FAMILIES[item.id]) ||
    (item.cat === 'drink' ? 'pet' : item.cat === 'meat' ? 'tray' : 'box');
  const d0 = DIM[fam] || DIM.box;
  const v = idx % 5, hv = 0.94 + v * 0.03, wv = 1.06 - v * 0.03;
  const W = d0[0] * wv, H = d0[1] * hv, D = d0[2], col = item.color;
  const parts = [];
  let label = { w: W * 0.8, h: H * 0.55, y: H * 0.5, z: D / 2 + 0.003 };
  switch (fam) {
    case 'loaf':
      parts.push(part(S(0.5), col, 0, H * 0.46, 0, W, H * 0.92, D));
      for (const s of [-0.05, 0, 0.05]) parts.push(part(B(0.035, 0.014, D * 0.55), '#a9743d', s, H * 0.94, 0, 1, 1, 1, 0, 0, 0.5));
      label = null; break;
    case 'fruit':
      parts.push(part(S(0.5), col, 0, H * 0.44, 0, W, H * 0.92, D));
      parts.push(part(C(0.007, 0.007, 0.035), '#5b3b1e', 0, H * 0.95, 0));
      parts.push(part(B(0.05, 0.012, 0.03), '#4c8c3f', 0.03, H * 0.99, 0, 1, 1, 1, 0, 0, 0.3));
      label = null; break;
    case 'bag': case 'pouch':
      parts.push(part(B(W, H * 0.84, D), col, 0, H * 0.42, 0));
      parts.push(part(B(W * 0.94, 0.028, D * 0.5), '#ffffff', 0, H * 0.9, 0));
      break;
    case 'carton':
      parts.push(part(B(W, H * 0.8, D), '#f7fafc', 0, H * 0.4, 0));
      parts.push(part(C(0.001, W * 0.68, H * 0.18, 4), col, 0, H * 0.89, 0, 1, 1, D / W, 0, Math.PI / 4, 0));
      parts.push(part(B(W * 0.55, 0.018, D * 0.3), col, 0, H * 0.99, 0));
      break;
    case 'pet': case 'glass': {
      const r = W / 2;
      parts.push(part(C(r, r, H * 0.62), col, 0, H * 0.31, 0));
      parts.push(part(C(r * 0.42, r, H * 0.2), col, 0, H * 0.72, 0));
      parts.push(part(C(r * 0.42, r * 0.42, H * 0.1), col, 0, H * 0.87, 0));
      parts.push(part(C(r * 0.5, r * 0.5, H * 0.08), fam === 'glass' ? '#c8a24a' : '#f2f2f2', 0, H * 0.96, 0));
      label = { w: W * 0.95, h: H * 0.38, y: H * 0.34, z: r + 0.002 };
      break;
    }
    case 'sodacan': case 'can': {
      const r = W / 2;
      parts.push(part(C(r, r, H), col, 0, H / 2, 0));
      parts.push(part(C(r * 0.82, r * 0.82, 0.008), '#cfd5db', 0, H * 0.99, 0));
      label = { w: W * 0.95, h: H * 0.62, y: H * 0.45, z: r + 0.002 };
      break;
    }
    case 'jar': {
      const r = W / 2;
      parts.push(part(C(r * 0.94, r, H * 0.82), col, 0, H * 0.41, 0));
      parts.push(part(C(r * 1.02, r * 1.02, H * 0.18), '#8a6d3b', 0, H * 0.91, 0));
      label = { w: W * 0.8, h: H * 0.44, y: H * 0.42, z: r + 0.002 };
      break;
    }
    case 'box':
      parts.push(part(B(W, H, D), col, 0, H / 2, 0));
      parts.push(part(B(W * 0.96, 0.012, D * 0.9), '#ffffff', 0, H * 0.97, 0));
      break;
    case 'sack':
      parts.push(part(B(W, H * 0.88, D), col, 0, H * 0.44, 0));
      parts.push(part(B(W * 0.8, 0.03, D * 0.6), '#e8dcc0', 0, H * 0.94, 0));
      break;
    case 'bar':
      parts.push(part(B(W, H, D), col, 0, H / 2, 0));
      break;
    case 'tube':
      parts.push(part(C(W * 0.28, W * 0.5, H * 0.84), '#ffffff', 0, H * 0.42, 0, 1, 1, D / W));
      parts.push(part(C(W * 0.3, W * 0.3, H * 0.12), col, 0, H * 0.94, 0));
      break;
    case 'candle':
      parts.push(part(C(W / 2, W / 2, H * 0.88), col, 0, H * 0.44, 0));
      parts.push(part(B(0.008, H * 0.12, 0.008), '#333333', 0, H * 0.94, 0));
      break;
    case 'roll':
      parts.push(part(C(D / 2, D / 2, W), '#c0c8d0', 0, H / 2, 0, 1, 1, 1, 0, 0, Math.PI / 2));
      label = { w: W * 0.55, h: H * 0.8, y: H * 0.5, z: D / 2 + 0.002 };
      break;
    case 'tray': case 'links':
      parts.push(part(B(W, 0.04, D), '#f3f3f3', 0, 0.02, 0));
      if (fam === 'tray') {
        parts.push(part(S(0.5), col, 0, H * 0.62, 0, W * 0.8, H * 0.72, D * 0.8));
        parts.push(part(S(0.5), col, -W * 0.18, H * 0.7, D * 0.1, W * 0.4, H * 0.48, D * 0.44));
      } else {
        for (const s of [-0.32, 0, 0.32])
          parts.push(part(C(H * 0.21, H * 0.21, D * 0.78), col, s * W, H * 0.66, 0, 1, 1, 1, Math.PI / 2, 0, 0));
      }
      label = { w: W * 0.55, h: H * 0.55, y: H * 0.52, z: D / 2 + 0.002 };
      break;
    case 'cheese':
      parts.push(part(B(W, H, D), col, 0, H / 2, 0));
      for (const s of [[-0.3, 0.6], [0.15, 0.35], [0.32, 0.68]])
        parts.push(part(S(0.5), '#e0a800', s[0] * W, H * s[1], D / 2, 0.032, 0.026, 0.012));
      break;
    case 'eggs':
      parts.push(part(B(W, H * 0.72, D), '#e6d7b8', 0, H * 0.36, 0));
      parts.push(part(B(W * 0.94, 0.014, D * 0.92), '#d9c9a8', 0, H * 0.78, 0));
      for (let e = -1; e <= 1; e++)
        parts.push(part(S(0.5), '#fbf6ea', e * W * 0.3, H * 0.88, 0, 0.052, 0.048, 0.052));
      break;
    case 'tub': {
      const r = W / 2;
      parts.push(part(C(r, r * 0.86, H * 0.86), '#ffffff', 0, H * 0.43, 0));
      parts.push(part(C(r * 1.04, r * 1.04, H * 0.14), col, 0, H * 0.93, 0));
      label = { w: W * 0.8, h: H * 0.45, y: H * 0.44, z: r * 0.94 + 0.002 };
      break;
    }
    default:
      parts.push(part(B(W, H, D), col, 0, H / 2, 0));
  }
  const geo = mergeGeometries(parts, false);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: d0[3], metalness: d0[4], envMapIntensity: 0.6,
  });
  const asset = { geo, mat: material, label, h: H, w: W, d: D, fam };
  cache.set(item.id, asset);
  return asset;
}

// Single product group (belt / basket / cart / carried).
export function productMesh(mm, item, k = 1) {
  const a = productAsset(mm, item);
  const grp = new THREE.Group();
  const body = new THREE.Mesh(a.geo, a.mat);
  body.castShadow = true; body.receiveShadow = true;
  grp.add(body);
  if (a.label) {
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(a.label.w, a.label.h), labelMaterial(item));
    lab.position.set(0, a.label.y, a.label.z);
    grp.add(lab);
  }
  grp.scale.setScalar(k);
  grp.userData.productH = a.h * k;
  return grp;
}

// Instanced shelf stock: one body + one label InstancedMesh per item.
export class ProductInstances {
  constructor(parent) {
    this.parent = parent;
    this.pools = new Map(); // itemId -> {body, label, cap}
    this._m = new THREE.Matrix4(); this._m2 = new THREE.Matrix4();
    this._q = new THREE.Quaternion(); this._e = new THREE.Euler();
    this._p = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  _pool(mm, item, need) {
    let pool = this.pools.get(item.id);
    if (pool && pool.cap >= need) return pool;
    if (pool) { this.parent.remove(pool.body); if (pool.label) this.parent.remove(pool.label); }
    const cap = Math.max(16, need * 2);
    const a = productAsset(mm, item);
    const body = new THREE.InstancedMesh(a.geo, a.mat, cap);
    body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false;
    body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    let label = null;
    if (a.label) {
      label = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), labelMaterial(item), cap);
      label.frustumCulled = false;
      label.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    this.parent.add(body); if (label) this.parent.add(label);
    pool = { body, label, cap, asset: a };
    this.pools.set(item.id, pool);
    return pool;
  }
  // list: [{item, x, y, z, yaw, k}] — exactly one entry per visible unit.
  set(mm, list) {
    const byItem = new Map();
    for (const u of list) {
      if (!byItem.has(u.item.id)) byItem.set(u.item.id, { item: u.item, units: [] });
      byItem.get(u.item.id).units.push(u);
    }
    for (const [id, pool] of this.pools) {
      if (!byItem.has(id)) { pool.body.count = 0; if (pool.label) pool.label.count = 0; }
    }
    let total = 0;
    for (const { item, units } of byItem.values()) {
      const pool = this._pool(mm, item, units.length);
      const a = pool.asset;
      units.forEach((u, i) => {
        this._e.set(0, u.yaw || 0, 0); this._q.setFromEuler(this._e);
        this._p.set(u.x, u.y, u.z); this._s.setScalar(u.k || 1);
        this._m.compose(this._p, this._q, this._s);
        pool.body.setMatrixAt(i, this._m);
        if (pool.label) {
          this._m2.makeTranslation(0, a.label.y, a.label.z)
            .premultiply(new THREE.Matrix4().makeScale(a.label.w, a.label.h, 1));
          // label local: scale plane then offset, then unit transform
          const local = new THREE.Matrix4().makeTranslation(0, a.label.y, a.label.z)
            .multiply(new THREE.Matrix4().makeScale(a.label.w, a.label.h, 1));
          pool.label.setMatrixAt(i, this._m2.copy(this._m).multiply(local));
        }
      });
      pool.body.count = units.length;
      pool.body.instanceMatrix.needsUpdate = true;
      if (pool.label) { pool.label.count = units.length; pool.label.instanceMatrix.needsUpdate = true; }
      total += units.length;
    }
    this.total = total;
    return total;
  }
}
