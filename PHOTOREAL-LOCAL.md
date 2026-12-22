# Market Mania v2-25 — Photoreal Three.js layer (LOCAL ONLY, unpublished)

Built 2026-12-22 on Eyad's approval «كمل باقى البروموت وشيل المحجبه خالص».
Base: copy of `market-mania-3d-v225-phase7-local`. The published v2-24,
all backups and `~/workspace/your_files/market-mania-3d` were not touched.
Nothing here is published or pushed.

## Run / test

```bash
cd ~/workspace/your_files/market-mania-3d-v225-photoreal-local
python3 -m http.server 8931
# open http://127.0.0.1:8931/            (Three.js photoreal view)
# open http://127.0.0.1:8931/?three=0    (previous WebGL2/Canvas view)

node tools/test-three-adapter.mjs   # 45 checks: adapter/manifest/quality
node tools/test-three-imports.mjs   # 13 checks: module graph loads headless
node tools/test-three-scene.mjs     # 13 checks: full scene builds, units == stock
for f in $(find js vendor -name '*.js') sw.js; do node --check "$f"; done
```

## Architecture

- `js/three/state-adapter.js` — pure reader: `snapshot(mmRuntime)` returns
  plain view data (actors/bays/sections/till/workers/cashiers/quality).
  Never writes gameplay state. Node-testable.
- `js/three/view.js` — renderer/scene/camera/lights/quality/reflection;
  rebuilds layers only when signatures change; camera follows the game's
  own `FPV` pose (player/yaw/pitch, tillMode blend, overview), so the
  projection matches `tillHit` exactly.
- `js/three/environment3d.js` — PBR floor/walls, ceiling/lamps, gate +
  facade + street, storage annex, decor, doors, dirt.
- `js/three/bays3d.js` — instanced metal shelf gondolas + glass fridges,
  header signs, live price tags, instanced products with visible count
  exactly equal to section stock; storage/receiving cartons.
- `js/three/products3d.js` — 100 product identities (21 shape families)
  with generated Arabic canvas labels; instanced per item.
- `js/three/checkout3d.js` — both tills + management desk. Belt units use
  `mm.tillUnitLayout` (the same layout the touch ray uses); POS/PC screens
  are the game's own `screenCanvas` as a texture on the regQuad/pcQuad
  planes. Scanner/beam/drawer/receipt/printer/payment terminal/keyboard/
  customer display included.
- `js/three/characters3d.js` — GLB characters from
  `assets/characters/manifest.json` (team models first, PoC
  custom-ara-fixed fallback), cloned + clip-blended, walk scrubbed by
  game phase (calm walk, never run); procedural articulated person for
  Low/far/pre-load with full colour/hair variety, basket/cart/carry props.
- `js/three/materials.js` — shared PBR/canvas materials, label/sign/tag/
  carton texture generators, Low-quality PBR switch.

Integration is minimal: importmap in `index.html`, one module + init in
`js/main.js`, one overlay branch in `js/scene/render-and-hud.js`. The
original 2D canvas stays on top (transparent) with bubbles/floats/aim/
hands/guide/HUD and **all original input** — clicking belt products still
goes through `tillClick → scanUnit/payWith/changeAct`; touch, keyboard
and pointer-lock are unchanged. A read-only raycast only highlights the
hovered belt unit. If Three/WebGL init fails, or with `?three=0`, the
previous renderer runs untouched.

## No hijabi character (owner decision 2026-12-22)

- LOOKS entries that were hijabi are now long/bun/pony hair; the second
  cashier is a woman with long visible hair in both renderers.
- `people.js` hijab drawing branch and `VEILS` removed; legacy
  `hairStyle:'hijab'` values map to `'long'`.
- Manifest entries mentioning hijab/veil/headscarf are rejected at load;
  no hijabi GLB is in the tree.

## Quality (existing gfx setting)

Low/Medium/High/Ultra + Auto (fps governor qLevel): shadow map
off/1024/2048/4096, real floor Reflector off/512/1024/2048, pixelRatio
cap 1/1.5/2/2, anisotropy, PBR maps off on Low, GLB actor budget
0/10/16/24 (nearest first, cashiers priority), environment IBL intensity.
Low really disables shadows and reflections.

## PWA

`sw.js` cache `market-mania-v2-25-photoreal-local`, precache extended
with the view modules, vendor Three.js, textures, manifest and fallback
GLBs (107 entries, all verified present + HTTP 200 locally).
`manifest.webmanifest` unchanged. Precache is ~15 MB heavier (GLBs +
Three.js + textures) — acceptable locally; revisit before any publish.

## Character manifest interface (for the parallel team)

Drop CC0 GLBs in `assets/characters/` and add entries to
`manifest.json`: `id`, `file`, `source:"team"`, `roles`
(customer/customer-elder/customer-kid/cashier-main/cashier-second/
worker/courier), `gender`, `age`, `heightM`, `facing:"+Z"`, `clips`
mapping idle/walk/pick/stock/scan/pay/wait/carry/pushCart/talk to clip
names in the GLB. Team entries win over fallback automatically.

## Explicit limitations (not verified)

- **No real browser/GPU test in this environment** (no Chromium/puppeteer
  available): verified by syntax check (89 JS files), Node harnesses
  (45+13+13 checks, full scene graph builds headless: 939 meshes,
  product units == stock), and local HTTP 200 for 109 files.
- Unverified visually: till screen/belt alignment with touch, GLB
  orientation/scale and arm-overlay poses, Reflector cost/artifacts,
  shadow acne, transparency sorting, portrait rotation, pointer lock,
  mobile FPS/heat, PWA offline install. Eyad's device verdict is the gate.
- GLB outfits are fixed per model (apron/cap overlays only); full outfit
  variety exists on the procedural path (Low/far/pre-load).
- Fallback GLBs are temporary PoC characters, not final CC0 team models.
