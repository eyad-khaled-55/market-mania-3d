# Asset Credits — Market Mania 3D

Third-party 3D models converted offline (`tools/glb2mm.py`) and embedded as
quantized geometry in `js/scene/model-data.js`. Raw model files are **not**
redistributed and are not part of this repository.

## Pocket Diorama — Low Poly Supermarket Kit (Free Sampler)

- https://pocketdiorama.itch.io/low-poly-supermarket-kit-free-sampler
- License: free to use in personal and commercial projects; modification
  allowed; credit welcome but not required; do not resell or redistribute
  the model files themselves.
- Used: shopper and cashier characters with animations (Idle, Walk, Run,
  Wave, Talk, PushCart, Scan, Stock, Pick, Wait, Pay, Carry), checkout
  counter, milk carton, tomato can, soda can, cereal box, chips bag,
  apple, bread. Colors are recolored at runtime per character/product.

## reodesuxz — Low Poly Supermarket Pack

- https://reodesuxz.itch.io/low-poly-supermarket-pack
- License: free for personal and commercial projects; modification allowed;
  no attribution required (credit appreciated); do not resell or
  redistribute the asset files.
- Used: grocery shelf frame and fridge case frame (baked-in goods stripped
  during conversion so shelves show real stock only), shopping cart,
  shopping basket.

## v2-25 photoreal local layer (2026-12-22, unpublished)

- Three.js 0.188.0 — MIT, self-hosted in `vendor/` (see
  `vendor/THREE-LICENSE-MIT.txt`); addons GLTFLoader/SkeletonUtils/
  BufferGeometryUtils/RoomEnvironment/Reflector from the same release.
- Poly Haven PBR textures `floor_tiles_06` + `plastered_wall_02` (1K
  diff/normal/ARM) — CC0 (https://polyhaven.com/license), copied
  unmodified from the photoreal PoC, in `assets/textures/`.
- Fallback character GLBs in `assets/characters/fallback/`
  (hero2/woman/elder/teen) — custom characters generated for this
  project in the photoreal PoC (`custom-ara-fixed`, Ara generation,
  face-fix pass 2026-12-22); temporary fallback until team CC0 models
  land via `assets/characters/manifest.json`. No hijabi model is
  included or loadable (rejected in the adapter, owner decision).
- Product labels, signs, price tags, carton art: generated locally at
  runtime with canvas textures (Arabic text + item colour/emoji).

## v2-26 owner-supplied supermarket model (2026-12-22)

- `assets/supermarket-facade.glb` — extracted and optimized (3.2 MB source
  to ~115 KB, 1,415 triangles) from `supermarket.glb` supplied by the game
  owner for use in this game. Used parts: glass facade with gate opening,
  striped awning, produce crate, trees, street lamps, two parked cars.
  The source fixed interior/ground were not imported.
