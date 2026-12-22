// Node harness: build the full Three.js scene graph headless (stub canvas,
// mock mmRuntime with 100 items / 12 bays / both tills) and assert counts.
// No GPU: this proves construction + state binding, not pixels/FPS.
// Run: node tools/test-three-scene.mjs
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);

// minimal canvas 2d stub for generated label/sign textures
const ctxStub = new Proxy({}, {
  get: (t, k) => {
    if (k === 'measureText') return () => ({ width: 40 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (typeof k === 'string') return t[k] !== undefined ? t[k] : () => {};
    return undefined;
  },
  set: (t, k, v) => { t[k] = v; return true; },
});
const elStub = () => ({ width: 0, height: 0, getContext: () => ctxStub, style: {},
  addEventListener() {}, removeEventListener() {}, setAttribute() {} });
globalThis.document = { createElement: elStub, createElementNS: elStub };

const THREE = await import('three');
const { snapshot } = await import('../js/three/state-adapter.js');
const { buildEnvironment, buildDoors, buildDirt } = await import('../js/three/environment3d.js');
const { BaysView, buildCartons } = await import('../js/three/bays3d.js');
const { CheckoutView } = await import('../js/three/checkout3d.js');
const { CharacterPool } = await import('../js/three/characters3d.js');

const FAMILIES = ['loaf', 'fruit', 'carton', 'pet', 'glass', 'sodacan', 'can', 'jar', 'box', 'sack',
  'bag', 'pouch', 'bar', 'tube', 'candle', 'roll', 'tray', 'links', 'cheese', 'eggs', 'tub'];
const ITEMS = Array.from({ length: 100 }, (_, i) => ({
  id: 'item' + i, emoji: '🧀', name: 'صنف ' + i, price: 10 + i, cost: 5,
  color: '#c0563a', cat: ['dry', 'drink', 'meat'][i % 3],
}));
const IDX = Object.fromEntries(ITEMS.map((it, i) => [it.id, i]));
const PRODUCT_FAMILIES = Object.fromEntries(ITEMS.map((it, i) => [it.id, FAMILIES[i % FAMILIES.length]]));

// 12 bays: 6 shelf, 3 juice, 3 meat; every section stocked
const bayTypes = ['shelf', 'shelf', 'shelf', 'shelf', 'shelf', 'shelf', 'juice', 'juice', 'juice', 'meat', 'meat', 'meat'];
const g = {
  bays: bayTypes, unplaced: [], hold: null,
  slots: [], sec: [], prices: {}, store: {}, door: {},
  agents: {}, courier: null, shopOpen: true, maint: {}, timeLeft: 300,
  till: { cust: { qid: 1, basket: [{ id: 'item0', qty: 2 }] }, state: 'scan', total: 20,
    units: [{ id: 'item0', scanned: true }, { id: 'item1', scanned: false }],
    beam: 0.2, lastScan: 0, drawer: 0.5, receipt: 0.4, led: 'green' },
  c1: { cust: null, units: [] }, c2: { cust: { qid: 2, basket: [{ id: 'item2', qty: 1 }] },
    units: [{ id: 'item2', scanned: false }], beam: 0, lastScan: 0 },
  broomHeld: false,
};
let expectedUnits = 0;
bayTypes.forEach((t, b) => {
  for (let sd = 0; sd < 2; sd++) {
    const s = b * 2 + sd, item = ITEMS[(b * 2 + sd) % 100];
    g.slots[s] = item.id;
    const stock = 3 + (s % 10); // 3..12
    g.sec[s] = { stock };
    expectedUnits += stock;
  }
});
ITEMS.forEach((it, i) => { g.store[it.id] = i % 3 === 0 ? 12 : 0; g.door[it.id] = i % 7 === 0 ? 6 : 0; });

const screen = () => { const cv = { width: 512, height: 320, _sig: 'x1' }; return cv; };
const mm = {
  g, ITEMS, IDX, PRODUCT_FAMILIES, E: { cartonSize: 6 },
  X0: -20, X1: 20, Z0: -15, Z1: 15, WALL_H: 6, ROOM_H: 6,
  GATE: { x: 0, hw: 2.4, h: 3.1 }, NORTH_WIN_Y: [0.42, 2.42],
  northWindows: () => [[-19, -3.2], [3.2, 19]],
  FD0: -7.3, FD1: -5.7, FDH: 2.35,
  DS: { gate: { o: 0.5 }, shop: { o: 0.2 } },
  LAMPS: [[-10, 0, -8, 1], [0, 0, -8, 1], [10, 0, -8, 1]],
  FRIDGE: { x: 2, z: -14.5, fix: [2, -13] },
  ISLAND: { x: -2, z: -6 }, CARTS_SPOT: [3.5, -13], BROOM_SPOT: [-19.5, -2], RECV: { x: -24, z: 4 },
  TILL_X: -5.625, TILL_Z: -12.5, TILL_W: 3.8, TILL_D: 1.2, REG_X: -4.35,
  BELT_X0: -7.32, BELT_X1: -5.58, SCAN_X: -5.34, TILL2_X: -10.125, TILL2_Z: -12.5,
  MGMT_X: -16.8, MGMT_Z: -13.72, MGMT_W: 2.4, MGMT_D: 0.9,
  QUEUE_SPOTS: [[-5.6, -11], [-5.6, -10], [-5.6, -9], [-5.6, -8], [-5.6, -7], [-5.6, -6]],
  stageRect: () => ({ x0: -20, z0: -15, x1: 20, z1: 15, stage: 3 }),
  storRect: () => ({ x0: -26.6, x1: -20, z0: -11, z1: -2, level: 1 }),
  bayPlaced: () => true,
  bayX: (b) => -14 + (b % 6) * 2.2, bayZ: (b) => -8 + Math.floor(b / 6) * 4, bayA: () => 0,
  slotItem: (gg, s) => ITEMS[IDX[gg.slots[s]]] || null,
  secOf: (gg, s) => gg.sec[s],
  cashierAssignments: () => ({ main: { uid: 1 }, second: { uid: 2 } }),
  workers: () => [{ uid: 9, role: 'stocker' }],
  actors: [], player: { x: 0, z: 0 }, look: {}, tillMode: true, clock: 10, fdt: 1 / 60,
  gfx: { preset: 'high' }, qLevel: 0,
  v2Theme: () => ({ accent: '#c53028', dark: '#7d1c15' }),
  v2Floor: () => ({ a: '#f7f5f0', b: '#ebe9e3' }),
  v2ShopName: () => 'ماركت مانيا',
  ensureV2: () => ({ custom: { decor: 2 }, dirt: [{ id: 1, x: 0, z: 0, kind: 'spill' }] }),
  lvl: () => 1,
  pileItems: () => ITEMS.slice(0, 8),
  pileP: (gg, id) => [-24 + (IDX[id] % 4), -9 + Math.floor(IDX[id] / 4), 0.6],
  doorP: (gg, id) => [-24 + (IDX[id] % 5), 5, 0.3],
  shelfSlots: null,
  screenCanvas: screen,
  regQuad: () => [[-3.7, 2.08, -12.4], [-5.0, 2.08, -12.4], [-5.0, 1.27, -12.4], [-3.7, 1.27, -12.4]],
  pcQuad: () => [[-16.33, 1.76, -13.77], [-17.27, 1.76, -13.77], [-17.27, 1.20, -13.77], [-16.33, 1.20, -13.77]],
  tillUnitLayout: (gg) => (gg.till.units || []).map((u, i) => ({
    i, unit: u, x: -7 + i * 0.4, z: -12.48, y: 1.19, baseY: 1.09, scale: 1, w: 0.2, d: 0.2, h: 0.2 })),
};
g.agents[9] = { x: -2, z: -4, yaw: 0, phase: 1, moving: true, st: 'walk', qty: 2, id: 'item3' };

let n = 0; const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else n++; };

const snap = snapshot(mm);
const scene = new THREE.Scene();
const env = buildEnvironment(mm, snap); scene.add(env);
ok(env.children.length > 40, 'environment built: ' + env.children.length + ' nodes');
ok(!!env.userData.floorMat, 'floor material exposed for reflection blend');
const doors = buildDoors(mm); doors.userData.update(); scene.add(doors);
ok(true, 'doors built + update');
scene.add(buildDirt(mm)); ok(true, 'dirt built');

const bays = new BaysView(scene);
const count = bays.rebuild(mm, snap);
ok(count === expectedUnits, 'visible product units == stock: ' + count + ' == ' + expectedUnits);
const cartons = buildCartons(mm, snap); scene.add(cartons);
ok(cartons.children.length > 20, 'cartons built: ' + cartons.children.length);

const checkout = new CheckoutView(scene, mm);
checkout.rebuildStatic(snap);
checkout.update(snap);
ok(checkout.unitPool.filter((s) => s && s.grp.visible).length === 2, 'main belt shows 2 units');
ok(checkout.unitPool2.filter((s) => s && s.grp.visible).length === 1, 'second belt shows 1 unit');
ok(!!checkout.regPlane && !!checkout.pcPlane, 'POS + PC screens present');

const chars = new CharacterPool(scene, mm);
const specs = [
  { key: 'a1', role: 'customer', seed: 1, x: 0, z: -6, yaw: 0, scale: 1, anim: 'walk', phase: 2,
    look: { hairStyle: 'hijab', shirt: '#c00' }, lookSig: 'x', basket: true, basketItems: [{ id: 'item0', qty: 2 }], useGlb: false },
  { key: 'cashier2', role: 'cashier-second', seed: 2, x: -10.1, z: -13.5, yaw: 0, scale: 1.04, anim: 'scan', phase: 0,
    look: { hairStyle: 'long', shirt: '#2a9d8f', apron: '#f4efe2' }, lookSig: 'c2', useGlb: false },
  { key: 'a2', role: 'customer', seed: 3, x: 2, z: -6, yaw: 1, scale: 1, anim: 'pushCart', phase: 1,
    look: { hairStyle: 'short' }, lookSig: 'y', cart: true, basketItems: [{ id: 'item1', qty: 1 }], useGlb: false },
];
const synced = chars.sync(specs, 1 / 60, 10);
ok(synced === 3, 'characters synced: ' + synced);
ok(chars.stats().proc === 3, 'procedural fallback used pre-GLB-load');

let meshes = 0, instanced = 0;
scene.traverse((o) => { if (o.isMesh) meshes++; if (o.isInstancedMesh) instanced++; });
ok(meshes > 300, 'scene meshes: ' + meshes);
ok(instanced >= 10, 'instanced meshes (frames+products): ' + instanced);
console.log('scene: meshes=' + meshes + ' instanced=' + instanced + ' productUnits=' + count);
console.log('test-three-scene: ' + n + ' checks passed' + (process.exitCode ? ' WITH FAILURES' : ''));
