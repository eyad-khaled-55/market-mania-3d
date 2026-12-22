// رسم الأشخاص وحركاتهم البصرية.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_people(mmRuntime) {
  mmRuntime.drawPerson = drawPerson;
  mmRuntime.mixSkin = mixSkin;

// ---------- رسم شخص ----------
// P.w = أوزان الحركة الناعمة (mv مشي، hold سلة، car كرتونة، off تسليم، ang غضب، wave تلويح) عشان مفيش حاجة تقفز فجأة
function drawPerson(P) {
    const { regionLight, rgbOf, boxR, pushFace, lightAt, frustum, ball } = mmRuntime;
  if (P.x != null && !window.__lineup && !mmRuntime.zoneVisible(mmRuntime.zoneOf(P.x, P.z))) return;
  // قصّ جسم كامل + LOD موحّد: العمال/الكاشير/الكورير كانوا LOD0 دايمًا،
  // دلوقتي نفس عتبات الزبائن (5.2/9م عمق كاميرا) لو المستدعي ما حددش lod.
  let autoLod = 0;
  if (P.x != null && !window.__lineup) {
    if (!mmRuntime.sphereVisible(P.x, 0.9 * (P.scale || 1), P.z, 0.65 * (P.scale || 1), 2.0)) return;
    const cam = mmRuntime.cam;
    const dep = (P.x - cam.p[0]) * cam.f[0] + (1.0 - cam.p[1]) * cam.f[1] + (P.z - cam.p[2]) * cam.f[2];
    autoLod = dep > 9 ? 2 : dep > 5.2 ? 1 : 0;
  }
  // v2-24: موديل محوّل قريب (LOD0) خلف flag؛ بعيد/هويات خاصة = إجرائي كما هو
  if (mmRuntime.drawModelPerson && mmRuntime.drawModelPerson(P, P.lod === undefined ? autoLod : P.lod)) return;
  const s = P.scale, yaw = P.yaw, t = P.t || 0, seed = P.seed || 0;
  const w = P.w || {};
  const mv = w.mv !== undefined ? w.mv : (P.moving ? 1 : 0);
  const wHold = w.hold || 0, wCar = w.car || 0, wOff = w.off || 0, wAng = w.ang || 0, wWave = w.wave || 0;
  const wTalk = w.talk || 0, wWait = w.wait || 0;   // phase4 visual weights
  const ph = P.phase || 0;
  const bw = P.build || 1, hsc = P.headS || 1, LOD = P.lod === undefined ? autoLod : P.lod;
  const skin = P.skin, shirt = P.shirt, pants = P.pants, shoe = P.shoe, hair = P.hair;
  const mood = P.mood || 'ok';
  const region = regionLight(P.x);
  const R = { region };
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const elder = P.elder ? 1 : 0;
  const stride = (P.stride || 0.58) * (elder ? 0.72 : 1);
  const amp = mmRuntime._ez(0.035, stride, mv);
  const skinHot = wAng > 0.05 ? mmRuntime.mixc(rgbOf(skin), [214, 84, 70], 0.34 * wAng) : skin;
  const dress = P.style === 'dress';

  // ---- الأرجل (الأول عشان نعرف نزول الجسم ونخلي الرجل الواقفة على الأرض) ----
  const TH = 0.36, SH = 0.34, FH = 0.09;
  const legs = [];
  let minAnkle = 9;
  const hipTw = -0.075 * Math.sin(ph) * mv;
  for (const side of [-1, 1]) {
    const phi = ph + (side > 0 ? Math.PI : 0);
    let swing = Math.sin(phi) * amp;
    let bend = Math.max(0, -Math.cos(phi)) * 0.95 * mv * (stride / 0.58) + 0.04;
    if (wAng > 0.15) {                                   // دوس بالرجل وهو واقف زعلان
      const st = Math.max(0, Math.sin(t * 6.5 + (side > 0 ? 0 : Math.PI))) * wAng * (1 - mv);
      swing -= st * 0.22; bend += st * 0.85;
    }
    const hx = 0.108 * side * bw;
    const hip = [hx * Math.cos(hipTw), 0.80, -hx * Math.sin(hipTw)];
    const knee = mmRuntime.vadd(hip, mmRuntime.rot([0, -TH, 0], 0, swing, 0));
    const ankle = mmRuntime.vadd(knee, mmRuntime.rot([0, -SH, 0], 0, swing + bend, 0));
    if (ankle[1] < minAnkle) minAnkle = ankle[1];
    legs.push({ side, swing, bend, hip, knee, ankle });
  }
  const drop = Math.min(0, 0.10 - minAnkle);
  const swayX = Math.sin(ph) * 0.013 * mv + Math.sin(t * 1.6 + seed) * 0.016 * wWait * (1 - mv);
  const WP = (l) => [P.x + (l[0] * cy + l[2] * sy) * s, l[1] * s + P.hop, P.z + (-l[0] * sy + l[2] * cy) * s];
  const LP = (l) => WP([l[0] + swayX, l[1] + drop, l[2]]);
  const SZ = (v) => [v[0] * s, v[1] * s, v[2] * s];
  for (const L of legs) {
    const sz = L.side;
    const sh2 = SH + 0.02;
    const shin = L.swing + L.bend;
    if (dress) {
      boxR(...LP(mmRuntime.vadd(L.ankle, [0, -FH / 2 + 0.005, 0.04])), ...SZ([0.15, FH, 0.25]), yaw + hipTw, 0, 0, shoe, R);
      continue;
    }
    const shorts = P.style === 'shorts';
    boxR(...LP(mmRuntime.vmid(L.hip, L.knee)), ...SZ([0.15 * bw, TH * 1.06, 0.17]), yaw + hipTw, L.swing, 0, pants, R);
    boxR(...LP(mmRuntime.vmid(L.knee, L.ankle)), ...SZ([0.125 * bw, sh2, 0.145]), yaw + hipTw, shin, 0, shorts ? skin : pants, R);
    if (shorts) boxR(...LP(mmRuntime.vadd(L.ankle, [0, 0.07, 0])), ...SZ([0.133 * bw, 0.1, 0.153]), yaw + hipTw, shin, 0, '#f1f1f1', R);
    // الجزمة: بتميل مع الخطوة (الكعب أول لما تنزل، والمشط لما ترفع)
    const fp = L.bend > 0.3 ? -shin * 0.35 : -L.swing * 0.25;
    boxR(...LP(mmRuntime.vadd(L.ankle, [0, -FH / 2 + 0.005, 0.04])), ...SZ([0.15 * bw, FH, 0.255]), yaw + hipTw, fp, 0, shoe, R);
    if (!LOD) boxR(...LP(mmRuntime.vadd(L.ankle, [0, -FH + 0.012, 0.035])), ...SZ([0.158 * bw, 0.018, 0.262]), yaw + hipTw, fp, 0, '#efe9dc', R);
  }

  // ---- الجسم العلوي (بيميل ويلف مع المشي) ----
  const tw = 0.13 * Math.sin(ph) * mv * (stride / 0.58) + (wAng > 0 ? Math.sin(t * 9) * 0.03 * wAng : 0);
  const lean = 0.06 * mv * (stride / 0.58) + 0.11 * elder + 0.05 * wAng + 0.035 * wCar;
  const br = Math.sin(t * 2.1 + seed) * 0.007;
  const PVY = 0.82;
  const UBp = (l) => { const r = mmRuntime.rot([l[0], l[1] - PVY, l[2]], tw, lean, 0); return WP([r[0] + swayX, r[1] + PVY + drop + br, r[2]]); };
  const ub = (x, y, z, sx, sy, sz, pitch, roll, col, opt) => boxR(...UBp([x, y, z]), sx * s, sy * s, sz * s, yaw + tw, (pitch || 0) + lean, roll || 0, col, opt || R);
  const prism = (cx0, cy0, cz0, sxB, szB, sxT, szT, sy0, col, opt) => {
    const yb = cy0 - sy0 / 2, yt = cy0 + sy0 / 2, V = [];
    const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [ux, uz] of cs) V.push(UBp([cx0 + ux * sxB / 2, yb, cz0 + uz * szB / 2]));
    for (const [ux, uz] of cs) V.push(UBp([cx0 + ux * sxT / 2, yt, cz0 + uz * szT / 2]));
    const ctr = UBp([cx0, cy0, cz0]);
    for (const q of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) {
      const pts = [V[q[0]], V[q[1]], V[q[2]], V[q[3]]];
      const nn = mmRuntime.norm(mmRuntime.cross(mmRuntime.sub(pts[1], pts[0]), mmRuntime.sub(pts[2], pts[0])));
      const mid = [(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2, (pts[0][2] + pts[2][2]) / 2];
      const out = mmRuntime.dot(nn, mmRuntime.sub(mid, ctr)) > 0 ? nn : [-nn[0], -nn[1], -nn[2]];
      pushFace(pts, out, col, lightAt(out, region), { grad: opt && opt.grad });
    }
    const up = mmRuntime.norm(mmRuntime.cross(mmRuntime.sub(V[5], V[4]), mmRuntime.sub(V[7], V[4])));
    const topN = up[1] > 0 ? up : [-up[0], -up[1], -up[2]];
    pushFace([V[4], V[5], V[6], V[7]], topN, col, lightAt(topN, region), {});
  };

  // الحوض
  if (dress) {
    // فستان/عباية: جونلة مخروطية، الرجلين مستخبية، والجزمة بس بتظهر
    const ky = 0.55 + drop * 0.5;
    frustum(...WP([swayX, ky, 0]), 0.46 * s * bw, 0.34 * s, 0.30 * s * bw, 0.21 * s, 0.60 * s, yaw + hipTw * 0.4, P.skirt || shirt, { region, grad: true });
    boxR(...WP([swayX, 0.17 + drop * 0.3, 0]), ...SZ([0.44 * bw, 0.025, 0.32]), yaw + hipTw * 0.4, 0, 0, P.trim || '#f4efe2', R);
  } else {
    boxR(...WP([swayX, 0.835 + drop, 0]), ...SZ([0.30 * bw, 0.13, 0.205]), yaw + hipTw, 0, 0, pants, R);
  }
  // الصدر: واسع عند الكتف وضيق عند الوسط
  const longS = !!P.longSleeve || P.style === 'jacket' || P.style === 'hoodie';
  prism(0, 1.03, 0, 0.275 * bw, 0.20, 0.38 * bw, 0.235, 0.44, shirt, { grad: true });
  boxR(...UBp([0, 0.80, 0]), ...SZ([0.285 * bw, 0.05, 0.21]), yaw + tw, lean, 0, '#3a2f26', R);   // حزام
  boxR(...UBp([0, 0.80, 0.106]), ...SZ([0.05, 0.036, 0.012]), yaw + tw, lean, 0, '#c9a227', R);
  const st = P.style || 'tee';
  const fz = (f) => mmRuntime._ez(0.098, 0.1195, f) + 0.004;      // عمق الصدر على الارتفاع f
  const fw = (f) => mmRuntime._ez(0.275, 0.38, f) * bw * 0.96;
  if (st === 'stripe') {
    for (let k = 0; k < 4; k++) { const f = 0.15 + k * 0.22; ub(0, 0.81 + 0.44 * f + 0.03, fz(f), fw(f), 0.04, 0.012, 0, 0, P.stripe || '#f4efe2'); }
  } else if (st === 'jacket') {
    const inner = P.inner || '#f4efe2';
    ub(0, 1.03, fz(0.5) + 0.002, 0.13 * bw, 0.43, 0.012, 0, 0, inner);
    ub(0, 1.03, fz(0.5) + 0.014, 0.012, 0.44, 0.012, 0, 0, '#2b2b30');
    for (const sd of [-1, 1]) ub(0.12 * sd * bw, 1.26, 0.085, 0.08, 0.05, 0.1, 0, 0.5 * sd, shirt);
  } else if (st === 'hoodie') {
    ub(0, 1.255, -0.1, 0.24, 0.12, 0.14, 0, 0, shirt, R);
    ub(0, 0.92, fz(0.25) + 0.002, 0.19 * bw, 0.1, 0.014, 0, 0, mmRuntime.mixc(rgbOf(shirt), [0, 0, 0], 0.18));
    for (const sd of [-1, 1]) ub(0.04 * sd, 1.14, fz(0.7) + 0.008, 0.012, 0.13, 0.012, 0, 0, '#f4efe2');
  } else if (st === 'vest') {
    const ac = P.apron || '#2a9d8f';
    ub(0, 1.03, fz(0.5) + 0.004, 0.2 * bw, 0.4, 0.014, 0, 0, ac);
  } else {
    // ياقة
    ub(0, 1.255, fz(0.98) - 0.004, 0.13, 0.05, 0.016, 0.1, 0, skin);
    ub(-0.062, 1.262, fz(0.98) + 0.002, 0.07, 0.022, 0.014, 0, 0.4, mmRuntime.mixc(rgbOf(shirt), [0, 0, 0], 0.2));
    ub(0.062, 1.262, fz(0.98) + 0.002, 0.07, 0.022, 0.014, 0, -0.4, mmRuntime.mixc(rgbOf(shirt), [0, 0, 0], 0.2));
  }
  if (P.apron) {
    ub(0, 0.96, fz(0.3) + 0.012, 0.28, 0.38, 0.018, 0, 0, P.apron);
    ub(0, 0.88, fz(0.3) + 0.024, 0.16, 0.1, 0.014, 0, 0, '#efe4cf');
  }
  if (P.tag) ub(0.1 * bw, 1.12, fz(0.65) + 0.02, 0.07, 0.04, 0.012, 0, 0, '#fff');
  // phase4 garment construction (close range): buttons, pockets, seams,
  // dress hem band, sleeve cuffs — identity detail, no logic change.
  if (!LOD) {
    const seam = mmRuntime.mixc(rgbOf(shirt), [0, 0, 0], 0.22);
    for (let k = 0; k < 3; k++) ub(0, 0.95 + k * 0.13, fz(0.35 + k * 0.28) + 0.012, 0.022, 0.022, 0.012, 0, 0, seam);
    for (const sd of [-1, 1]) {
      ub(0.11 * sd * bw, 0.9, fz(0.22) + 0.01, 0.09, 0.07, 0.012, 0, 0, seam);
      if (!dress) ub(0.085 * sd * bw, 0.62, 0.1, 0.08, 0.1, 0.014, 0, 0,
        mmRuntime.mixc(rgbOf(pants), [0, 0, 0], 0.18));
    }
    if (dress) {
      ub(0, 0.3, 0.16, 0.4 * bw, 0.035, 0.02, 0, 0, P.trim || '#f4efe2');
      ub(0, 0.86, fz(0.18) + 0.014, 0.3 * bw, 0.045, 0.016, 0, 0, P.trim || '#f4efe2');
    }
  }

  // ---- الأذرع ----
  const shY = 1.165;
  const UP = 0.245, FO = 0.225;
  const hands = [];
  for (const side of [-1, 1]) {
    const sw = Math.sin(ph + (side > 0 ? 0 : Math.PI));
    let p1 = mmRuntime._ez(0.035 * Math.sin(t * 1.4 + seed + side), sw * 0.58 * (stride / 0.58), mv);
    let p2 = p1 - (0.16 + 0.55 * mv * Math.max(0, -sw));
    let r1 = 0.05 * side, r2 = 0.03 * side;
    const mix = (k, a1, a2, b1, b2) => { p1 = mmRuntime._ez(p1, a1, k); p2 = mmRuntime._ez(p2, a2, k); r1 = mmRuntime._ez(r1, b1 * side, k); r2 = mmRuntime._ez(r2, b2 * side, k); };
    if (wHold > 0) mix(wHold, -0.62, -1.42, -0.10, -0.42);
    if (wCar > 0) mix(wCar, -0.98, -1.5, -0.12, -0.5);
    if (side > 0 && wOff > 0) {
      const pl = P.offerPulse || 0;           // 0..1 نبضة التسليم
      mix(wOff, -1.0 - 0.28 * pl, -1.5 - 0.1 * pl, -0.08, -0.12);
    }
    if (wAng > 0 && (side > 0 || wHold < 0.5) && !(side > 0 && wWave > 0.5)) {
      const sk = Math.sin(t * 26 + side) * 0.1;
      mix(wAng * (1 - wOff * 0.7), -0.5 + sk, -2.25 + sk, -0.1, -0.5);
    }
    if (side > 0 && wWave > 0) mix(wWave, -2.5, -2.45 + Math.sin(t * 11) * 0.5, 0.35, 0.35);
    if (P.cane && side > 0 && wWave < 0.3) mix(0.9, -0.28, -0.42, 0.14, 0.14);
    const sh = [0.205 * bw * side + 0.0 * side, shY, 0];
    const elbow = mmRuntime.vadd(sh, mmRuntime.rot([0, -UP, 0], 0, p1, r1));
    const hand = mmRuntime.vadd(elbow, mmRuntime.rot([0, -FO, 0], 0, p2, r2));
    hands.push({ side, hand, elbow, p1, p2, r1, r2 });
    // كتف مدوّر + كم
    const sleeveCol = shirt;
    if (!LOD) ball(...UBp(sh), 0.075 * s * (bw > 1 ? 1.05 : 1), 0.07 * s, 0.075 * s, sleeveCol, { seg: 7, rings: 3, region });
    ub(...mmRuntime.vmid(sh, elbow), 0.118 * bw, UP * 1.08, 0.13, p1, r1, sleeveCol);
    const bareFore = !longS;
    ub(...mmRuntime.vmid(elbow, hand), 0.098, FO * 1.08, 0.105, p2, r2, bareFore ? skin : sleeveCol);
    if (!bareFore) ub(...mmRuntime.vadd(hand, mmRuntime.rot([0, 0.02, 0], 0, p2, r2)), 0.106, 0.04, 0.114, p2, r2, mmRuntime.mixc(rgbOf(shirt), [255, 255, 255], 0.18));
    // الكف (قبضة لما يكون زعلان)
    const fist = wAng > 0.4 ? 1 : 0;
    ub(...mmRuntime.vadd(hand, mmRuntime.rot([0, -0.055, 0.0], 0, p2, r2)), 0.11 + 0.01 * fist, 0.115 - 0.02 * fist, 0.125, p2, r2, skinHot);
    if (!LOD) ub(...mmRuntime.vadd(hand, mmRuntime.rot([0.03 * -side, -0.05, 0.05], 0, p2, r2)), 0.035, 0.07, 0.04, p2 - 0.3, r2, skinHot);   // إبهام
  }

  // ---- الرقبة والراس ----
  ub(0, 1.265, 0, 0.095, 0.09, 0.095, 0, 0, skinHot);
  const hp = 0.035 * Math.sin(ph * 2) * mv - 0.07 * wAng + 0.05 * elder + (P.lookP || 0);
  const NV = 1.28;
  const HDp = (l) => { const r = mmRuntime.rot([l[0], l[1] - NV, l[2]], 0, hp, 0); return UBp([r[0], r[1] + NV, r[2]]); };
  const HP = (x, y, z) => HDp([x * hsc, NV + (0.22 + y) * hsc, 0.01 + z * hsc]);
  const hb = (x, y, z, sx, sy, sz, pitch, roll, col, opt) => boxR(...HP(x, y, z), sx * hsc * s, sy * hsc * s, sz * hsc * s, yaw + tw, (pitch || 0) + lean + hp, roll || 0, col, opt || R);
  const hbf = (x, y, z, sx, sy, sz, pitch, roll, col) => LOD ? 0 : hb(x, y, z, sx, sy, sz, pitch, roll, col, { region, bias: -0.03, noedge: 1 });   // ملامح الوش
  const hc = HP(0, 0, 0);
  ball(hc[0], hc[1], hc[2], 0.185 * hsc * s, 0.205 * hsc * s, 0.178 * hsc * s, skinHot, { seg: LOD > 1 ? 8 : 10, rings: LOD > 1 ? 4 : 6, region });
  hb(0, -0.115, 0.045, 0.2, 0.09, 0.15, 0, 0, skinHot);                         // فك
  if (!LOD) for (const sd of [-1, 1]) {
    hb(0.183 * sd, -0.005, 0, 0.03, 0.08, 0.06, 0, 0, skinHot);
    hb(0.19 * sd, -0.005, 0.006, 0.014, 0.05, 0.035, 0, 0, mixSkin(skin));
  }
  const blink = Math.sin(t * 1.7 + seed * 3) > 0.982;
  const hap = mood === 'happy', ang = mood === 'angry';
  const lx = (P.look || 0);
  for (const sd of [-1, 1]) {
    const ex = 0.074 * sd;
    if (blink) {
      hbf(ex, 0.0, 0.158, 0.075, 0.014, 0.03, 0, 0, '#3b2a1c');
    } else {
      hbf(ex, 0.0, 0.152, 0.07, ang ? 0.05 : 0.07, 0.03, 0, 0, '#fdfaf5');
      hbf(ex + lx * 0.014, 0.0, 0.168, 0.04, ang ? 0.04 : 0.05, 0.02, 0, 0, P.eye || '#3a2a1c');
      hbf(ex + lx * 0.014 + 0.008, 0.012, 0.172, 0.012, 0.012, 0.012, 0, 0, '#ffffff');
      hbf(ex, ang ? 0.036 : 0.048, 0.16, 0.08, ang ? 0.03 : 0.014, 0.03, 0, 0, skinHot);   // جفن
    }
    if (P.lash) hbf(ex, 0.028, 0.168, 0.086, 0.012, 0.02, 0, 0, '#17110d');
    const browRoll = (ang ? 0.5 : hap ? -0.18 : 0.05) * (sd > 0 ? 1 : -1);
    hbf(ex, ang ? 0.062 : 0.074, 0.162, 0.09, P.lash ? 0.015 : 0.024, 0.03, 0, browRoll, P.brow || hair);
    if (hap) hbf(0.125 * sd, -0.045, 0.14, 0.05, 0.034, 0.02, 0, 0, mmRuntime.mixc(rgbOf(skin), [240, 120, 110], 0.28));   // خدود
  }
  hbf(0, -0.035, 0.172, 0.04, 0.062, 0.05, 0, 0, mixSkin(skin));
  hbf(0, -0.058, 0.186, 0.052, 0.022, 0.03, 0, 0, mixSkin(skin));
  // البوق
  const mY = -0.112;
  if (hap) {
    hbf(0, mY, 0.163, 0.082, 0.04, 0.02, 0, 0, '#5a1f22');
    hbf(0, mY + 0.014, 0.17, 0.066, 0.014, 0.012, 0, 0, '#fdfaf5');
    for (const sd of [-1, 1]) hbf(0.045 * sd, mY + 0.012, 0.162, 0.03, 0.014, 0.02, 0, -0.5 * sd, '#8c4a45');
  } else if (ang) {
    hbf(0, mY - 0.008, 0.163, 0.07, 0.022, 0.02, 0, 0, '#5b2b2b');
    for (const sd of [-1, 1]) hbf(0.034 * sd, mY - 0.02, 0.162, 0.034, 0.016, 0.02, 0, 0.5 * sd, '#5b2b2b');
  } else if (wTalk > 0.3) {
    // talking: mouth opens/closes, slight head nod handled by lookP callers
    const mo = 0.02 + 0.035 * Math.abs(Math.sin(t * 9 + seed)) * wTalk;
    hbf(0, mY, 0.163, 0.06, mo, 0.02, 0, 0, '#5a1f22');
    hbf(0, mY + mo / 2, 0.168, 0.05, 0.012, 0.012, 0, 0, '#fdfaf5');
  } else {
    hbf(0, mY, 0.163, 0.065, 0.02, 0.02, 0, 0, '#9a524b');
    for (const sd of [-1, 1]) hbf(0.034 * sd, mY + 0.004, 0.16, 0.024, 0.016, 0.02, 0, -0.35 * sd, '#9a524b');
  }
  // ذقن / شنب
  if (P.beard) {
    const bc = P.hair;
    if (P.beard === 'full') {
      ball(...HP(0, -0.02, 0.012), 0.19 * hsc * s, 0.2 * hsc * s, 0.182 * hsc * s, bc, { seg: 10, rings: 3, lat0: -1.5, lat1: -0.22, region });
      hbf(0, mY + 0.005, 0.168, 0.07, 0.02, 0.02, 0, 0, mmRuntime.mixc(rgbOf(bc), [60, 30, 30], 0.5));
    }
    hb(0, -0.075, 0.172, 0.12, 0.028, 0.03, 0, 0, bc, { region, bias: -0.035, noedge: 1 });   // شنب
  }
  // الشعر / الكاب
  const hs = (P.hairStyle && P.hairStyle !== 'hijab') ? P.hairStyle : (P.hairStyle === 'hijab' ? 'long' : 'short'); // v2-25: لا محجبة خالص
  const HB = (rx, ry, rz, cx2, cy2, cz2, o) => ball(...HP(cx2, cy2, cz2), rx * hsc * s, ry * hsc * s, rz * hsc * s, hair, Object.assign({ seg: 10, rings: 4, region }, o));
  if (LOD > 1) { HB(0.2, 0.15, 0.192, 0, 0.055, -0.025, { lat0: 0.12, seg: 8, rings: 3 }); hb(0, -0.02, -0.15, 0.31, 0.26, 0.075, 0, 0, hair); }
  else if (hs === 'short' || hs === 'sidepart' || hs === 'bun' || hs === 'long' || hs === 'pony' || hs === 'bob') {
    HB(0.2, 0.15, 0.192, 0, 0.055, -0.025, { lat0: 0.12 });
    hb(0, -0.02, -0.15, 0.31, 0.26, 0.075, 0, 0, hair);
    hb(0, 0.11, 0.105, 0.28, 0.045, 0.06, -0.05, 0, hair);                              // الغرّة
    for (const sd of [-1, 1]) hb(0.188 * sd, 0.03, 0.02, 0.03, 0.1, 0.17, 0, 0, hair);  // سوالف
    if (hs === 'sidepart') { hb(-0.06, 0.125, 0.12, 0.2, 0.05, 0.065, 0, 0.18, hair); HB(0.09, 0.07, 0.11, 0.08, 0.2, 0.0); }
    if (hs === 'bun') HB(0.09, 0.09, 0.09, 0, 0.27, -0.14, { seg: 8, rings: 4 });
    if (hs === 'long') for (const sd of [-1, 1]) hb(0.178 * sd, -0.2, -0.04, 0.07, 0.4, 0.2, 0, 0, hair);
    if (hs === 'bob') for (const sd of [-1, 1]) hb(0.18 * sd, -0.08, -0.01, 0.07, 0.2, 0.22, 0, 0, hair);
    if (hs === 'pony') { HB(0.06, 0.06, 0.06, 0, 0.12, -0.2, { seg: 6, rings: 3 }); hb(0, -0.03, -0.25, 0.07, 0.3, 0.07, -0.25 + Math.sin(ph) * 0.3 * mv, 0, hair); }
  } else if (hs === 'buzz') {
    HB(0.19, 0.14, 0.184, 0, 0.05, -0.012, { lat0: 0.2 });
  } else if (hs === 'curly') {
    HB(0.2, 0.14, 0.19, 0, 0.06, -0.02, { lat0: 0.1, seg: 9 });
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; HB(0.075, 0.07, 0.075, Math.cos(a) * 0.15, 0.1 + Math.sin(a * 2) * 0.03, Math.sin(a) * 0.15 - 0.03, { seg: 6, rings: 3 }); }
    hb(0, -0.02, -0.15, 0.3, 0.24, 0.075, 0, 0, hair);
  } else if (hs === 'afro') {
    HB(0.25, 0.23, 0.24, 0, 0.1, -0.03, { seg: 10, rings: 5, lat0: -0.4 });
  } else if (hs === 'elder') {
    hb(0, -0.02, -0.15, 0.3, 0.2, 0.07, 0, 0, hair);
    for (const sd of [-1, 1]) hb(0.183 * sd, 0.02, -0.03, 0.04, 0.1, 0.2, 0, 0, hair);
    HB(0.19, 0.08, 0.18, 0, 0.1, -0.06, { lat0: 0.5, seg: 8, rings: 2 });
  }
  if (P.cap) {
    ball(...HP(0, 0.09, -0.02), 0.2 * hsc * s, 0.13 * hsc * s, 0.192 * hsc * s, P.cap, { seg: 10, rings: 3, lat0: 0.14, region });
    hb(0, 0.082, 0.19, 0.27, 0.034, 0.17, -0.1, 0, P.cap);
  }
  if (P.glasses) {
    const gc = '#2c2c34';
    for (const sd of [-1, 1]) {
      const ex = 0.074 * sd;
      hbf(ex, 0.044, 0.182, 0.108, 0.014, 0.018, 0, 0, gc);
      hbf(ex, -0.036, 0.182, 0.108, 0.014, 0.018, 0, 0, gc);
      hbf(ex - 0.052 * sd, 0.004, 0.182, 0.014, 0.09, 0.018, 0, 0, gc);
      hbf(ex + 0.052 * sd, 0.004, 0.182, 0.014, 0.09, 0.018, 0, 0, gc);
      hbf(0.184 * sd, 0.004, 0.1, 0.012, 0.012, 0.16, 0, 0, gc);
    }
    hbf(0, 0.01, 0.182, 0.04, 0.014, 0.018, 0, 0, gc);
  }
  if (P.bag) {
    // شنطة كتف: حزام قطري + شنطة على الجنب
    ub(0, 1.04, 0.116, 0.025, 0.5, 0.02, 0, 0.62, '#4a3b2a');
    ub(-0.205 * bw - 0.05, 0.72, 0.02, 0.1, 0.22, 0.2, 0, 0, P.bag);
    ub(-0.205 * bw - 0.05, 0.795, 0.02, 0.105, 0.04, 0.205, 0, 0, mmRuntime.mixc(rgbOf(P.bag), [0, 0, 0], 0.22));
  }
  if (P.pack) {
    if (!LOD) for (const sd of [-1, 1])   // phase4 backpack shoulder straps
      ub(0.1 * sd, 1.12, fz(0.62) + 0.012, 0.045, 0.3, 0.014, 0, 0.12 * sd,
        mmRuntime.mixc(rgbOf(P.pack), [0, 0, 0], 0.25));
    ub(0, 1.04, -0.185, 0.3, 0.36, 0.14, 0, 0, P.pack, { region, grad: true });
    ub(0, 0.96, -0.26, 0.18, 0.12, 0.03, 0, 0, mmRuntime.mixc(rgbOf(P.pack), [0, 0, 0], 0.2));
  }
  // ---- حاجات في الإيد ----
  const HL = hands.find((h) => h.side < 0), HRr = hands.find((h) => h.side > 0);
  if (P.basketOn && wHold > 0.35) {
    const mx = (HL.hand[0] + HRr.hand[0]) / 2, my = (HL.hand[1] + HRr.hand[1]) / 2, mz = (HL.hand[2] + HRr.hand[2]) / 2;
    const bs = P.basket || [], bcol = P.basketCol || '#d9a441';
    ub(mx, my - 0.1, mz + 0.03, 0.4, 0.2, 0.27, 0, 0, bcol, { region, grad: true });
    ub(mx, my + 0.005, mz + 0.03, 0.44, 0.03, 0.31, 0, 0, '#b8832f');
    ub(mx, my - 0.19, mz + 0.03, 0.34, 0.04, 0.23, 0, 0, '#a9762a');
    for (let b = 0; b < Math.min(3, bs.length); b++) {
      const it = mmRuntime.ITEMS[mmRuntime.IDX[typeof bs[b] === 'string' ? bs[b] : bs[b].id]];
      ub(mx - 0.11 + b * 0.11, my + 0.07, mz + 0.03, 0.1, 0.14, 0.1, 0, 0, it.color, { region, grad: true });
    }
  }
  if (P.carry && wCar > 0.3) {
    const it = mmRuntime.ITEMS[mmRuntime.IDX[P.carry]];
    const mx = (HL.hand[0] + HRr.hand[0]) / 2, my = (HL.hand[1] + HRr.hand[1]) / 2, mz = (HL.hand[2] + HRr.hand[2]) / 2;
    ub(mx, my + 0.12, mz + 0.06, 0.36, 0.3, 0.3, 0, 0, '#c8955a', { region, grad: true });
    ub(mx, my + 0.12, mz + 0.215, 0.26, 0.18, 0.012, 0, 0, it.color);
    ub(mx, my + 0.275, mz + 0.06, 0.37, 0.035, 0.31, 0, 0, '#a97b47');
  }
  if (P.cane) {
    const hd = HRr.hand;
    ub(hd[0] + 0.02, hd[1] - 0.36, hd[2] + 0.02, 0.026, 0.8, 0.026, 0, 0, '#7a5230');
    ub(hd[0] + 0.02, hd[1] + 0.045, hd[2] + 0.02, 0.07, 0.03, 0.03, 0, 0, '#7a5230');
  }
  // ورقة/كارت/فلوس في إيد الزبون وقت الدفع
  if (P.offerItem && wOff > 0.4 && HRr) {
    const hd = HRr.hand, oi = P.offerItem;
    const oc = oi === 'cash' ? '#8fcf88' : oi === 'card' ? '#2b4c8c' : oi === 'wallet' ? '#222831' : oi === 'item' ? (P.offerCol || '#e4572e') : null;
    if (oc) ub(hd[0], hd[1] - 0.06, hd[2] + 0.07, oi === 'item' ? 0.1 : 0.12, oi === 'item' ? 0.14 : 0.075, oi === 'item' ? 0.1 : 0.012, 0, 0, oc, { region, bias: -0.05 });
  }
}

function mixSkin(c) {
    const { rgbOf } = mmRuntime; const r = rgbOf(c); return [r[0] * 0.92, r[1] * 0.88, r[2] * 0.86]; }

  return {
    init() {
// ---------- ألوان الناس ----------
mmRuntime.SKINS = ['#f3cba5', '#eab68d', '#dda173', '#c98a5f', '#ad6f45', '#8d5836'];
mmRuntime.SHIRTS = ['#e4572e', '#17a398', '#f3a712', '#4f6bed', '#a23b72', '#6a994e', '#ef476f', '#118ab2', '#8e6b3f', '#2f6f4e'];
mmRuntime.PANTS = ['#2d3047', '#3b4a6b', '#5c4033', '#37474f', '#4a4e69', '#7a5c3e'];
mmRuntime.HAIRS = ['#1b1b1b', '#3d2413', '#8b5a2b', '#211a14', '#c9a227', '#6b3a1f'];
mmRuntime.SHOES = ['#26262b', '#4a2f1e', '#e8e8e8', '#6b4a2a', '#2f3e46'];
mmRuntime.INNERS = ['#f4efe2', '#e9d8a6', '#bde0fe', '#ffd6a5', '#cdb4db'];
mmRuntime._ez = (a, b, k) => a + (b - a) * k;
    },
  };
}
