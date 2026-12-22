// أنواع العملاء وإنشاؤهم وحركتهم.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_customers(mmRuntime) {
  mmRuntime.chooseKind = chooseKind;
  mmRuntime.newCustomer = newCustomer;
  mmRuntime.tipFor = tipFor;
  mmRuntime.caught = caught;
  mmRuntime.smoothTo = smoothTo;
  mmRuntime.animTick = animTick;

function chooseKind() {
    if (mmRuntime.g.tut || mmRuntime.g.day < 2) return 'normal';
    const r = Math.random(), K = mmRuntime.CONFIG.kinds; let acc = 0;
    for (const k of ['impatient', 'kid', 'elder', 'trolley', 'thief']) { if (mmRuntime.g.day < K[k].day) continue; acc += K[k].p; if (r < acc) return k; }
    return 'normal';
  }

function newCustomer(forceKind) {
    const { v2Pick, v2TolMul, waitPt, slotOf, navPath, snd, addFloat } = mmRuntime;
    const id = mmRuntime.nextId++;
    const pool = mmRuntime.unlocked();   // أصناف فريدة: تكرار قسم ما يضاعفش طلب الصنف
    if (!pool.length) return null;   // مفيش حاجة معروضة خالص: مفيش زبون ييجي على فاضي
    let kind = forceKind || chooseKind();
    const inStock = pool.filter((x) => mmRuntime.shelfStock(mmRuntime.g, x.id) - (mmRuntime.onlineReserved ? mmRuntime.onlineReserved(x.id) : 0) > 0);   // G8: المحجوز أونلاين مش متاح للزبائن
    if (kind === 'thief' && !inStock.length) kind = 'normal';
    if (kind === 'trolley' && inStock.length < 2) kind = 'normal';
    let it = v2Pick(pool);
    if (mmRuntime.shelfStock(mmRuntime.g, it.id) - (mmRuntime.onlineReserved ? mmRuntime.onlineReserved(it.id) : 0) <= 0 && Math.random() < 0.65) { if (inStock.length) it = v2Pick(inStock); }
    if (kind === 'kid') { const cheap = pool.filter((x) => x.price <= 6); if (cheap.length) it = mmRuntime.pick(cheap); }
    if (kind === 'thief') it = mmRuntime.pick(inStock);
    let look;
    if (kind === 'kid') look = mmRuntime.LOOKS[8];
    else if (kind === 'elder') look = mmRuntime.LOOKS[9 + (id % 2)];
    else if (kind === 'trolley') look = Object.assign({}, mmRuntime.LOOKS[[2, 3, 6, 11, 13][id % 5]], { basket: 1 });
    else if (kind === 'thief') look = { hairStyle: 'short', style: 'hoodie', build: 1.02 };
    else look = mmRuntime.LOOKS[mmRuntime.NORMAL_LOOKS[(id * 5 + 3) % mmRuntime.NORMAL_LOOKS.length]];
    const maxQ = mmRuntime.g.day >= 4 ? 3 : mmRuntime.g.day >= 2 ? 2 : 1;
    let qty = 1 + Math.floor(Math.random() * maxQ);
    if (kind === 'kid') qty = 1;
    if (kind === 'thief') qty = mmRuntime.g.day >= 5 ? 2 : 1;
    if (mmRuntime.g.ev && mmRuntime.g.ev.type === 'promo' && !mmRuntime.g.ev.done && Math.random() < 0.4) qty += 1;
    if (mmRuntime.lvl(mmRuntime.g, 'island') && kind !== 'thief' && Math.random() < mmRuntime.CONFIG.islandExtra) qty += 1;
    const a = {
      id: id, kind: kind, itemId: it.id, qty: qty, patience: 100, state: 'toShelf', happy: true,
      x: mmRuntime.ENTRY_IN[0], z: mmRuntime.ENTRY_IN[1], yaw: 0, phase: Math.random() * 6, moving: true, hop: 0, route: [],
      scale: (look.kid ? 0.76 : look.elder ? 0.96 : 1) * mmRuntime.rand(0.96, 1.05), headS: look.kid ? 1.3 : 1, build: look.build || 1, stride: look.kid ? 0.52 : 0.58, style: look.style, elder: !!look.elder, cane: !!look.cane, beard: look.beard || null, lash: !!look.lash, hasBasket: !!look.basket, payKind: mmRuntime.pick(['cash', 'card', 'wallet']), w: { mv: 1 },
      skin: mmRuntime.SKINS[id % mmRuntime.SKINS.length], shirt: mmRuntime.SHIRTS[(id * 3) % mmRuntime.SHIRTS.length], pants: mmRuntime.PANTS[id % mmRuntime.PANTS.length],
      hair: look.grey ? mmRuntime.pick(['#c9c9c9', '#a9a9ad']) : mmRuntime.HAIRS[(id * 2) % mmRuntime.HAIRS.length], inner: mmRuntime.INNERS[id % mmRuntime.INNERS.length], stripe: mmRuntime.SHIRTS[(id * 7 + 1) % mmRuntime.SHIRTS.length], skirt: look.style === 'dress' ? mmRuntime.SHIRTS[(id * 3 + 2) % mmRuntime.SHIRTS.length] : null, pack: look.pack ? mmRuntime.SHIRTS[(id * 5 + 2) % mmRuntime.SHIRTS.length] : null, eye: mmRuntime.pick(['#3a2a1c', '#2b2118', '#4a3320', '#1f2d3a']), shoe: mmRuntime.SHOES[id % mmRuntime.SHOES.length],
      hairStyle: look.hairStyle, glasses: !!look.glasses, bag: (look.bag || (id % 4 === 0 && !look.pack && !look.kid && !look.basket && kind === 'normal')) ? mmRuntime.SHIRTS[(id * 5) % mmRuntime.SHIRTS.length] : null,
      seed: id * 1.7, look: 0, sway: Math.random() * 6, basket: [], qid: 0, qidx: 0,
      shelfOff: mmRuntime.rand(-0.34, 0.34), mood: 'ok', tol: mmRuntime.rand(mmRuntime.E.tolMin, mmRuntime.E.tolMax), lookT: 0, pk: 1, spd: 2.2, tipOk: false,
    };
    if (kind === 'impatient') { a.pk = 1.9; a.spd = 3.05; a.tol = mmRuntime.rand(1.0, 1.5); }
    else if (kind === 'kid') { a.pk = 1.25; a.spd = 2.7; a.tol = mmRuntime.rand(1.0, 1.3); a.payKind = 'cash'; }
    else if (kind === 'elder') { a.pk = 0.6; a.spd = 1.5; a.payKind = 'cash'; }
    else if (kind === 'trolley') {
      a.pk = 0.9; a.spd = 1.9; a.hasBasket = false;
      const others = inStock.filter((x) => x.id !== it.id), n = Math.min(others.length, 1 + (mmRuntime.g.day >= 5 ? 2 : 1));
      const picks = [it]; while (picks.length < 1 + n && others.length) { const o = others.splice(Math.floor(Math.random() * others.length), 1)[0]; picks.push(o); }
      a.wants = picks.map((x) => ({ id: x.id, qty: 1 + Math.floor(Math.random() * 3) })); a.wi = 0; a.itemId = a.wants[0].id;
    }
    if (kind !== 'trolley' && kind !== 'thief' && !mmRuntime.g.tut && inStock.length >= 2 && Math.random() < (mmRuntime.g.day >= 2 ? 0.7 : 0.5)) {
      const others = inStock.filter((x) => x.id !== it.id), n = Math.min(others.length, mmRuntime.g.day >= 3 && Math.random() < 0.4 ? 2 : 1);
      const picks = [it]; for (let k = 0; k < n; k++) { const o = others.splice(Math.floor(Math.random() * others.length), 1)[0]; picks.push(o); }
      a.wants = picks.map((x) => ({ id: x.id, qty: kind === 'kid' ? 1 : 1 + Math.floor(Math.random() * 2) })); a.wi = 0; a.itemId = a.wants[0].id;
    }
    else if (kind === 'thief') { a.tol = 9; a.spd = 2.0; a.shirt = '#2b2d42'; a.pants = '#1b1b1b'; a.cap = '#1c1f26'; a.hair = '#1b1b1b'; a.glasses = false; }
    if (mmRuntime.lvl(mmRuntime.g, 'carts') && kind !== 'thief' && kind !== 'kid' && kind !== 'trolley' && Math.random() < 0.38) {
      a.cart = true; a.hasBasket = false; let extra = 1 + Math.floor(Math.random() * 3);
      if (a.wants) { for (let k = 0; extra > 0; k++) { a.wants[k % a.wants.length].qty++; extra--; } } else a.qty += extra;
    }
    a.tol *= v2TolMul(a.itemId);
    // قسم معيّن بالاسم في a.sec (a.slot محجوزة لمكان الطابور): اللي فيه
    // الكمية لو موجود، وموزّع بالتساوي على الأقسام المكررة
    a.sec = mmRuntime.pickSection(mmRuntime.g, a.itemId, { qty: a.wants ? a.wants[0].qty : a.qty, random: true });
    const wp = waitPt(a.sec, a.shelfOff, mmRuntime.rand(0, 0.3));
    a.route = navPath(mmRuntime.ENTRY_IN[0], mmRuntime.ENTRY_IN[1], wp[0], wp[1]);
    mmRuntime.actors.push(a); snd('door', 0.8);
    { const _gd = Object.values(mmRuntime.g.agents || {}).find((a) => a.role === 'door'); if (_gd) _gd.wave = 1.3; }
    if (kind !== 'normal') { const q = mmRuntime.KIND_TAG[kind]; addFloat(a.x + 0.2, 2.0, a.z, q[0], q[1]); }
    return a;
  }

function tipFor(c) {
    if (!c || c._tipped) return;   // G16: بقشيش مرة واحدة
    c._tipped = true;
    const { addFloat } = mmRuntime;
    let t = 0;
    if (c.kind === 'impatient' && c.patience > 40) t = 3;
    else if (c.kind === 'elder') t = 2;
    else if (c.kind === 'trolley') t = 2;
    if (t) { mmRuntime.g.coins += t; mmRuntime.g.dayCoins += t; mmRuntime.g.tips += t; addFloat(c.x + 0.2, 2.2, c.z, 'بقشيش +' + t, '#ffd166'); }
  }

function caught(a, by) {
    if (!a || a._caughtDone) return;   // G16: مسك مكرر ما يكافئش/يحسبش مرتين
    a._caughtDone = true;
    const { unlockAch, addFloat, snd, toast } = mmRuntime;
    if (a.stolen) mmRuntime.returnUnits(mmRuntime.g, a.stolen.id, a.stolen.qty, a.stolen.sec, a.stolen.fresh);   // لقسمها الأصلي بصلاحيتها، والفائض للمخزن
    a.stolen = null; a.state = 'leave'; a.happy = false; a.mood = 'angry'; a.spd = 3.2;
    mmRuntime.g.caught++; unlockAch('thief');
    const rw = by === 'player' ? 6 : 0;
    if (rw) { mmRuntime.g.coins += rw; mmRuntime.g.dayCoins += rw; mmRuntime.g.tips += rw; }
    addFloat(a.x, 2.0, a.z, by === 'player' ? 'مسكته! +' + rw : 'الأمن مسكه!', '#8be28b'); snd('goal', 0.7);
    toast(by === 'player' ? '💪 مسكت الحرامي والبضاعة رجعت' : '💂 الأمن مسك الحرامي', 2600);
  }

// ---------- حركة الناس الناعمة ----------
  function smoothTo(w, k, v, dt, rate) { const c = w[k] || 0; w[k] = c + (v - c) * Math.min(1, dt * (rate || 8)); }

function animTick(a, dt) {
    const w = a.w || (a.w = {});
    const T = mmRuntime.g.till;
    const atC = a.state === 'atCounter' || a.state === 'atCounter2';
    if (a.waveT > 0) a.waveT -= dt;
    smoothTo(w, 'mv', a.moving ? 1 : 0, dt, 9);
    smoothTo(w, 'hold', (a.hasBasket || (a.basket && a.basket.length)) ? 1 : 0, dt, 5);
    smoothTo(w, 'off', atC ? 1 : 0, dt, 6);
    smoothTo(w, 'reach', (a.state === 'shelfWait' && a.lookT > 0.25 && !atC) ? 1 : 0, dt, 9);
    smoothTo(w, 'ang', a.mood === 'angry' ? 1 : 0, dt, 5);
    const impatient = (a.state === 'queue' || a.state === 'atCounter' || a.state === 'shelfWait') && a.patience < (a.kind === 'impatient' ? 88 : 52) && a.mood !== 'angry';
    smoothTo(w, 'car', a.state === 'flee' ? 1 : 0, dt, 6);
    smoothTo(w, 'wave', (impatient || a.waveT > 0) ? 1 : 0, dt, 7);
    // phase4 visual-only weights: Talk in queue/at counter when calm
    // (alternating by seed so neighbours do not chatter in sync), Wait sway
    // while queueing/shelf-waiting. No gameplay state is read or written.
    const chatting = (a.state === 'queue' || a.state === 'atCounter' || a.state === 'atCounter2') &&
      a.mood !== 'angry' && Math.sin(mmRuntime.clock * 0.45 + a.seed * 2.3) > 0.1;
    smoothTo(w, 'talk', chatting ? 1 : 0, dt, 4);
    smoothTo(w, 'wait', (!a.moving && (a.state === 'queue' || a.state === 'shelfWait')) ? 1 : 0, dt, 3);
    a.offerPulse = 0; a.offerItem = null;
    if (atC) {
      if (T.cust === a || mmRuntime.g.c2.cust === a) {
        const ts = T.cust === a ? T.state : 'scan';
        if (ts === 'scan') { a.offerPulse = 0.5 + 0.5 * Math.sin(mmRuntime.clock * 7.5); a.offerItem = 'item'; }
        else if (ts === 'paying') { a.offerPulse = 0.2; a.offerItem = T.method; }
        else a.offerPulse = 0.1;
      }
    }
  }

  return {
    init() {
// ---------- الزباين ----------
mmRuntime.LOOKS = [
    { hairStyle: 'short', beard: 'full', style: 'jacket' },
    { hairStyle: 'bun', lash: 1, style: 'stripe', bag: 1 },
    { hairStyle: 'long', lash: 1, style: 'dress', basket: 1 },
    { hairStyle: 'long', lash: 1, style: 'dress', basket: 1 },
    { hairStyle: 'bald', beard: 'stache', style: 'stripe', glasses: 1, build: 1.1 },
    { hairStyle: 'sidepart', style: 'hoodie', glasses: 1, pack: 1 },
    { hairStyle: 'bob', lash: 1, style: 'tee', glasses: 1, bag: 1, basket: 1 },
    { hairStyle: 'bun', lash: 1, style: 'jacket', build: 0.94 },
    { hairStyle: 'curly', style: 'tee', kid: 1, pack: 1 },
    { hairStyle: 'elder', beard: 'stache', style: 'vest', elder: 1, cane: 1, grey: 1 },
    { hairStyle: 'bun', lash: 1, style: 'dress', elder: 1, cane: 1, grey: 1, glasses: 1 },
    { hairStyle: 'afro', style: 'tee', cap: 0, build: 1.06, basket: 1 },
    { hairStyle: 'pony', lash: 1, style: 'hoodie', build: 0.92 },
    { hairStyle: 'buzz', style: 'shorts', beard: 'full', build: 1.08, basket: 1 },
    { hairStyle: 'pony', lash: 1, style: 'tee', glasses: 1, bag: 1 },
    { hairStyle: 'bun', lash: 1, style: 'jacket', glasses: 1, build: 0.96 },
    { hairStyle: 'curly', style: 'hoodie', pack: 1, build: 1.04 },
    { hairStyle: 'long', lash: 1, style: 'stripe', bag: 1, build: 0.94 },
    { hairStyle: 'sidepart', beard: 'stache', style: 'vest', glasses: 1, build: 1.12 },
  ];
mmRuntime.NORMAL_LOOKS = [0, 1, 2, 3, 4, 5, 6, 7, 11, 12, 13, 14, 15, 16, 17, 18];
mmRuntime.KIND_TAG = { impatient: ['مستعجل', '#ffb347'], kid: ['عيل', '#9be7ff'], elder: ['كبير السن', '#e6d3ff'], trolley: ['عربية كبيرة', '#8be28b'], thief: ['حرامي!', '#ff6b5b'] };
    },
  };
}
