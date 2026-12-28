// v2-28 cinematic layer — the ten "cinematic words" adapted to the
// supermarket. Visual only: never reads/writes gameplay, economy or save
// state. Approximations are declared: cloth = vertex-wave banner (not a
// physics cloth solver), SSS = transmission/thickness/attenuation +
// emissive approximation, volumetric = additive light-shaft planes +
// exponential fog (not ray-marched volumetrics).
import * as THREE from 'three';
import { mat, MAT, box, cyl, signMaterial, trackTex } from './materials.js';

function gradientTexture() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,214,150,0.85)');
  g.addColorStop(0.55, 'rgba(255,190,110,0.32)');
  g.addColorStop(1, 'rgba(255,170,90,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return trackTex(t);
}

function surfaceTexture(file, rx, ry) {
  const t = new THREE.TextureLoader().load('assets/textures/' + file);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return trackTex(t);
}

export function buildCinematic(mm) {
  const root = new THREE.Group();
  root.name = 'v2-28-cinematic';
  const Z0 = mm.Z0, X0 = mm.X0, X1 = mm.X1;
  const gateX = mm.GATE ? mm.GATE.x : 0;

  // --- 3+4+5: displaced, normal-mapped PBR sidewalk in front of facade.
  // Real vertex displacement (deterministic paving undulation, max 1.6 cm,
  // purely visual — collision/walkability untouched) + normal/roughness maps.
  const walkW = (X1 - X0) + 14;
  const walkGeo = new THREE.PlaneGeometry(walkW, 2.7, 96, 10);
  {
    const pos = walkGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const edge = Math.min(1, (1.35 - Math.abs(y)) / 0.35);
      const h = (Math.sin(x * 2.1) * Math.cos(y * 5.3) * 0.5 +
                 Math.sin(x * 5.7 + y * 3.1) * 0.5) * 0.016 * Math.max(0, edge);
      pos.setZ(i, h);
    }
    walkGeo.computeVertexNormals();
  }
  const walkMat = new THREE.MeshStandardMaterial({
    color: '#cfc9ba', roughness: 0.92, metalness: 0.0,
    normalMap: surfaceTexture('floor_tiles_06_nor_gl_1k.jpg', walkW / 1.5, 2),
    roughnessMap: surfaceTexture('floor_tiles_06_arm_1k.jpg', walkW / 1.5, 2),
    normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.35,
  });
  const sidewalk = new THREE.Mesh(walkGeo, walkMat);
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set((X0 + X1) / 2, 0.006, Z0 - 1.35);
  sidewalk.receiveShadow = true;
  root.add(sidewalk);

  // --- 6: cloth banners (vertex-wave approximation) flanking the gate.
  const banners = [];
  const bannerDefs = [
    { x: gateX - 2.85, text: 'عروض اليوم', bg: '#c0392b' },
    { x: gateX + 2.85, text: 'طازج يوميًا', bg: '#137a4a' },
  ];
  for (const def of bannerDefs) {
    cyl(root, def.x, 1.65, Z0 - 0.85, 0.035, 0.045, 3.3, MAT.steelDark());
    cyl(root, def.x, 3.32, Z0 - 0.85, 0.07, 0.07, 0.1, MAT.chrome());
    const geo = new THREE.PlaneGeometry(0.78, 2.05, 10, 18);
    const material = signMaterial(def.text, def.bg);
    material.side = THREE.DoubleSide;
    material.roughness = 0.85;
    material.normalMap = surfaceTexture('plastered_wall_02_nor_gl_1k.jpg', 2, 5);
    material.normalScale = new THREE.Vector2(0.25, 0.25);
    const cloth = new THREE.Mesh(geo, material);
    cloth.position.set(def.x + 0.42, 2.18, Z0 - 0.85);
    cloth.castShadow = true;
    cloth.userData.base = geo.attributes.position.array.slice();
    root.add(cloth);
    banners.push(cloth);
  }

  // --- 7: SSS approximation — backlit translucent produce & bottles in
  // crates beside the entrance (transmission/thickness/attenuation).
  const sssMats = [];
  const sss = (color, attenuation) => {
    const m = new THREE.MeshPhysicalMaterial({
      color, roughness: 0.32, metalness: 0, transmission: 0.55,
      thickness: 0.45, ior: 1.38, attenuationColor: new THREE.Color(attenuation),
      attenuationDistance: 0.35, emissive: new THREE.Color(color),
      emissiveIntensity: 0.06, envMapIntensity: 0.9,
    });
    sssMats.push(m);
    return m;
  };
  const crateAt = (cx, cz, fruitColor, att) => {
    box(root, cx, 0.28, cz, 1.05, 0.56, 0.72, mat('#8a5a2b', 0.9));
    box(root, cx, 0.58, cz, 1.12, 0.06, 0.78, mat('#a9713d', 0.85));
    const fm = sss(fruitColor, att);
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), fm);
      s.position.set(cx - 0.38 + (i % 4) * 0.25, 0.68 + Math.floor(i / 8) * 0.13,
        cz - 0.18 + Math.floor((i % 8) / 4) * 0.34);
      s.castShadow = true;
      root.add(s);
    }
  };
  crateAt(gateX - 3.75, Z0 + 0.95, '#f28c28', '#c25e10'); // oranges
  crateAt(gateX + 3.75, Z0 + 0.95, '#c0392b', '#7c1d12'); // tomatoes/apples
  { // juice bottles catching the sun
    const bm = sss('#f6b73c', '#b96a00');
    for (let i = 0; i < 5; i++) {
      const b = cyl(root, gateX - 4.45 + i * 0.24, 0.32, Z0 + 0.42, 0.075, 0.085, 0.64, bm, { seg: 14 });
      b.castShadow = true;
      cyl(root, gateX - 4.45 + i * 0.24, 0.70, Z0 + 0.42, 0.035, 0.05, 0.14, bm, { seg: 10 });
    }
  }

  // --- 9: volumetric approximation — additive sun shafts from the gate
  // and north windows slanting into the store.
  const shaftTex = gradientTexture();
  const shafts = [];
  const shaft = (x, w) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, 7.5),
      new THREE.MeshBasicMaterial({
        map: shaftTex, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, depthWrite: false,
        side: THREE.DoubleSide, fog: false,
      }));
    m.position.set(x, 1.55, Z0 + 3.1);
    m.rotation.x = 1.12; // slant down into the store
    m.renderOrder = 5;
    root.add(m);
    shafts.push(m);
  };
  shaft(gateX, 4.6);
  shaft(gateX - 6.4, 5.2);
  shaft(gateX + 6.4, 5.2);

  // --- 8: dust motes drifting in the sun shafts (Points).
  const MAXP = 1000;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(MAXP * 3);
  const pSeed = new Float32Array(MAXP * 2);
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < MAXP; i++) {
    pPos[i * 3] = gateX + (rnd() - 0.5) * 15;
    pPos[i * 3 + 1] = 0.25 + rnd() * 2.9;
    pPos[i * 3 + 2] = Z0 + 0.3 + rnd() * 7.5;
    pSeed[i * 2] = rnd() * Math.PI * 2;
    pSeed[i * 2 + 1] = 0.4 + rnd() * 0.9;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: '#ffd9a0', size: 0.035, sizeAttenuation: true, transparent: true,
    opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  dust.renderOrder = 6;
  dust.frustumCulled = false;
  root.add(dust);

  const counts = { low: 0, medium: 250, high: 600, ultra: 1000 };
  let quality = 'high';
  let frame = 0;

  return {
    group: root,
    stats: () => ({ banners: banners.length, shafts: shafts.length,
                    dust: counts[quality] || 0, sssMaterials: sssMats.length }),
    setQuality(tier) {
      quality = tier;
      const n = counts[tier] ?? 600;
      pGeo.setDrawRange(0, n);
      dust.visible = n > 0;
      const shaftOpacity = tier === 'low' ? 0 : tier === 'medium' ? 0.10 : 0.16;
      for (const s of shafts) { s.visible = shaftOpacity > 0; s.material.opacity = shaftOpacity; }
      walkMat.normalScale.setScalar(tier === 'low' ? 0 : 0.55);
      for (const m of sssMats) m.transmission = tier === 'low' ? 0 : 0.55;
    },
    // t: seconds clock; dusk: 0 day .. 1 golden hour; dt seconds.
    update(t, dusk, dt) {
      frame++;
      // cloth wave (skip CPU work on low except a gentle sway)
      const amp = quality === 'low' ? 0.02 : 0.075;
      if (quality !== 'low' || frame % 3 === 0) {
        for (let bi = 0; bi < banners.length; bi++) {
          const cloth = banners[bi];
          const pos = cloth.geometry.attributes.position;
          const base = cloth.userData.base;
          for (let i = 0; i < pos.count; i++) {
            const bx = base[i * 3], by = base[i * 3 + 1];
            const hang = (1.025 - by) / 2.05; // 0 top .. 1 bottom
            const free = (bx + 0.39) / 0.78;  // 0 pole edge .. 1 free edge
            const w = Math.sin(t * 2.6 + by * 2.4 + bi * 1.7) * 0.6 +
                      Math.sin(t * 4.1 + bx * 5.0 + bi) * 0.4;
            pos.setZ(i, w * amp * hang * (0.35 + 0.65 * free));
            pos.setX(i, bx + Math.sin(t * 1.8 + by * 1.6 + bi) * 0.02 * hang);
          }
          pos.needsUpdate = true;
          cloth.geometry.computeVertexNormals();
        }
      }
      // dust drift + golden-hour glow
      if (dust.visible) {
        const pos = pGeo.attributes.position;
        const n = counts[quality] || 0;
        const drift = Math.min(dt || 0.016, 0.05);
        for (let i = 0; i < n; i++) {
          let y = pos.getY(i) - drift * 0.05 * pSeed[i * 2 + 1];
          if (y < 0.15) y = 3.1;
          pos.setY(i, y);
          pos.setX(i, pos.getX(i) + Math.sin(t * 0.7 + pSeed[i * 2]) * drift * 0.06);
        }
        pos.needsUpdate = true;
        dust.material.opacity = 0.30 + dusk * 0.45;
      }
      const baseOpacity = quality === 'medium' ? 0.10 : 0.16;
      for (const s of shafts) if (s.visible) s.material.opacity = baseOpacity * (0.45 + dusk * 0.9);
      for (const m of sssMats) m.emissiveIntensity = 0.05 + dusk * 0.13;
    },
  };
}
