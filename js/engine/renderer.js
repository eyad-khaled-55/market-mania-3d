// الرندرر والظلال والانعكاس والملصقات.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime وحالة المحرك الخاصة عبر glRuntime.
export function install_renderer(mmRuntime, glRuntime) {
  glRuntime.drawLabels = drawLabels;

const _lblPts = new Float32Array(8), _lblDep = new Float32Array(4);
function drawLabels(base, o, cw, ch) {
    glRuntime.gl.useProgram(glRuntime.sprProg);
    const P = glRuntime.U.p;
    glRuntime.gl.uniform2f(P.uScr, o.W, o.H);
    const Nn = 0.3, Fz = 90;
    glRuntime.gl.uniform4f(P.uProj, 0, 0, (Fz + Nn) / (Fz - Nn), -2 * Fz * Nn / (Fz - Nn));
    glRuntime.gl.uniform1i(P.uT, 2);
    glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE2);
    glRuntime.gl.blendFunc(glRuntime.gl.ONE, glRuntime.gl.ONE_MINUS_SRC_ALPHA);
    if (base) glRuntime.gl.disable(glRuntime.gl.DEPTH_TEST); else glRuntime.gl.enable(glRuntime.gl.DEPTH_TEST);
    glRuntime.gl.depthMask(false);
    for (const l of glRuntime.labels) {
      if (l.base !== base) continue;
      glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, l.e.tex);
      glRuntime.gl.uniform4f(P.uRect, l.x, l.y, l.w, l.h);
      glRuntime.gl.uniform1f(P.uPlanar, l.pts ? 1 : 0);
      if (l.pts) {
        const q0 = l.pts[2], q1 = l.pts[3], q2 = l.pts[0], q3 = l.pts[1];
        _lblPts[0] = q0.x; _lblPts[1] = q0.y; _lblPts[2] = q1.x; _lblPts[3] = q1.y;
        _lblPts[4] = q2.x; _lblPts[5] = q2.y; _lblPts[6] = q3.x; _lblPts[7] = q3.y;
        _lblDep[0] = Math.max(0.05, q0.d - 0.025); _lblDep[1] = Math.max(0.05, q1.d - 0.025);
        _lblDep[2] = Math.max(0.05, q2.d - 0.025); _lblDep[3] = Math.max(0.05, q3.d - 0.025);
        glRuntime.gl.uniform2fv(P['uPts[0]'], _lblPts);
        glRuntime.gl.uniform1fv(P['uDepths[0]'], _lblDep);
      }
      glRuntime.gl.uniform1f(P.uZ, Math.max(0.31, l.z));
      glRuntime.gl.uniform1f(P.uA, l.a);
      glRuntime.gl.drawArrays(glRuntime.gl.TRIANGLE_STRIP, 0, 4);
    }
    glRuntime.gl.blendFuncSeparate(glRuntime.gl.SRC_ALPHA, glRuntime.gl.ONE_MINUS_SRC_ALPHA, glRuntime.gl.ONE, glRuntime.gl.ONE_MINUS_SRC_ALPHA);
    glRuntime.gl.depthMask(true);
    glRuntime.gl.useProgram(glRuntime.progMain);
    glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE0);
  }

  return {
    init() {
glRuntime.R.render = function (o) {
    // o: {cam, W, H, dpr, LX0, X1, Z0, Z1, WALL_H}
    const cam = o.cam, W = o.W, H = o.H;
    const cw = glRuntime.cv.width, ch = glRuntime.cv.height;
    // upload
    glRuntime.gl.bindVertexArray(glRuntime.vao);
    glRuntime.gl.bindBuffer(glRuntime.gl.ARRAY_BUFFER, glRuntime.vbo);
    const vb = glRuntime.vn * 16;
    if (vb * 4 > glRuntime.vboCap) { glRuntime.vboCap = Math.max(vb * 4 * 1.5, 1 << 20); glRuntime.gl.bufferData(glRuntime.gl.ARRAY_BUFFER, glRuntime.vboCap, glRuntime.gl.DYNAMIC_DRAW); }
    glRuntime.gl.bufferSubData(glRuntime.gl.ARRAY_BUFFER, 0, glRuntime.V, 0, vb);
    // alpha faces sorted far→near
    glRuntime.alFaces.sort((a, b) => b.d - a.d);
    glRuntime.nAl = 0; for (const f of glRuntime.alFaces) { const cnt = (f.n - 2) * 3; if (glRuntime.nAl + cnt > glRuntime.iAl.length) { const t = new Uint32Array(Math.max(glRuntime.iAl.length * 2, glRuntime.nAl + cnt)); t.set(glRuntime.iAl); glRuntime.iAl = t; } for (let i = 1; i < f.n - 1; i++) { glRuntime.iAl[glRuntime.nAl++] = f.s; glRuntime.iAl[glRuntime.nAl++] = f.s + i; glRuntime.iAl[glRuntime.nAl++] = f.s + i + 1; } }
    const total = glRuntime.nFlat + glRuntime.nBase + glRuntime.nDyn + glRuntime.nAl;
    glRuntime.gl.bindBuffer(glRuntime.gl.ELEMENT_ARRAY_BUFFER, glRuntime.ebo);
    let idxUploadKB = 0;
    if (total * 4 > glRuntime.eboCap) { glRuntime.eboCap = Math.max(total * 4 * 1.5, 1 << 19); glRuntime.gl.bufferData(glRuntime.gl.ELEMENT_ARRAY_BUFFER, glRuntime.eboCap, glRuntime.gl.DYNAMIC_DRAW); glRuntime._idxHash = null; }
    // بصمة مزدوجة للفهارس: لو مطابقة لآخر رفع (كاميرا/مشهد ثابت، قوائم)
    // بنتخطى رفع ~0.5MB. الرؤوس بتترفع دايمًا لأنها بتتحرك.
    let h1 = 2166136261, h2 = 5381;
    const hashSeg = (arr, n) => { for (let i = 0; i < n; i++) { const v = arr[i]; h1 = Math.imul(h1 ^ v, 16777619); h2 = (Math.imul(h2, 33) ^ v) | 0; } };
    hashSeg(glRuntime.iFlat, glRuntime.nFlat); hashSeg(glRuntime.iBase, glRuntime.nBase);
    hashSeg(glRuntime.iDyn, glRuntime.nDyn); hashSeg(glRuntime.iAl, glRuntime.nAl);
    const idxKey = h1 + ':' + h2 + ':' + glRuntime.nFlat + ',' + glRuntime.nBase + ',' + glRuntime.nDyn + ',' + glRuntime.nAl;
    if (idxKey !== glRuntime._idxHash || total !== glRuntime._idxTotal) {
      glRuntime._idxHash = idxKey; glRuntime._idxTotal = total;
      idxUploadKB = Math.round(total * 4 / 1024);
      glRuntime.gl.bufferSubData(glRuntime.gl.ELEMENT_ARRAY_BUFFER, 0, glRuntime.iFlat, 0, glRuntime.nFlat);
      glRuntime.gl.bufferSubData(glRuntime.gl.ELEMENT_ARRAY_BUFFER, glRuntime.nFlat * 4, glRuntime.iBase, 0, glRuntime.nBase);
      glRuntime.gl.bufferSubData(glRuntime.gl.ELEMENT_ARRAY_BUFFER, (glRuntime.nFlat + glRuntime.nBase) * 4, glRuntime.iDyn, 0, glRuntime.nDyn);
      glRuntime.gl.bufferSubData(glRuntime.gl.ELEMENT_ARRAY_BUFFER, (glRuntime.nFlat + glRuntime.nBase + glRuntime.nDyn) * 4, glRuntime.iAl, 0, glRuntime.nAl);
    }
    const oF = 0, oB = glRuntime.nFlat, oD = glRuntime.nFlat + glRuntime.nBase, oA = glRuntime.nFlat + glRuntime.nBase + glRuntime.nDyn;
    // ---- light basis ----
    const dayK = Math.max(0, Math.min(1, o.day || 0));
    const toL = mmRuntime.norm([0.12 - dayK * 0.52, 1 - dayK * 0.20, 0.30]); // الشمس والظلال بيتحركوا مع ساعة المحل
    const lf = [-toL[0], -toL[1], -toL[2]];
    const lr = mmRuntime.norm(mmRuntime.cross(lf, [0, 0, 1])), lu = mmRuntime.cross(lr, lf);
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < 8; i++) {
      const p = [(i & 1) ? o.X1 + 0.5 : o.LX0 - 7.5, (i & 2) ? 5.2 : -0.1, (i & 4) ? o.Z1 + 2.0 : o.Z0 - 1.0];
      const c3 = [mmRuntime.dot(p, lr), mmRuntime.dot(p, lu), mmRuntime.dot(p, lf)];
      for (let k = 0; k < 3; k++) { if (c3[k] < mn[k]) mn[k] = c3[k]; if (c3[k] > mx[k]) mx[k] = c3[k]; }
    }
    const lmin = mn, linv = [2 / (mx[0] - mn[0]), 2 / (mx[1] - mn[1]), 2 / (mx[2] - mn[2])];
    // جودة متدهورة بس: ظل/انعكاس أصغر. q=0 زي ما هو حرفيًا.
    const qLev = o.q || 0;
    const gfx = o.gfx || { shadow: true, refl: true, lamps: 12, tex: true, shadowW: 0, reflDiv: 0, aniso: 4, preset: 'auto' };
    if (gfx.shadow) {
      if (gfx.shadowW) glRuntime.setShadowSize(gfx.shadowW, gfx.shadowW / 2);
      else if (qLev === 0) glRuntime.setShadowSize(2048, 1024);
      else if (qLev === 1) glRuntime.setShadowSize(1536, 768);
      else if (qLev === 2) glRuntime.setShadowSize(1024, 512);
      else glRuntime.setShadowSize(768, 384);
    }
    const reflDiv = gfx.reflDiv || (qLev >= 3 ? 4 : qLev === 2 ? 3 : 2);
    // ---- shadow pass (dyn opaque casters); low preset skips it entirely ----
    if (gfx.shadow) {
    glRuntime.gl.bindFramebuffer(glRuntime.gl.FRAMEBUFFER, glRuntime.shFbo);
    glRuntime.gl.viewport(0, 0, glRuntime.SH_W, glRuntime.SH_H);
    glRuntime.gl.disable(glRuntime.gl.BLEND); glRuntime.gl.enable(glRuntime.gl.DEPTH_TEST); glRuntime.gl.depthFunc(glRuntime.gl.LEQUAL); glRuntime.gl.depthMask(true);
    glRuntime.gl.colorMask(false, false, false, false);
    glRuntime.gl.clear(glRuntime.gl.DEPTH_BUFFER_BIT);
    glRuntime.gl.useProgram(glRuntime.progShadow);
    glRuntime.gl.uniform3fv(glRuntime.U.s.uLr, lr); glRuntime.gl.uniform3fv(glRuntime.U.s.uLu, lu); glRuntime.gl.uniform3fv(glRuntime.U.s.uLf, lf); glRuntime.gl.uniform3fv(glRuntime.U.s.uLmin, lmin); glRuntime.gl.uniform3fv(glRuntime.U.s.uLinv, linv);
    glRuntime.gl.enable(glRuntime.gl.POLYGON_OFFSET_FILL); glRuntime.gl.polygonOffset(2.0, 4.0);
    glRuntime.drawRange(oD, glRuntime.nDyn);
    glRuntime.gl.disable(glRuntime.gl.POLYGON_OFFSET_FILL);
    glRuntime.gl.colorMask(true, true, true, true);
    }
    // ---- common uniforms for main program ----
    glRuntime.gl.useProgram(glRuntime.progMain);
    const P = glRuntime.U.m;
    glRuntime.gl.uniform3fv(P.uLr, lr); glRuntime.gl.uniform3fv(P.uLu, lu); glRuntime.gl.uniform3fv(P.uLf, lf); glRuntime.gl.uniform3fv(P.uLmin, lmin); glRuntime.gl.uniform3fv(P.uLinv, linv);
    glRuntime.gl.uniform3fv(P.uToL, toL);
    if (P.uShTexel) glRuntime.gl.uniform2f(P.uShTexel, 1 / glRuntime.SH_W, 1 / glRuntime.SH_H);
    glRuntime.gl.uniform4f(P.uBox, o.LX0, o.X1, o.Z0, o.Z1);
    glRuntime.gl.uniform3fv(P.uFog, glRuntime.FOGC);
    glRuntime.lampData.fill(0); o.lamps.slice(0, gfx.lamps || 12).forEach((l, i) => glRuntime.lampData.set(l, i * 4));
    glRuntime.gl.uniform4fv(P.uLamp, glRuntime.lampData);
    glRuntime.gl.uniform1i(P.uNL, Math.min(gfx.lamps || 12, o.lamps.length));
    if (P.uFeat) glRuntime.gl.uniform4f(P.uFeat, gfx.shadow ? 1 : 0, gfx.refl ? 1 : 0, gfx.tex ? 1 : 0, 0);
    if (P.uAtlas) { glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE3); const at = gfx.tex && glRuntime.ensureAtlas ? glRuntime.ensureAtlas() : null; glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, at || glRuntime.dummyTex); if (at && glRuntime.anisoExt) glRuntime.gl.texParameterf(glRuntime.gl.TEXTURE_2D, glRuntime.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(gfx.aniso || 1, glRuntime.anisoMax || 1)); glRuntime.gl.uniform1i(P.uAtlas, 3); glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE0); }
    glRuntime.gl.uniform1f(P.uExp, 1.02);
    glRuntime.gl.uniform1f(P.uTime, o.time || 0);
    glRuntime.gl.uniform1f(P.uDay, Math.max(0, Math.min(1, o.day || 0)));
    glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE0); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, glRuntime.shTex); glRuntime.gl.uniform1i(P.uSh, 0);
    glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE1); glRuntime.gl.uniform1i(P.uRef, 1);
    glRuntime.gl.blendFuncSeparate(glRuntime.gl.SRC_ALPHA, glRuntime.gl.ONE_MINUS_SRC_ALPHA, glRuntime.gl.ONE, glRuntime.gl.ONE_MINUS_SRC_ALPHA);
    // ---- reflection pass (half res); low preset skips it entirely ----
    if (gfx.refl) {
    const rw = Math.max(64, Math.floor(cw / reflDiv)), rh = Math.max(64, Math.floor(ch / reflDiv));
    glRuntime.ensureRef(rw, rh);
    glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE1); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, glRuntime.dummyTex); glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE0);
    glRuntime.gl.bindFramebuffer(glRuntime.gl.FRAMEBUFFER, glRuntime.rfFbo);
    glRuntime.gl.viewport(0, 0, rw, rh);
    glRuntime.gl.clearColor(0, 0, 0, 0); glRuntime.gl.clearDepth(1); glRuntime.gl.depthMask(true); glRuntime.gl.disable(glRuntime.gl.DEPTH_TEST);
    glRuntime.gl.clear(glRuntime.gl.COLOR_BUFFER_BIT | glRuntime.gl.DEPTH_BUFFER_BIT);
    glRuntime.bindCam(P, cam, W, H, -1);
    glRuntime.gl.uniform2f(P.uRes, rw, rh);
    glRuntime.gl.enable(glRuntime.gl.BLEND);
    glRuntime.drawRange(oB, glRuntime.nBase);
    glRuntime.gl.enable(glRuntime.gl.DEPTH_TEST); glRuntime.gl.clear(glRuntime.gl.DEPTH_BUFFER_BIT);
    glRuntime.gl.disable(glRuntime.gl.BLEND);
    glRuntime.drawRange(oD, glRuntime.nDyn);
    }
    // ---- main pass ----
    glRuntime.gl.bindFramebuffer(glRuntime.gl.FRAMEBUFFER, null);
    glRuntime.gl.viewport(0, 0, cw, ch);
    glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE1); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, gfx.refl ? glRuntime.rfTex : glRuntime.dummyTex);
    glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE0); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, glRuntime.shTex);
    glRuntime.bindCam(P, cam, W, H, 1);
    glRuntime.gl.uniform2f(P.uRes, cw, ch);
    glRuntime.gl.clearColor(0.729, 0.871, 0.969, 1);
    glRuntime.gl.depthMask(true); glRuntime.gl.disable(glRuntime.gl.DEPTH_TEST);
    glRuntime.gl.clear(glRuntime.gl.COLOR_BUFFER_BIT | glRuntime.gl.DEPTH_BUFFER_BIT);
    glRuntime.gl.enable(glRuntime.gl.BLEND);
    glRuntime.drawRange(oF, glRuntime.nFlat);
    glRuntime.drawRange(oB, glRuntime.nBase);
    drawLabels(true, o, cw, ch);
    glRuntime.gl.clear(glRuntime.gl.DEPTH_BUFFER_BIT);
    glRuntime.gl.enable(glRuntime.gl.DEPTH_TEST); glRuntime.gl.disable(glRuntime.gl.BLEND);
    glRuntime.gl.useProgram(glRuntime.progMain);
    glRuntime.drawRange(oD, glRuntime.nDyn);
    glRuntime.gl.enable(glRuntime.gl.BLEND); glRuntime.gl.depthMask(false);
    glRuntime.drawRange(oA, glRuntime.nAl);
    glRuntime.gl.depthMask(true);
    drawLabels(false, o, cw, ch);
    glRuntime.gl.disable(glRuntime.gl.BLEND);
    glRuntime.R.dbg = { verts: glRuntime.vn, idx: total, flat: glRuntime.nFlat / 3, base: glRuntime.nBase / 3, dyn: glRuntime.nDyn / 3, al: glRuntime.nAl / 3, labels: glRuntime.labels.length,
      vertUploadKB: Math.round(vb * 4 / 1024), idxUploadKB: idxUploadKB,
      shadowW: gfx.shadow ? glRuntime.SH_W : 0, shadowH: gfx.shadow ? glRuntime.SH_H : 0, reflDiv: gfx.refl ? reflDiv : 0, texCache: glRuntime.texCache.size, gfx: gfx.preset || 'auto', shadowPass: !!gfx.shadow, reflPass: !!gfx.refl, lamps: Math.min(gfx.lamps || 12, o.lamps.length) };
  };
    },
  };
}
