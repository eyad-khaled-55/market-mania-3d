// v2-25 Phase 2 — Graphics Foundation: presets, feature switches, procedural
// texture atlas (own generated art, no external assets), material/UV helpers.
// Hybrid style per Eyad: textures only for floor / walls / product labels;
// everything else stays palette + recolor. Canvas ignores UV (flat color).
export function install_graphics(mmRuntime, glRuntime) {
  // preset table: qMin/qMax bound the adaptive qLevel governor.
  // low turns shadow + reflection OFF for real (passes skipped, shader gated).
  const PRESETS = {
    auto:   { qMin: 0, qMax: 3, shadow: true,  refl: true,  lamps: 12, tex: true,  shadowW: 0,    reflDiv: 0, aniso: 4 },
    low:    { qMin: 3, qMax: 3, shadow: false, refl: false, lamps: 6,  tex: false, shadowW: 0,    reflDiv: 0, aniso: 1 },
    medium: { qMin: 1, qMax: 2, shadow: true,  refl: true,  lamps: 10, tex: true,  shadowW: 1024, reflDiv: 3, aniso: 2 },
    high:   { qMin: 0, qMax: 1, shadow: true,  refl: true,  lamps: 12, tex: true,  shadowW: 2048, reflDiv: 2, aniso: 4 },
    ultra:  { qMin: 0, qMax: 0, shadow: true,  refl: true,  lamps: 12, tex: true,  shadowW: 4096, reflDiv: 1, aniso: 8 },
  };
  const ORDER = ['auto', 'low', 'medium', 'high', 'ultra'];
  const LABELS = { auto: 'تلقائي', low: 'منخفضة', medium: 'متوسطة', high: 'عالية', ultra: 'فائقة' };

  // Atlas layout: 512x512, 8x8 grid of 64px tiles.
  // tile 0 floor, 1 wall, 2 wainscot, 3 ceiling, 4..19 product-label patterns.
  const TILE = { floor: 0, wall: 1, wainscot: 2, ceiling: 3, label0: 4, labelCount: 16,
                 floorB: 20, concrete: 21, wallPanel: 22 }; // v2-25 phase3 environment tiles
  function labelTileFor(id) {
    let h = 2166136261; const s = String(id || '');
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return TILE.label0 + ((h >>> 0) % TILE.labelCount);
  }

  function resolve(name) {
    const p = PRESETS[name] ? name : 'auto';
    return Object.assign({ preset: p, label: LABELS[p] }, PRESETS[p]);
  }

  function applyPreset(name, save) {
    mmRuntime.gfx = resolve(name);
    if (mmRuntime.meta) mmRuntime.meta.gfx = { preset: mmRuntime.gfx.preset };
    if (typeof mmRuntime.qLevel === 'number') {
      const hi = Math.max(0, (mmRuntime.qLevels ? mmRuntime.qLevels.length : 4) - 1);
      mmRuntime.qLevel = Math.max(Math.min(mmRuntime.gfx.qMin, hi),
        Math.min(Math.min(mmRuntime.gfx.qMax, hi), mmRuntime.qLevel));
      if (mmRuntime.gfx.preset === 'low') mmRuntime.qLevel = hi;
      if (mmRuntime.gfx.preset === 'ultra') mmRuntime.qLevel = 0;
    }
    mmRuntime._resizeKey = '';
    if (save && mmRuntime.saveMeta) mmRuntime.saveMeta();
    if (mmRuntime.resize && mmRuntime.canvas) { try { mmRuntime.resize(); } catch (e) {} }
    return mmRuntime.gfx;
  }

  // ---- procedural atlas (deterministic, generated once, 0 precache bytes) ----
  function hash2(x, y) { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); return ((h ^ (h >>> 13)) >>> 0) / 4294967295; }
  function makeAtlasCanvas() {
    const S = 512, T = 64;
    const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
    const c = cv.getContext('2d');
    const tileXY = (t) => [(t % 8) * T, Math.floor(t / 8) * T];
    // luminance-first tiles: vertex color tints them, so palette recolor and
    // theme colors keep working exactly as before.
    const grain = (t, base, amp, scale) => {
      const [ox, oy] = tileXY(t);
      const img = c.createImageData(T, T);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const n = hash2(Math.floor(x / scale), Math.floor(y / scale)) * 0.6 +
                  hash2(x, y) * 0.4;
        const v = Math.max(0, Math.min(255, base + (n - 0.5) * amp));
        const i = (y * T + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      c.putImageData(img, ox, oy);
    };
    grain(TILE.floor, 238, 26, 3);
    { const [ox, oy] = tileXY(TILE.floor); // 2x2 checker luminance + speckle
      c.fillStyle = 'rgba(70,68,64,0.10)'; c.fillRect(ox + T/2, oy, T/2, T/2); c.fillRect(ox, oy + T/2, T/2, T/2);
      c.fillStyle = 'rgba(255,255,252,0.16)'; c.fillRect(ox, oy, T/2, T/2); c.fillRect(ox + T/2, oy + T/2, T/2, T/2);
      for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? 'rgba(90,88,84,0.20)' : 'rgba(255,255,255,0.22)';
        c.fillRect(ox + hash2(i, 31) * T, oy + hash2(i, 47) * T, 1.4, 1.4); }
      c.strokeStyle = 'rgba(90,88,84,0.55)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(ox + T/2, oy); c.lineTo(ox + T/2, oy + T);
      c.moveTo(ox, oy + T/2); c.lineTo(ox + T, oy + T/2); c.stroke(); }
    { // floor: grout border + soft veins
      const [ox, oy] = tileXY(TILE.floor);
      c.strokeStyle = 'rgba(90,88,84,0.85)'; c.lineWidth = 3;
      c.strokeRect(ox + 1.5, oy + 1.5, T - 3, T - 3);
      c.strokeStyle = 'rgba(150,148,142,0.35)'; c.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        let x = ox + hash2(i, 7) * T, y = oy;
        c.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (hash2(i, k) - 0.5) * 22; y += T / 4; c.lineTo(x, y); }
        c.stroke();
      }
    }
    grain(TILE.floorB, 231, 30, 3);
    { const [ox, oy] = tileXY(TILE.floorB);
      c.fillStyle = 'rgba(70,68,64,0.13)'; c.fillRect(ox, oy, T/2, T/2); c.fillRect(ox + T/2, oy + T/2, T/2, T/2);
      for (let i = 0; i < 110; i++) { c.fillStyle = i % 3 ? 'rgba(90,88,84,0.18)' : 'rgba(255,255,255,0.20)';
        c.fillRect(ox + hash2(i, 61) * T, oy + hash2(i, 71) * T, 1.4, 1.4); }
      c.strokeStyle = 'rgba(90,88,84,0.85)'; c.lineWidth = 3; c.strokeRect(ox + 1.5, oy + 1.5, T - 3, T - 3);
      c.strokeStyle = 'rgba(90,88,84,0.55)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(ox + T/2, oy); c.lineTo(ox + T/2, oy + T);
      c.moveTo(ox, oy + T/2); c.lineTo(ox + T, oy + T/2); c.stroke(); }
    grain(TILE.concrete, 222, 34, 4); // storage floor: sealed concrete
    { const [ox, oy] = tileXY(TILE.concrete);
      for (let i = 0; i < 130; i++) { c.fillStyle = i % 2 ? 'rgba(80,82,86,0.22)' : 'rgba(255,255,255,0.16)';
        c.fillRect(ox + hash2(i, 83) * T, oy + hash2(i, 97) * T, 1.6, 1.6); }
      c.strokeStyle = 'rgba(80,82,86,0.7)'; c.lineWidth = 2.4; c.strokeRect(ox + 1.2, oy + 1.2, T - 2.4, T - 2.4); }
    grain(TILE.wallPanel, 240, 12, 2); // wall panel: seams + shadow gap
    { const [ox, oy] = tileXY(TILE.wallPanel);
      c.fillStyle = 'rgba(110,108,102,0.4)'; c.fillRect(ox, oy, 2.4, T); c.fillRect(ox + T - 2.4, oy, 2.4, T);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(ox + 2.4, oy, 1.4, T);
      c.fillStyle = 'rgba(110,108,102,0.25)'; c.fillRect(ox, oy + T - 3, T, 3); }
    grain(TILE.wall, 242, 14, 2);
    { const [ox, oy] = tileXY(TILE.wall); // faint vertical panel seams
      c.fillStyle = 'rgba(120,118,112,0.28)'; c.fillRect(ox, oy, 2, T); c.fillRect(ox + T - 2, oy, 2, T); }
    grain(TILE.wainscot, 226, 20, 2);
    { const [ox, oy] = tileXY(TILE.wainscot);
      c.fillStyle = 'rgba(100,100,96,0.35)';
      for (let x = 0; x < T; x += 16) c.fillRect(ox + x, oy, 2, T); }
    grain(TILE.ceiling, 240, 10, 2);
    { const [ox, oy] = tileXY(TILE.ceiling);
      c.fillStyle = 'rgba(110,110,106,0.5)';
      for (let y = 8; y < T; y += 16) for (let x = 8; x < T; x += 16) { c.beginPath(); c.arc(ox + x, oy + y, 1.6, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(100,100,96,0.65)'; c.lineWidth = 3; c.strokeRect(ox + 1.5, oy + 1.5, T - 3, T - 3); }
    // 16 label patterns: white field, colored band/shapes, text-like bars.
    // Multiplied by product tint in shader -> distinct identity per product.
    const hues = ['#d64541', '#2a6fb0', '#2e9e5b', '#e8a13c', '#8e44ad', '#c06b2e', '#3f86b8', '#c2185b',
                  '#00897b', '#5d4037', '#3949ab', '#7cb342', '#fb8c00', '#6d4c41', '#00acc1', '#8e24aa'];
    for (let i = 0; i < TILE.labelCount; i++) {
      const t = TILE.label0 + i, [ox, oy] = tileXY(t), col = hues[i];
      c.fillStyle = '#f7f5ef'; c.fillRect(ox, oy, T, T);
      const kind = i % 4;
      c.fillStyle = col;
      if (kind === 0) { c.fillRect(ox, oy, T, 18); c.fillRect(ox, oy + T - 10, T, 10); }
      else if (kind === 1) { c.beginPath(); c.arc(ox + T / 2, oy + 24, 15, 0, 7); c.fill(); c.fillRect(ox, oy + T - 12, T, 12); }
      else if (kind === 2) { for (let x = -T; x < T; x += 16) { c.beginPath(); c.moveTo(ox + x, oy + T); c.lineTo(ox + x + 24, oy); c.lineTo(ox + x + 32, oy); c.lineTo(ox + x + 8, oy + T); c.fill(); } }
      else { c.fillRect(ox + 6, oy + 6, T - 12, 26); c.fillStyle = '#f7f5ef'; c.fillRect(ox + 12, oy + 12, T - 24, 14); }
      c.fillStyle = 'rgba(40,40,44,0.75)';
      const bars = 2 + (i % 3);
      for (let b = 0; b < bars; b++) c.fillRect(ox + 10, oy + 40 + b * 7, T - 20 - ((i + b) % 3) * 9, 3.5);
      c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 2; c.strokeRect(ox + 1, oy + 1, T - 2, T - 2);
    }
    return cv;
  }

  function ensureAtlas() {
    const gl = glRuntime.gl;
    if (!gl) return null;
    if (glRuntime.atlasTex) return glRuntime.atlasTex;
    try {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, makeAtlasCanvas());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      const ext = gl.getExtension('EXT_texture_filter_anisotropic');
      glRuntime.anisoMax = ext ? gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
      glRuntime.anisoExt = ext;
      glRuntime.atlasTex = tex;
      gl.activeTexture(gl.TEXTURE0);
      return tex;
    } catch (e) { glRuntime.atlasTex = null; return null; }
  }

  mmRuntime.GFX_PRESETS = ORDER;
  mmRuntime.GFX_LABELS = LABELS;
  mmRuntime.GFX_TILE = TILE;
  mmRuntime.gfxLabelTile = labelTileFor;
  mmRuntime.setGfxPreset = applyPreset;
  mmRuntime.gfx = resolve('auto');
  glRuntime.ensureAtlas = ensureAtlas;
  glRuntime.atlasTex = null;
  glRuntime.anisoMax = 1;

  return {
    init() {
      // meta is loaded in dom init (after engine init); re-apply saved preset
      // lazily on first frame via gfxSync, called from render-and-hud.
      mmRuntime.gfxSync = function () {
        if (mmRuntime._gfxSynced) return;
        mmRuntime._gfxSynced = true;
        const saved = mmRuntime.meta && mmRuntime.meta.gfx && mmRuntime.meta.gfx.preset;
        applyPreset(saved || 'auto', false);
      };
    },
  };
}
