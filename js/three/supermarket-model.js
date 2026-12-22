// Owner-supplied supermarket.glb (2026-12-22), extracted to the parts that
// can live in the playable world without replacing dynamic systems:
// glass facade (gate opening cut), striped awning, produce crate, trees,
// street lamps and two parked cars. The source model's fixed interior
// shelves/checkouts/ground were not imported, so expansion, storage,
// checkout, stock, customization and saves stay exactly as they were.
// Coordinates are baked into the GLB (north facade + street).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function loadSupermarketModel(scene) {
  const loader = new GLTFLoader();
  return loader.loadAsync('assets/supermarket-facade.glb').then((gltf) => {
    gltf.scene.name = 'owner-supermarket-facade';
    gltf.scene.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    scene.add(gltf.scene);
    return gltf.scene;
  }).catch((e) => {
    console.warn('[supermarket-model] load failed:', e && e.message || e);
    return null;
  });
}
