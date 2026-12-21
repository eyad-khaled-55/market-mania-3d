// المنظور الأول والإيدين والدليل والساعة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_firstPerson(mmRuntime) {
  mmRuntime.viewPose = viewPose;
  mmRuntime.ln = ln;
  mmRuntime.cyl = cyl;
  mmRuntime.hand = hand;
  mmRuntime.handE = handE;
  mmRuntime.drawBox = drawBox;
  mmRuntime.drawHeldShelf = drawHeldShelf;
  mmRuntime.drawHands = drawHands;
  mmRuntime.guideTarget = guideTarget;
  mmRuntime.guideTarget0 = guideTarget0;
  mmRuntime.drawGuide = drawGuide;
  mmRuntime.updateClock = updateClock;

// ---------- منظور شخص أول ----------
  function viewPose() {
    let pos = [mmRuntime.player.x, 1.56 + (mmRuntime.player.moving ? Math.sin(mmRuntime.player.phase * 2) * 0.016 : Math.sin(mmRuntime.clock * 1.7) * 0.004), mmRuntime.player.z];
    let yaw = mmRuntime.player.yaw, pitch = mmRuntime.look.pitch, foc = (mmRuntime.W / 2) / Math.tan(41 * Math.PI / 180);
    const blend = (T, m, f2) => {
      pos = [mmRuntime.lerp(pos[0], T.pos[0], m), mmRuntime.lerp(pos[1], T.pos[1], m), mmRuntime.lerp(pos[2], T.pos[2], m)];
      yaw += mmRuntime.angd(T.yaw, yaw) * m; pitch = mmRuntime.lerp(pitch, T.pitch, m); foc = mmRuntime.lerp(foc, f2, m);
    };
    if (mmRuntime.tillMix > 0) blend(mmRuntime.TILLCAM4, mmRuntime.tillMix * mmRuntime.tillMix * (3 - 2 * mmRuntime.tillMix), mmRuntime.W / 2);   // سير وشاشة وزبون في كادر واحد
    if (mmRuntime.ovMix > 0) blend(mmRuntime.OVCAM, mmRuntime.ovMix, mmRuntime.W / 2 * 0.7);
    mmRuntime.FPV = { pos: pos, yaw: yaw, pitch: pitch, focal: foc };
    if (window.__camOv) mmRuntime.FPV = Object.assign({}, mmRuntime.FPV, window.__camOv);
  }

// ---------- الإيدين ----------
  function ln(x1, y1, x2, y2, col, w) {
    mmRuntime.ctx.strokeStyle = col; mmRuntime.ctx.lineWidth = w;
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(x1, y1); mmRuntime.ctx.lineTo(x2, y2); mmRuntime.ctx.stroke();
  }

// أسطوانة متظللة (لون غامق عند الأطراف وفاتح في النص)
  function cyl(x1, y1, x2, y2, w, cE, cM, cO, outline) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (outline) { mmRuntime.ctx.strokeStyle = outline; mmRuntime.ctx.lineWidth = w + 3; mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(x1, y1); mmRuntime.ctx.lineTo(x2, y2); mmRuntime.ctx.stroke(); }
    const gd = mmRuntime.ctx.createLinearGradient(mx - nx * w / 2, my - ny * w / 2, mx + nx * w / 2, my + ny * w / 2);
    gd.addColorStop(0, cE); gd.addColorStop(0.38, cM); gd.addColorStop(0.7, cM); gd.addColorStop(1, cO || cE);
    mmRuntime.ctx.strokeStyle = gd; mmRuntime.ctx.lineWidth = w; mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(x1, y1); mmRuntime.ctx.lineTo(x2, y2); mmRuntime.ctx.stroke();
  }

function hand(bx, by, wx, wy, s, side, curl) {
    const dx = wx - bx, dy = wy - by, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    mmRuntime.ctx.save(); mmRuntime.ctx.lineCap = 'round'; mmRuntime.ctx.lineJoin = 'round';
    const ang = Math.atan2(uy, ux);
    // ظل ناعم تحت الإيد
    mmRuntime.ctx.fillStyle = 'rgba(20,10,4,.20)';
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.ellipse(wx + ux * 40 * s + 6 * s, wy + uy * 40 * s + 22 * s, 58 * s, 30 * s, 0, 0, 6.2832); mmRuntime.ctx.fill();
    const sx = bx + dx * 0.58, sy = by + dy * 0.58;
    // الكم (جاكيت أزرق) + كبّاية بيضا
    cyl(bx, by, sx, sy, 94 * s, '#0f3f73', '#2a86ee', '#0f3f73', '#0a2c50');
    mmRuntime.ctx.strokeStyle = 'rgba(255,255,255,.14)'; mmRuntime.ctx.lineWidth = 3 * s;
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(bx + nx * 26 * s + ux * 90 * s, by + ny * 26 * s + uy * 90 * s); mmRuntime.ctx.lineTo(sx + nx * 26 * s - ux * 14 * s, sy + ny * 26 * s - uy * 14 * s); mmRuntime.ctx.stroke();
    cyl(sx - ux * 16 * s, sy - uy * 16 * s, sx + ux * 4 * s, sy + uy * 4 * s, 88 * s, '#c8c2b4', '#fffaf0', '#c8c2b4', '#9b9588');
    // الدراع
    const ex = sx + ux * 4 * s, ey = sy + uy * 4 * s;
    cyl(ex, ey, wx, wy, 56 * s, mmRuntime.SK_E, mmRuntime.SK_M, mmRuntime.SK_E, mmRuntime.SK_O);
    // الكف
    const px = wx + ux * 28 * s, py = wy + uy * 28 * s;
    mmRuntime.ctx.save(); mmRuntime.ctx.translate(px, py); mmRuntime.ctx.rotate(ang + Math.PI / 2);
    const pg = mmRuntime.ctx.createRadialGradient(-6 * s, -10 * s, 4 * s, 0, 0, 44 * s);
    pg.addColorStop(0, mmRuntime.SK_L); pg.addColorStop(0.55, mmRuntime.SK_M); pg.addColorStop(1, mmRuntime.SK_E);
    mmRuntime.ctx.fillStyle = pg; mmRuntime.ctx.strokeStyle = mmRuntime.SK_O; mmRuntime.ctx.lineWidth = 2.4 * s;
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.ellipse(0, 0, 36 * s, 33 * s, 0, 0, 6.2832); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
    mmRuntime.ctx.restore();
    // الصوابع
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * 16.5 * s, len = (i === 1 || i === 2 ? 42 : 35) * s * (1 - curl * 0.35);
      const b0x = px + ux * 22 * s + nx * off, b0y = py + uy * 22 * s + ny * off;
      const mx = b0x + ux * len * 0.58 + nx * off * 0.1, my = b0y + uy * len * 0.58 + ny * off * 0.1;
      const cs = Math.cos(curl * 0.9), sn = Math.sin(curl * 0.9) * side;
      const ex2 = mx + (ux * cs - uy * sn) * len * 0.5, ey2 = my + (uy * cs + ux * sn) * len * 0.5;
      fingers.push([b0x, b0y, mx, my, ex2, ey2]);
    }
    for (const f of fingers) { cyl(f[0], f[1], f[2], f[3], 17.5 * s, mmRuntime.SK_E, mmRuntime.SK_M, mmRuntime.SK_E, mmRuntime.SK_O); cyl(f[2], f[3], f[4], f[5], 16 * s, mmRuntime.SK_E, mmRuntime.SK_M, mmRuntime.SK_E, mmRuntime.SK_O); }
    for (const f of fingers) {
      // ضوء خفيف على الصابع + ضفر
      mmRuntime.ctx.strokeStyle = 'rgba(255,240,225,.45)'; mmRuntime.ctx.lineWidth = 3 * s;
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(f[0] - nx * 3 * s, f[1] - ny * 3 * s); mmRuntime.ctx.lineTo(f[2] - nx * 3 * s, f[3] - ny * 3 * s); mmRuntime.ctx.stroke();
      mmRuntime.ctx.fillStyle = 'rgba(255,226,214,.9)'; mmRuntime.ctx.strokeStyle = 'rgba(120,70,48,.55)'; mmRuntime.ctx.lineWidth = 1 * s;
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.ellipse(f[4] - (f[4] - f[2]) * 0.18, f[5] - (f[5] - f[3]) * 0.18, 5.6 * s, 4.4 * s, Math.atan2(f[5] - f[3], f[4] - f[2]), 0, 6.2832); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
      mmRuntime.ctx.strokeStyle = 'rgba(110,64,42,.45)'; mmRuntime.ctx.lineWidth = 1.4 * s;
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(f[2] + nx * 6 * s, f[3] + ny * 6 * s); mmRuntime.ctx.lineTo(f[2] - nx * 6 * s, f[3] - ny * 6 * s); mmRuntime.ctx.stroke();
    }
    const tbx = px + nx * side * 30 * s - ux * 4 * s, tby = py + ny * side * 30 * s - uy * 4 * s;
    const tex = tbx + nx * side * 12 * s + ux * 26 * s, tey = tby + ny * side * 12 * s + uy * 26 * s;
    cyl(tbx, tby, tex, tey, 21 * s, mmRuntime.SK_E, mmRuntime.SK_M, mmRuntime.SK_E, mmRuntime.SK_O);
    mmRuntime.ctx.fillStyle = 'rgba(255,226,214,.9)'; mmRuntime.ctx.strokeStyle = 'rgba(120,70,48,.55)'; mmRuntime.ctx.lineWidth = 1 * s;
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.ellipse(tex - (tex - tbx) * 0.12, tey - (tey - tby) * 0.12, 6.4 * s, 5 * s, Math.atan2(tey - tby, tex - tbx), 0, 6.2832); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
    mmRuntime.ctx.restore();
  }

function handE(k, bx, by, wx, wy, s, side, curl, rate) {
    let o = mmRuntime.HS[k];
    const a = Math.min(1, mmRuntime.fdt * (rate || 15));
    if (!o) o = mmRuntime.HS[k] = { bx: bx, by: by, wx: wx, wy: wy, curl: curl };
    else { o.bx += (bx - o.bx) * a; o.by += (by - o.by) * a; o.wx += (wx - o.wx) * a; o.wy += (wy - o.wy) * a; o.curl += (curl - o.curl) * a; }
    hand(o.bx, o.by, o.wx, o.wy, s, side, o.curl);
  }

function drawBox(cx, cy, w, s, id, open, tilt) {
    const { drawIcon } = mmRuntime;
    const it = mmRuntime.ITEMS[mmRuntime.IDX[id]];
    mmRuntime.ctx.save();
    if (tilt) { mmRuntime.ctx.translate(cx, cy); mmRuntime.ctx.rotate(tilt); mmRuntime.ctx.translate(-cx, -cy); }
    if (open) {
      mmRuntime.ctx.fillStyle = '#d9a86a'; mmRuntime.ctx.strokeStyle = '#8f6339'; mmRuntime.ctx.lineWidth = 3 * s;
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(cx - w, cy - 40 * s); mmRuntime.ctx.lineTo(cx - w * 1.18, cy - 74 * s); mmRuntime.ctx.lineTo(cx - w * 0.2, cy - 78 * s); mmRuntime.ctx.lineTo(cx - w * 0.1, cy - 40 * s); mmRuntime.ctx.closePath(); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(cx + w, cy - 40 * s); mmRuntime.ctx.lineTo(cx + w * 1.18, cy - 74 * s); mmRuntime.ctx.lineTo(cx + w * 0.2, cy - 78 * s); mmRuntime.ctx.lineTo(cx + w * 0.1, cy - 40 * s); mmRuntime.ctx.closePath(); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
      mmRuntime.ctx.fillStyle = '#6b4a2a'; mmRuntime.ctx.fillRect(cx - w * 0.82, cy - 42 * s, w * 1.64, 6 * s);
    }
    mmRuntime.ctx.fillStyle = '#e1b27c'; mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(cx - w * 0.82, cy - 40 * s); mmRuntime.ctx.lineTo(cx + w * 0.82, cy - 40 * s); mmRuntime.ctx.lineTo(cx + w, cy); mmRuntime.ctx.lineTo(cx - w, cy); mmRuntime.ctx.closePath(); mmRuntime.ctx.fill();
    mmRuntime.ctx.strokeStyle = '#8f6339'; mmRuntime.ctx.lineWidth = 3 * s; mmRuntime.ctx.stroke();
    mmRuntime.ctx.fillStyle = '#c8955a'; mmRuntime.ctx.fillRect(cx - w, cy, w * 2, mmRuntime.H - cy + 20 * s); mmRuntime.ctx.strokeRect(cx - w, cy, w * 2, mmRuntime.H - cy + 20 * s);
    mmRuntime.ctx.fillStyle = '#e8cfa3'; mmRuntime.ctx.fillRect(cx - 14 * s, cy - 40 * s, 28 * s, 40 * s + (mmRuntime.H - cy));
    mmRuntime.ctx.fillStyle = '#f7f1e3'; mmRuntime.ctx.strokeStyle = '#8f6339';
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.rect(cx - 62 * s, cy + 26 * s, 124 * s, 70 * s); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
    drawIcon(mmRuntime.ctx, it.id, cx - 28 * s, cy + 61 * s, 24 * s);
    mmRuntime.ctx.fillStyle = '#3a2a1c'; mmRuntime.ctx.font = '800 ' + Math.round(22 * s) + 'px ' + mmRuntime.EMOJI_FONT; mmRuntime.ctx.textAlign = 'center'; mmRuntime.ctx.textBaseline = 'middle'; mmRuntime.ctx.direction = 'rtl';
    mmRuntime.ctx.fillText(it.name, cx + 28 * s, cy + 62 * s);
    mmRuntime.ctx.restore();
  }

function drawHeldShelf(cx, cy, w, h, s) {
    mmRuntime.ctx.save();
    mmRuntime.ctx.fillStyle = '#eef1f4'; mmRuntime.ctx.strokeStyle = '#8b95a1'; mmRuntime.ctx.lineWidth = 3 * s;
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.rect(cx - w, cy - h, w * 2, h * 2); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
    const cols = ['#d94a3a', '#e8a13c', '#2e9e5b', '#2a6fb0'];
    for (let k = 0; k < 3; k++) {
      const by = cy - h + k * (h * 2 / 3) + h / 3;
      mmRuntime.ctx.fillStyle = '#cfd8e0'; mmRuntime.ctx.fillRect(cx - w, by - 3 * s, w * 2, 6 * s);
      for (let n = 0; n < 4; n++) { mmRuntime.ctx.fillStyle = cols[(n + k) % 4]; mmRuntime.ctx.fillRect(cx - w + 8 * s + n * (w * 2 - 16 * s) / 4, by - 15 * s, (w * 2 - 16 * s) / 4 - 5 * s, 12 * s); }
    }
    mmRuntime.ctx.restore();
  }

function drawHands() {
    const { snd, drawIcon } = mmRuntime;
    if (mmRuntime.g.phase !== 'playing' || mmRuntime.ovMix > 0.45) { mmRuntime.prevCarry = mmRuntime.player.carry; return; }
    const s = mmRuntime.H / 340, mv = mmRuntime.player.moving ? 1 : 0;
    // انتقالات: شيل الكرتونة (بتطلع من تحت) وفك الكرتونة على الرف
    if (mmRuntime.player.carry && !mmRuntime.prevCarry) { mmRuntime.boxRise = 1; snd('pick'); }
    if (!mmRuntime.player.carry && mmRuntime.prevCarry && mmRuntime.camMix < 0.5) { mmRuntime.rel = { t: 0, id: mmRuntime.prevCarry, k: 0 }; snd('putbox'); }
    mmRuntime.prevCarry = mmRuntime.player.carry;
    mmRuntime.boxRise = Math.max(0, mmRuntime.boxRise - mmRuntime.fdt * 2.4);
    if (mmRuntime.rel) { mmRuntime.rel.t += mmRuntime.fdt; if (mmRuntime.rel.t > 1.15) mmRuntime.rel = null; }
    const ph = mmRuntime.player.phase;
    const step = Math.abs(Math.sin(ph)) * mv;
    const bob = Math.sin(ph) * 5 * s * mv + step * 3 * s + Math.sin(mmRuntime.clock * 1.7) * 1.6 * s;
    const bobx = Math.cos(ph * 0.5) * 6 * s * mv;
    const T = mmRuntime.g.till;
    if (mmRuntime.player.carry) {
      const rise = mmRuntime.boxRise * mmRuntime.boxRise * mmRuntime.H * 0.6;
      const cx = mmRuntime.W / 2 + bobx * 0.4 + Math.sin(ph) * 3 * s * mv, cy = mmRuntime.H * 0.66 + Math.abs(Math.sin(ph)) * 7 * s * mv + Math.sin(mmRuntime.clock * 1.7) * 1.4 * s + rise, w = 118 * s;
      drawBox(cx, cy, w, s, mmRuntime.player.carry, false, Math.sin(ph) * 0.012 * mv);
      handE('L', mmRuntime.W * 0.1, mmRuntime.H * 1.25, cx - w - 46 * s, cy + 84 * s, s, 1, 0.9, 18);
      handE('R', mmRuntime.W * 0.9, mmRuntime.H * 1.25, cx + w + 46 * s, cy + 84 * s, s, -1, 0.9, 18);
      return;
    }
    if (mmRuntime.holdBay >= 0) {
      const cx = mmRuntime.W / 2 + bobx * 0.35 + Math.sin(ph) * 2 * s * mv, cy = mmRuntime.H * 0.8 + Math.abs(Math.sin(ph)) * 5 * s * mv, w = 74 * s, h = 52 * s;
      drawHeldShelf(cx, cy, w, h, s);
      handE('L', mmRuntime.W * 0.06, mmRuntime.H * 1.3, cx - w - 26 * s, cy + h + 16 * s, s, 1, 0.9, 18);
      handE('R', mmRuntime.W * 0.94, mmRuntime.H * 1.3, cx + w + 26 * s, cy + h + 16 * s, s, -1, 0.9, 18);
      return;
    }
    if (mmRuntime.camMix > 0.5) {
      mmRuntime.rel = null;
      const tap = mmRuntime.handTap > 0 ? Math.sin(Math.min(1, mmRuntime.handTap / 0.45) * Math.PI) : 0, ts = s * 0.60;
      let rwx = mmRuntime.W * 0.90, rwy = mmRuntime.H * 1.04, lwx = mmRuntime.W * 0.10, lwy = mmRuntime.H * 1.05;
      if (tap > 0) { rwx = mmRuntime.lerp(rwx, mmRuntime.tapX + 6 * ts, tap); rwy = mmRuntime.lerp(rwy, mmRuntime.tapY + 62 * ts, tap); }
      if (T.state === 'scan') { lwx = mmRuntime.W * 0.10 + Math.sin(mmRuntime.clock * 9) * 8 * ts; lwy = mmRuntime.H * 1.02 + Math.cos(mmRuntime.clock * 9) * 4 * ts; }
      handE('R', mmRuntime.W * 0.98, mmRuntime.H * 1.3, rwx, rwy, ts, -1, tap > 0.2 ? 0.2 : 0.6, tap > 0 ? 30 : 12);
      handE('L', mmRuntime.W * 0.02, mmRuntime.H * 1.3, lwx, lwy, ts, 1, 0.6, 12);
      return;
    }
    if (mmRuntime.g.broomHeld) {
      const sw2 = mmRuntime.cleanJob ? Math.sin(mmRuntime.clock * 9) : Math.sin(ph) * mv * 0.25;
      const bx2 = mmRuntime.W * 0.60 + sw2 * 70 * s, by2 = mmRuntime.H * 0.74 - Math.abs(sw2) * 14 * s;
      mmRuntime.ctx.save(); mmRuntime.ctx.lineCap = 'round';
      cyl(mmRuntime.W * 0.38, mmRuntime.H * 1.04, bx2, by2, 12 * s, '#6b4a22', '#a97a3e', '#6b4a22', '#4d3315');
      mmRuntime.ctx.translate(bx2, by2); mmRuntime.ctx.rotate(sw2 * 0.35);
      mmRuntime.ctx.fillStyle = '#c9a13c'; mmRuntime.ctx.strokeStyle = '#7a5c14'; mmRuntime.ctx.lineWidth = 2.5 * s;
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(-58 * s, 8 * s); mmRuntime.ctx.lineTo(58 * s, 8 * s); mmRuntime.ctx.lineTo(76 * s, 62 * s); mmRuntime.ctx.lineTo(-76 * s, 62 * s); mmRuntime.ctx.closePath(); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
      mmRuntime.ctx.strokeStyle = '#8a6d1f'; for (let k = -5; k <= 5; k++) { mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(k * 10 * s, 12 * s); mmRuntime.ctx.lineTo(k * 13 * s, 60 * s); mmRuntime.ctx.stroke(); }
      mmRuntime.ctx.restore();
      handE('R', mmRuntime.W * 0.86, mmRuntime.H * 1.3, mmRuntime.W * 0.49 + sw2 * 30 * s, mmRuntime.H * 0.95, s * 0.78, -1, 0.85, 20);
      handE('L', mmRuntime.W * 0.14, mmRuntime.H * 1.3, mmRuntime.W * 0.41 + sw2 * 16 * s, mmRuntime.H * 1.02, s * 0.78, 1, 0.85, 20);
      return;
    }
    if (mmRuntime.rel) {
      const t = mmRuntime.rel.t, e = Math.min(1, t / 0.3), e2 = e * e * (3 - 2 * e);
      const cx = mmRuntime.W / 2, cy = mmRuntime.H * 0.7 + e2 * mmRuntime.H * 0.2, w = 118 * s * (1 - 0.22 * e2);
      const fade = 1 - mmRuntime.clamp((t - 0.85) / 0.3, 0, 1);
      mmRuntime.ctx.save(); mmRuntime.ctx.globalAlpha = fade;
      drawBox(cx, cy, w, s, mmRuntime.rel.id, e > 0.55, 0);
      let lw = [cx - w - 40 * s, cy + 70 * s], rw = [cx + w + 40 * s, cy + 70 * s];
      for (let k = 0; k < 3; k++) {
        const tk = (t - 0.3 - k * 0.2) / 0.32;
        if (tk > 0 && tk < 1) {
          if (!(mmRuntime.rel.k & (1 << k))) { mmRuntime.rel.k |= 1 << k; snd('shelf'); }
          const ex = tk * tk * (3 - 2 * tk);
          const x = cx + (k - 1) * 96 * s * ex + (1 - ex) * (k % 2 ? 30 : -30) * s, y = mmRuntime.lerp(cy - 70 * s, mmRuntime.H * 0.3, ex) - Math.sin(ex * Math.PI) * 30 * s;
          drawIcon(mmRuntime.ctx, mmRuntime.rel.id, x, y, 20 * s * (1 - ex * 0.2));
          if (k % 2) rw = [x + 10 * s, y + 52 * s]; else lw = [x - 10 * s, y + 52 * s];
        }
      }
      handE('L', mmRuntime.W * 0.1, mmRuntime.H * 1.25, lw[0], lw[1], s, 1, 0.5, 20);
      handE('R', mmRuntime.W * 0.9, mmRuntime.H * 1.25, rw[0], rw[1], s, -1, 0.5, 20);
      mmRuntime.ctx.restore();
      return;
    }
    // مشي: الإيدين بتتأرجح عكس بعض مع الخطوة
    const swing = Math.sin(ph) * mv;
    handE('L', mmRuntime.W * 0.09, mmRuntime.H * 1.2, mmRuntime.W * 0.24 - bobx - swing * 8 * s, mmRuntime.H * 0.9 + bob - swing * 10 * s + Math.sin(mmRuntime.clock * 1.3) * 1.5 * s, s, 1, 0.55 + 0.1 * Math.sin(mmRuntime.clock * 1.1), 11);
    handE('R', mmRuntime.W * 0.91, mmRuntime.H * 1.2, mmRuntime.W * 0.76 + bobx + swing * 8 * s, mmRuntime.H * 0.9 + bob + swing * 10 * s + Math.sin(mmRuntime.clock * 1.3 + 1) * 1.5 * s, s, -1, 0.55 + 0.1 * Math.sin(mmRuntime.clock * 1.1 + 2), 11);
  }

// ---------- سهم الإرشاد ----------
  function guideTarget() {
    const t = guideTarget0(); if (!t) return t;
    const tz = mmRuntime.zoneOf(t.x, t.z), cz = mmRuntime.ENV.cz;
    if (tz === cz || mmRuntime.ENV.ov) return t;
    const dx = mmRuntime.roomDX();
    const wp = cz === 3 ? [0, mmRuntime.Z0 - 0.7] : tz === 3 ? [0, mmRuntime.Z0 + 0.8] : [mmRuntime.LX0 + (cz === 2 ? -0.3 : 0.3), mmRuntime.ENTRY_Z];
    return { x: wp[0], z: wp[1], icon: t.icon };
  }

function guideTarget0() {
    const { slotItem, doorP, slotOf, bayP, pileP, recvShelfP } = mmRuntime;
    if (mmRuntime.g.phase !== 'playing') return null;
    if (mmRuntime.g.tut) {
      const st = mmRuntime.g.tut.step;
      if (st === 0 || st === 4) return { x: mmRuntime.MGMT_SPOT[0], z: mmRuntime.MGMT_SPOT[1], icon: 'till' };
      if (st === 1) return null;
      if (st === 5 && !mmRuntime.playerAtTill) return { x: mmRuntime.TILL_SPOT[0], z: mmRuntime.TILL_SPOT[1], icon: 'till' };
      if (st === 2 && !mmRuntime.player.carry) {
        for (const q of mmRuntime.ITEMS) if (mmRuntime.g.door[q.id] > 0) { const _d = doorP(mmRuntime.g, q.id); return { x: _d[0], z: _d[1], icon: q.id }; }
        return { x: mmRuntime.RECV.x, z: mmRuntime.RECV.z, icon: 'till' };
      }
    }
    if (mmRuntime.player.carry) {
      // أقرب قسم ينفع فعلًا: نفس الصنف الناقص أو فاضي مناسب، وإلا خانة المخزن
      let bi2 = -1, bd2 = 1e9;
      for (let i = 0; i < mmRuntime.NS; i++) { if (!mmRuntime.canStock(mmRuntime.g, i, mmRuntime.player.carry)) continue; const cp = bayP(i >> 1, (i & 1) ? 0.3 : -0.3, 0.85), d2 = Math.hypot(cp[0] - mmRuntime.player.x, cp[1] - mmRuntime.player.z) - (slotItem(mmRuntime.g, i) ? 0.6 : 0); if (d2 < bd2) { bd2 = d2; bi2 = i; } }
      if (bi2 >= 0) { const cp = bayP(bi2 >> 1, (bi2 & 1) ? 0.3 : -0.3, 0.85); return { x: cp[0], z: cp[1], icon: mmRuntime.player.carry, sec: bi2 }; }
      const _q = pileP(mmRuntime.g, mmRuntime.player.carry); return { x: _q[0], z: _q[1], icon: mmRuntime.player.carry };
    }
    if (mmRuntime.actors.some((a) => a.state === 'queue' || a.state === 'atCounter') && !mmRuntime.playerAtTill) return { x: mmRuntime.TILL_SPOT[0], z: mmRuntime.TILL_SPOT[1], icon: 'till' };
    if (!mmRuntime.player.carry && mmRuntime.holdBay < 0 && (mmRuntime.g.unplaced || []).length) {
      const _q = recvShelfP(mmRuntime.g, mmRuntime.g.unplaced[0]);
      return { x: _q[0], z: _q[1], icon: 'till' };   // رفوف واصلة مستنية في منطقة الاستلام بره
    }
    if (!mmRuntime.player.carry) {
      let bi = -1, bs = 2;
      for (let i = 0; i < mmRuntime.NS; i++) { const q = slotItem(mmRuntime.g, i); if (!q) continue; const gid = q.id, st = mmRuntime.secOf(mmRuntime.g, i).stock; if (st < bs && (mmRuntime.g.store[gid] > 0 || mmRuntime.g.door[gid] > 0)) { bs = st; bi = i; } }
      if (bi >= 0) { const gid = slotItem(mmRuntime.g, bi).id, _p = mmRuntime.g.store[gid] > 0 ? pileP(mmRuntime.g, gid) : doorP(mmRuntime.g, gid); return { x: _p[0], z: _p[1], icon: gid, sec: bi }; }
    }
    return null;
  }

function drawGuide() {
    const { drawIcon } = mmRuntime;
    // نفس نتيجة guideTarget المحسوبة في draw() لنفس الإطار لو متاحة
    const t = mmRuntime._gtCache !== undefined ? mmRuntime._gtCache : guideTarget();
    if (!t) return;
    const dx = t.x - mmRuntime.player.x, dz = t.z - mmRuntime.player.z, dist = Math.hypot(dx, dz);
    if (dist < 1.3) return;
    const rel = mmRuntime.angd(Math.atan2(dx, dz), mmRuntime.player.yaw);
    if (Math.abs(rel) < 0.35 && mmRuntime.camMix < 0.5 && Math.abs(mmRuntime.look.pitch) < 0.5) {
      // قدامك: دايرة صغيرة بس
    }
    const ang = -rel, cx = mmRuntime.W / 2, cy = 112;
    mmRuntime.ctx.save();
    mmRuntime.ctx.fillStyle = 'rgba(22,16,12,.72)'; mmRuntime.ctx.strokeStyle = 'rgba(255,209,102,.8)'; mmRuntime.ctx.lineWidth = 2;
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.arc(cx, cy, 20, 0, 6.2832); mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
    drawIcon(mmRuntime.ctx, t.icon, cx, cy, 10);
    const sx = Math.sin(ang), sy = -Math.cos(ang), px = -sy, py = sx;
    mmRuntime.ctx.fillStyle = '#ffd166';
    mmRuntime.ctx.beginPath();
    mmRuntime.ctx.moveTo(cx + sx * 36, cy + sy * 36);
    mmRuntime.ctx.lineTo(cx + sx * 25 + px * 9, cy + sy * 25 + py * 9);
    mmRuntime.ctx.lineTo(cx + sx * 25 - px * 9, cy + sy * 25 - py * 9);
    mmRuntime.ctx.closePath(); mmRuntime.ctx.fill();
    mmRuntime.ctx.restore();
  }

function updateClock() {
    const frac = mmRuntime.clamp(1 - mmRuntime.g.timeLeft / mmRuntime.CONFIG.daySeconds, 0, 1);
    const total = mmRuntime.CONFIG.openHour * 60 + frac * (mmRuntime.CONFIG.closeHour - mmRuntime.CONFIG.openHour) * 60;
    const h24 = Math.floor(total / 60), m5 = Math.floor((total % 60) / 5) * 5;
    const txt = (h24 > 12 ? h24 - 12 : h24) + ':' + (m5 < 10 ? '0' : '') + m5 + (h24 >= 13 ? ' م' : ' ظ');
    const closed = mmRuntime.g.phase === 'playing' && (mmRuntime.g.closing || !mmRuntime.g.shopOpen);
    const label = (closed ? '🔒 ' : '') + txt;
    if (label !== mmRuntime.lastClockTxt) { mmRuntime.clockEl.textContent = label; mmRuntime.lastClockTxt = label; }
    if (mmRuntime._clockClosed !== closed) { mmRuntime._clockClosed = closed; mmRuntime.clockEl.parentNode.classList.toggle('closed', closed); }
    // إعادة رسم وجه الساعة بس لما العقرب يتحرك فعلًا (ربع دقيقة لعبة)
    const clkKey = Math.floor(total * 4) + '|' + closed;
    if (mmRuntime._clkKey === clkKey) return;
    mmRuntime._clkKey = clkKey;
    const c = mmRuntime.clkCtx, R = 30;
    c.clearRect(0, 0, 64, 64);
    c.fillStyle = '#fff6e0'; c.strokeStyle = closed ? '#ff9a86' : '#ffd166'; c.lineWidth = 4;
    c.beginPath(); c.arc(32, 32, R, 0, 6.2832); c.fill(); c.stroke();
    c.strokeStyle = '#6b4a2a'; c.lineWidth = 2.5;
    c.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; c.moveTo(32 + Math.sin(a) * 23, 32 - Math.cos(a) * 23); c.lineTo(32 + Math.sin(a) * 27, 32 - Math.cos(a) * 27); } c.stroke();
    const ha = ((total / 60) % 12) / 12 * 6.2832, ma = (total % 60) / 60 * 6.2832;
    c.lineCap = 'round';
    c.strokeStyle = '#2b2118'; c.lineWidth = 5; c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + Math.sin(ha) * 15, 32 - Math.cos(ha) * 15); c.stroke();
    c.strokeStyle = '#d62828'; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + Math.sin(ma) * 22, 32 - Math.cos(ma) * 22); c.stroke();
  }

  return {
    init() {
mmRuntime.SK_E = '#c68a64';
mmRuntime.SK_M = '#f1c29b';
mmRuntime.SK_L = '#fadcc0';
mmRuntime.SK_O = '#8d5836';
mmRuntime.fdt = 0.016;
mmRuntime.prevCarry = null;
mmRuntime.boxRise = 0;
mmRuntime.rel = null;
mmRuntime.HS = {};
// ---------- الساعة ----------
mmRuntime.clkCtx = mmRuntime.$('mm-clk').getContext('2d');
mmRuntime.clockEl = mmRuntime.$('mm-clock');
mmRuntime.lastClockTxt = '';
    },
  };
}
