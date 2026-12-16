// رسم الحي والمطر والعربات والوسخ.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_townScene(mmRuntime) {
  mmRuntime.drawV2World = drawV2World;
  mmRuntime.drawV2Rain = drawV2Rain;

function drawV2World() {
    const { ensureV2, shadowEllipse, pushRing, label3, ball, drawPerson, slotOf, bayP } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    if (mmRuntime.zoneVisible(0)) {
      v.dirt.forEach((d) => {
        if (d.kind === 'spill') { shadowEllipse(d.x, d.z, 0.46, 0.34, 0.42); mmRuntime.wbox(d.x, 0.025, d.z, 0.52, 0.025, 0.36, d.id, '#4b6f7d', { alpha: 0.72, noedge: true }); }
        else { mmRuntime.wbox(d.x, 0.13, d.z, 0.34, 0.24, 0.28, d.id * 0.7, '#776b5d', { grad: true }); mmRuntime.wbox(d.x + 0.2, 0.08, d.z + 0.12, 0.18, 0.14, 0.16, 0.4, '#c9c2b4', {}); }
        if (mmRuntime.g.phase === 'playing' && !mmRuntime.photoMode) pushRing(d.x, d.z, 0.42, 'rgba(126,224,192,.75)', 3);
      });
      if (!mmRuntime.g.broomHeld) {   // مقشة فيزيائية جنب باب المخزن
        mmRuntime.wbox(mmRuntime.BROOM_SPOT[0], 0.75, mmRuntime.BROOM_SPOT[1], 0.045, 1.5, 0.045, 0, '#9a6a35', { grad: true });
        mmRuntime.wbox(mmRuntime.BROOM_SPOT[0], 0.10, mmRuntime.BROOM_SPOT[1], 0.34, 0.20, 0.10, 0, '#c9a13c', { grad: true });
        for (let k = 0; k < 5; k++) mmRuntime.wbox(mmRuntime.BROOM_SPOT[0] - 0.14 + k * 0.07, 0.035, mmRuntime.BROOM_SPOT[1], 0.025, 0.07, 0.08, 0, '#8a6d1f', { noedge: true });
        mmRuntime.wbox(mmRuntime.LX0 + 0.05, 1.72, mmRuntime.BROOM_SPOT[1], 0.05, 0.26, 0.72, 0, '#175c48', {}); label3([mmRuntime.LX0 + 0.09, 1.72, mmRuntime.BROOM_SPOT[1]], '🧹 المقشة', 0.14, '#ffffff', { plane: true, yaw: Math.PI / 2, w: 0.66, h: 0.20 });
      }
      if (mmRuntime.cleanJob) { const d = v.dirt.find((x) => x.id === mmRuntime.cleanJob.id); if (d) for (let k = 0; k < 7; k++) ball(d.x + Math.sin(mmRuntime.clock * 7 + k * 2.1) * 0.3, 0.12 + (k % 3) * 0.09, d.z + Math.cos(mmRuntime.clock * 6 + k) * 0.22, 0.05, 0.04, 0.05, '#cbb99a', { seg: 6, rings: 2, alpha: 0.65 }); }
      if (mmRuntime.lvl(mmRuntime.g, 'carts')) for (let k = 0; k < 4; k++) {   // صف عربات جنب البوابة
        const cz2 = mmRuntime.CARTS_SPOT[1] - 1.05 + k * 0.7;
        mmRuntime.wbox(mmRuntime.CARTS_SPOT[0], 0.55, cz2, 0.58, 0.5, 0.62, 0, '#aebac4', { grad: true, alpha: 0.92 });
        for (let q = 0; q < 5; q++) mmRuntime.wbox(mmRuntime.CARTS_SPOT[0] - 0.24 + q * 0.12, 0.55, cz2 - 0.32, 0.02, 0.5, 0.02, 0, '#6b7782', { noedge: true });
        mmRuntime.wbox(mmRuntime.CARTS_SPOT[0], 0.92, cz2 + 0.36, 0.58, 0.05, 0.05, 0, '#c0392b', {});
        [[-0.24,-0.24],[0.24,-0.24],[-0.24,0.24],[0.24,0.24]].forEach((w) => ball(mmRuntime.CARTS_SPOT[0] + w[0], 0.09, cz2 + w[1], 0.09, 0.09, 0.05, '#22262c', { seg: 7, rings: 3 }));
      }
      const o = v.online.find((x) => x.st !== 'pending');
      if (o) {
        mmRuntime.wbox(mmRuntime.V2_RIDER[0] + 0.75, 0.42, mmRuntime.V2_RIDER[1], 1.25, 0.5, 0.42, 0, '#20242c', { grad: true });
        mmRuntime.wbox(mmRuntime.V2_RIDER[0] + 0.45, 0.82, mmRuntime.V2_RIDER[1], 0.62, 0.5, 0.52, 0, '#2a9d8f', { grad: true });
        [[0.25], [1.25]].forEach((w) => ball(mmRuntime.V2_RIDER[0] + w[0], 0.24, mmRuntime.V2_RIDER[1] + 0.24, 0.24, 0.24, 0.08, '#111318', { seg: 10, rings: 4 }));
        drawPerson({ x: mmRuntime.V2_RIDER[0], z: mmRuntime.V2_RIDER[1], yaw: 0, scale: 1, phase: 0, moving: false, hop: 0, skin: '#c98a5f', shirt: '#12877a', pants: '#26324a', hair: '#1b1b1b', shoe: '#26262b', hairStyle: 'short', cap: '#ffd166', style: 'vest', apron: '#ffd166', mood: 'happy', t: mmRuntime.clock, seed: 31, w: { wave: o.st === 'ready' ? 1 : 0 } });
        if (mmRuntime.g.phase === 'playing' && !mmRuntime.photoMode) {
          if (o.st === 'ready') pushRing(mmRuntime.V2_RIDER[0], mmRuntime.V2_RIDER[1], 0.65, 'rgba(255,209,102,.95)', 4);
          o.lines.filter((l) => !l.got).forEach((l) => mmRuntime.sectionsOf(mmRuntime.g, l.id).filter((s) => mmRuntime.secOf(mmRuntime.g, s).stock >= l.qty).forEach((s) => { const cp = bayP(s >> 1, ((s & 1) ? 0.3 : -0.3), 0.95); pushRing(cp[0], cp[1], 0.48, 'rgba(96,196,255,.95)', 4); }));
        }
      }
    }
    if (mmRuntime.zoneVisible(3)) {
      const carN = mmRuntime.qLevel >= 3 ? 3 : mmRuntime.v2Cars.length;
      mmRuntime.v2Cars.slice(0, carN).forEach((c) => {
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
        hairStyle: i % 2 ? 'pony' : 'short', style: i % 2 ? 'hoodie' : 'tee', mood: 'ok', t: mmRuntime.clock, seed: p.seed, w: { mv: 1 }, lod: mmRuntime.qLevel >= 2 ? 1 : 0,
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
