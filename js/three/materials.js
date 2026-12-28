// v2-25 photoreal — materials & generated canvas textures.
// Product labels/signs/price tags are generated locally (Arabic text +
// item colour + emoji); floor/wall use Poly Haven CC0 PBR sets copied
// from the PoC (assets/textures). No external requests.
import * as THREE from 'three';

const texRegistry = new Set();
const matCache = new Map();
const labelCache = new Map();
const signCache = new Map();

export function trackTex(t) { texRegistry.add(t); return t; }
export function setTextureQuality(aniso) {
  for (const t of texRegistry) { t.anisotropy = aniso; t.needsUpdate = true; }
}

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return trackTex(t);
}

export function mat(color, rough = 0.8, metal = 0, opts = {}) {
  const key = [color, rough, metal, opts.emissive || '', opts.opacity ?? 1].join('|');
  if (!opts.fresh && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: metal,
    emissive: opts.emissive || 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1,
    side: opts.double ? THREE.DoubleSide : THREE.FrontSide,
    // v2-28 PBR: metals pick up the room environment, dielectrics stay soft
    envMapIntensity: opts.envMapIntensity ?? (metal > 0.5 ? 1.15 : metal > 0.1 ? 0.8 : 0.55),
  });
  if (!opts.fresh) matCache.set(key, m);
  return m;
}

export const MAT = {
  steel: () => mat('#9fb0bc', 0.35, 0.85),
  steelDark: () => mat('#59626c', 0.4, 0.8),
  chrome: () => mat('#d8dde2', 0.18, 0.9),
  plasticDark: () => mat('#252b32', 0.55, 0.05),
  plasticWhite: () => mat('#f4f1e6', 0.6, 0),
  counter: () => mat('#eef0ea', 0.45, 0.1),
  belt: () => mat('#20242a', 0.85, 0),
  wood: () => mat('#a9713d', 0.8, 0),
  woodDark: () => mat('#7a4d20', 0.85, 0),
  cardboard: () => mat('#c8955a', 0.95, 0),
  glass: () => new THREE.MeshPhysicalMaterial({
    color: '#cfe8f2', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.18,
    // v2-28 PBR glass: real transmission/thickness/ior (SSS-adjacent approx)
    transmission: 0.65, thickness: 0.04, ior: 1.5,
    attenuationColor: new THREE.Color('#bfe3ee'), attenuationDistance: 2.5,
    envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false }),
};

// ---- PBR floor / wall (Poly Haven CC0) ----
const pbrMats = [];
function loadTex(url, srgb, rx, ry) {
  const t = new THREE.TextureLoader().load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return trackTex(t);
}
export function pbrMaterial(kind, tint, rx, ry, roughMul = 1) {
  const base = kind === 'floor' ? 'floor_tiles_06' : 'plastered_wall_02';
  const dir = 'assets/textures/';
  const map = loadTex(dir + base + '_diff_1k.jpg', true, rx, ry);
  const nor = loadTex(dir + base + '_nor_gl_1k.jpg', false, rx, ry);
  const arm = loadTex(dir + base + '_arm_1k.jpg', false, rx, ry);
  const m = new THREE.MeshStandardMaterial({
    color: tint, map, normalMap: nor, roughnessMap: arm, metalnessMap: arm,
    aoMap: arm, roughness: roughMul, metalness: 0.0, envMapIntensity: 0.55,
    // v2-28: normal detail strength + real displacement on segmented floor
    normalScale: new THREE.Vector2(0.8, 0.8),
    displacementMap: kind === 'floor' ? arm : null,
    displacementScale: kind === 'floor' ? 0.014 : 0,
    displacementBias: kind === 'floor' ? -0.007 : 0,
  });
  m.userData.pbr = { map, nor, arm };
  pbrMats.push(m);
  return m;
}
// Low quality: drop PBR maps entirely (flat colour), restore above Low.
export function setPbrEnabled(on) {
  for (const m of pbrMats) {
    const p = m.userData.pbr; if (!p) continue;
    m.map = on ? p.map : null;
    m.normalMap = on ? p.nor : null;
    m.roughnessMap = on ? p.arm : null;
    m.metalnessMap = on ? p.arm : null;
    m.aoMap = on ? p.arm : null;
    if (m.displacementScale) m.displacementMap = on ? p.arm : null;
    m.needsUpdate = true;
  }
}

// ---- generated labels ----
function shade(hex, f) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f),
    b = Math.min(255, (n & 255) * f);
  return `rgb(${r|0},${g|0},${b|0})`;
}
export function labelTexture(item) {
  if (labelCache.has(item.id)) return labelCache.get(item.id);
  const t = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#f8f5ec'; c.fillRect(0, 0, w, h);
    c.fillStyle = item.color; c.fillRect(0, 0, w, 58); c.fillRect(0, h - 40, w, 40);
    c.fillStyle = shade(item.color, 0.72); c.fillRect(0, 58, w, 8);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
    c.font = '64px system-ui, "Segoe UI Emoji", sans-serif';
    c.fillText(item.emoji || '🛒', w / 2, 104);
    c.fillStyle = '#2b2118'; c.font = '900 40px system-ui, Tahoma, sans-serif';
    c.fillText(item.name, w / 2, 160, w - 24);
    c.fillStyle = 'rgba(43,33,24,.55)'; c.font = '700 19px system-ui, Tahoma, sans-serif';
    c.fillText('ماركت مانيا · جودة مضمونة', w / 2, 192, w - 24);
    // barcode
    c.fillStyle = '#222'; let x = 78;
    let seed = 7; for (const ch of item.id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
    while (x < 178) { const bw = 2 + (seed % 4); seed = (seed * 17 + 11) % 997; c.fillRect(x, 208, bw, 26); x += bw + 3; }
  });
  labelCache.set(item.id, t);
  return t;
}
export function labelMaterial(item) {
  const key = 'label:' + item.id;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ map: labelTexture(item), roughness: 0.55, metalness: 0 });
  matCache.set(key, m);
  return m;
}

export function signTexture(text, bg, fg = '#ffffff', sub = null) {
  const key = [text, bg, fg, sub].join('|');
  if (signCache.has(key)) return signCache.get(key);
  const t = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
    c.fillStyle = fg; c.font = '900 ' + (sub ? 92 : 112) + 'px system-ui, Tahoma, sans-serif';
    c.fillText(text, w / 2, sub ? h / 2 - 34 : h / 2, w - 90);
    if (sub) { c.font = '800 52px system-ui, Tahoma, sans-serif'; c.globalAlpha = 0.92; c.fillText(sub, w / 2, h / 2 + 62, w - 90); }
  });
  signCache.set(key, t);
  return t;
}
export function signMaterial(text, bg, fg, sub) {
  return new THREE.MeshStandardMaterial({
    map: signTexture(text, bg, fg, sub), roughness: 0.5, metalness: 0.05,
    emissive: 0xffffff, emissiveMap: signTexture(text, bg, fg, sub), emissiveIntensity: 0.18,
  });
}

export function priceTagMaterial(item, price, outOfStock) {
  const key = 'tag:' + item.id + ':' + price + ':' + (outOfStock ? 1 : 0);
  if (matCache.has(key)) return matCache.get(key);
  const t = canvasTex(256, 144, (c, w, h) => {
    c.fillStyle = outOfStock ? '#f6e3e0' : '#f6efdd'; c.fillRect(0, 0, w, h);
    c.fillStyle = outOfStock ? '#b42318' : '#d94a3a'; c.fillRect(0, 0, w, 16);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
    c.fillStyle = '#3a2a1c'; c.font = '900 34px system-ui, Tahoma, sans-serif';
    c.fillText(item.emoji + ' ' + item.name, w / 2, 48, w - 16);
    c.fillStyle = outOfStock ? '#b42318' : '#1f6b3a'; c.font = '900 44px system-ui, Tahoma, sans-serif';
    c.fillText(outOfStock ? 'خلص ✕' : price + ' ج', w / 2, 102, w - 16);
  });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  matCache.set(key, m);
  return m;
}

export function cartonMaterial(item, count) {
  const key = 'carton:' + item.id + ':' + count;
  if (matCache.has(key)) return matCache.get(key);
  const t = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#c8955a'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(120,80,40,.35)';
    for (let i = 0; i < 40; i++) c.fillRect((i * 67) % w, (i * 41) % h, 26, 3);
    c.fillStyle = '#e3d3ae'; c.fillRect(w / 2 - 22, 0, 44, h); // tape
    c.fillStyle = '#f7f1e3'; c.fillRect(28, 58, w - 56, 140);
    c.strokeStyle = '#8f6339'; c.lineWidth = 5; c.strokeRect(28, 58, w - 56, 140);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
    c.font = '58px system-ui, "Segoe UI Emoji", sans-serif'; c.fillText(item.emoji || '📦', w / 2, 104);
    c.fillStyle = '#3a2a1c'; c.font = '900 36px system-ui, Tahoma, sans-serif';
    c.fillText(item.name, w / 2, 152, w - 80);
    if (count != null) { c.font = '900 32px system-ui, Tahoma, sans-serif'; c.fillText('× ' + count + ' كرتونة', w / 2, 188, w - 80); }
    c.fillStyle = item.color; c.fillRect(28, 58, w - 56, 14);
  });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  matCache.set(key, m);
  return m;
}

// ---- geometry helpers ----
const boxGeoCache = new Map();
export function box(parent, x, y, z, sx, sy, sz, material, opts = {}) {
  const key = [sx, sy, sz].map((v) => v.toFixed(3)).join(',');
  let geo = boxGeoCache.get(key);
  if (!geo) { geo = new THREE.BoxGeometry(sx, sy, sz); boxGeoCache.set(key, geo); }
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  if (opts.yaw) m.rotation.y = opts.yaw;
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.shadow !== false;
  m.receiveShadow = true;
  if (opts.name) m.name = opts.name;
  parent.add(m);
  return m;
}
export function cyl(parent, x, y, z, rTop, rBot, h, material, opts = {}) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, opts.seg || 20);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  if (opts.yaw) m.rotation.y = opts.yaw;
  m.castShadow = opts.shadow !== false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function plane(parent, x, y, z, w, h, material, opts = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  if (opts.yaw) m.rotation.y = opts.yaw;
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.rz) m.rotation.z = opts.rz;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function disposeGroup(root) {
  root.traverse((o) => {
    if (o.isMesh && o.geometry && !boxGeoCache.has([...o.geometry.parameters ? [] : []])) {
      // shared cached box geometries/materials are kept; unique geos freed
      if (o.userData.ownGeo) o.geometry.dispose();
    }
  });
  root.clear();
}
