// Node harness for v2-28 cinematic layer (stub canvas, no GPU).
// Run: node tools/test-three-cinematic.mjs
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);
const ctxStub = new Proxy({}, {
  get: (t, k) => {
    if (k === 'measureText') return () => ({ width: 40 });
    if (k === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (typeof k === 'string') return t[k] !== undefined ? t[k] : () => {};
    return undefined;
  },
  set: (t, k, v) => { t[k] = v; return true; },
});
const elStub = () => ({ width: 0, height: 0, getContext: () => ctxStub, style: {},
  addEventListener() {}, removeEventListener() {}, setAttribute() {} });
globalThis.document = { createElement: elStub, createElementNS: elStub };

const { buildCinematic } = await import('../js/three/cinematic.js');
const mm = { X0: -20, X1: 20, Z0: -15, Z1: 15, GATE: { x: 0, half: 2.4, h: 3.1 } };
const cine = buildCinematic(mm);
let passed = 0, total = 0;
const ok = (cond, name) => { total++; if (cond) passed++; else console.error('FAIL', name); };

const st = cine.stats();
ok(st.banners === 2, 'two cloth banners');
ok(st.shafts === 3, 'three light shafts');
ok(st.sssMaterials === 3, 'three SSS-approx materials');

let meshes = 0, points = 0;
cine.group.traverse((o) => { if (o.isMesh) meshes++; if (o.isPoints) points++; });
ok(meshes > 40, 'cinematic meshes built: ' + meshes);
ok(points === 1, 'one dust particle system');

// displaced sidewalk: real vertex height variation, bounded
const walk = cine.group.children[0];
const wp = walk.geometry.attributes.position;
let mn = 1e9, mx = -1e9;
for (let i = 0; i < wp.count; i++) { mn = Math.min(mn, wp.getZ(i)); mx = Math.max(mx, wp.getZ(i)); }
ok(mx - mn > 0.005 && mx <= 0.017, 'sidewalk displacement range ' + (mx - mn).toFixed(4));
ok(!!walk.material.normalMap && !!walk.material.roughnessMap, 'sidewalk normal+roughness maps');

// quality scaling
for (const [tier, dust] of [['low', 0], ['medium', 250], ['high', 600], ['ultra', 1000]]) {
  cine.setQuality(tier);
  ok(cine.stats().dust === dust, tier + ' dust=' + dust);
}
cine.setQuality('low');
let shaftVisible = false;
cine.group.traverse((o) => { if (o.isMesh && o.material && o.material.blending === 2 && o.visible) shaftVisible = true; });
ok(!shaftVisible, 'low: light shafts off');

// cloth actually waves
cine.setQuality('high');
cine.update(1.0, 0.8, 0.016);
let maxZ = 0;
cine.group.traverse((o) => {
  if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' &&
      o.geometry.parameters.width === 0.78) {
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) maxZ = Math.max(maxZ, Math.abs(p.getZ(i)));
  }
});
ok(maxZ > 0.01, 'cloth vertex wave amplitude ' + maxZ.toFixed(3));

console.log(`test-three-cinematic: ${passed}/${total} passed (meshes=${meshes})`);
process.exit(passed === total ? 0 : 1);
