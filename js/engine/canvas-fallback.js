// رسم Canvas fallback والشاشات الفيزيائية.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_canvas(mmRuntime) {
  mmRuntime.glRing = glRing;
  mmRuntime.pushRing = pushRing;
  mmRuntime.drawFaces = drawFaces;
  mmRuntime.drawTexts = drawTexts;
  mmRuntime.drawOneText = drawOneText;
  mmRuntime.rrect = rrect;
  mmRuntime.screenCanvas = screenCanvas;
  mmRuntime.drawCanvasPlane = drawCanvasPlane;
  mmRuntime.drawWorldScreen = drawWorldScreen;
  mmRuntime.drawTillScreen = drawTillScreen;
  mmRuntime.drawTillFx = drawTillFx;

function glRing(x, z, r, color, w) {
    const { pushFace } = mmRuntime;
    const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(color); if (!m) return;
    const col = [+m[1], +m[2], +m[3]], al = +m[4], hw = 0.022 * (w || 3);
    const NS2 = 28;
    for (let i = 0; i < NS2; i++) {
      const a0 = i / NS2 * Math.PI * 2, a1 = (i + 1) / NS2 * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      pushFace([[x + c0 * (r - hw), 0.02, z + s0 * (r - hw)], [x + c0 * (r + hw), 0.02, z + s0 * (r + hw)], [x + c1 * (r + hw), 0.02, z + s1 * (r + hw)], [x + c1 * (r - hw), 0.02, z + s1 * (r - hw)]], [0, 1, 0], col, [1, 1, 1], { alpha: al, unlit: true, noedge: true });
    }
  }

function pushRing(x, z, r, color, w) {
    const { projPt } = mmRuntime;
    if (!mmRuntime.ENV.ov && mmRuntime.zoneOf(x, z) !== mmRuntime.ENV.cz) return;
    if (mmRuntime.GLR.on) { glRing(x, z, r, color, w); return; }
    const pts = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26 * Math.PI * 2;
      const q = projPt([x + Math.cos(t) * r, 0.02, z + Math.sin(t) * r]);
      if (q.d < mmRuntime.NEAR + 0.05) pts.push(NaN, NaN); else pts.push(q.x, q.y);
    }
    mmRuntime.bgStrokes.push({ pts: pts, color: color, w: w || 3 });
  }

function drawFaces(list, from, to, q) {
    const { faceRGB } = mmRuntime;
    // مستوى تفاصيل Canvas عند تدهور الجودة بس: q>=2 تعبئة مسطحة بدل
    // تدرج لكل وجه، q>=3 من غير حد لكل وجه. الجودة الكاملة زي ما هي.
    const flatFill = q >= 2, noEdge = q >= 3;
    for (let i = from; i < to; i++) {
      const f = list[i];
      if (f.screen) { drawCanvasPlane(f.screen); continue; }
      if (f.txt) { drawOneText(f.txt); continue; }
      const s = f.s;
      mmRuntime.ctx.beginPath();
      mmRuntime.ctx.moveTo(s[0], s[1]);
      for (let k = 2; k < s.length; k += 2) mmRuntime.ctx.lineTo(s[k], s[k + 1]);
      mmRuntime.ctx.closePath();
      if (f.a !== 1) mmRuntime.ctx.globalAlpha = f.a;
      if (f.g && !flatFill) {
        const gd = mmRuntime.ctx.createLinearGradient(0, f.y0, 0, f.y1);
        gd.addColorStop(0, faceRGB(f, 1));
        gd.addColorStop(1, faceRGB(f, f.g));
        mmRuntime.ctx.fillStyle = gd;
      } else mmRuntime.ctx.fillStyle = faceRGB(f, f.g ? (1 + f.g) / 2 : 1);
      mmRuntime.ctx.fill();
      if (f.up && f.a === 1) { mmRuntime.ctx.strokeStyle = faceRGB(f, 1.22); mmRuntime.ctx.lineWidth = 1.1; mmRuntime.ctx.lineJoin = 'round'; mmRuntime.ctx.stroke(); }
      else if (!noEdge && f.a === 1 && f.ed && f.w > 2.5 && f.h > 2.5) {
        // حد خفيف غامق: بيقفل الفواصل بين الأوجه ويدّي حدود نضيفة
        mmRuntime.ctx.strokeStyle = faceRGB(f, 0.74); mmRuntime.ctx.lineWidth = 0.8; mmRuntime.ctx.lineJoin = 'round';
        mmRuntime.ctx.stroke();
      }
      if (f.a !== 1) mmRuntime.ctx.globalAlpha = 1;
    }
  }

function drawTexts() { for (const t of mmRuntime.texts) drawOneText(t); }

function drawOneText(t) {
    const { drawIcon } = mmRuntime;
    if (t.pts) {
      const q = t.pts, lw = t.localW || 100, lh = t.localH || 100;
      mmRuntime.ctx.save();
      mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(q[0].x, q[0].y); mmRuntime.ctx.lineTo(q[1].x, q[1].y); mmRuntime.ctx.lineTo(q[3].x, q[3].y); mmRuntime.ctx.lineTo(q[2].x, q[2].y); mmRuntime.ctx.closePath(); mmRuntime.ctx.clip();
      const a = (q[1].x - q[0].x) / lw, b = (q[1].y - q[0].y) / lw;
      const cc = (q[2].x - q[0].x) / lh, dd = (q[2].y - q[0].y) / lh;
      mmRuntime.ctx.setTransform(a * mmRuntime.dpr, b * mmRuntime.dpr, cc * mmRuntime.dpr, dd * mmRuntime.dpr, q[0].x * mmRuntime.dpr, q[0].y * mmRuntime.dpr);
      mmRuntime.ctx.globalAlpha = t.alpha;
      if (t.kind === 'icon') drawIcon(mmRuntime.ctx, t.text, lw / 2, lh / 2, 52);
      else {
        mmRuntime.ctx.font = (t.bold ? '700 ' : '') + '100px ' + mmRuntime.EMOJI_FONT;
        mmRuntime.ctx.textAlign = 'center'; mmRuntime.ctx.textBaseline = 'middle'; mmRuntime.ctx.lineWidth = 14; mmRuntime.ctx.lineJoin = 'round';
        mmRuntime.ctx.strokeStyle = t.color === '#3a2a1c' ? 'rgba(255,246,230,.85)' : 'rgba(24,14,8,.55)';
        mmRuntime.ctx.strokeText(t.text, lw / 2, lh / 2); mmRuntime.ctx.fillStyle = t.color; mmRuntime.ctx.fillText(t.text, lw / 2, lh / 2);
      }
      mmRuntime.ctx.restore(); mmRuntime.ctx.setTransform(mmRuntime.dpr, 0, 0, mmRuntime.dpr, 0, 0); mmRuntime.ctx.globalAlpha = 1;
      return;
    }
    {
      if (t.kind === 'bubble') {
        const size = Math.max(20, Math.min(42, t.size));
        const wide = t.qty > 1;
        const w = size * (wide ? 1.85 : 1.35), h = size * 1.05, x = t.x - w / 2, y = t.y - h;
        mmRuntime.ctx.globalAlpha = 1;
        mmRuntime.ctx.fillStyle = 'rgba(255,255,255,.96)';
        mmRuntime.ctx.strokeStyle = 'rgba(40,26,14,.35)';
        mmRuntime.ctx.lineWidth = 1.5;
        mmRuntime.ctx.beginPath();
        if (mmRuntime.ctx.roundRect) mmRuntime.ctx.roundRect(x, y, w, h, size * 0.3); else mmRuntime.ctx.rect(x, y, w, h);
        mmRuntime.ctx.fill(); mmRuntime.ctx.stroke();
        mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(t.x - 5, y + h - 1); mmRuntime.ctx.lineTo(t.x, y + h + 6); mmRuntime.ctx.lineTo(t.x + 5, y + h - 1); mmRuntime.ctx.fill();
        const iy = y + h * 0.42;
        drawIcon(mmRuntime.ctx, t.item, t.x - (wide ? size * 0.30 : 0), iy, size * 0.30);
        if (wide) {
          mmRuntime.ctx.fillStyle = '#2b2118';
          mmRuntime.ctx.font = '700 ' + Math.round(size * 0.52) + 'px ' + mmRuntime.EMOJI_FONT;
          mmRuntime.ctx.textAlign = 'left'; mmRuntime.ctx.textBaseline = 'middle';
          mmRuntime.ctx.fillText('×' + t.qty, t.x - size * 0.04, iy);
        }
        const bw = w - 10, bx = x + 5, by = y + h - 8;
        mmRuntime.ctx.fillStyle = 'rgba(40,26,14,.16)'; mmRuntime.ctx.fillRect(bx, by, bw, 4);
        mmRuntime.ctx.fillStyle = t.pat < 32 ? '#e5383b' : t.pat < 62 ? '#f3a712' : '#2a9d8f';
        mmRuntime.ctx.fillRect(bx, by, bw * mmRuntime.clamp(t.pat, 0, 100) / 100, 4);
      } else if (t.kind === 'icon') {
        mmRuntime.ctx.globalAlpha = t.alpha;
        drawIcon(mmRuntime.ctx, t.text, t.x, t.y, Math.max(3.5, t.size * 0.52));
        mmRuntime.ctx.globalAlpha = 1;
      } else {
        mmRuntime.ctx.globalAlpha = t.alpha;
        mmRuntime.ctx.font = (t.bold ? '700 ' : '') + Math.round(t.size) + 'px ' + mmRuntime.EMOJI_FONT;
        mmRuntime.ctx.textAlign = 'center'; mmRuntime.ctx.textBaseline = 'middle';
        mmRuntime.ctx.lineWidth = Math.max(2, t.size * 0.16);
        mmRuntime.ctx.strokeStyle = t.color === '#3a2a1c' ? 'rgba(255,246,230,.85)' : 'rgba(24,14,8,.55)';
        mmRuntime.ctx.strokeText(t.text, t.x, t.y);
        mmRuntime.ctx.fillStyle = t.color;
        mmRuntime.ctx.fillText(t.text, t.x, t.y);
        mmRuntime.ctx.globalAlpha = 1;
      }
    }
  }

// ---------- شاشة الكاشير ----------
  function rrect(x, y, w, h, r) {
    mmRuntime.ctx.beginPath();
    if (mmRuntime.ctx.roundRect) mmRuntime.ctx.roundRect(x, y, w, h, r);
    else {
      mmRuntime.ctx.moveTo(x + r, y); mmRuntime.ctx.lineTo(x + w - r, y); mmRuntime.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      mmRuntime.ctx.lineTo(x + w, y + h - r); mmRuntime.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      mmRuntime.ctx.lineTo(x + r, y + h); mmRuntime.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      mmRuntime.ctx.lineTo(x, y + r); mmRuntime.ctx.quadraticCurveTo(x, y, x + r, y); mmRuntime.ctx.closePath();
    }
  }

function screenCanvas(kind) {
    const { posButtons } = mmRuntime;
    const T = mmRuntime.g.till;
    const sig = kind === 'pc' ? 'pc|' + mmRuntime.v2ShopName(mmRuntime.g) : JSON.stringify(['reg', T.state, T.cust ? T.cust.qid : 0, T.lines, T.total, T.scanI, (T.units || []).length, T.want, T.method, T.tender, T.change, T.given, T.err > 0 ? 1 : 0, T.lastTotal, T.led, mmRuntime.g.pos && mmRuntime.g.pos.accept, posButtons(mmRuntime.g).map((b) => b.id + b.label + !!b.disabled), mmRuntime.g.maint && mmRuntime.g.maint.belt]);
    let cv = mmRuntime.screenCanvases[kind];
    if (cv && cv._sig === sig) return cv;
    if (!cv) { cv = document.createElement('canvas'); cv.width = mmRuntime.TSW * 2; cv.height = mmRuntime.TSH * 2; mmRuntime.screenCanvases[kind] = cv; }
    cv._sig = sig;
    const c = cv.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, mmRuntime.TSW, mmRuntime.TSH);
    c.direction = 'rtl'; c.textBaseline = 'middle';
    const bg = c.createLinearGradient(0, 0, 0, mmRuntime.TSH);
    if (kind === 'pc') {
      bg.addColorStop(0, '#10161d'); bg.addColorStop(1, '#080d12');
      c.fillStyle = bg; c.fillRect(0, 0, mmRuntime.TSW, mmRuntime.TSH);
      c.fillStyle = 'rgba(126,224,192,.04)'; for (let y = 0; y < mmRuntime.TSH; y += 4) c.fillRect(0, y, mmRuntime.TSW, 1);
      c.fillStyle = '#2f6b52'; c.beginPath(); c.arc(18, 18, 5, 0, 7); c.fill();
      c.textAlign = 'center';
      c.fillStyle = '#3d545f'; c.font = '800 44px ' + mmRuntime.EMOJI_FONT; c.fillText('💻', mmRuntime.TSW / 2, 78);
      c.fillStyle = '#54707d'; c.font = '700 18px ' + mmRuntime.EMOJI_FONT; c.fillText(mmRuntime.v2ShopName(mmRuntime.g), mmRuntime.TSW / 2, 124, mmRuntime.TSW - 24);
      c.fillStyle = '#3d545f'; c.font = '600 12px ' + mmRuntime.EMOJI_FONT; c.fillText('التطويرات والإدارة', mmRuntime.TSW / 2, 150);
    } else {
      bg.addColorStop(0, '#0f2a22'); bg.addColorStop(1, '#07140f');
      c.fillStyle = bg; c.fillRect(0, 0, mmRuntime.TSW, mmRuntime.TSH);
      c.fillStyle = 'rgba(126,224,192,.05)'; for (let y = 0; y < mmRuntime.TSH; y += 4) c.fillRect(0, y, mmRuntime.TSW, 1);
      c.fillStyle = '#134a3a'; c.fillRect(0, 0, mmRuntime.TSW, 26);
      c.fillStyle = '#9ff0cf'; c.font = '700 13px ' + mmRuntime.EMOJI_FONT; c.textAlign = 'right'; c.fillText('ماركت مانيا · الكاشير', mmRuntime.TSW - 10, 13);
      c.textAlign = 'left'; c.fillStyle = T.led === 'amber' ? '#ffb703' : '#4ade80'; c.beginPath(); c.arc(14, 13, 4, 0, 7); c.fill();
      const PN = { cash: ['كاش', '💵'], card: ['كارت', '💳'], wallet: ['محفظة', '📱'] };
      // مرحلة 5 (عرض بس): خطوات دفع واضحة ١ مسح ← ٢ دفع ← ٣ باقي، بنود
      // الفاتورة بسعرها المثبت، وإجمالي/باقي كبار. مستطيلات الأزرار نفسها
      // من posButtons (رسم ولمس واحد) والحسابات ما اتلمستش.
      const W = mmRuntime.TSW, F = mmRuntime.EMOJI_FONT;
      const rr = (x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
      const step = T.state === 'scan' ? 0 : (T.state === 'pay' || T.state === 'paying') ? 1 : T.state === 'change' ? 2 : T.state === 'done' ? 3 : -1;
      const steps = (y) => {
        ['١ · مسح المنتجات', '٢ · الدفع', '٣ · الباقي'].forEach((t, i) => {
          const x = W - 10 - (i + 1) * 100 + 4;   // RTL: الخطوة الأولى يمين
          c.fillStyle = i === step ? '#ffd166' : i < step ? '#175c48' : 'rgba(255,255,255,.08)';
          c.strokeStyle = i === step ? '#fff3d6' : '#3f9d7c'; c.lineWidth = 1.5;
          rr(x, y, 96, 22, 11); c.fill(); c.stroke();
          c.fillStyle = i === step ? '#3a2408' : i < step ? '#9ff0cf' : '#6fae97';
          c.font = '900 12.5px ' + F; c.textAlign = 'center';
          c.fillText((i < step ? '✓ ' : '') + t, x + 48, y + 11.5, 92);
        });
      };
      const drawBtns = () => {
        for (const b of posButtons(mmRuntime.g)) {
          if (b.disabled) { c.fillStyle = '#2c3833'; c.strokeStyle = '#4a5a53'; }
          else if (b.want) { const gd = c.createLinearGradient(0, b.y, 0, b.y + b.h); gd.addColorStop(0, '#ffd166'); gd.addColorStop(1, '#f4a72c'); c.fillStyle = gd; c.strokeStyle = '#fff3d6'; }
          else { c.fillStyle = '#175c48'; c.strokeStyle = '#7ee0c0'; }
          c.lineWidth = 2; rr(b.x, b.y, b.w, b.h, 10); c.fill(); c.stroke();
          c.fillStyle = b.disabled ? '#7d8b86' : b.want ? '#3a2408' : '#ffffff';
          c.font = '900 ' + (b.h > 40 ? 20 : 17) + 'px ' + F; c.textAlign = 'center';
          c.fillText(b.label + (b.disabled ? ' ✕' : ''), b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 6);
        }
      };
      c.textAlign = 'center';
      if (!T.cust && T.state !== 'done') {
        c.fillStyle = '#9ff0cf'; c.font = '900 40px ' + F; c.fillText('✓ جاهز', W / 2, 78);
        c.fillStyle = '#cfe9dc'; c.font = '800 16px ' + F; c.fillText('مستني الزبون الجاي على السير', W / 2, 118);
        c.fillStyle = '#6fae97'; c.font = '700 13px ' + F; c.fillText('١ دوس المنتجات على السير · ٢ اختار الدفع · ٣ طلّع الباقي', W / 2, 146, W - 16);
        if (mmRuntime.g.maint && mmRuntime.g.maint.belt) { c.fillStyle = '#ffb3a3'; c.font = '800 15px ' + F; c.fillText('⚠ السير بطيء · محتاج صيانة', W / 2, 174); }
      } else if (T.state === 'change') {
        const remain = Math.max(0, T.change - (T.given || 0));
        c.textAlign = 'right'; c.fillStyle = '#ffd166'; c.font = '900 15px ' + F;
        c.fillText('٣ · الباقي للزبون', W - 10, 40);
        c.fillStyle = '#ffffff'; c.font = '900 34px ' + F;
        c.fillText(remain + ' ج', W - 10, 68);
        c.textAlign = 'left'; c.fillStyle = '#cfe9dc'; c.font = '800 13.5px ' + F;
        c.fillText('الإجمالي ' + T.total + ' · دفع ' + T.tender, 10, 42);
        c.fillText('الباقي كله ' + T.change + ' · طلّعت ' + (T.given || 0), 10, 64);
        if (T.err > 0) { c.fillStyle = '#ff9a86'; c.fillText('⚠ لسه فاضل ' + remain, 10, 78); }
        drawBtns();
      } else {
        steps(32);
        const lines = T.lines || [];
        if (T.state === 'scan') {
          // بنود الفاتورة يمين (آخر ٤) والإجمالي كبير شمال
          c.textAlign = 'right'; c.font = '800 14px ' + F;
          if (!lines.length) { c.fillStyle = '#8fcbb4'; c.fillText('فاتورة جديدة · دوس أول منتج على السير', W - 12, 84, 196); }
          lines.slice(-4).forEach((l, i) => {
            const it = mmRuntime.ITEMS[mmRuntime.IDX[l.id]];
            c.fillStyle = i === Math.min(3, lines.length - 1) ? '#ffffff' : '#a9d8c4';
            c.fillText(it.emoji + ' ' + it.name + ' ×' + l.q + '  =  ' + (l.q * l.p) + ' ج', W - 12, 74 + i * 22, 196);
          });
          c.fillStyle = 'rgba(255,209,102,.14)'; c.strokeStyle = '#ffd166'; c.lineWidth = 1.5;
          rr(10, 58, 104, 78, 12); c.fill(); c.stroke();
          c.textAlign = 'center'; c.fillStyle = '#ffd166'; c.font = '800 13px ' + F; c.fillText('الإجمالي', 62, 76);
          c.fillStyle = '#ffffff'; c.font = '900 32px ' + F; c.fillText(T.total + ' ج', 62, 108, 100);
          c.fillStyle = T.err > 0 ? '#ff9a86' : '#9ff0cf'; c.font = '900 15px ' + F;
          c.fillText((T.err > 0 ? '⚠ ' : '') + 'دوس المنتج نفسه على السير · اتمسح ' + T.scanI + ' من ' + ((T.units || []).length), W / 2, 156, W - 12);
          const n = Math.max(1, (T.units || []).length);
          c.fillStyle = 'rgba(255,255,255,.18)'; rr(16, 172, W - 32, 14, 7); c.fill();
          c.fillStyle = '#35d07f'; if (T.scanI > 0) { rr(16 + (W - 32) * (1 - T.scanI / n), 172, (W - 32) * T.scanI / n, 14, 7); c.fill(); }
        } else {
          const done = T.state === 'done';
          c.fillStyle = '#ffd166'; c.font = '800 14px ' + F;
          c.fillText(done ? 'الإجمالي المدفوع' : 'الإجمالي', W / 2, 68);
          c.fillStyle = '#ffffff'; c.font = '900 44px ' + F;
          c.fillText((done ? (T.lastTotal || 0) : T.total) + ' ج', W / 2, 100);
          let st = '', col = '#9ff0cf';
          if (T.state === 'pay') { st = 'الزبون اختار ' + PN[T.want || 'cash'][1] + ' ' + PN[T.want || 'cash'][0] + (T.change ? ' · هيدفع ' + T.tender + ' والباقي ' + T.change : '') + ' · دوس طريقة الدفع'; col = '#ffd166'; }
          else if (T.state === 'paying') st = 'جاري الدفع…';
          else if (done) { st = '✓ تم الدفع · شكرًا، الزبون الجاي'; col = '#8be28b'; }
          c.fillStyle = T.err > 0 ? '#ff9a86' : col; c.font = '900 14.5px ' + F;
          c.fillText((T.err > 0 ? '⚠ ' : '') + st, W / 2, 124, W - 12);
          drawBtns();
        }
      }
    }
    return cv;
  }

function drawCanvasPlane(sc) {
    // Canvas fallback: استيفاء منظور صحيح بالعمق لكل نقطة + خلايا صغيرة، وكلها مقصوصة
    // على رباعي الشاشة الفيزيائي نفسه. مفيش ركن رابع مهمل ولا بكسل برة الإطار.
    const q = sc.pts, cv = sc.canvas;
    const P = (u, v) => {
      const w = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
      let den = 0, x = 0, y = 0;
      for (let i = 0; i < 4; i++) { const k = w[i] / q[i].d; den += k; x += k * q[i].x; y += k * q[i].y; }
      return [x / den, y / den];
    };
    mmRuntime.ctx.save(); mmRuntime.ctx.setTransform(mmRuntime.dpr, 0, 0, mmRuntime.dpr, 0, 0);
    mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(q[0].x, q[0].y); mmRuntime.ctx.lineTo(q[1].x, q[1].y); mmRuntime.ctx.lineTo(q[3].x, q[3].y); mmRuntime.ctx.lineTo(q[2].x, q[2].y); mmRuntime.ctx.closePath(); mmRuntime.ctx.clip();
    const NX = 12, NY = 8;
    for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) {
      const p00 = P(ix / NX, iy / NY), p10 = P((ix + 1) / NX, iy / NY), p01 = P(ix / NX, (iy + 1) / NY), p11 = P((ix + 1) / NX, (iy + 1) / NY);
      const cx = (p00[0] + p10[0] + p01[0] + p11[0]) / 4, cy = (p00[1] + p10[1] + p01[1] + p11[1]) / 4;
      const grow = (pt) => { const dx = pt[0] - cx, dy = pt[1] - cy, l = Math.hypot(dx, dy) || 1; return [pt[0] + dx / l * 0.7, pt[1] + dy / l * 0.7]; };
      const c00 = grow(p00), c10 = grow(p10), c11 = grow(p11), c01 = grow(p01);
      mmRuntime.ctx.save(); mmRuntime.ctx.beginPath(); mmRuntime.ctx.moveTo(c00[0], c00[1]); mmRuntime.ctx.lineTo(c10[0], c10[1]); mmRuntime.ctx.lineTo(c11[0], c11[1]); mmRuntime.ctx.lineTo(c01[0], c01[1]); mmRuntime.ctx.closePath(); mmRuntime.ctx.clip();
      const sw = cv.width / NX, sh = cv.height / NY;
      mmRuntime.ctx.setTransform((p10[0] - p00[0]) / sw * mmRuntime.dpr, (p10[1] - p00[1]) / sw * mmRuntime.dpr, (p01[0] - p00[0]) / sh * mmRuntime.dpr, (p01[1] - p00[1]) / sh * mmRuntime.dpr, p00[0] * mmRuntime.dpr, p00[1] * mmRuntime.dpr);
      mmRuntime.ctx.drawImage(cv, ix * sw, iy * sh, sw, sh, 0, 0, sw, sh);
      mmRuntime.ctx.restore();
    }
    mmRuntime.ctx.restore(); mmRuntime.ctx.setTransform(mmRuntime.dpr, 0, 0, mmRuntime.dpr, 0, 0);
  }

function drawWorldScreen(q4, kind) {
    const { projPt } = mmRuntime;
    if (!mmRuntime.zoneVisible(0)) return;
    if (kind === 'reg' ? mmRuntime.cam.p[2] >= q4[0][2] : mmRuntime.cam.p[2] <= q4[0][2]) return;
    const q = q4.map(projPt);
    if (q.some((pt) => pt.d <= mmRuntime.NEAR)) return;
    if (q.every((pt) => pt.x < 0) || q.every((pt) => pt.x > mmRuntime.W) || q.every((pt) => pt.y < 0) || q.every((pt) => pt.y > mmRuntime.H)) return;
    const pts = [q[0], q[1], q[3], q[2]];   // شمال-فوق، يمين-فوق، شمال-تحت، يمين-تحت
    const cv = screenCanvas(kind);
    if (mmRuntime.GLR.on) mmRuntime.GLR.canvasPlane(kind, cv, pts, cv._sig);
    else mmRuntime.faces.push({ d: pts.reduce((a, pt) => a + pt.d, 0) / 4 - 0.01, screen: { canvas: cv, pts: pts }, txt: null });
  }

function drawTillScreen() {
    const { pcQuad, regQuad } = mmRuntime;
    drawWorldScreen(pcQuad(), 'pc');
    drawWorldScreen(regQuad(), 'reg');
  }

function drawTillFx() {
    const { boxR } = mmRuntime;
    const T = mmRuntime.g.till, c = T.cust;
    if (!c || (T.state !== 'paying' && T.state !== 'change')) return;
    const rx = mmRuntime.REG_X + 0.62, rz = mmRuntime.TILL_Z - mmRuntime.TILL_D / 2 + 0.3;
    const t = Math.min(1, T.t / 0.55);
    if (T.state === 'change') {
      boxR(mmRuntime.REG_X - 0.55, 1.012, mmRuntime.TILL_Z - 0.2, 0.22, 0.01, 0.1, 0.2, 0, 0, '#9ad5a0');
      boxR(mmRuntime.REG_X - 0.52, 1.024, mmRuntime.TILL_Z - 0.18, 0.22, 0.01, 0.1, -0.1, 0, 0, '#c9a227');
      return;
    }
    if (T.method === 'card') {
      boxR(rx, 1.4 - t * 0.2, rz - 0.1, 0.17, 0.02, 0.11, 0.1, 0, 0, '#f2c14e');
    } else if (T.method === 'wallet') {
      boxR(rx, 1.42 - t * 0.18, rz - 0.1, 0.13, 0.03, 0.21, 0.15, 0, 0, '#1f2933');
      boxR(rx, 1.435 - t * 0.18, rz - 0.1, 0.1, 0.01, 0.15, 0.15, 0, 0, '#7ee0c0');
    } else {
      boxR(mmRuntime.REG_X - 0.55, 1.012, mmRuntime.TILL_Z - 0.2, 0.22, 0.01, 0.1, 0.2, 0, 0, '#9ad5a0');
    }
  }

  return {
    init() {
// ---------- رسم ----------
mmRuntime.bgStrokes = [];
mmRuntime.screenCanvases = {};
    },
  };
}
