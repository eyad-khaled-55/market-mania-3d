// تهيئة WebGL2 والانعكاس والحجم.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime وحالة المحرك الخاصة عبر glRuntime.
export function install_glInit(mmRuntime, glRuntime) {
  glRuntime.ensureRef = ensureRef;

function ensureRef(w, h) {
    if (glRuntime.rfFbo && glRuntime.rfW === w && glRuntime.rfH === h) return;
    if (glRuntime.rfFbo) { glRuntime.gl.deleteFramebuffer(glRuntime.rfFbo); glRuntime.gl.deleteTexture(glRuntime.rfTex); glRuntime.gl.deleteRenderbuffer(glRuntime.rfDepth); }
    glRuntime.rfW = w; glRuntime.rfH = h;
    glRuntime.rfTex = glRuntime.gl.createTexture(); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, glRuntime.rfTex);
    glRuntime.gl.texImage2D(glRuntime.gl.TEXTURE_2D, 0, glRuntime.gl.RGBA8, w, h, 0, glRuntime.gl.RGBA, glRuntime.gl.UNSIGNED_BYTE, null);
    glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MIN_FILTER, glRuntime.gl.LINEAR); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MAG_FILTER, glRuntime.gl.LINEAR);
    glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_WRAP_S, glRuntime.gl.CLAMP_TO_EDGE); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_WRAP_T, glRuntime.gl.CLAMP_TO_EDGE);
    glRuntime.rfDepth = glRuntime.gl.createRenderbuffer(); glRuntime.gl.bindRenderbuffer(glRuntime.gl.RENDERBUFFER, glRuntime.rfDepth);
    glRuntime.gl.renderbufferStorage(glRuntime.gl.RENDERBUFFER, glRuntime.gl.DEPTH_COMPONENT24, w, h);
    glRuntime.rfFbo = glRuntime.gl.createFramebuffer(); glRuntime.gl.bindFramebuffer(glRuntime.gl.FRAMEBUFFER, glRuntime.rfFbo);
    glRuntime.gl.framebufferTexture2D(glRuntime.gl.FRAMEBUFFER, glRuntime.gl.COLOR_ATTACHMENT0, glRuntime.gl.TEXTURE_2D, glRuntime.rfTex, 0);
    glRuntime.gl.framebufferRenderbuffer(glRuntime.gl.FRAMEBUFFER, glRuntime.gl.DEPTH_ATTACHMENT, glRuntime.gl.RENDERBUFFER, glRuntime.rfDepth);
    glRuntime.gl.bindFramebuffer(glRuntime.gl.FRAMEBUFFER, null);
  }

  return {
    init() {
glRuntime.R.init = function (canvas) {
    try {
      glRuntime.cv = canvas;
      glRuntime.gl = glRuntime.cv.getContext('webgl2', { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
      if (!glRuntime.gl) throw new Error('no webgl2');
      glRuntime.progMain = glRuntime.prog(glRuntime.VS, glRuntime.FS, '');
      glRuntime.progShadow = glRuntime.prog(glRuntime.VS, '#version 300 es\nprecision lowp float; out vec4 o; void main(){ o=vec4(1.0); }', '#define SHADOW');
      glRuntime.sprProg = glRuntime.prog(glRuntime.SVS, glRuntime.SFS, '');
      glRuntime.U.m = glRuntime.uni(glRuntime.progMain, ['uCam', 'uR', 'uU', 'uF', 'uProj', 'uMirror', 'uLr', 'uLu', 'uLf', 'uLmin', 'uLinv', 'uToL', 'uLamp', 'uNL', 'uSh', 'uRef', 'uBox', 'uRes', 'uExp', 'uFog', 'uTime', 'uDay', 'uShTexel', 'uAtlas', 'uFeat']);
      glRuntime.U.s = glRuntime.uni(glRuntime.progShadow, ['uLr', 'uLu', 'uLf', 'uLmin', 'uLinv']);
      glRuntime.U.p = glRuntime.uni(glRuntime.sprProg, ['uRect', 'uZ', 'uScr', 'uProj', 'uT', 'uA', 'uPts[0]', 'uDepths[0]', 'uPlanar']);
      glRuntime.dummyTex = glRuntime.gl.createTexture(); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, glRuntime.dummyTex); glRuntime.gl.texImage2D(glRuntime.gl.TEXTURE_2D, 0, glRuntime.gl.RGBA, 1, 1, 0, glRuntime.gl.RGBA, glRuntime.gl.UNSIGNED_BYTE, new Uint8Array([80, 80, 84, 0]));
      glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MIN_FILTER, glRuntime.gl.NEAREST); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MAG_FILTER, glRuntime.gl.NEAREST);
      glRuntime.vao = glRuntime.gl.createVertexArray(); glRuntime.gl.bindVertexArray(glRuntime.vao);
      glRuntime.vbo = glRuntime.gl.createBuffer(); glRuntime.ebo = glRuntime.gl.createBuffer();
      glRuntime.gl.bindBuffer(glRuntime.gl.ARRAY_BUFFER, glRuntime.vbo);
      glRuntime.gl.bindBuffer(glRuntime.gl.ELEMENT_ARRAY_BUFFER, glRuntime.ebo);
      const st = 16 * 4;
      glRuntime.gl.enableVertexAttribArray(0); glRuntime.gl.vertexAttribPointer(0, 3, glRuntime.gl.FLOAT, false, st, 0);
      glRuntime.gl.enableVertexAttribArray(1); glRuntime.gl.vertexAttribPointer(1, 3, glRuntime.gl.FLOAT, false, st, 12);
      glRuntime.gl.enableVertexAttribArray(2); glRuntime.gl.vertexAttribPointer(2, 4, glRuntime.gl.FLOAT, false, st, 24);
      glRuntime.gl.enableVertexAttribArray(3); glRuntime.gl.vertexAttribPointer(3, 4, glRuntime.gl.FLOAT, false, st, 40);
      glRuntime.gl.enableVertexAttribArray(4); glRuntime.gl.vertexAttribPointer(4, 2, glRuntime.gl.FLOAT, false, st, 56);
      // shadow map
      glRuntime.shTex = glRuntime.gl.createTexture(); glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, glRuntime.shTex);
      glRuntime.gl.texImage2D(glRuntime.gl.TEXTURE_2D, 0, glRuntime.gl.DEPTH_COMPONENT24, glRuntime.SH_W, glRuntime.SH_H, 0, glRuntime.gl.DEPTH_COMPONENT, glRuntime.gl.UNSIGNED_INT, null);
      glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MIN_FILTER, glRuntime.gl.LINEAR); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_MAG_FILTER, glRuntime.gl.LINEAR);
      glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_WRAP_S, glRuntime.gl.CLAMP_TO_EDGE); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_WRAP_T, glRuntime.gl.CLAMP_TO_EDGE);
      glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_COMPARE_MODE, glRuntime.gl.COMPARE_REF_TO_TEXTURE); glRuntime.gl.texParameteri(glRuntime.gl.TEXTURE_2D, glRuntime.gl.TEXTURE_COMPARE_FUNC, glRuntime.gl.LEQUAL);
      glRuntime.shFbo = glRuntime.gl.createFramebuffer(); glRuntime.gl.bindFramebuffer(glRuntime.gl.FRAMEBUFFER, glRuntime.shFbo);
      glRuntime.gl.framebufferTexture2D(glRuntime.gl.FRAMEBUFFER, glRuntime.gl.DEPTH_ATTACHMENT, glRuntime.gl.TEXTURE_2D, glRuntime.shTex, 0);
      glRuntime.gl.drawBuffers([glRuntime.gl.NONE]); glRuntime.gl.readBuffer(glRuntime.gl.NONE);
      if (glRuntime.gl.checkFramebufferStatus(glRuntime.gl.FRAMEBUFFER) !== glRuntime.gl.FRAMEBUFFER_COMPLETE) throw new Error('shadow fbo incomplete');
      glRuntime.gl.bindFramebuffer(glRuntime.gl.FRAMEBUFFER, null);
      if (!glRuntime.contextListeners) {
        glRuntime.contextListeners = true;
        glRuntime.cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); glRuntime.R.on = false; glRuntime.R.err = 'context lost'; glRuntime.texCache.clear(); glRuntime.screenTex.clear(); glRuntime.labels.length = 0; glRuntime.rfFbo = glRuntime.rfTex = glRuntime.rfDepth = null; glRuntime.atlasTex = null; glRuntime.rfW = glRuntime.rfH = 0; glRuntime.vboCap = glRuntime.eboCap = 0; glRuntime._idxHash = null; glRuntime._idxTotal = -1; glRuntime.cv.style.display = 'none'; });
        glRuntime.cv.addEventListener('webglcontextrestored', () => {
          if (glRuntime.R.init(glRuntime.cv)) {
            glRuntime.cv.style.display = 'block';
            // الحجم ممكن يكون اتغير أثناء فقدان السياق وresize رجع بدري:
            // صفّر مفتاح الحجم وفرض resize كامل بالحجم الحالي.
            mmRuntime._resizeKey = '';
            if (mmRuntime.resize) mmRuntime.resize();
          }
        });
      }
      glRuntime.R.on = true; glRuntime.cv.style.display = 'block';
    } catch (e) { glRuntime.R.on = false; glRuntime.R.err = String(e && e.message || e); try { window.__glerr = glRuntime.R.err; } catch (x) {} if (glRuntime.cv) glRuntime.cv.style.display = 'none'; }
    return glRuntime.R.on;
  };
glRuntime.R.resize = function (w, h) { if (!glRuntime.gl) return; glRuntime.cv.width = w; glRuntime.cv.height = h; };
// حجم خريطة الظل حسب مستوى الجودة: نفس الخامة/FBO، الصورة بس بتتبدل.
glRuntime.setShadowSize = function (w, h) {
  if (!glRuntime.gl || !glRuntime.shTex || (glRuntime.SH_W === w && glRuntime.SH_H === h)) return;
  glRuntime.SH_W = w; glRuntime.SH_H = h;
  glRuntime.gl.bindTexture(glRuntime.gl.TEXTURE_2D, glRuntime.shTex);
  glRuntime.gl.texImage2D(glRuntime.gl.TEXTURE_2D, 0, glRuntime.gl.DEPTH_COMPONENT24, w, h, 0, glRuntime.gl.DEPTH_COMPONENT, glRuntime.gl.UNSIGNED_INT, null);
};
glRuntime.R.begin = function () {
    glRuntime.vn = 0; glRuntime.nFlat = 0; glRuntime.nBase = 0; glRuntime.nDyn = 0; glRuntime.nAl = 0;
    glRuntime.alFaces.length = 0; glRuntime.alN = 0; glRuntime.labels.length = 0;
    if (glRuntime.evictLabels) glRuntime.evictLabels(400);   // ملصقات الإطار اللي فات اترسمت خلاص
  };
    },
  };
}
