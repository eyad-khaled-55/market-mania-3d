// رسم الحي والمطر والعربات والوسخ.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_townScene(mmRuntime) {
  mmRuntime.drawV2World = drawV2World;
  mmRuntime.drawV2Rain = drawV2Rain;

// ---------- قمامة أرض واقعية: ورق وكراتين وأكياس وعلب وزجاجات ----------
// النوع والاتجاه والألوان حتمية من id البقعة ومكانها المحفوظين، فالشكل ثابت
// كل إطار وبعد الحفظ/التحميل، من غير أي حقول حفظ جديدة ومن غير تغيير منطق
// الاتساخ أو التنظيف أو السمعة. kind المحفوظ زي ما هو: spill = سائل مسكوب
// جنبه علبة/زجاجة واقعة، وtrash = واحدة من ست عائلات قمامة بالتناوب.
function drawDirt(d) {
    const { wbox, boxR, ball, frustum, pushFace, lightAt, regionLight, hash, shadowEllipse } = mmRuntime;
    let ks = 0;
    const seed = d.id * 131.7 + d.x * 17.31 + d.z * 29.17;
    const rnd = () => hash(seed + (++ks) * 7.13);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
    const yaw0 = rnd() * Math.PI * 2;
    const c0 = Math.cos(yaw0), s0 = Math.sin(yaw0);
    const P = (dx, dz) => [d.x + dx * c0 + dz * s0, d.z - dx * s0 + dz * c0];   // إزاحة محلية بنفس تحويل yaw الصناديق
    const PAPER = ['#f4f1e8', '#ece5d3', '#e2dbc8', '#f7f3ea'];
    const KRAFT = ['#c49a63', '#b98d55', '#cfa96f'];
    const LABEL = ['#c0392b', '#2471a3', '#1e8449', '#d4820a', '#7d3c98'];
    shadowEllipse(d.x, d.z, 0.36, 0.28, 0.15);

    // أسطوانة واقعة على جنبها (علبة/زجاجة): المحور أفقي باتجاه yaw
    function tube(cx, cz, yaw, len, r0, r1, col, opt) {
      opt = opt || {};
      const ax = [Math.cos(yaw), 0, -Math.sin(yaw)], side = [Math.sin(yaw), 0, Math.cos(yaw)];
      const cy = Math.max(r0, r1) * 0.96;
      const pt = (t, r, a) => [cx + ax[0] * t + side[0] * Math.sin(a) * r, cy + Math.cos(a) * r, cz + ax[2] * t + side[2] * Math.sin(a) * r];
      const seg = 10, region = regionLight(cx);
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
        const nn = [side[0] * Math.sin(am), Math.cos(am), side[2] * Math.sin(am)];
        pushFace([pt(-len / 2, r0, a0), pt(-len / 2, r0, a1), pt(len / 2, r1, a1), pt(len / 2, r1, a0)], nn, col, lightAt(nn, region), { alpha: opt.alpha, noedge: true, bias: opt.bias });
      }
      if (!opt.nocap) for (const e of [-1, 1]) {
        const r = e < 0 ? r0 : r1, pts = [];
        for (let i = 0; i < seg; i++) pts.push(pt(e * len / 2, r, i / seg * Math.PI * 2));
        const nn = [ax[0] * e, 0, ax[2] * e];
        pushFace(pts, nn, opt.capCol || col, lightAt(nn, region), { alpha: opt.alpha, noedge: true, bias: opt.bias });
      }
    }
    // بقعة سائل مسطحة غير منتظمة
    function blob(cx, cz, rx, rz, yaw, col, alpha) {
      const pts = [], c = Math.cos(yaw), s = Math.sin(yaw);
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * Math.PI * 2, w = 1 + 0.22 * Math.sin(a * 3 + seed);
        const lx = Math.cos(a) * rx * w, lz = Math.sin(a) * rz * w;
        pts.push([cx + lx * c + lz * s, 0.014, cz - lx * s + lz * c]);
      }
      pushFace(pts, [0, 1, 0], col, lightAt([0, 1, 0], regionLight(cx)), { alpha, noedge: true, bias: -0.02 });
    }
    function paperBall(cx, cz, r, col) {
      ball(cx, r * 0.8, cz, r, r * 0.8, r * 0.92, col, { seg: 3, rings: 2 });
      for (let i = 0; i < 3; i++) {   // أطراف ورق ناتئة وخطوط تجعيد
        const a = rnd() * Math.PI * 2;
        boxR(cx + Math.cos(a) * r * 0.75, r * (0.9 + rnd() * 0.5), cz + Math.sin(a) * r * 0.75,
          r * 0.9, 0.008, r * 0.55, a, (rnd() - 0.5) * 1.1, (rnd() - 0.5) * 1.1, col, {});
      }
      boxR(cx, r * 1.45, cz, r * 1.15, 0.006, r * 0.16, rnd() * 3, 0.25, 0.1, '#cbbfa5', { noedge: true });
    }
    function sheet(cx, cz, yaw, w, dep, col, printed) {
      wbox(cx, 0.014, cz, w, 0.012, dep, yaw, col, { noedge: true });
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const at = (dx, dz) => [cx + dx * c + dz * s, cz - dx * s + dz * c];
      if (printed) {
        let p = at(-w * 0.22, -dep * 0.32);
        wbox(p[0], 0.026, p[1], w * 0.5, 0.006, dep * 0.13, yaw, '#3c4148', { noedge: true, bias: -0.02 });   // عنوان
        p = at(w * 0.27, -dep * 0.1);
        wbox(p[0], 0.026, p[1], w * 0.34, 0.006, dep * 0.42, yaw, pick(['#7d97a8', '#a88d7d', '#8da87d']), { noedge: true, bias: -0.02 });   // صورة
        for (let i = 0; i < 4; i++) {   // سطور أعمدة
          p = at(-w * 0.24, -dep * 0.12 + i * dep * 0.15);
          wbox(p[0], 0.026, p[1], w * 0.42, 0.006, 0.016, yaw, '#8b9096', { noedge: true, bias: -0.02 });
        }
      }
      const fp = at(w * 0.44, dep * 0.42);   // ركن مثني لفوق
      boxR(fp[0], 0.035, fp[1], w * 0.2, 0.008, dep * 0.2, yaw, -0.55, 0.35, col, { noedge: true });
    }
    function can(cx, cz, yaw) {
      const col = pick(LABEL);
      tube(cx, cz, yaw, 0.14, 0.052, 0.052, '#c8cfd6', { capCol: '#e3e8ec' });
      tube(cx, cz, yaw, 0.09, 0.0535, 0.0535, col, { nocap: true, bias: -0.004 });   // ملصق
      const c = Math.cos(yaw), s = Math.sin(yaw);
      tube(cx + c * 0.063, cz - s * 0.063, yaw, 0.014, 0.054, 0.054, '#aeb7bf', { nocap: true });   // حافة العلبة
    }
    function bottle(cx, cz, yaw) {
      const col = pick(['#5d9c6e', '#6fa8c9', '#c9b458', '#9db8a4']);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const at = (t) => [cx + c * t, cz - s * t];
      let p = at(-0.055);
      tube(p[0], p[1], yaw, 0.17, 0.046, 0.046, col, { alpha: 0.9, capCol: col });   // جسم
      tube(p[0], p[1], yaw, 0.075, 0.0475, 0.0475, pick(['#f2ede0', '#c0392b', '#2471a3']), { nocap: true, bias: -0.004 });   // ملصق
      p = at(0.055); tube(p[0], p[1], yaw, 0.05, 0.046, 0.018, col, { alpha: 0.9, nocap: true });   // كتف
      p = at(0.095); tube(p[0], p[1], yaw, 0.035, 0.018, 0.018, col, { alpha: 0.9, nocap: true });   // رقبة
      p = at(0.122); tube(p[0], p[1], yaw, 0.026, 0.021, 0.021, pick(LABEL), {});   // غطاء
    }
    function openBox(cx, cz, yaw) {
      const W = 0.4, D = 0.3, H = 0.23, t = 0.018, col = pick(KRAFT), dark = '#8a6238';
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const at = (dx, dz) => [cx + dx * c + dz * s, cz - dx * s + dz * c];
      wbox(cx, 0.012, cz, W, 0.024, D, yaw, col, {});
      let p = at(0, D / 2 - t / 2); wbox(p[0], H / 2, p[1], W, H, t, yaw, col, { grad: true });
      p = at(0, -D / 2 + t / 2); wbox(p[0], H / 2, p[1], W, H, t, yaw, col, { grad: true });
      p = at(W / 2 - t / 2, 0); wbox(p[0], H / 2, p[1], t, H, D, yaw, col, { grad: true });
      p = at(-W / 2 + t / 2, 0); wbox(p[0], H / 2, p[1], t, H, D, yaw, col, { grad: true });
      wbox(cx, 0.03, cz, W - 0.05, 0.012, D - 0.05, yaw, dark, { noedge: true });   // قاع داخلي غامق
      paperBall(cx + (rnd() - 0.5) * 0.12, cz + (rnd() - 0.5) * 0.08, 0.075, pick(PAPER));   // ورق مكعور جواها
      p = at(0, D / 2 + 0.055); boxR(p[0], H + 0.015, p[1], W, 0.014, 0.15, yaw, 0.62, 0, col, {});   // أغطية مفتوحة
      p = at(0, -D / 2 - 0.055); boxR(p[0], H + 0.015, p[1], W, 0.014, 0.15, yaw, -0.62, 0, col, {});
      p = at(W / 2 + 0.05, 0); boxR(p[0], H + 0.01, p[1], 0.14, 0.014, D, yaw, 0, -0.55, col, {});
      p = at(-W / 2 - 0.05, 0); boxR(p[0], H + 0.01, p[1], 0.14, 0.014, D, yaw, 0, 0.55, col, {});
      p = at(-W * 0.18, D / 2 + 0.006); wbox(p[0], H * 0.55, p[1], 0.15, 0.1, 0.008, yaw, '#f2ede0', { noedge: true, bias: -0.004 });   // ملصق شحن
      p = at(W * 0.28, D / 2 + 0.006); wbox(p[0], H * 0.55, p[1], 0.05, 0.1, 0.008, yaw, '#c0392b', { noedge: true, bias: -0.004 });
    }
    function foldedBox(cx, cz, yaw) {
      for (let i = 0; i < 3; i++)
        wbox(cx + (rnd() - 0.5) * 0.04, 0.018 + i * 0.026, cz + (rnd() - 0.5) * 0.04, 0.48 - i * 0.03, 0.024, 0.34 - i * 0.02, yaw + (rnd() - 0.5) * 0.22, KRAFT[i % KRAFT.length], {});
      const c = Math.cos(yaw), s = Math.sin(yaw);
      wbox(cx, 0.086, cz, 0.1, 0.008, 0.35, yaw, '#e8ddc4', { noedge: true, bias: -0.01 });   // شريط لاصق
      const p = [cx + 0.13 * c + 0.08 * s, cz - 0.13 * s + 0.08 * c];
      wbox(p[0], 0.086, p[1], 0.14, 0.008, 0.1, yaw, '#f2ede0', { noedge: true, bias: -0.01 });   // ملصق
      const q = [cx + 0.26 * c + 0.15 * s, cz - 0.26 * s + 0.15 * c];
      boxR(q[0], 0.05, q[1], 0.14, 0.016, 0.16, yaw, -0.4, 0.3, KRAFT[1], {});   // ركن مثني
    }
    function bag(cx, cz, yaw) {
      const col = pick(['#f2f0ea', '#bcd6ee', '#f2c4c4', '#c4e3c0', '#f6df8e']);
      const stripe = pick(LABEL);
      frustum(cx, 0.17, cz, 0.31, 0.21, 0.23, 0.14, 0.34, yaw, col, { grad: true });
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const at = (dx, dz) => [cx + dx * c + dz * s, cz - dx * s + dz * c];
      let p = at(0, 0.088);
      wbox(p[0], 0.17, p[1], 0.2, 0.09, 0.01, yaw, stripe, { noedge: true, bias: -0.004 });   // شريط/لوجو الكيس
      for (const dz of [-0.045, 0.045]) {   // إيدين الكيس
        for (const dx of [-0.07, 0.07]) { p = at(dx, dz); wbox(p[0], 0.4, p[1], 0.018, 0.13, 0.012, yaw, stripe, {}); }
        p = at(0, dz); wbox(p[0], 0.465, p[1], 0.16, 0.018, 0.012, yaw, stripe, {});
      }
      p = at(0.03, 0);
      boxR(p[0], 0.42, p[1], 0.16, 0.2, 0.012, yaw, 0.18, 0.22, pick(PAPER), {});   // ورقة طالعة من الكيس
      p = at(0.2, 0.1);
      ball(p[0], 0.05, p[1], 0.11, 0.055, 0.09, col, { seg: 4, rings: 2 });   // جزء مكعور عند القاعدة
    }
    function scraps(n) {
      for (let i = 0; i < n; i++) {
        const p = P((rnd() - 0.5) * 0.62, (rnd() - 0.5) * 0.5);
        wbox(p[0], 0.012, p[1], 0.07 + rnd() * 0.07, 0.008, 0.05 + rnd() * 0.05, rnd() * 3.1, pick(PAPER.concat(KRAFT)), { noedge: true });
      }
    }

    if (d.kind === 'spill') {
      const cola = rnd() < 0.45;
      blob(d.x, d.z, 0.34, 0.25, yaw0, cola ? '#6b4a2f' : '#5b84a3', 0.55);
      let p = P(0.24, 0.13); blob(p[0], p[1], 0.15, 0.11, yaw0 + 0.7, cola ? '#7a5636' : '#6d97b5', 0.5);
      p = P(-0.2, -0.14); blob(p[0], p[1], 0.12, 0.09, yaw0 - 0.5, cola ? '#5d3f27' : '#4d7594', 0.5);
      p = P(-0.05, 0.03);
      wbox(p[0], 0.02, p[1], 0.2, 0.006, 0.035, yaw0 + 0.4, '#ffffff', { alpha: 0.32, noedge: true, bias: -0.03 });   // لمعة السائل
      p = P(0.1, -0.16);
      if (d.id % 2) bottle(p[0], p[1], yaw0 + 0.5 + rnd() * 0.6); else can(p[0], p[1], yaw0 + 0.5 + rnd() * 0.6);
      p = P(-0.26, 0.16); sheet(p[0], p[1], yaw0 + rnd(), 0.3, 0.22, '#d9d2bd', false);   // ورقة مبلولة
      scraps(1);
      return;
    }
    const variant = ((d.id % 6) + 6) % 6;
    if (variant === 1) {   // ورق مكعور
      let p = P(-0.1, 0.02); paperBall(p[0], p[1], 0.11, pick(PAPER));
      p = P(0.14, -0.1); paperBall(p[0], p[1], 0.09, pick(PAPER));
      p = P(0.08, 0.16); paperBall(p[0], p[1], 0.06, pick(KRAFT));
      p = P(-0.22, -0.16); sheet(p[0], p[1], yaw0 + 0.6, 0.28, 0.2, pick(PAPER), false);
    } else if (variant === 2) {   // جرايد مفرودة
      sheet(d.x, d.z, yaw0, 0.48, 0.34, '#ddd9ce', true);
      const p = P(0.16, 0.14); sheet(p[0], p[1], yaw0 + 0.55, 0.4, 0.29, '#e7e3d6', true);
      const q = P(-0.3, -0.12); paperBall(q[0], q[1], 0.06, pick(PAPER));
    } else if (variant === 3) {   // كرتونة صغيرة مفتوحة
      openBox(d.x, d.z, yaw0);
      const p = P(0.34, 0.18); paperBall(p[0], p[1], 0.065, pick(PAPER));
    } else if (variant === 4) {   // كراتين مطوية
      foldedBox(d.x, d.z, yaw0);
      const p = P(-0.34, 0.14); can(p[0], p[1], yaw0 + 1.1);
    } else if (variant === 5) {   // كيس
      bag(d.x, d.z, yaw0);
      const p = P(0.3, -0.16); sheet(p[0], p[1], yaw0 - 0.4, 0.26, 0.19, pick(PAPER), false);
    } else {   // علبة وزجاجة فاضيين واقعين
      let p = P(-0.08, 0.08); bottle(p[0], p[1], yaw0 + 0.35);
      p = P(0.16, -0.14); can(p[0], p[1], yaw0 - 0.7);
      p = P(-0.28, -0.12); paperBall(p[0], p[1], 0.062, pick(PAPER));
    }
    scraps(2);
  }

function drawV2World() {
    const { ensureV2, shadowEllipse, pushRing, label3, ball, drawPerson, slotOf, bayP } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    if (mmRuntime.zoneVisible(0)) {
      v.dirt.forEach((d) => {
        if (!mmRuntime.sphereVisible(d.x, 0.2, d.z, 0.65, 0.5)) return;
        drawDirt(d);
        if (mmRuntime.g.phase === 'playing' && !mmRuntime.photoMode) pushRing(d.x, d.z, 0.42, 'rgba(126,224,192,.75)', 3);
      });
      if (!mmRuntime.g.broomHeld && mmRuntime.sphereVisible(mmRuntime.BROOM_SPOT[0], 0.8, mmRuntime.BROOM_SPOT[1], 1.0, 2.0)) {   // مقشة فيزيائية جنب باب المخزن
        mmRuntime.wbox(mmRuntime.BROOM_SPOT[0], 0.75, mmRuntime.BROOM_SPOT[1], 0.045, 1.5, 0.045, 0, '#9a6a35', { grad: true });
        mmRuntime.wbox(mmRuntime.BROOM_SPOT[0], 0.10, mmRuntime.BROOM_SPOT[1], 0.34, 0.20, 0.10, 0, '#c9a13c', { grad: true });
        for (let k = 0; k < 5; k++) mmRuntime.wbox(mmRuntime.BROOM_SPOT[0] - 0.14 + k * 0.07, 0.035, mmRuntime.BROOM_SPOT[1], 0.025, 0.07, 0.08, 0, '#8a6d1f', { noedge: true });
        mmRuntime.wbox(mmRuntime.LX0 + 0.05, 1.72, mmRuntime.BROOM_SPOT[1], 0.05, 0.26, 0.72, 0, '#175c48', {}); label3([mmRuntime.LX0 + 0.09, 1.72, mmRuntime.BROOM_SPOT[1]], '🧹 المقشة', 0.14, '#ffffff', { plane: true, yaw: Math.PI / 2, w: 0.66, h: 0.20 });
      }
      if (mmRuntime.cleanJob) { const d = v.dirt.find((x) => x.id === mmRuntime.cleanJob.id); if (d) for (let k = 0; k < 7; k++) ball(d.x + Math.sin(mmRuntime.clock * 7 + k * 2.1) * 0.3, 0.12 + (k % 3) * 0.09, d.z + Math.cos(mmRuntime.clock * 6 + k) * 0.22, 0.05, 0.04, 0.05, '#cbb99a', { seg: 6, rings: 2, alpha: 0.65 }); }
      if (mmRuntime.lvl(mmRuntime.g, 'carts') && mmRuntime.sphereVisible(mmRuntime.CARTS_SPOT[0], 0.6, mmRuntime.CARTS_SPOT[1], 2.3, 2.0)) for (let k = 0; k < 4; k++) {   // صف عربات جنب البوابة
        const cz2 = mmRuntime.CARTS_SPOT[1] - 1.05 + k * 0.7;
        mmRuntime.wbox(mmRuntime.CARTS_SPOT[0], 0.55, cz2, 0.58, 0.5, 0.62, 0, '#aebac4', { grad: true, alpha: 0.92 });
        for (let q = 0; q < 5; q++) mmRuntime.wbox(mmRuntime.CARTS_SPOT[0] - 0.24 + q * 0.12, 0.55, cz2 - 0.32, 0.02, 0.5, 0.02, 0, '#6b7782', { noedge: true });
        mmRuntime.wbox(mmRuntime.CARTS_SPOT[0], 0.92, cz2 + 0.36, 0.58, 0.05, 0.05, 0, '#c0392b', {});
        [[-0.24,-0.24],[0.24,-0.24],[-0.24,0.24],[0.24,0.24]].forEach((w) => ball(mmRuntime.CARTS_SPOT[0] + w[0], 0.09, cz2 + w[1], 0.09, 0.09, 0.05, '#22262c', { seg: 7, rings: 3 }));
      }
      const o = v.online.find((x) => x.st !== 'pending');
      if (o && mmRuntime.sphereVisible(mmRuntime.V2_RIDER[0] + 0.6, 0.8, mmRuntime.V2_RIDER[1], 1.9, 2.6)) {
        mmRuntime.wbox(mmRuntime.V2_RIDER[0] + 0.75, 0.42, mmRuntime.V2_RIDER[1], 1.25, 0.5, 0.42, 0, '#20242c', { grad: true });
        mmRuntime.wbox(mmRuntime.V2_RIDER[0] + 0.45, 0.82, mmRuntime.V2_RIDER[1], 0.62, 0.5, 0.52, 0, '#2a9d8f', { grad: true });
        [[0.25], [1.25]].forEach((w) => ball(mmRuntime.V2_RIDER[0] + w[0], 0.24, mmRuntime.V2_RIDER[1] + 0.24, 0.24, 0.24, 0.08, '#111318', { seg: 10, rings: 4 }));
        drawPerson({ x: mmRuntime.V2_RIDER[0], z: mmRuntime.V2_RIDER[1], yaw: 0, scale: 1, phase: 0, moving: false, hop: 0, skin: '#c98a5f', shirt: '#12877a', pants: '#26324a', hair: '#1b1b1b', shoe: '#26262b', hairStyle: 'short', cap: '#ffd166', style: 'vest', apron: '#ffd166', mood: 'happy', t: mmRuntime.clock, seed: 31, w: { wave: o.st === 'ready' ? 1 : 0 } });
        if (mmRuntime.g.phase === 'playing' && !mmRuntime.photoMode) {
          if (o.st === 'ready') pushRing(mmRuntime.V2_RIDER[0], mmRuntime.V2_RIDER[1], 0.65, 'rgba(255,209,102,.95)', 4);
          o.lines.filter((l) => !l.got).forEach((l) => mmRuntime.sectionsOf(mmRuntime.g, l.id).filter((s) => mmRuntime.secOf(mmRuntime.g, s).stock > 0).forEach((s) => { const cp = bayP(s >> 1, ((s & 1) ? 0.3 : -0.3), 0.95); pushRing(cp[0], cp[1], 0.48, 'rgba(96,196,255,.95)', 4); }));
        }
      }
    }
    if (mmRuntime.zoneVisible(3)) {
      const carN = mmRuntime.qLevel >= 3 ? 3 : mmRuntime.v2Cars.length;
      mmRuntime.v2Cars.slice(0, carN).forEach((c) => {
        if (!mmRuntime.sphereVisible(c.x, 0.7, c.z, 2.3, 2.6)) return;
        const yaw = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        mmRuntime.wbox(c.x, 0.48, c.z, 1.75, 0.62, 3.7, yaw, c.col, { grad: true });
        mmRuntime.wbox(c.x - c.dir * 0.15, 1.02, c.z, 1.55, 0.58, 1.9, yaw, '#bfe0ea', { grad: true, alpha: 0.9 });
        [-1.25, 1.25].forEach((dx) => [-0.82, 0.82].forEach((dz) => ball(c.x + dx, 0.3, c.z + dz, 0.3, 0.3, 0.12, '#111318', { seg: 9, rings: 4 })));
        mmRuntime.wbox(c.x + c.dir * 1.88, 0.55, c.z - 0.55, 0.08, 0.16, 0.32, 0, '#fff3a6', { emis: 0.8 });
        mmRuntime.wbox(c.x + c.dir * 1.88, 0.55, c.z + 0.55, 0.08, 0.16, 0.32, 0, '#fff3a6', { emis: 0.8 });
      });
      mmRuntime.v2Walkers.slice(0, mmRuntime.qLevel >= 3 ? 4 : 6).forEach((p, i) => drawPerson({
        x: p.x, z: p.z, yaw: p.dir > 0 ? Math.PI / 2 : -Math.PI / 2, scale: 0.96 + (i % 3) * 0.04, phase: p.ph, moving: true, hop: 0,
        skin: mmRuntime.SKINS[i % mmRuntime.SKINS.length], shirt: mmRuntime.SHIRTS[(i * 3 + 2) % mmRuntime.SHIRTS.length], pants: mmRuntime.PANTS[i % mmRuntime.PANTS.length], hair: mmRuntime.HAIRS[i % mmRuntime.HAIRS.length], shoe: mmRuntime.SHOES[i % mmRuntime.SHOES.length],
        hairStyle: i % 2 ? 'pony' : 'short', style: i % 2 ? 'hoodie' : 'tee', mood: 'ok', t: mmRuntime.clock, seed: p.seed, w: { mv: 1 }, lod: mmRuntime.qLevel >= 2 ? 1 : undefined,
      }));
      if (v.weather === 'rain') [[-7, mmRuntime.Z0-1.8], [5, mmRuntime.Z0-4.5], [11, mmRuntime.Z0-7], [-13, mmRuntime.Z0-9.3]].forEach((p) => shadowEllipse(p[0], p[1], 1.1, 0.55, 0.28));
    }
  }

function drawV2Rain() {
    const { ensureV2 } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    if (v.weather !== 'rain' || (mmRuntime.ENV.cz === 0 && !mmRuntime.ENV.ov) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const n = mmRuntime.qLevel >= 3 ? 35 : mmRuntime.qLevel >= 1 ? 70 : 120;
    mmRuntime.ctx.save(); mmRuntime.ctx.strokeStyle = 'rgba(190,225,255,.62)'; mmRuntime.ctx.lineWidth = Math.max(1, mmRuntime.dpr * 0.8); mmRuntime.ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = ((mmRuntime.hash(i * 13.7) * (mmRuntime.W + 120) + mmRuntime.clock * 95) % (mmRuntime.W + 120)) - 60;
      const y = ((mmRuntime.hash(i * 29.1) * (mmRuntime.H + 80) + mmRuntime.clock * (430 + mmRuntime.hash(i) * 180)) % (mmRuntime.H + 80)) - 40;
      mmRuntime.ctx.moveTo(x, y); mmRuntime.ctx.lineTo(x - 5, y + 17);
    }
    mmRuntime.ctx.stroke(); mmRuntime.ctx.restore();
  }

  return {
    init() {

    },
  };
}
