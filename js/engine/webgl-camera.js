// ربط كاميرا WebGL ورسم النطاقات.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime وحالة المحرك الخاصة عبر glRuntime.
export function install_glCamera(mmRuntime, glRuntime) {
  glRuntime.bindCam = bindCam;
  glRuntime.drawRange = drawRange;

function bindCam(P, cam, W, H, mirror, tgtW, tgtH) {
    glRuntime.gl.uniform3fv(P.uCam, mirror < 0 ? [cam.p[0], -cam.p[1], cam.p[2]] : cam.p);
    glRuntime.gl.uniform3fv(P.uR, cam.r); glRuntime.gl.uniform3fv(P.uU, cam.u); glRuntime.gl.uniform3fv(P.uF, cam.f);
    const N = 0.3, Fz = 90;
    glRuntime.gl.uniform4f(P.uProj, 2 * cam.focal / W, 2 * cam.focal / H, (Fz + N) / (Fz - N), -2 * Fz * N / (Fz - N));
    glRuntime.gl.uniform1f(P.uMirror, mirror);
  }

function drawRange(off, n) { if (n > 0) glRuntime.gl.drawElements(glRuntime.gl.TRIANGLES, n, glRuntime.gl.UNSIGNED_INT, off * 4); }

  return {
    init() {

    },
  };
}
