// النظافة والصلاحية وحركة الحي.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_cleanliness(mmRuntime) {
  mmRuntime.v2AddDirt = v2AddDirt;
  mmRuntime.v2Clean = v2Clean;
  mmRuntime.v2FreshOf = v2FreshOf;
  mmRuntime.v2Tick = v2Tick;
  mmRuntime.v2EndDay = v2EndDay;
  mmRuntime.v2Announce = v2Announce;

function v2AddDirt(force) {
    const v = mmRuntime.ensureV2(mmRuntime.g), R = mmRuntime.stageRect(mmRuntime.g);
    if (!mmRuntime.g.shopOpen || v.dirt.length >= mmRuntime.clamp(Math.round(R.area / 85), 5, 14)) return null;   // صفر جديد والمحل مقفول، حتى بالقوة
    const spots = [];
    for (let x = R.x0 + 2; x < R.x1 - 1; x += 2.3) for (let z = R.z0 + 4.5; z < R.z1 - 1; z += 2.6)
      if (mmRuntime.walkable(x, z) && !v.dirt.some((d) => Math.hypot(d.x - x, d.z - z) < 1.4)) spots.push([x, z]);
    if (!spots.length) return null;
    const s = spots[Math.floor(Math.random() * spots.length)];
    const d = { id: v.dirtSeq++, x: s[0], z: s[1], kind: Math.random() < 0.5 ? 'spill' : 'trash', age: 0 };
    v.dirt.push(d); if (!force) mmRuntime.toast('🧹 فيه وساخة في المحل · خد المقشة من جنب باب المخزن ونضّفها', 3000);
    return d;
  }

function v2Clean(d) {
    const v = mmRuntime.ensureV2(mmRuntime.g); if (!d) return false;
    v.dirt = v.dirt.filter((x) => x.id !== d.id); v.stats.cleaned++; mmRuntime.v2Review(0.018, '');
    mmRuntime.addFloat(d.x, 1.2, d.z, 'نضيف ✓', '#7ee0c0'); mmRuntime.snd('shelf', 0.7); return true;
  }

function v2FreshOf(id) { const v = mmRuntime.ensureV2(mmRuntime.g); return v.freshness[id] == null ? 100 : v.freshness[id]; }

function v2Tick(dt) {
    const v = mmRuntime.ensureV2(mmRuntime.g);
    // الشارع بيتحرك حتى في القوائم، وبعدد ثابت صغير
    if (!mmRuntime.v2Cars.length) {
      mmRuntime.v2Cars = [0, 1, 2, 3].map((i) => ({ x: [-13,-3,7,17][i], z: i % 2 ? mmRuntime.Z0 - 7.0 : mmRuntime.Z0 - 4.15, dir: i % 2 ? -1 : 1, sp: 5.2 + i * 0.8, col: ['#d1495b', '#2a9d8f', '#e9a23b', '#4f6bed'][i] }));
      mmRuntime.v2Walkers = [0, 1, 2, 3, 4, 5].map((i) => ({ x: [-11,-5.5,3.8,9.5,-2,14][i], z: i % 3 === 2 ? mmRuntime.Z0 - 9.35 : mmRuntime.Z0 - 1.65 - (i % 2) * 0.55, dir: i % 2 ? -1 : 1, sp: 1.05 + (i % 3) * 0.18, ph: i * 1.7, seed: 20 + i }));
    }
    mmRuntime.v2Cars.forEach((c) => { c.x += c.dir * c.sp * dt * (v.weather === 'rain' ? 0.72 : 1); if (c.x > 30) c.x = -30; if (c.x < -30) c.x = 30; });
    mmRuntime.v2Walkers.forEach((p) => { p.x += p.dir * p.sp * dt; p.ph += dt * 6; if (p.x > 19) p.dir = -1; if (p.x < -19) p.dir = 1; });
    if (mmRuntime.g.phase !== 'playing' || mmRuntime.g.tut) return;
    mmRuntime.unlocked().forEach((it) => {
      const now = mmRuntime.g.shelves[it.id].stock, prev = v.prevStock[it.id] == null ? now : v.prevStock[it.id];
      if (now > prev && now > 0) v.freshness[it.id] = mmRuntime.clamp((v2FreshOf(it.id) * prev + 100 * (now - prev)) / now, 0, 100);
      if (now <= 0) v.freshness[it.id] = 100;
      v.prevStock[it.id] = now;
    });
    if (!mmRuntime.g.closing) {
      v.onlineT -= dt;
      if (v.onlineT <= 0) { mmRuntime.v2MakeOnline(false); v.onlineT = (v.weather === 'rain' ? 58 : 82) + Math.random() * 35; }
      if (mmRuntime.g.shopOpen) { v.dirtT -= dt; if (v.dirtT <= 0) { if (mmRuntime.g.served > 0 || mmRuntime.actors.length) v2AddDirt(false); v.dirtT = 58 + Math.random() * 38; } }   // المؤقّت نفسه واقف في القفل
    }
    v.dirt.forEach((d) => { d.age += dt; });
    if (mmRuntime.g.shopOpen && v.dirt.length >= 3) { v.dirtBadT = (v.dirtBadT || 0) + dt; if (v.dirtBadT >= 45) { v.dirtBadT = 0; mmRuntime.v2Review(-0.05, 'المحل محتاج نضافة'); mmRuntime.toast('⭐ السمعة نزلت بسبب إهمال النضافة', 2600); } } else v.dirtBadT = 0;
    for (let i = v.online.length - 1; i >= 0; i--) {
      const o = v.online[i]; o.left -= dt;
      if (o.left <= 0) {
        if (o.st !== 'pending') { mmRuntime.v2ReturnOnline(o); v.stats.onlineLost++; mmRuntime.v2Review(-0.09, 'طلب أونلاين اتأخر واتلغى'); mmRuntime.toast('🛵 الطلب اتلغى عشان الوقت خلص · البضاعة رجعت', 3200); }
        v.online.splice(i, 1);
      }
    }
  }

function v2EndDay() {
    const v = mmRuntime.ensureV2(mmRuntime.g);
    v.online.forEach((o) => { if (o.st !== 'pending') { mmRuntime.v2ReturnOnline(o); v.stats.onlineLost++; } });
    v.online = [];
    if (v.dirt.length >= 2) mmRuntime.v2Review(-0.04 * Math.min(3, v.dirt.length - 1), 'المحل قفل ومش نضيف');
    else if (!v.dirt.length && mmRuntime.g.served >= 5) mmRuntime.v2Review(0.025, 'محل نضيف ومرتب');
    let lost = 0, val = 0;
    mmRuntime.unlocked().forEach((it) => {
      const sh = mmRuntime.g.shelves[it.id]; if (sh.stock <= 0) { v.freshness[it.id] = 100; return; }
      const drop = it.cat === 'meat' ? 34 : it.cat === 'drink' ? 18 : ['bread', 'apple'].includes(it.id) ? 30 : 7;
      v.freshness[it.id] = v2FreshOf(it.id) - drop;
      if (v.freshness[it.id] <= 0) {
        const n = Math.ceil(sh.stock / 2); sh.stock -= n; lost += n; val += n * it.cost; v.stats.expired += n;
        v.freshness[it.id] = sh.stock ? 55 : 100;
      }
      v.prevStock[it.id] = sh.stock;
    });
    if (lost) { mmRuntime.g.loss += val; mmRuntime.g.spoiled += lost; mmRuntime.g.evLog.push('📅 صلاحية: رميت ' + lost + ' قطعة قديمة (-' + val + ' ج)'); mmRuntime.v2Review(-0.05, 'فيه بضاعة قديمة اتشالت'); }
  }

function v2Announce() {
    const v = mmRuntime.ensureV2(mmRuntime.g), w = mmRuntime.V2_WEATHER[v.weather], s = mmRuntime.V2_SEASONS[v.season];
    const rival = v.rival ? ' · المنافس عامل خصم ' + Math.round(v.rival.off * 100) + '% على ' + mmRuntime.CATN[v.rival.cat] : '';
    mmRuntime.banner(w.ico + ' ' + w.name + (v.season !== 'normal' ? ' · ' + s.ico + ' ' + s.name : ''), w.note + rival, v.weather === 'rain' || v.rival ? 'bad' : 'good');
  }

  return {
    init() {

    },
  };
}
