// Node loader mirroring index.html importmap for headless tests only.
export async function resolve(specifier, context, next) {
  if (specifier === 'three') {
    return { url: new URL('../vendor/three.module.js', import.meta.url).href, shortCircuit: true };
  }
  if (specifier.startsWith('three/addons/')) {
    return { url: new URL('../vendor/addons/' + specifier.slice('three/addons/'.length), import.meta.url).href, shortCircuit: true };
  }
  return next(specifier, context);
}
