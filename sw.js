// ماركت مانيا — service worker. All paths are relative to this file,
// so the game works at a domain root OR any subpath (e.g. /market-mania/).
// Bump CACHE on every release that changes ANY precached file (index, css, js, icons):
// cache-first serving means an unbumped release would keep serving the old code.
const CACHE = 'market-mania-v2-28-cinematic';
const PRECACHE = [
  './index.html',
  './manifest.webmanifest',
  './css/game.css',
  './js/audio/audio.js',
  './js/controls/display.js',
  './js/controls/input.js',
  './js/core/dom-and-meta.js',
  './js/core/game-state.js',
  './js/core/loop-and-hooks.js',
  './js/core/math.js',
  './js/core/runtime.js',
  './js/core/save.js',
  './js/data/catalog-and-bays.js',
  './js/data/config.js',
  './js/data/store-layout.js',
  './js/data/suppliers-data.js',
  './js/data/town-data.js',
  './js/engine/camera.js',
  './js/engine/canvas-fallback.js',
  './js/engine/geometry.js',
  './js/engine/graphics-foundation.js',
  './js/engine/lighting.js',
  './js/engine/renderer.js',
  './js/engine/shaders.js',
  './js/engine/webgl-buffers.js',
  './js/engine/webgl-camera.js',
  './js/engine/webgl-init.js',
  './js/engine/webgl-state.js',
  './js/engine/webgl-textures.js',
  './js/main.js',
  './js/scene/checkout-scene.js',
  './js/scene/environment.js',
  './js/scene/first-person.js',
  './js/scene/model-data.js',
  './js/scene/models.js',
  './js/scene/people.js',
  './js/scene/products.js',
  './js/scene/render-and-hud.js',
  './js/scene/street-and-doors.js',
  './js/scene/text-and-icons.js',
  './js/scene/town-scene.js',
  './js/systems/checkout-input.js',
  './js/systems/checkout.js',
  './js/systems/cleanliness.js',
  './js/systems/customers.js',
  './js/systems/days.js',
  './js/systems/economy.js',
  './js/systems/employees-roster.js',
  './js/systems/employees.js',
  './js/systems/events-and-courier.js',
  './js/systems/goals-and-tutorial.js',
  './js/systems/inventory.js',
  './js/systems/maintenance.js',
  './js/systems/modes.js',
  './js/systems/navigation.js',
  './js/systems/online-orders.js',
  './js/systems/progression.js',
  './js/systems/reputation.js',
  './js/systems/shelves-and-aim.js',
  './js/systems/simulation.js',
  './js/systems/store-actions.js',
  './js/systems/suppliers.js',
  './js/systems/town-tick.js',
  './js/systems/upgrades.js',
  './js/systems/weather.js',
  './js/ui/management/accounts.js',
  './js/ui/management/catalog.js',
  './js/ui/management/index.js',
  './js/ui/management/ordering.js',
  './js/ui/management/shelves.js',
  './js/ui/management/suppliers.js',
  './js/ui/management/workers.js',
  './js/ui/menus.js',
  './js/ui/shop-ui.js',
  './js/ui/town-ui.js',
  './js/ui/ui-state.js',
  './js/three/state-adapter.js',
  './js/three/materials.js',
  './js/three/products3d.js',
  './js/three/characters3d.js',
  './js/three/environment3d.js',
  './js/three/bays3d.js',
  './js/three/checkout3d.js',
  './js/three/view.js',
  './js/three/supermarket-model.js',
  './js/three/cinematic.js',
  './assets/supermarket-facade.glb',
  './vendor/three.module.js',
  './vendor/three.core.js',
  './vendor/THREE-LICENSE-MIT.txt',
  './vendor/addons/loaders/GLTFLoader.js',
  './vendor/addons/utils/SkeletonUtils.js',
  './vendor/addons/utils/BufferGeometryUtils.js',
  './vendor/addons/environments/RoomEnvironment.js',
  './vendor/addons/objects/Reflector.js',
  './assets/textures/floor_tiles_06_diff_1k.jpg',
  './assets/textures/floor_tiles_06_nor_gl_1k.jpg',
  './assets/textures/floor_tiles_06_arm_1k.jpg',
  './assets/textures/plastered_wall_02_diff_1k.jpg',
  './assets/textures/plastered_wall_02_nor_gl_1k.jpg',
  './assets/textures/plastered_wall_02_arm_1k.jpg',
  './assets/characters/manifest.json',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    // Delete only OUR old caches; other projects on the same origin keep theirs.
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('market-mania-')).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // game has no external requests

  if (req.mode === 'navigate') {
    // Network-first so players get updates; cached game when offline.
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return res; }
          // رد غير ناجح (404/500 من الاستضافة) زي انقطاع الشبكة: اللعبة من الكاش
          return caches.match('./index.html', { ignoreSearch: true }).then((hit) => hit || res);
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Cache-first for CSS/ES modules/manifest/icons (versioned by CACHE name).
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) =>
      hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
    )
  );
});
