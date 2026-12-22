// Node harness for the v2-25 photoreal state adapter (pure, no DOM/THREE).
// Run: node tools/test-three-adapter.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  safeHairStyle, validateManifest, pickCharacter, actorAnim, workerAnim,
  resolveQuality, shelfUnitSlots, snapshot, baySignature, envSignature, cartonSignature,
} from '../js/three/state-adapter.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

// no hijabi anywhere: legacy values map to visible hair
ok(safeHairStyle('hijab') === 'long', 'hijab -> long');
ok(safeHairStyle('veil') === 'long', 'veil -> long');
ok(safeHairStyle('محجبة') === 'long', 'arabic banned -> long');
ok(safeHairStyle('pony') === 'pony', 'pony kept');
ok(safeHairStyle(null) === 'long', 'null -> long');

// manifest: real file valid, hijabi entry rejected, team wins over fallback
const manifest = JSON.parse(readFileSync(new URL('../assets/characters/manifest.json', import.meta.url)));
const v = validateManifest(manifest);
ok(v.ok && v.characters.length === 14, 'team manifest has 14 characters');
ok(!JSON.stringify(v.characters).match(/hijab/i), 'no hijab in validated manifest');
const poisoned = validateManifest({ characters: [
  { id: 'hijabi-x', file: 'hijabi.glb', roles: ['customer'] },
  { id: 'team-woman', file: 'team-woman.glb', source: 'team', roles: ['cashier-second', 'customer'] },
  { id: 'fb-woman', file: 'fallback/woman.glb', roles: ['cashier-second'] },
]});
ok(poisoned.rejected.includes('hijabi-x'), 'hijabi entry rejected');
ok(pickCharacter(poisoned.characters, 'cashier-second', 0).id === 'team-woman', 'team model preferred');
ok(pickCharacter(v.characters, 'cashier-second', 0).gender === 'female', 'second cashier = non-hijabi woman');
ok(pickCharacter(v.characters, 'nope', 1) !== null, 'unknown role falls back to customer pool');

// animation mapping: shoppers never run
ok(actorAnim({ moving: true, kind: 'normal', state: 'flee' }) === 'walk', 'flee walks, never runs');
ok(actorAnim({ moving: true, kind: 'trolley' }) === 'pushCart', 'trolley pushes cart');
ok(actorAnim({ moving: false, state: 'shelfWait' }) === 'pick', 'shelfWait picks');
ok(actorAnim({ moving: false, state: 'queue' }) === 'wait', 'queue waits');
ok(actorAnim({ moving: false, state: 'atCounter2' }) === 'pay', 'atCounter2 pays');
ok(actorAnim({ moving: false, state: 'leave' }) === 'idle', 'leave idle');
ok(workerAnim({ st: 'place' }) === 'stock', 'worker stocks');
ok(workerAnim({ moving: true, qty: 3 }) === 'carry', 'worker carries');
ok(workerAnim({ moving: true, qty: 0 }) === 'walk', 'worker walks');

// quality: Low kills shadows+reflection; Auto follows governor
const low = resolveQuality({ preset: 'low' }, 0);
ok(low.shadow === false && low.reflection === 0 && low.pixelCap === 1 && low.glbActors === 0, 'low: no shadow/reflection');
const ultra = resolveQuality({ preset: 'ultra' }, 3);
ok(ultra.shadow && ultra.shadowSize === 4096 && ultra.reflection === 2048, 'ultra max');
ok(resolveQuality({ preset: 'auto' }, 0).tier === 'high', 'auto q0 high');
ok(resolveQuality({ preset: 'auto' }, 3).tier === 'low', 'auto q3 low');
ok(resolveQuality({ preset: 'auto' }, 2).reflection === 0, 'auto q2 reflection off');
ok(resolveQuality(null, 0).preset === 'auto', 'missing gfx -> auto');

// shelf slots: visible count == stock exactly
for (const stock of [0, 1, 5, 6, 12, 18, 30, 47]) {
  ok(shelfUnitSlots(null, stock).length === stock, 'slots == stock ' + stock);
}
ok(shelfUnitSlots({ shelfSlots: (s) => Array.from({ length: s }, (_, i) => ({ tier: 0, dx: 0, dz: 0, k: 1, i })) }, 7).length === 7,
  'uses game shelfSlots when present');

// snapshot with a mock runtime: bays/sections/prices/cashiers/quality
const items = [{ id: 'bread', price: 10 }, { id: 'milk', price: 20 }];
const g = {
  bays: ['shelf', 'juice'], unplaced: [1], hold: null,
  slots: ['bread', null, 'milk', null],
  sec: [{ stock: 9 }, { stock: 0 }, { stock: 4 }, { stock: 0 }],
  prices: { bread: 12 }, store: { bread: 6, milk: 0 }, door: { bread: 0, milk: 12 },
  agents: { 7: { x: 1, z: 2, yaw: 0, phase: 0, moving: true, st: 'walk', qty: 0 } },
  courier: null, shopOpen: true, maint: {},
};
const mm = {
  g, ITEMS: items, X0: -20, X1: 20, Z0: -15, Z1: 15,
  stageRect: () => ({ x0: -20, z0: -15, x1: 2.8, z1: 0, stage: 0 }),
  storRect: () => ({ x0: -26.6, x1: -20, z0: -11, z1: -2, level: 0 }),
  bayPlaced: (gg, b) => b === 0, bayX: (b) => b * 3, bayZ: () => -5, bayA: () => 0,
  recvShelfP: () => [-24, 4],
  slotItem: (gg, s) => items.find((i) => i.id === gg.slots[s]) || null,
  secOf: (gg, s) => gg.sec[s],
  cashierAssignments: () => ({ main: { uid: 1 }, second: { uid: 2 } }),
  workers: () => [{ uid: 7, role: 'stocker' }, { uid: 1, role: 'cashier' }],
  actors: [{ id: 3, x: 0, z: 0, yaw: 0, state: 'queue', moving: false }],
  player: { x: 0, z: 0 }, look: {}, tillMode: false, clock: 5, fdt: 1 / 60,
  gfx: { preset: 'medium' }, qLevel: 0,
  v2Theme: () => ({ accent: '#123456', dark: '#000' }),
  v2Floor: () => ({ a: '#fff', b: '#eee' }),
  v2ShopName: () => 'محل اختبار',
  ensureV2: () => ({ custom: { decor: 1 }, dirt: [] }),
  lvl: () => 0,
};
const snap = snapshot(mm);
ok(snap.bays.length === 2, 'two bays');
ok(snap.bays[0].sections[0].stock === 9 && snap.bays[0].sections[0].price === 12, 'section stock+price from g');
ok(snap.bays[1].unplaced && snap.bays[1].x === -24 && snap.bays[1].a === Math.PI, 'unplaced bay at receiving yard');
ok(snap.workers.length === 1 && snap.workers[0].agent.x === 1, 'cashier excluded from workers');
ok(snap.cashierSecond.uid === 2, 'second cashier present');
ok(snap.quality.tier === 'medium' && snap.quality.reflection === 512, 'quality from gfx preset');
ok(snap.shopName === 'محل اختبار', 'custom shop name preserved');

// signatures change when inputs change (rebuild triggers)
const b1 = baySignature(snap), e1 = envSignature(snap, mm), c1 = cartonSignature(snap, mm);
g.sec[0].stock = 8;
ok(baySignature(snapshot(mm)) !== b1, 'bay sig changes with stock');
g.prices.bread = 15;
ok(envSignature(snapshot(mm), mm) !== e1, 'env sig changes with price (price board)');
g.store.bread = 12;
ok(cartonSignature(snapshot(mm), mm) !== c1, 'carton sig changes with storage');

console.log('test-three-adapter: ' + n + '/' + n + ' passed');
