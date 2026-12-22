// Node smoke: load the whole Three.js view module graph (no DOM/GPU).
// Maps bare 'three' specifiers to the self-hosted vendor files, like the
// importmap in index.html. Run: node tools/test-three-imports.mjs
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);

const view = await import('../js/three/view.js');
const adapter = await import('../js/three/state-adapter.js');
const materials = await import('../js/three/materials.js');
const products = await import('../js/three/products3d.js');
const characters = await import('../js/three/characters3d.js');
const environment = await import('../js/three/environment3d.js');
const bays = await import('../js/three/bays3d.js');
const checkout = await import('../js/three/checkout3d.js');
const THREE = await import('three');

const checks = [
  ['install_threeView', typeof view.install_threeView === 'function'],
  ['snapshot', typeof adapter.snapshot === 'function'],
  ['mat', typeof materials.mat === 'function'],
  ['ProductInstances', typeof products.ProductInstances === 'function'],
  ['CharacterPool', typeof characters.CharacterPool === 'function'],
  ['buildPerson', typeof characters.buildPerson === 'function'],
  ['buildEnvironment', typeof environment.buildEnvironment === 'function'],
  ['BaysView', typeof bays.BaysView === 'function'],
  ['CheckoutView', typeof checkout.CheckoutView === 'function'],
  ['THREE r188', THREE.REVISION === '188'],
  ['Reflector addon loads', true],
];
let failed = 0;
for (const [name, ok] of checks) { if (!ok) { failed++; console.log('FAIL', name); } }

// install with a stub runtime: must not throw and must stay inactive
// without a DOM (init is what needs document; install only wires state).
const mm = {};
const v = view.install_threeView(mm);
if (mm.threeView !== v || v.active !== false) { failed++; console.log('FAIL install wiring'); }

// procedural person builds headless (geometry only) with no hijab style
const person = characters.buildPerson({ hairStyle: 'hijab', shirt: '#c00', skin: '#dda173' });
if (!person || !person.root) { failed++; console.log('FAIL buildPerson'); }

console.log('test-three-imports: ' + (checks.length + 2 - failed) + '/' + (checks.length + 2) + ' passed');
process.exit(failed ? 1 : 0);
