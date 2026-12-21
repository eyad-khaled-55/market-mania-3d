// شعاع لمس الكاشير الفيزيائي.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_checkoutInput(mmRuntime) {
  mmRuntime.enterTill = enterTill;
  mmRuntime.exitTill = exitTill;
  mmRuntime.rayAt = rayAt;
  mmRuntime.rayBox = rayBox;
  mmRuntime.tillHit = tillHit;
  mmRuntime.tillClick = tillClick;
  mmRuntime.tillProjected = tillProjected;

function enterTill() {
    const { releasePointerLock, closeShop, toast } = mmRuntime;
    if (mmRuntime.g.phase !== 'playing' || mmRuntime.paused) return false;
    if (mmRuntime.player.carry || mmRuntime.holdBay >= 0) { toast(mmRuntime.holdBay >= 0 ? '✋ حط الرف الأول وبعدين اقف على الكاشير' : '📦 سيب الكرتونة الأول وبعدين اقف على الكاشير', 2600); return false; }   // G19: لا نقل للكاشير وانت شايل
    releasePointerLock();   // الكاشير الفيزيائي محتاج مؤشر للنقر على السير والشاشة
    closeShop(); mmRuntime.tillMode = true; mmRuntime.stick = null; mmRuntime.lookP = null; mmRuntime.pend.x = 0; mmRuntime.pend.y = 0;
    mmRuntime.player.x = mmRuntime.TILL_SPOT[0]; mmRuntime.player.z = mmRuntime.TILL_SPOT[1]; mmRuntime.player.yaw = 0; mmRuntime.look.pitch = 0; mmRuntime.playerAtTill = true;
    toast('🧾 دوس كل منتج على السير، وبعدين أزرار شاشة الكاشير نفسها · Esc أو ✕ للخروج', 3200);
    return true;
  }

function exitTill() {
    mmRuntime.tillMode = false; mmRuntime.stick = null; mmRuntime.lookP = null;
    if (mmRuntime.handBackTill) mmRuntime.handBackTill();   // زبون المسح غير المكتمل يرجع للموظف/الطابور
  }

function rayAt(x, y) {
    const a = (x - mmRuntime.cam.px) / mmRuntime.cam.focal, b = (mmRuntime.cam.py - y) / mmRuntime.cam.focal;
    return { o: mmRuntime.cam.p.slice(), d: [mmRuntime.cam.f[0] + mmRuntime.cam.r[0] * a + mmRuntime.cam.u[0] * b, mmRuntime.cam.f[1] + mmRuntime.cam.r[1] * a + mmRuntime.cam.u[1] * b, mmRuntime.cam.f[2] + mmRuntime.cam.r[2] * a + mmRuntime.cam.u[2] * b] };
  }

function rayBox(ray, c, h) {
    let t0 = 0, t1 = 1e9;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(ray.d[i]) < 1e-9) { if (ray.o[i] < c[i] - h[i] || ray.o[i] > c[i] + h[i]) return null; continue; }
      let u = (c[i] - h[i] - ray.o[i]) / ray.d[i], v = (c[i] + h[i] - ray.o[i]) / ray.d[i];
      if (u > v) { const q = u; u = v; v = q; } t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return null;
    }
    return t0;
  }

function tillHit(x, y) {
    const { viewPose, fitCam, tillUnitLayout, projPt, regQuad, posButtons } = mmRuntime;
    viewPose(); fitCam();
    const ray = rayAt(x, y), T = mmRuntime.g.till, hits = [];
    if (T.cust && T.state === 'scan') for (const q of tillUnitLayout(mmRuntime.g)) {
      const t = rayBox(ray, [q.x, q.y, q.z], [q.cw / 2, q.h / 2 + 0.07, q.cd / 2]);   // الممسوحة تحجب اللي وراها
      if (t != null) { const c = projPt([q.x, q.y, q.z]); hits.push({ type: 'unit', i: q.i, id: q.unit.id, scanned: !!q.unit.scanned, t: t, score: Math.hypot(x - c.x, y - c.y) }); }
    }
    const q4 = regQuad(), zs = q4[0][2];
    if (Math.abs(ray.d[2]) > 1e-9) {
      const t = (zs - ray.o[2]) / ray.d[2];
      if (t > 0) {
        const px = ray.o[0] + ray.d[0] * t, py = ray.o[1] + ray.d[1] * t;
        const lx = (q4[0][0] - px) / (q4[0][0] - q4[1][0]) * mmRuntime.TSW, ly = (q4[0][1] - py) / (q4[0][1] - q4[2][1]) * mmRuntime.TSH;
        if (lx >= 0 && lx <= mmRuntime.TSW && ly >= 0 && ly <= mmRuntime.TSH) {
          const b = posButtons(mmRuntime.g).find((r) => !r.disabled && lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h);
          hits.push(b ? { type: 'button', id: b.id, t: t, lx: lx, ly: ly } : { type: 'screen', t: t, lx: lx, ly: ly });
        }
      }
    }
    // صفوف السير متقاربة: شعاع لقطعة بعيدة ممكن يعدّي في صندوق لمس قطعة قريبة،
    // فالقطعة المقصودة هي أقرب مركز مُسقط للنقرة؛ الشاشة تحجب بس لو هي الأقرب فعلًا
    const scr = hits.find((h) => h.type !== 'unit'), un = hits.filter((h) => h.type === 'unit').sort((a, b) => a.score - b.score)[0];
    if (scr && (!un || scr.t < un.t)) return scr;
    return un || scr || null;
  }

function tillClick(x, y) {
    const { scanUnit, payWith, changeAct } = mmRuntime;
    const h = tillHit(x, y); mmRuntime.lastTillHit = h ? Object.assign({ x: x, y: y }, h) : { type: 'miss', x: x, y: y };
    if (!h || h.type === 'screen' || h.scanned) return mmRuntime.lastTillHit;
    mmRuntime.tapX = x; mmRuntime.tapY = y; mmRuntime.handTap = 0.45;
    if (h.type === 'unit') scanUnit(h.i);
    else if (h.id.startsWith('pay:')) payWith(h.id.slice(4));
    else if (h.id.startsWith('chg:')) changeAct(h.id.slice(4));
    return mmRuntime.lastTillHit;
  }

function tillProjected() {
    const { viewPose, fitCam, regQuad, tillUnitLayout, projPt, posButtons } = mmRuntime;
    viewPose(); fitCam();
    const q4 = regQuad();
    return {
      units: tillUnitLayout(mmRuntime.g).map((q) => { const c = projPt([q.x, q.y, q.z]); return { i: q.i, id: q.unit.id, scanned: !!q.unit.scanned, x: c.x, y: c.y, d: c.d, world: [q.x, q.y, q.z] }; }),
      buttons: posButtons(mmRuntime.g).map((r) => {
        const lx = r.x + r.w / 2, ly = r.y + r.h / 2;
        const w = [q4[0][0] - lx / mmRuntime.TSW * (q4[0][0] - q4[1][0]), q4[0][1] - ly / mmRuntime.TSH * (q4[0][1] - q4[2][1]), q4[0][2]];
        const c = projPt(w); return Object.assign({}, r, { cx: c.x, cy: c.y, d: c.d, world: w });
      }),
      screen: q4.map((q) => projPt(q)), cam: { p: mmRuntime.cam.p.slice(), focal: mmRuntime.cam.focal, px: mmRuntime.cam.px, py: mmRuntime.cam.py },
    };
  }

  return {
    init() {
// ---------- الكاشير الفيزيائي: بلا أي نافذة حساب ----------
mmRuntime.TILLCAM4 = { pos: [-5.5, 2.15, -14.55], yaw: 0, pitch: -0.30 };
mmRuntime.$('mm-tillexit').addEventListener('click', exitTill);
    },
  };
}
