// v2-25 photoreal — characters.
// GLB models from assets/characters/manifest.json (team models first,
// PoC custom-ara-fixed fallback; hijabi entries rejected in the adapter)
// cloned per actor with Idle/Walk/Pick/Talk clips. A procedural articulated
// person (full colour/hair variety, no hijab style exists here) covers
// Low quality, far LOD, pre-load frames and any GLB failure.
// Shoppers never run: flee/leave reuse the calm walk clip.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mat, box, cyl } from './materials.js';
import { validateManifest, pickCharacter, safeHairStyle } from './state-adapter.js';
import { productMesh } from './products3d.js';

const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 4, 10);
function limb(parent, x, y, z, r, len, material) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const geo = capsule(r, len); geo.translate(0, -len / 2 - r * 0.4, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = true; g.add(m);
  return g;
}
function ball(parent, x, y, z, r, material, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true;
  parent.add(m); return m;
}

// ---------- procedural person ----------
export function buildPerson(look = {}) {
  const skin = mat(look.skin || '#dda173', 0.65);
  const shirt = mat(look.shirt || '#457b9d', 0.85);
  const pants = mat(look.pants || '#26324a', 0.9);
  const hairM = mat(look.hair || '#1b1b1b', 0.9);
  const shoeM = mat(look.shoe || '#26262b', 0.7);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const build = look.build || 1;
  // torso
  const torso = new THREE.Mesh(capsule(0.185 * build, 0.34), shirt);
  torso.position.y = 1.16; torso.scale.set(1.18, 1, 0.78); torso.castShadow = true; body.add(torso);
  if (look.style === 'stripe' && look.stripe)
    box(body, 0, 1.22, 0.145 * build, 0.34 * build, 0.09, 0.02, mat(look.stripe, 0.85), { shadow: false });
  if (look.style === 'dress') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * build, 0.30 * build, 0.52, 18, 1, true),
      mat(look.skirt || look.shirt || '#c0563a', 0.9, 0, { double: true }));
    skirt.position.y = 0.78; skirt.castShadow = true; body.add(skirt);
  }
  if (look.apron) {
    box(body, 0, 1.08, 0.16 * build, 0.30 * build, 0.52, 0.018, mat(look.apron, 0.9), { shadow: false });
    box(body, 0, 1.38, 0.155 * build, 0.20 * build, 0.16, 0.018, mat(look.apron, 0.9), { shadow: false });
  }
  if (look.pack) box(body, 0, 1.2, -0.20 * build, 0.30, 0.42, 0.14, mat(look.pack, 0.9));
  // head + hair (no hijab style exists in this builder)
  const head = new THREE.Group(); head.position.y = 1.52; body.add(head);
  ball(head, 0, 0.10, 0, 0.135 * (look.headS || 1), skin, 0.92, 1.08, 0.98);
  ball(head, 0, 0.085, 0.128, 0.028, skin, 0.7, 0.9, 0.7); // nose
  for (const sd of [-1, 1]) ball(head, sd * 0.048, 0.125, 0.118, 0.0135, mat('#241a12', 0.4), 1, 1.25, 0.6);
  const hs = safeHairStyle(look.hairStyle || 'short');
  const capTop = (r, y, z, sy = 0.82) => ball(head, 0, y, z, r, hairM, 0.98, sy, 1.0);
  if (hs === 'long' || hs === 'bob') {
    capTop(0.145, 0.145, -0.018);
    box(head, 0, hs === 'long' ? -0.10 : 0.0, -0.105, 0.24, hs === 'long' ? 0.52 : 0.30, 0.07, hairM);
    for (const sd of [-1, 1]) box(head, sd * 0.125, hs === 'long' ? -0.06 : 0.02, 0.01, 0.045, hs === 'long' ? 0.42 : 0.26, 0.16, hairM);
  } else if (hs === 'bun') {
    capTop(0.142, 0.15, -0.02); ball(head, 0, 0.26, -0.10, 0.062, hairM);
  } else if (hs === 'pony') {
    capTop(0.142, 0.15, -0.02);
    const tail = limb(head, 0, 0.20, -0.12, 0.038, 0.30, hairM); tail.rotation.x = 0.35;
  } else if (hs === 'curly' || hs === 'afro') {
    const r = hs === 'afro' ? 0.175 : 0.152;
    capTop(r, 0.16, -0.02, 0.95);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      ball(head, Math.sin(a) * r * 0.78, 0.16 + Math.cos(a * 2) * 0.03, Math.cos(a) * r * 0.78 - 0.02, 0.045, hairM);
    }
  } else if (hs === 'elder') {
    capTop(0.14, 0.17, -0.045, 0.7);
    for (const sd of [-1, 1]) box(head, sd * 0.12, 0.10, -0.02, 0.04, 0.16, 0.14, hairM);
  } else if (hs === 'buzz') {
    capTop(0.138, 0.135, -0.012, 0.9);
  } else if (hs !== 'bald') { // short / sidepart
    capTop(0.143, 0.15, -0.022);
    if (hs === 'sidepart') box(head, 0.045, 0.225, 0.055, 0.16, 0.035, 0.10, hairM, { rz: -0.12 });
  }
  if (look.beard) ball(head, 0, -0.015, 0.075, 0.095, hairM, 0.95, look.beard === 'full' ? 1.05 : 0.55, 0.8);
  if (look.glasses) {
    for (const sd of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0045, 6, 18), mat('#22262c', 0.4, 0.4));
      ring.position.set(sd * 0.05, 0.125, 0.128); head.add(ring);
    }
    box(head, 0, 0.13, 0.128, 0.035, 0.006, 0.006, mat('#22262c', 0.4, 0.4), { shadow: false });
  }
  if (look.cap) {
    ball(head, 0, 0.175, -0.01, 0.145, mat(look.cap, 0.85), 1, 0.72, 1);
    box(head, 0, 0.155, 0.16, 0.17, 0.018, 0.11, mat(look.cap, 0.85));
  }
  // arms / legs
  const armL = limb(body, -0.245 * build, 1.40, 0, 0.052, 0.24, look.longSleeve ? shirt : skin);
  const armR = limb(body, 0.245 * build, 1.40, 0, 0.052, 0.24, look.longSleeve ? shirt : skin);
  if (!look.longSleeve) for (const arm of [armL, armR])
    ball(arm, 0, -0.06, 0, 0.068, shirt, 1, 1.15, 1); // sleeve cap
  const foreL = limb(armL, 0, -0.30, 0, 0.044, 0.22, skin);
  const foreR = limb(armR, 0, -0.30, 0, 0.044, 0.22, skin);
  ball(foreL, 0, -0.30, 0, 0.05, skin, 0.85, 1.15, 0.9);
  ball(foreR, 0, -0.30, 0, 0.05, skin, 0.85, 1.15, 0.9);
  const legMat = look.style === 'dress' ? skin : pants;
  const legL = limb(body, -0.105 * build, 0.94, 0, 0.068, 0.36, legMat);
  const legR = limb(body, 0.105 * build, 0.94, 0, 0.068, 0.36, legMat);
  const shinL = limb(legL, 0, -0.44, 0, 0.052, 0.34, look.style === 'shorts' ? skin : legMat);
  const shinR = limb(legR, 0, -0.44, 0, 0.052, 0.34, look.style === 'shorts' ? skin : legMat);
  for (const shin of [shinL, shinR]) box(shin, 0, -0.465, 0.045, 0.095, 0.055, 0.24, shoeM);
  if (look.bag) {
    box(body, -0.30 * build, 0.98, 0.02, 0.07, 0.30, 0.24, mat(look.bag, 0.85));
    const strap = box(body, -0.16, 1.30, 0.10, 0.035, 0.42, 0.012, mat(look.bag, 0.85), { shadow: false });
    strap.rotation.z = 0.55;
  }
  if (look.cane) {
    const cane = cyl(root, 0.34, 0.45, 0.10, 0.016, 0.016, 0.9, mat('#6b4a2a', 0.8));
    cane.rotation.z = 0.08;
  }
  return { root, body, head, armL, armR, foreL, foreR, legL, legR, shinL, shinR };
}

function posePerson(p, anim, phase, t, seed = 0) {
  const sw = Math.sin(phase), sw2 = Math.sin(phase + Math.PI);
  const idle = Math.sin(t * 1.7 + seed) * 0.03;
  p.body.position.y = 0; p.body.rotation.x = 0; p.body.rotation.z = 0;
  p.head.rotation.set(0, Math.sin(t * 0.5 + seed) * 0.08, 0);
  const set = (o, x, z = 0) => { o.rotation.x = x; o.rotation.z = z; };
  if (anim === 'walk' || anim === 'carry' || anim === 'pushCart') {
    const amp = anim === 'walk' ? 0.62 : 0.5;
    set(p.legL, sw * amp); set(p.legR, sw2 * amp);
    set(p.shinL, Math.max(0, -sw2) * 0.85); set(p.shinR, Math.max(0, -sw) * 0.85);
    p.body.position.y = Math.abs(Math.cos(phase)) * 0.035;
    p.body.rotation.z = Math.sin(phase) * 0.035;
    if (anim === 'walk') {
      set(p.armL, sw2 * 0.55, 0.10); set(p.armR, sw * 0.55, -0.10);
      set(p.foreL, -0.35 - Math.max(0, sw2) * 0.3); set(p.foreR, -0.35 - Math.max(0, sw) * 0.3);
    } else { // both hands forward on cart / carton
      set(p.armL, -0.92, 0.16); set(p.armR, -0.92, -0.16);
      set(p.foreL, -0.25); set(p.foreR, -0.25);
      p.body.rotation.x = 0.06;
    }
  } else if (anim === 'pick' || anim === 'stock') {
    const reach = 0.5 + 0.5 * Math.sin(t * 2.2 + seed);
    set(p.legL, 0.06); set(p.legR, -0.06); set(p.shinL, 0.05); set(p.shinR, 0.05);
    p.body.rotation.x = anim === 'pick' ? 0.16 * reach : 0.05;
    set(p.armR, -0.7 - reach * 0.75, -0.08); set(p.foreR, -0.25 + reach * 0.2);
    set(p.armL, anim === 'stock' ? -0.9 - reach * 0.5 : -0.25, 0.12);
    set(p.foreL, -0.4);
    p.head.rotation.x = 0.18 * reach;
  } else if (anim === 'scan') {
    const sweep = Math.sin(t * 3.4 + seed);
    set(p.legL, 0.04); set(p.legR, -0.04); set(p.shinL, 0.04); set(p.shinR, 0.04);
    set(p.armR, -0.95, -0.15 + sweep * 0.38); set(p.foreR, -0.35);
    set(p.armL, -0.55, 0.18); set(p.foreL, -0.7);
    p.head.rotation.y = sweep * 0.22; p.head.rotation.x = 0.22;
    p.body.rotation.y = sweep * 0.06;
  } else if (anim === 'pay') {
    const offer = 0.5 + 0.5 * Math.sin(t * 2.6 + seed);
    set(p.legL, 0.05); set(p.legR, -0.05); set(p.shinL, 0.04); set(p.shinR, 0.04);
    set(p.armR, -0.65 - offer * 0.35, -0.10); set(p.foreR, -0.3);
    set(p.armL, -0.45, 0.22); set(p.foreL, -0.9);
    p.head.rotation.x = 0.12;
  } else if (anim === 'wait') {
    set(p.legL, 0.05); set(p.legR, -0.05);
    set(p.shinL, 0.04); set(p.shinR, Math.max(0, Math.sin(t * 3.2 + seed)) * 0.28);
    set(p.armL, -0.55, 0.35); set(p.foreL, -1.15);
    set(p.armR, -0.55, -0.35); set(p.foreR, -1.15);
    p.body.rotation.z = Math.sin(t * 0.9 + seed) * 0.025;
  } else if (anim === 'talk') {
    set(p.legL, 0.05); set(p.legR, -0.05); set(p.shinL, 0.04); set(p.shinR, 0.04);
    set(p.armR, -0.5 + Math.sin(t * 3.0 + seed) * 0.28, -0.2);
    set(p.foreR, -0.8 + Math.cos(t * 3.0 + seed) * 0.3);
    set(p.armL, idle, 0.10); set(p.foreL, -0.3);
    p.head.rotation.x = Math.sin(t * 2.2 + seed) * 0.07;
  } else { // idle
    set(p.legL, 0.03); set(p.legR, -0.03); set(p.shinL, 0.03); set(p.shinR, 0.03);
    set(p.armL, idle, 0.09); set(p.armR, -idle, -0.09);
    set(p.foreL, -0.22); set(p.foreR, -0.22);
    p.body.position.y = Math.sin(t * 1.7 + seed) * 0.006;
  }
}

// ---------- props ----------
function basketProp(mm, basket) {
  const g = new THREE.Group();
  const wire = mat('#c0392b', 0.5, 0.2, { opacity: 0.88 });
  box(g, 0, 0.16, 0, 0.42, 0.03, 0.30, wire);
  for (const sd of [-1, 1]) {
    box(g, sd * 0.20, 0.30, 0, 0.025, 0.28, 0.30, wire, { shadow: false });
    box(g, 0, 0.30, sd * 0.14, 0.42, 0.28, 0.025, wire, { shadow: false });
  }
  box(g, 0, 0.45, 0, 0.46, 0.035, 0.34, mat('#922b21', 0.5, 0.2), { shadow: false });
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.014, 8, 20, Math.PI), mat('#922b21', 0.5, 0.3));
  handle.position.y = 0.46; handle.rotation.z = 0; g.add(handle);
  let i = 0;
  for (const b of basket || []) for (let u = 0; u < Math.min(b.qty, 3) && i < 6; u++, i++) {
    const it = mm.ITEMS[mm.IDX[b.id]]; if (!it) continue;
    const pm = productMesh(mm, it, 0.85);
    pm.position.set(-0.11 + (i % 3) * 0.11, 0.18 + Math.floor(i / 3) * 0.10, -0.06 + (i % 2) * 0.12);
    pm.rotation.y = i * 0.7;
    g.add(pm);
  }
  return g;
}
function cartProp(mm, basket) {
  const g = new THREE.Group();
  const wire = mat('#aebac4', 0.35, 0.8, { opacity: 0.92 });
  box(g, 0, 0.52, 0, 0.62, 0.04, 0.92, wire);
  for (const sd of [-1, 1]) {
    box(g, sd * 0.30, 0.78, 0, 0.025, 0.52, 0.92, wire, { shadow: false });
    box(g, 0, 0.78, sd * 0.45, 0.62, 0.52, 0.025, wire, { shadow: false });
    for (let k = 0; k < 5; k++)
      box(g, sd * 0.315, 0.78, -0.36 + k * 0.18, 0.012, 0.5, 0.012, mat('#6b7782', 0.4, 0.7), { shadow: false });
  }
  box(g, 0, 1.02, -0.50, 0.62, 0.05, 0.05, mat('#c0392b', 0.5, 0.2));
  box(g, 0, 0.24, 0, 0.5, 0.04, 0.8, mat('#8e9aa6', 0.4, 0.7));
  for (const dx of [-0.24, 0.24]) for (const dz of [-0.36, 0.36]) {
    const w = cyl(g, dx, 0.09, dz, 0.09, 0.09, 0.05, mat('#22262c', 0.7), { rz: Math.PI / 2 });
    w.castShadow = false;
  }
  let i = 0;
  for (const b of basket || []) for (let u = 0; u < Math.min(b.qty, 3) && i < 8; u++, i++) {
    const it = mm.ITEMS[mm.IDX[b.id]]; if (!it) continue;
    const pm = productMesh(mm, it, 1);
    pm.position.set(-0.16 + (i % 3) * 0.16, 0.56 + Math.floor(i / 4) * 0.16, -0.24 + (i % 4) * 0.16);
    pm.rotation.y = i * 0.6;
    g.add(pm);
  }
  return g;
}

// ---------- GLB library + pool ----------
export class CharacterPool {
  constructor(parent, mm) {
    this.parent = parent; this.mm = mm;
    this.entries = new Map();
    this.library = new Map(); // charId -> {scene, animations, def}
    this.manifest = [];
    this.loaded = false;
    this.loadError = null;
  }
  async loadManifest() {
    try {
      const res = await fetch('assets/characters/manifest.json');
      if (!res.ok) throw new Error('manifest ' + res.status);
      const v = validateManifest(await res.json());
      this.manifest = v.characters;
      this.rejected = v.rejected;
      const loader = new GLTFLoader();
      await Promise.all(this.manifest.map(async (def) => {
        try {
          const gltf = await loader.loadAsync('assets/characters/' + def.file);
          gltf.scene.traverse((o) => {
            if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
          });
          this.library.set(def.id, { scene: gltf.scene, animations: gltf.animations, def });
        } catch (e) { this.loadError = String(e && e.message || e); }
      }));
    } catch (e) { this.loadError = String(e && e.message || e); }
    this.loaded = true;
    return this.library.size;
  }
  _makeGlb(def) {
    const lib = this.library.get(def.id);
    const root = SkeletonUtils.clone(lib.scene);
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    const find = (name) => lib.animations.find((a) => a.name.toLowerCase().includes(String(name).toLowerCase()));
    for (const [state, clipName] of Object.entries(def.clips || {})) {
      const clip = find(clipName) || find(state);
      if (clip && !actions[state]) {
        const act = mixer.clipAction(clip);
        act.enabled = true; act.setEffectiveWeight(0); act.play();
        actions[state] = act;
      }
    }
    if (!actions.idle && lib.animations[0]) {
      const act = mixer.clipAction(lib.animations[0]);
      act.enabled = true; act.setEffectiveWeight(1); act.play();
      actions.idle = act;
    }
    const bones = {};
    root.traverse((o) => { if (o.isBone) bones[o.name] = o; });
    return { root, mixer, actions, bones, def, current: 'idle' };
  }
  _entry(spec) {
    let e = this.entries.get(spec.key);
    const wantGlb = spec.useGlb && this.loaded && this.manifest.length > 0;
    const def = wantGlb ? pickCharacter(this.manifest, spec.role, spec.seed) : null;
    const kind = def && this.library.has(def.id) ? 'glb' : 'proc';
    if (e && e.kind === kind && (kind === 'proc' ? e.lookSig === spec.lookSig : e.defId === def.id)) return e;
    if (e) { this.parent.remove(e.root); this.entries.delete(spec.key); }
    const wrap = new THREE.Group();
    let inner;
    if (kind === 'glb') {
      inner = this._makeGlb(def);
      if (def.facing === '-Z') inner.root.rotation.y = Math.PI;
      wrap.add(inner.root);
      // staff identity overlay: apron + cap (GLB outfit itself is fixed)
      if (spec.look && spec.look.apron) {
        box(wrap, 0, 1.06, 0.20, 0.34, 0.56, 0.02, mat(spec.look.apron, 0.9), { shadow: false });
        box(wrap, 0, 1.40, 0.19, 0.24, 0.18, 0.02, mat(spec.look.apron, 0.9), { shadow: false });
      }
      if (spec.look && spec.look.cap) {
        ball(wrap, 0, 1.70, -0.01, 0.145, mat(spec.look.cap, 0.85), 1, 0.72, 1);
        box(wrap, 0, 1.68, 0.16, 0.17, 0.018, 0.11, mat(spec.look.cap, 0.85));
      }
    } else {
      inner = buildPerson(spec.look || {});
      wrap.add(inner.root);
    }
    this.parent.add(wrap);
    e = { key: spec.key, kind, defId: def ? def.id : null, def, root: wrap, inner,
      lookSig: spec.lookSig, propSig: null, prop: null };
    this.entries.set(spec.key, e);
    return e;
  }
  _setProp(e, spec) {
    const sig = [spec.cart ? 'cart' : spec.basket ? 'basket' : '', spec.carryId || '',
      (spec.basketItems || []).map((b) => b.id + 'x' + b.qty).join(',')].join('|');
    if (e.propSig === sig) return;
    e.propSig = sig;
    if (e.prop) { e.root.remove(e.prop); e.prop = null; }
    if (spec.cart) {
      e.prop = cartProp(this.mm, spec.basketItems);
      e.prop.position.set(0, 0, 0.82);
    } else if (spec.basket) {
      e.prop = basketProp(this.mm, spec.basketItems);
      e.prop.position.set(-0.42, 0.42, 0.18);
    } else if (spec.carryId) {
      const it = this.mm.ITEMS[this.mm.IDX[spec.carryId]];
      if (it) {
        e.prop = new THREE.Group();
        const pm = productMesh(this.mm, it, 1.6);
        pm.position.y = -0.12; e.prop.add(pm);
        e.prop.position.set(0, 1.02, 0.34);
      }
    }
    if (e.prop) e.root.add(e.prop);
  }
  // specs: [{key, role, seed, x, z, yaw, scale, anim, phase, look, lookSig,
  //          useGlb, basket, cart, basketItems, carryId}]
  sync(specs, dt, t) {
    const seen = new Set();
    for (const spec of specs) {
      seen.add(spec.key);
      const e = this._entry(spec);
      e.root.position.set(spec.x, spec.y || 0, spec.z);
      e.root.rotation.y = spec.yaw || 0;
      const desiredH = 1.72 * (spec.scale || 1);
      const s = e.kind === 'glb' ? desiredH / (e.def.heightM || 1.7) : (spec.scale || 1) * (1.72 / 1.72);
      e.root.scale.setScalar(s);
      this._setProp(e, spec);
      if (e.kind === 'proc') {
        posePerson(e.inner, spec.anim, spec.phase || 0, t, spec.seed || 0);
      } else {
        const inner = e.inner;
        const target = inner.actions[spec.anim] ? spec.anim
          : inner.actions.walk && (spec.anim === 'carry' || spec.anim === 'pushCart') ? 'walk'
          : inner.actions.talk && (spec.anim === 'scan' || spec.anim === 'pay') ? 'talk'
          : inner.actions.pick && spec.anim === 'stock' ? 'pick' : 'idle';
        inner.current = target;
        for (const [name, act] of Object.entries(inner.actions)) {
          const w = act.getEffectiveWeight();
          const goal = name === target ? 1 : 0;
          act.setEffectiveWeight(w + (goal - w) * Math.min(1, dt * 7));
        }
        const act = inner.actions[target];
        const walking = target === 'walk';
        if (inner.def.walkOnly && !walking && inner.actions.walk) {
          // Uploaded set has a Walk clip only: hold its neutral first frame
          // for idle/wait/pay/talk/pick/scan instead of walking in place.
          for (const a of Object.values(inner.actions)) a.setEffectiveWeight(a === inner.actions.walk ? 1 : 0);
          inner.actions.walk.time = 0;
          inner.mixer.update(0);
        } else
        if (act && walking && spec.phase != null) {
          // scrub walk by game phase so feet match ground speed; calm pace
          const dur = act.getClip().duration || 1;
          act.time = ((spec.phase % (Math.PI * 2)) / (Math.PI * 2)) * dur;
          inner.mixer.update(0);
        } else {
          inner.mixer.update(dt * (spec.anim === 'pick' || spec.anim === 'stock' ? 0.8 : 1));
        }
        // modest arm overlay for scan / cart pushing (clip has no such state)
        const ra = inner.bones.RightArm || inner.bones.RArm, la = inner.bones.LeftArm || inner.bones.LArm;
        if (ra && spec.anim === 'scan') ra.rotation.x += -0.55 + Math.sin(t * 3.4 + (spec.seed || 0)) * 0.18;
        if (ra && (spec.anim === 'pick' || spec.anim === 'stock')) ra.rotation.x += -0.85 + Math.sin(t * 2.2 + (spec.seed || 0)) * 0.25;
        if (ra && spec.anim === 'pay') ra.rotation.x += -0.65 + Math.sin(t * 2.6 + (spec.seed || 0)) * 0.15;
        if (ra && la && (spec.anim === 'pushCart' || spec.anim === 'carry')) {
          ra.rotation.x += -0.55; la.rotation.x += -0.55;
        }
      }
    }
    for (const [key, e] of [...this.entries]) {
      if (!seen.has(key)) { this.parent.remove(e.root); this.entries.delete(key); }
    }
    return this.entries.size;
  }
  stats() {
    let glb = 0, proc = 0;
    for (const e of this.entries.values()) (e.kind === 'glb' ? glb++ : proc++);
    return { glb, proc, library: this.library.size, loadError: this.loadError };
  }
}
