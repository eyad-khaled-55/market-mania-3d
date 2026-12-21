// خامات الملصقات والشاشات.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime وحالة المحرك الخاصة عبر glRuntime.
export function install_glTextures(mmRuntime, glRuntime) {
  glRuntime.labelTex = labelTex;
  glRuntime.evictLabels = evictLabels;

// طرد LRU لحد limit، من غير ما نمس خامة مستخدمة في ملصقات الإطار الحالي
// (كانت بتتمسح وتترسم سودا/فاضية إطار). لو الكل مستخدم الكاش بيعدي الحد
// مؤقتًا وبيتنضف في بداية الإطار اللي بعده.
function evictLabels(limit) {
  if (glRuntime.texCache.size <= limit) return;
  const inUse = new Set();
  for (const l of glRuntime.labels) inUse.add(l.e);
  for (const [key, e] of glRuntime.texCache) {
    if (glRuntime.texCache.size <= limit) break;
    if (inUse.has(e)) continue;
    if (glRuntime.gl) glRuntime.gl.deleteTexture(e.tex);
    glRuntime.texCache.delete(key);
  }
}

function labelTex(kind, text, color, bold, size) {
    const { drawIcon } = mmRuntime;
    let bk = glRuntime.BUCK[glRuntime.BUCK.length - 1]; for (let i = 0; i < glRuntime.BUCK.length; i++) if (glRuntime.BUCK[i] >= size * 0.92) { bk = glRuntime.BUCK[i]; break; }
    const key = kind + '|' + text + '|' + color + '|' + bold + '|' + bk;
    let e = glRuntime.texCache.get(key);
    if (e) { glRuntime.texCache.delete(key); glRuntime.texCache.set(key, e); return e; }
    const S = 1.6; const c = document.createElement('canvas'); const x = c.getContext('2d');
    if (kind === 'icon') {
      const px = Math.round(bk * 1.3 * S); c.width = c.height = Math.max(8, px);
      x.scale(S, S); drawIcon(x, text, bk * 0.65, bk * 0.65, Math.max(3.5, bk * 0.52));
      e = { w: bk * 1.3, h: bk * 1.3 };
    } else {
      x.font = (bold ? '700 ' : '') + bk + 'px ' + mmRuntime.EMOJI_FONT;
      const tw = Math.ceil(x.measureText(text).width) + Math.ceil(bk * 0.4);
      const th = Math.ceil(bk * 1.5);
      c.width = Math.max(4, Math.round(tw * S)); c.height = Math.round(th * S);
      x.scale(S, S);
      x.font = (bold ? '700 ' : '') + bk + 'px ' + mmRuntime.EMOJI_FONT;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = Math.max(2, bk * 0.16); x.lineJoin = 'round';
      x.strokeStyle = color === '#3a2a1c' ? 'rgba(255,246,230,.85)' : 'rgba(24,14,8,.55)';
      x.strokeText(text, tw / 2, th / 2); x.fillStyle = color; x.fillText(text, tw / 2, th / 2);
      e = { w: tw, h: th };
    }
    const t = glRuntime.gl.createTexture();
    const _au = glRuntime.gl.getParameter(glRuntime.gl.ACTIVE_TEXTURE);
    glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE2); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, t);
    glRuntime.gl.pixelStorei(glRuntime.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    glRuntime.gl.texImage2D(glRuntime.gl.TEXTURE_2D, 0, glRuntime.gl.RGBA, glRuntime.gl.RGBA, glRuntime.gl.UNSIGNED_BYTE, c);
    glRuntime.gl.pixelStorei(glRuntime.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MIN_FILTER, glRuntime.gl.LINEAR); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MAG_FILTER, glRuntime.gl.LINEAR);
    glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_WRAP_S, glRuntime.gl.CLAMP_TO_EDGE); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_WRAP_T, glRuntime.gl.CLAMP_TO_EDGE);
    e.tex = t; e.bk = bk;
    glRuntime.gl.activeTexture(_au);
    evictLabels(399);
    glRuntime.texCache.set(key, e);
    return e;
  }

  return {
    init() {
// نص/أيقونة معلّقة في الفراغ → sprite بعمق حقيقي
glRuntime.BUCK = [8, 10, 12, 14, 17, 20, 24, 29, 35, 42, 50, 60, 72, 86, 100, 120];
glRuntime.R.texCacheSize = function () { return glRuntime.texCache.size; };
glRuntime.R.label = function (t, d, base) {
    if (t.kind === 'bubble') return;
    const e = labelTex(t.kind === 'icon' ? 'icon' : 'text', t.text, t.color, t.bold, t.kind === 'icon' ? t.size * 1.0 : t.size);
    const sc = (t.kind === 'icon' ? t.size : t.size) / e.bk;
    glRuntime.labels.push({ e: e, x: t.x, y: t.y, w: e.w * sc, h: e.h * sc, z: d, a: t.alpha === undefined ? 1 : t.alpha, base: base, pts: t.pts || null });
  };
// Canvas كامل كخامة على أربع زوايا حقيقية. نفس شيدر اللوحات: w هو عمق كل زاوية،
  // فالمنظور والقصّ والاحتجاب بالعمق بيحصلون في كارت الشاشة، مش affine overlay فوق المشهد.
  glRuntime.R.canvasPlane = function (key, canvas, pts, sig) {
    let e = glRuntime.screenTex.get(key);
    if (!e) { e = { tex: glRuntime.gl.createTexture(), sig: null }; glRuntime.screenTex.set(key, e); }
    if (e.sig !== sig) {
      const old = glRuntime.gl.getParameter(glRuntime.gl.ACTIVE_TEXTURE);
      glRuntime.gl.activeTexture(glRuntime.gl.TEXTURE2); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, e.tex);
      glRuntime.gl.pixelStorei(glRuntime.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      glRuntime.gl.texImage2D(glRuntime.gl.TEXTURE_2D, 0, glRuntime.gl.RGBA, glRuntime.gl.RGBA, glRuntime.gl.UNSIGNED_BYTE, canvas);
      glRuntime.gl.pixelStorei(glRuntime.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MIN_FILTER, glRuntime.gl.LINEAR); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MAG_FILTER, glRuntime.gl.LINEAR);
      glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_WRAP_S, glRuntime.gl.CLAMP_TO_EDGE); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_WRAP_T, glRuntime.gl.CLAMP_TO_EDGE);
      glRuntime.gl.activeTexture(old); e.sig = sig;
    }
    glRuntime.labels.push({ e: e, x: 0, y: 0, w: 0, h: 0, z: pts.reduce((a, q) => a + q.d, 0) / 4, a: 1, base: false, pts: pts });
  };
    },
  };
}
