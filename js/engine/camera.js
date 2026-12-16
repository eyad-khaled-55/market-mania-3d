// الكاميرا ومنظورها.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_camera(mmRuntime) {
  mmRuntime.fitCam = fitCam;

function fitCam() {
  const yaw = mmRuntime.FPV.yaw, pt = mmRuntime.FPV.pitch, cp = Math.cos(pt);
  mmRuntime.cam.p = mmRuntime.FPV.pos;
  mmRuntime.cam.f = [Math.sin(yaw) * cp, Math.sin(pt), Math.cos(yaw) * cp];
  mmRuntime.cam.r = mmRuntime.norm(mmRuntime.cross(mmRuntime.cam.f, [0, 1, 0]));
  mmRuntime.cam.u = mmRuntime.cross(mmRuntime.cam.r, mmRuntime.cam.f);
  mmRuntime.cam.focal = mmRuntime.FPV.focal;
  mmRuntime.cam.px = mmRuntime.W / 2; mmRuntime.cam.py = mmRuntime.H / 2;
}

  return {
    init() {
// ---------- الكاميرا ----------
mmRuntime.NEAR = 0.35;
mmRuntime.W = 1;
mmRuntime.H = 1;
mmRuntime.dpr = 1;
mmRuntime.cam = { p: [2, 6.5, 14.3], f: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], focal: 420, px: 0, py: 0 };
mmRuntime.CAM_WIDE = { pos: [3, 7.6, 16.8], tgt: [3, 1.0, 3.0], pts: [[mmRuntime.LX0 - 0.1, mmRuntime.WALL_H + 0.05, mmRuntime.Z0], [mmRuntime.X1 + 0.1, mmRuntime.WALL_H + 0.05, mmRuntime.Z0], [mmRuntime.LX0 - 0.1, 0, mmRuntime.Z1 - 0.75], [mmRuntime.X1 + 0.1, 0, mmRuntime.Z1 - 0.75], [2, 0, mmRuntime.Z1 - 0.25]] };
mmRuntime.CAM_TILL = { pos: [1.3, 5.6, 11.0], tgt: [0, 1.2, 5.2], pts: [[-2.0, 0.3, 4.1], [2.0, 0.3, 4.1], [-2.0, 2.5, 6.3], [2.0, 2.5, 6.3], [0, 0.3, 6.3]] };
mmRuntime.camMix = 0;
mmRuntime.camMixT = 0;
mmRuntime.framed = false;
mmRuntime.TILLCAM = { pos: [0.45, 1.95, 6.45], yaw: Math.PI, pitch: -0.3 };
mmRuntime.OVCAM = { pos: [-7.0, 3.8, -0.8], yaw: Math.PI, pitch: -0.28 };
// جوه بداية ٣٤٢م²، مش ورا فاصل
mmRuntime.FPV = { pos: [0, 1.56, 5.9], yaw: Math.PI, pitch: 0, focal: 400 };
    },
  };
}
