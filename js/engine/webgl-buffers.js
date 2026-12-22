// تجميع الرؤوس والفهارس والأوجه.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime وحالة المحرك الخاصة عبر glRuntime.
export function install_glBuffers(mmRuntime, glRuntime) {
  glRuntime.growV = growV;
  glRuntime.pushIdx = pushIdx;

function growV(n) { if ((glRuntime.vn + n) * 16 > glRuntime.V.length) { const nv = new Float32Array(Math.max(glRuntime.V.length * 2, (glRuntime.vn + n) * 16 + 16000)); nv.set(glRuntime.V.subarray(0, glRuntime.vn * 16)); glRuntime.V = nv; } }

function pushIdx(kind, a, n) {
    // fan triangulation
    const cnt = (n - 2) * 3;
    if (kind === 0) { if (glRuntime.nFlat + cnt > glRuntime.iFlat.length) { const t = new Uint32Array(Math.max(glRuntime.iFlat.length * 2, glRuntime.nFlat + cnt)); t.set(glRuntime.iFlat); glRuntime.iFlat = t; } for (let i = 1; i < n - 1; i++) { glRuntime.iFlat[glRuntime.nFlat++] = a; glRuntime.iFlat[glRuntime.nFlat++] = a + i; glRuntime.iFlat[glRuntime.nFlat++] = a + i + 1; } }
    else if (kind === 1) { if (glRuntime.nBase + cnt > glRuntime.iBase.length) { const t = new Uint32Array(Math.max(glRuntime.iBase.length * 2, glRuntime.nBase + cnt)); t.set(glRuntime.iBase); glRuntime.iBase = t; } for (let i = 1; i < n - 1; i++) { glRuntime.iBase[glRuntime.nBase++] = a; glRuntime.iBase[glRuntime.nBase++] = a + i; glRuntime.iBase[glRuntime.nBase++] = a + i + 1; } }
    else if (kind === 2) { if (glRuntime.nDyn + cnt > glRuntime.iDyn.length) { const t = new Uint32Array(Math.max(glRuntime.iDyn.length * 2, glRuntime.nDyn + cnt)); t.set(glRuntime.iDyn); glRuntime.iDyn = t; } for (let i = 1; i < n - 1; i++) { glRuntime.iDyn[glRuntime.nDyn++] = a; glRuntime.iDyn[glRuntime.nDyn++] = a + i; glRuntime.iDyn[glRuntime.nDyn++] = a + i + 1; } }
  }

  return {
    init() {
    const { rgbOf } = mmRuntime;
glRuntime.UP = [0, 1, 0];
// wp: world polygon, col: [r,g,b] 0-255, opt: face options
  glRuntime.R.pushF = function (wp, nrm, col, L, opt, base, flat, depth) {
    const n = wp.length;
    growV(n);
    const c = rgbOf(col);
    const nn = nrm || glRuntime.UP;
    let a = opt.alpha === undefined ? 1 : opt.alpha;
    let em = opt.emis || 0;
    if (L && L[1] > 1.25 && !opt.alpha) em = Math.max(em, 0.9);
    let mat = opt.mat || 0;
    // v2-25 foundation: opt.tex = atlas tile -> mat 5+tile; low preset (tex off)
    // degrades to flat palette color, same as Canvas.
    const gfx = mmRuntime.gfx;
    if (opt.tex !== undefined && opt.tex !== null) mat = (!gfx || gfx.tex) ? 5 + opt.tex : 0;
    if (!mat) {
      if (opt.unlit) mat = 3;
      else if (a < 0.6 || (c[2] - c[0] >= 5 && Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) <= 42 && Math.max(c[0], c[1], c[2]) > 110)) mat = 2;
    }
    const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    const start = glRuntime.vn;
    let o = glRuntime.vn * 16;
    const rough = opt.rough === undefined ? -1 : opt.rough;
    const metal = opt.metal || 0;
    for (let i = 0; i < n; i++) {
      const p = wp[i];
      glRuntime.V[o++] = p[0]; glRuntime.V[o++] = p[1]; glRuntime.V[o++] = p[2];
      glRuntime.V[o++] = nn[0]; glRuntime.V[o++] = nn[1]; glRuntime.V[o++] = nn[2];
      glRuntime.V[o++] = r; glRuntime.V[o++] = g; glRuntime.V[o++] = b; glRuntime.V[o++] = a;
      glRuntime.V[o++] = rough; glRuntime.V[o++] = em; glRuntime.V[o++] = mat; glRuntime.V[o++] = metal;
      // UV: explicit opt.uv[i], else world-planar for floor/walls, else 0..1 fan
      let u = 0, v = 0;
      if (opt.uv && opt.uv[i]) { u = opt.uv[i][0]; v = opt.uv[i][1]; }
      else if (opt.uvWorld) { const s = opt.uvWorld; u = (Math.abs(nn[1]) > 0.5 ? p[0] : (Math.abs(nn[0]) > Math.abs(nn[2]) ? p[2] : p[0])) * s; v = (Math.abs(nn[1]) > 0.5 ? p[2] : p[1]) * s; }
      else if (n === 4) { u = (i === 1 || i === 2) ? 1 : 0; v = i >= 2 ? 1 : 0; }
      glRuntime.V[o++] = u; glRuntime.V[o++] = v;
    }
    glRuntime.vn += n;
    if (flat) pushIdx(0, start, n);
    else if (base) pushIdx(1, start, n);
    else if (a < 1) {
      let af = glRuntime.alPool[glRuntime.alN];
      if (!af) { af = { d: 0, s: 0, n: 0 }; glRuntime.alPool.push(af); }
      glRuntime.alN++; af.d = depth; af.s = start; af.n = n;
      glRuntime.alFaces.push(af);
    }
    else pushIdx(2, start, n);
  };
    },
  };
}
