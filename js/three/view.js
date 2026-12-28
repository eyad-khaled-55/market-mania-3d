// v2-25 photoreal — Three.js view layer (adapter over mmRuntime).
// Reads game state each frame and draws it; never writes gameplay state.
// Original input (touch/keyboard/pointer-lock/tillClick) stays on the 2D
// overlay canvas above this canvas, so controls are unchanged.
// Disable with ?three=0 (falls back to the previous WebGL2/Canvas view).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { snapshot, baySignature, envSignature, cartonSignature, actorAnim, workerAnim } from './state-adapter.js';
import { buildEnvironment, buildDoors, buildDirt } from './environment3d.js';
import { BaysView, buildCartons } from './bays3d.js';
import { CheckoutView } from './checkout3d.js';
import { CharacterPool } from './characters3d.js';
import { mat, box, cyl, setTextureQuality, setPbrEnabled } from './materials.js';
import { productMesh } from './products3d.js';
import { loadSupermarketModel } from './supermarket-model.js';
import { buildCinematic } from './cinematic.js'; // v2-28 ten cinematic techniques

export function install_threeView(mm) {
  const view = {
    active: false, failed: null, renderer: null, scene: null, camera: null,
    quality: null, stats: { draws: 0, tris: 0, actors: 0, products: 0 },
  };
  mm.threeView = view;
  try {
    if (/[?&]three=0\b/.test(location.search)) { view.failed = 'disabled ?three=0'; return view; }
  } catch (e) { /* non-browser */ }

  view.init = function () {
    try {
      const canvas = document.createElement('canvas');
      canvas.className = 'mm-gl mm-three';
      canvas.style.pointerEvents = 'none';
      mm.box.insertBefore(canvas, mm.canvas);
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12; // v2-28 ACES exposure for golden hour
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap; // v2-28 soft shadows
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#b9d9ee');
      scene.fog = new THREE.FogExp2('#c8d6dd', 0.006); // v2-28 volumetric-fog approx
      const camera = new THREE.PerspectiveCamera(56, 1.6, 0.08, 220);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

      const hemi = new THREE.HemisphereLight('#fff6e8', '#5a5148', 0.85);
      scene.add(hemi);
      const sun = new THREE.DirectionalLight('#fff1d8', 2.0);
      sun.position.set(10, 16, -14);
      sun.castShadow = true;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.03;
      sun.shadow.radius = 6; // soft shadow penumbra
      scene.add(sun); scene.add(sun.target);
      const fill = new THREE.DirectionalLight('#dfeaf5', 0.35);
      fill.position.set(-12, 10, 12); scene.add(fill);

      const envGroup = new THREE.Group(); scene.add(envGroup);
      const doors = buildDoors(mm); scene.add(doors);
      const baysGroup = new THREE.Group(); scene.add(baysGroup);
      const bays = new BaysView(baysGroup);
      const cartonsGroup = new THREE.Group(); scene.add(cartonsGroup);
      const checkoutGroup = new THREE.Group(); scene.add(checkoutGroup);
      const checkout = new CheckoutView(checkoutGroup, mm);
      const charsGroup = new THREE.Group(); scene.add(charsGroup);
      const chars = new CharacterPool(charsGroup, mm);
      chars.loadManifest();
      loadSupermarketModel(scene);
      const cinematic = buildCinematic(mm); scene.add(cinematic.group);
      const dynGroup = new THREE.Group(); scene.add(dynGroup);

      Object.assign(view, {
        canvas, renderer, scene, camera, envTex, hemi, sun, fill,
        envGroup, doors, bays, cartonsGroup, checkout, chars, dynGroup, cinematic,
        envSig: null, baySig: null, cartonSig: null, dirtSig: null,
        qualityKey: null, reflector: null, reflectorSize: 0,
        glbSet: new Set(), glbSetAt: 0, hoverUnit: null,
      });

      // Hover highlight only (read-only raycast); clicks remain original.
      const raycaster = new THREE.Raycaster();
      mm.canvas.addEventListener('pointermove', (e) => {
        if (!view.active || !mm.tillMode || !mm.localPt) { view.hoverUnit = null; return; }
        const [px, py] = mm.localPt(e);
        const ndc = new THREE.Vector2((px / mm.W) * 2 - 1, -(py / mm.H) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        view.hoverUnit = checkout.pickUnit(raycaster);
      });

      view.active = true;
      view.resize();
      return true;
    } catch (e) {
      view.failed = String(e && e.message || e);
      view.active = false;
      console.warn('[three-view] disabled:', view.failed);
      return false;
    }
  };

  view.resize = function () {
    if (!view.renderer) return;
    const q = view.quality;
    const cap = q ? q.pixelCap : 1.5;
    const pr = Math.min(mm.dpr || 1, cap, window.devicePixelRatio || 1);
    view.renderer.setPixelRatio(pr);
    view.renderer.setSize(mm.W, mm.H, false);
    view.canvas.style.width = mm.W + 'px';
    view.canvas.style.height = mm.H + 'px';
    view.camera.aspect = mm.W / Math.max(1, mm.H);
    view.camera.updateProjectionMatrix();
  };

  function applyQuality(q, snap) {
    const key = [q.tier, q.shadow, q.shadowSize, q.reflection, q.pixelCap, q.textures].join('|');
    if (view.qualityKey === key) return;
    view.qualityKey = key;
    view.quality = q;
    const r = view.renderer;
    r.shadowMap.enabled = q.shadow;
    view.sun.castShadow = q.shadow;
    if (q.shadow && view.sun.shadow.mapSize.x !== q.shadowSize) {
      view.sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
      if (view.sun.shadow.map) { view.sun.shadow.map.dispose(); view.sun.shadow.map = null; }
    }
    view.scene.environment = q.env > 0 ? view.envTex : null;
    view.scene.environmentIntensity = q.env;
    setTextureQuality(q.aniso);
    setPbrEnabled(q.textures);
    if (view.cinematic) view.cinematic.setQuality(q.tier);
    // floor reflection (real Reflector under a translucent PBR floor)
    if (view.reflector && view.reflectorSize !== q.reflection) {
      view.scene.remove(view.reflector);
      view.reflector.geometry.dispose();
      view.reflector = null; view.reflectorSize = 0;
    }
    if (q.reflection > 0 && !view.reflector) {
      const R = snap.stage;
      const geo = new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0);
      const refl = new Reflector(geo, {
        clipBias: 0.003, textureWidth: q.reflection, textureHeight: q.reflection, color: 0x9aa4a8,
      });
      refl.rotation.x = -Math.PI / 2;
      refl.position.set((R.x0 + R.x1) / 2, -0.012, (R.z0 + R.z1) / 2);
      view.scene.add(refl);
      view.reflector = refl; view.reflectorSize = q.reflection;
    }
    if (view.floorMat) {
      view.floorMat.transparent = q.reflection > 0;
      view.floorMat.opacity = q.reflection > 0 ? 0.84 : 1;
      view.floorMat.needsUpdate = true;
    }
    view.resize();
  }

  function characterSpecs(snap) {
    const specs = [];
    const lookOf = (a) => ({
      skin: a.skin, shirt: a.shirt, pants: a.pants, hair: a.hair, shoe: a.shoe,
      hairStyle: a.hairStyle, glasses: a.glasses, bag: a.bag, cap: a.cap,
      style: a.style, elder: a.elder, cane: a.cane, beard: a.beard, lash: a.lash,
      inner: a.inner, stripe: a.stripe, skirt: a.skirt, pack: a.pack,
      build: a.build, headS: a.headS,
    });
    for (const a of snap.actors) {
      const cart = (a.kind === 'trolley' || a.cart) && a.state !== 'atCounter' && a.state !== 'atCounter2';
      specs.push({
        key: 'actor:' + a.id,
        role: a.kind === 'elder' || a.elder ? 'customer-elder' : a.kind === 'kid' ? 'customer-kid' : 'customer',
        seed: a.id, x: a.x, z: a.z, yaw: a.yaw, scale: a.scale,
        anim: actorAnim(a), phase: a.phase, look: lookOf(a),
        lookSig: [a.hairStyle, a.shirt, a.skin, a.style, a.cap || ''].join('|'),
        basket: !cart && (a.hasBasket || (a.basket && a.basket.length > 0)),
        cart, basketItems: a.basket || [],
        carryId: a.state === 'flee' && a.stolen ? a.stolen.id : null,
      });
    }
    snap.workers.forEach(({ worker: w, agent }, i) => {
      if (!agent) return;
      const roleLook = w.role === 'door'
        ? { skin: '#c98a5f', shirt: '#1d3557', pants: '#14213d', cap: '#14213d', style: 'vest', apron: '#f2c200', beard: 'stache', build: 1.12 }
        : w.role === 'organizer'
          ? { shirt: ['#2a9d8f', '#457b9d', '#6a994e', '#9d4edd'][i % 4], pants: '#39424e', apron: '#f4efe2', hairStyle: ['short', 'buzz', 'sidepart', 'curly'][i % 4] }
          : { shirt: ['#f3a712', '#e4572e', '#ffd166', '#90be6d'][i % 4], pants: '#3b4a6b', apron: '#f4efe2', hairStyle: ['short', 'buzz', 'sidepart', 'curly'][i % 4], cap: i % 2 ? '#2a9d8f' : null };
      specs.push({
        key: 'worker:' + w.uid, role: 'worker', seed: w.uid,
        x: agent.x, z: agent.z, yaw: agent.yaw, scale: 1,
        anim: workerAnim(agent), phase: agent.phase,
        look: Object.assign({ skin: '#dda173', hair: '#1b1b1b', shoe: '#26262b', longSleeve: true }, roleLook),
        lookSig: 'worker:' + w.role + ':' + i,
        carryId: agent.qty > 0 ? agent.id : null,
      });
    });
    const faceYaw = (spot, svc) => Math.atan2(svc[0] - spot[0], svc[1] - spot[1]);
    if (snap.cashierSecond) {
      specs.push({
        key: 'cashier2', role: 'cashier-second', seed: 2,
        x: mm.TILL2_SPOT[0], z: mm.TILL2_SPOT[1], yaw: faceYaw(mm.TILL2_SPOT, mm.SERVICE2),
        scale: 1.04, anim: snap.g.c2.cust ? 'scan' : 'idle', phase: 0,
        // second cashier: woman with visible hair, never hijabi
        look: { skin: '#c98a5f', shirt: '#2a9d8f', pants: '#26324a', hair: '#241611', shoe: '#2a2a30', hairStyle: 'long', lash: 1, apron: '#f4efe2', longSleeve: true },
        lookSig: 'cashier2-woman-long-hair',
      });
    }
    if (snap.cashierMain && !snap.tillMode) {
      specs.push({
        key: 'cashier1', role: 'cashier-main', seed: 1,
        x: mm.TILL_SPOT[0], z: mm.TILL_SPOT[1], yaw: faceYaw(mm.TILL_SPOT, mm.SERVICE_SPOT),
        scale: 1.02, anim: snap.g.c1.cust ? 'scan' : 'idle', phase: 0,
        look: { skin: '#dda173', shirt: '#457b9d', pants: '#26324a', hair: '#1b1b1b', shoe: '#2a2a30', hairStyle: 'short', apron: '#f4efe2', longSleeve: true },
        lookSig: 'cashier1',
      });
    }
    if (snap.courier) {
      const c = snap.courier;
      specs.push({
        key: 'courier', role: 'courier', seed: 5, x: c.x, z: c.z, yaw: c.yaw, scale: 1,
        anim: c.moving ? 'walk' : 'idle', phase: c.phase,
        look: { skin: '#c98a5f', shirt: '#e4572e', pants: '#2d3047', hair: '#1b1b1b', shoe: '#26262b', hairStyle: 'short', cap: '#e4572e', beard: 'stache', style: 'vest', apron: '#f2c200' },
        lookSig: 'courier', carryId: c.st === 'in' ? 'bread' : null,
      });
    }
    // street walkers (procedural; they are background)
    (mm.v2Walkers || []).slice(0, 6).forEach((p, i) => {
      specs.push({
        key: 'walker:' + i, role: 'customer', seed: 20 + i,
        x: p.x, z: p.z, yaw: p.dir > 0 ? Math.PI / 2 : -Math.PI / 2,
        scale: 0.96 + (i % 3) * 0.04, anim: 'walk', phase: p.ph,
        look: {
          skin: mm.SKINS[i % mm.SKINS.length], shirt: mm.SHIRTS[(i * 3 + 2) % mm.SHIRTS.length],
          pants: mm.PANTS[i % mm.PANTS.length], hair: mm.HAIRS[i % mm.HAIRS.length],
          shoe: mm.SHOES[i % mm.SHOES.length], hairStyle: i % 2 ? 'pony' : 'short',
          style: i % 2 ? 'hoodie' : 'tee',
        },
        lookSig: 'walker:' + i, background: true,
      });
    });
    return specs;
  }

  function dynamicProps(snap) {
    const grp = view.dynGroup;
    grp.clear();
    const g = snap.g, t = snap.clock;
    // cars
    for (const c of (mm.v2Cars || [])) {
      const car = new THREE.Group();
      const yaw = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      box(car, 0, 0.48, 0, 1.75, 0.62, 3.7, mat(c.col, 0.35, 0.6));
      box(car, 0, 1.02, -0.15, 1.55, 0.58, 1.9, mat('#2c3e4a', 0.15, 0.4));
      box(car, 0, 0.82, 1.55, 1.6, 0.28, 0.5, mat(c.col, 0.35, 0.6));
      for (const dx of [-0.82, 0.82]) for (const dz of [-1.25, 1.25])
        cyl(car, dx, 0.3, dz, 0.3, 0.3, 0.14, mat('#111318', 0.85), { rz: Math.PI / 2 });
      for (const dx of [-0.55, 0.55])
        box(car, dx, 0.55, 1.88, 0.32, 0.16, 0.06,
          mat('#fff3a6', 0.4, 0, { emissive: '#ffedb0', emissiveIntensity: 1.2 }), { shadow: false });
      car.position.set(c.x, 0, c.z); car.rotation.y = yaw;
      grp.add(car);
    }
    // held shelf ghost at hold pose
    if (mm.holdBay >= 0 && g.bays[mm.holdBay] && mm.holdPose) {
      const pose = mm.holdPose();
      const ok = mm.holdSpotFree && mm.holdSpotFree();
      const ghost = box(grp, pose.x, 1.05, pose.z, 1.34, 2.1, 0.86,
        mat(ok ? '#3ddc84' : '#e5383b', 0.5, 0, { opacity: 0.28, fresh: true }), { yaw: pose.a });
      ghost.castShadow = false;
    }
    // island products
    if (view.envGroup.children[0] && view.envGroup.children[0].userData.island) {
      const [ix, iz] = view.envGroup.children[0].userData.island;
      for (let k = 0; k < 6; k++) {
        const pm = productMesh(mm, mm.ITEMS[k], 1);
        pm.position.set(ix - 0.84 + k * 0.336, 1.15, iz);
        grp.add(pm);
      }
    }
    // guidance rings (3D, depth-correct)
    const ring = (x, z, r, color) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.045, r, 40),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.025, z);
      grp.add(m);
    };
    if (g.phase === 'playing' && !mm.photoMode) {
      if (mm.aim) ring(mm.aim.x, mm.aim.z, 0.4, '#3ddc84');
      const gt = mm._gtCache !== undefined ? mm._gtCache : (mm.guideTarget ? mm.guideTarget() : null);
      if (gt && gt.icon !== 'till') ring(gt.x, gt.z, 0.42, '#ffd166');
      if (mm.holdBay >= 0 && mm.holdPose) {
        const pose = mm.holdPose();
        ring(pose.x, pose.z, 0.7, mm.holdSpotFree && mm.holdSpotFree() ? '#3ddc84' : '#e5383b');
      }
      const waiting = snap.actors.some((a) => a.state === 'queue' || a.state === 'atCounter');
      if (waiting && !mm.playerAtTill && !snap.tillMode)
        ring(mm.SERVICE_SPOT[0], mm.SERVICE_SPOT[1], 0.56, '#ffd166');
      if (view.hoverUnit != null && view.checkout.beltLayout) {
        const q = view.checkout.beltLayout[view.hoverUnit];
        if (q) ring(q.x, q.z, 0.22, '#ffffff');
      }
    }
    // clean-job dust
    if (mm.cleanJob) {
      const v = mm.ensureV2(g);
      const d = v.dirt.find((x) => x.id === mm.cleanJob.id);
      if (d) for (let k = 0; k < 7; k++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6),
          mat('#cbb99a', 0.95, 0, { opacity: 0.65 }));
        s.position.set(d.x + Math.sin(t * 7 + k * 2.1) * 0.3, 0.12 + (k % 3) * 0.09,
          d.z + Math.cos(t * 6 + k) * 0.22);
        grp.add(s);
      }
    }
  }

  view.render = function () {
    if (!view.active) return false;
    const snap = snapshot(mm);
    const q = snap.quality;
    // camera from the game's own view pose (player/yaw/pitch, till blend,
    // overview blend) so projection matches tillHit exactly.
    const fpv = mm.FPV;
    view.camera.position.set(fpv.pos[0], fpv.pos[1], fpv.pos[2]);
    const cp = Math.cos(fpv.pitch);
    const dir = new THREE.Vector3(Math.sin(fpv.yaw) * cp, Math.sin(fpv.pitch), Math.cos(fpv.yaw) * cp);
    view.camera.lookAt(view.camera.position.clone().add(dir));
    const fov = 2 * Math.atan((mm.H / 2) / Math.max(1, fpv.focal)) * 180 / Math.PI;
    if (Math.abs(view.camera.fov - fov) > 0.01) { view.camera.fov = fov; view.camera.updateProjectionMatrix(); }
    if (view.canvas.width !== Math.round(mm.W * view.renderer.getPixelRatio()) ||
        view.canvas.height !== Math.round(mm.H * view.renderer.getPixelRatio())) view.resize();

    // day cycle light/sky
    const dayFrac = Math.min(1, Math.max(0, 1 - snap.g.timeLeft / mm.CONFIG.daySeconds));
    const dusk = Math.min(1, Math.max(0, (dayFrac - 0.55) / 0.35));
    // v2-28 Golden Hour: warm low sun raking in through the facade as the
    // day ends; ACES exposure lifts slightly to hold the highlights.
    view.sun.intensity = 2.1 - dusk * 0.55;
    view.sun.color.setHSL(0.105 - dusk * 0.045, 0.62 + dusk * 0.3, 0.74 - dusk * 0.13);
    view.hemi.intensity = 0.85 - dusk * 0.22;
    view.hemi.color.setHSL(0.09, 0.5 + dusk * 0.25, 0.88 - dusk * 0.1);
    view.renderer.toneMappingExposure = 1.10 + dusk * 0.10;
    view.scene.background.setHSL(0.58 - dusk * 0.16, 0.45 + dusk * 0.35, 0.78 - dusk * 0.28);
    view.scene.fog.color.copy(view.scene.background);
    view.scene.fog.density = (q.tier === 'low' ? 0.0035 : 0.0055) + dusk * 0.0045;
    // shadow frustum follows open stage
    const R = snap.stage, sc = view.sun.shadow.camera;
    const ext = Math.max(R.x1 - R.x0, R.z1 - R.z0) * 0.62;
    if (sc.right !== ext) {
      sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext;
      sc.near = 1; sc.far = 60; sc.updateProjectionMatrix();
    }
    view.sun.target.position.set((R.x0 + R.x1) / 2, 0, (R.z0 + R.z1) / 2);
    // sun drops toward the facade (north, -z) and west as golden hour comes
    view.sun.position.set((R.x0 + R.x1) / 2 + 12 - dusk * 16,
      18 - dusk * 11.5, (R.z0 + R.z1) / 2 - 14 - dusk * 6);

    applyQuality(q, snap);

    const eSig = envSignature(snap, mm);
    if (eSig !== view.envSig) {
      view.envSig = eSig;
      view.envGroup.clear();
      const env = buildEnvironment(mm, snap);
      view.envGroup.add(env);
      view.floorMat = env.userData.floorMat;
      view.checkout.rebuildStatic(snap);
      view.qualityKey = null; // re-apply floor transparency/PBR state
      applyQuality(q, snap);
    }
    const bSig = baySignature(snap);
    if (bSig !== view.baySig) {
      view.baySig = bSig;
      view.stats.products = view.bays.rebuild(mm, snap);
    }
    const cSig = cartonSignature(snap, mm);
    if (cSig !== view.cartonSig) {
      view.cartonSig = cSig;
      view.cartonsGroup.clear();
      view.cartonsGroup.add(buildCartons(mm, snap));
    }
    const v = mm.ensureV2 ? mm.ensureV2(snap.g) : { dirt: [] };
    const dSig = (v.dirt || []).map((d) => d.id).join(',');
    if (dSig !== view.dirtSig) {
      view.dirtSig = dSig;
      if (view.dirtGroup) view.scene.remove(view.dirtGroup);
      view.dirtGroup = buildDirt(mm);
      view.scene.add(view.dirtGroup);
    }
    view.doors.userData.update();
    if (view.cinematic) view.cinematic.update(snap.clock, dusk, Math.max(0.001, snap.fdt));
    view.checkout.update(snap);
    dynamicProps(snap);

    // characters with GLB budget by distance (cashiers first)
    const specs = characterSpecs(snap);
    const now = performance.now();
    if (now - view.glbSetAt > 600) {
      view.glbSetAt = now;
      const ranked = specs.filter((s) => !s.background)
        .map((s) => ({ key: s.key, d: Math.hypot(s.x - fpv.pos[0], s.z - fpv.pos[2]) - (s.key.startsWith('cashier') ? 100 : 0) }))
        .sort((a, b) => a.d - b.d);
      view.glbSet = new Set(ranked.slice(0, q.glbActors).map((r) => r.key));
    }
    for (const s of specs) s.useGlb = view.glbSet.has(s.key);
    view.stats.actors = view.chars.sync(specs, Math.max(0.001, snap.fdt), snap.clock);
    view.stats.characters = view.chars.stats();

    view.renderer.render(view.scene, view.camera);
    view.stats.draws = view.renderer.info.render.calls;
    view.stats.tris = view.renderer.info.render.triangles;
    return true;
  };

  return view;
}
