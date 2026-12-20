// تحديث المحاكاة الرئيسي.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_simulation(mmRuntime) {
  mmRuntime.update = update;

// هدف التصويب الحالي (شيل/حط)
  function update(dt) {
    const { syncRoom, stepDoors, inputVec, walkable, snd, toast, freeRoam, ensureV2, v2Clean, v2Tick, tutTick, checkGoal, achTick, customerRate, cashierAssignments, newCustomer, v2SpawnMul, evTick, maintTick, updateWorkers, updateCourier, sbTick, endDay, navPath, waitPt, slotOf, detour, animTick, addFloat, bayP, refuse, takeItems, giveUp, caught, updateTill, updateC1, updateC2 } = mmRuntime;
    syncRoom();
    stepDoors(dt, mmRuntime.g, mmRuntime.actors, mmRuntime.player);
    mmRuntime.clock += dt;
    const iv = (mmRuntime.ui.open || mmRuntime.tillMode || mmRuntime.cleanJob) ? [0, 0] : inputVec();
    const play = mmRuntime.g.phase === 'playing';
    const spdMax = mmRuntime.CONFIG.playerSpeed * mmRuntime.CONFIG.speedMul[mmRuntime.lvl(mmRuntime.g, 'restock')];
    const kv = 1 - Math.exp(-dt * (play && (iv[0] || iv[1]) ? 13 : 16));
    const fwd = play ? -iv[1] : 0, str = play ? iv[0] : 0, fx = Math.sin(mmRuntime.player.yaw), fz = Math.cos(mmRuntime.player.yaw);
    mmRuntime.vel.x += ((fx * fwd - fz * str) * spdMax - mmRuntime.vel.x) * kv;
    mmRuntime.vel.z += ((fz * fwd + fx * str) * spdMax - mmRuntime.vel.z) * kv;
    const vl = Math.hypot(mmRuntime.vel.x, mmRuntime.vel.z);
    mmRuntime.player.moving = vl > 0.35 && play;
    mmRuntime.player.still = mmRuntime.player.moving ? 0 : mmRuntime.player.still + dt;
    const _ox = mmRuntime.player.x, _oz = mmRuntime.player.z;
    if (vl > 0.02) {
      // خطوات صغيرة عشان نمنع اختراق الحيطان لو الفريم تقل
      const steps = Math.max(1, Math.ceil(vl * dt / 0.12));
      for (let k = 0; k < steps; k++) {
        const nx = mmRuntime.player.x + mmRuntime.vel.x * dt / steps, nz = mmRuntime.player.z + mmRuntime.vel.z * dt / steps;
        if (walkable(nx, mmRuntime.player.z)) mmRuntime.player.x = nx; else mmRuntime.vel.x *= 0.4;
        if (walkable(mmRuntime.player.x, nz)) mmRuntime.player.z = nz; else mmRuntime.vel.z *= 0.4;
      }
      if (mmRuntime.player.moving) { const pp = Math.floor(mmRuntime.player.phase / Math.PI); mmRuntime.player.phase += dt * 9.5 * mmRuntime.clamp(vl / spdMax, 0.4, 1.2); if (Math.floor(mmRuntime.player.phase / Math.PI) !== pp && true) snd('step', mmRuntime.player.carry ? 0.8 : 1); }
    }
    if (play && iv[1] < -0.3 && Math.hypot(mmRuntime.player.x - _ox, mmRuntime.player.z - _oz) < 0.003 && Math.hypot(mmRuntime.player.x - mmRuntime.TILL_SPOT[0], mmRuntime.player.z - mmRuntime.TILL_SPOT[1]) < 1.2) { mmRuntime.stuckT += dt; if (mmRuntime.stuckT > 0.6) { mmRuntime.stuckT = -25; toast('الكاشير قدامك · إمشي يمين أو شمال الأول عشان تخرج من وراه', 3800); } } else if (mmRuntime.stuckT > 0) mmRuntime.stuckT = 0;
    // ماتدخلش في الزباين
    for (let i = 0; i < mmRuntime.actors.length; i++) {
      const a = mmRuntime.actors[i], dx = mmRuntime.player.x - a.x, dz = mmRuntime.player.z - a.z, d = Math.hypot(dx, dz), R = 0.68;
      if (d < R && d > 0.001) {
        const nx = mmRuntime.player.x + dx / d * (R - d), nz = mmRuntime.player.z + dz / d * (R - d);
        if (walkable(nx, mmRuntime.player.z)) mmRuntime.player.x = nx;
        if (walkable(mmRuntime.player.x, nz)) mmRuntime.player.z = nz;
      }
    }
    Object.values(mmRuntime.g.agents || {}).forEach((cr) => {
      if (!cr) return; const dx = mmRuntime.player.x - cr.x, dz = mmRuntime.player.z - cr.z, d = Math.hypot(dx, dz);
      if (d < 0.6 && d > 0.001) { const nx = mmRuntime.player.x + dx / d * (0.6 - d), nz = mmRuntime.player.z + dz / d * (0.6 - d); if (walkable(nx, mmRuntime.player.z)) mmRuntime.player.x = nx; if (walkable(mmRuntime.player.x, nz)) mmRuntime.player.z = nz; }
    });
    // النظر بنعومة
    if (mmRuntime.pend.x || mmRuntime.pend.y) {
      const take = 1 - Math.exp(-dt * 30);
      const ax = mmRuntime.pend.x * take, ay = mmRuntime.pend.y * take;
      mmRuntime.pend.x -= ax; mmRuntime.pend.y -= ay;
      if (Math.abs(mmRuntime.pend.x) < 0.02) mmRuntime.pend.x = 0;
      if (Math.abs(mmRuntime.pend.y) < 0.02) mmRuntime.pend.y = 0;
      if (freeRoam() && mmRuntime.camMix < 0.5) { mmRuntime.player.yaw -= ax * 0.0062 * mmRuntime.meta.sens; mmRuntime.look.pitch = mmRuntime.clamp(mmRuntime.look.pitch - ay * 0.0055 * mmRuntime.meta.sens, -0.95, 0.95); }
    }
    if (freeRoam() && mmRuntime.camMix < 0.5) {
      if (mmRuntime.keys['arrowleft']) mmRuntime.player.yaw += 2.2 * dt;
      if (mmRuntime.keys['arrowright']) mmRuntime.player.yaw -= 2.2 * dt;
    }
    mmRuntime.handTap = Math.max(0, mmRuntime.handTap - dt);
    mmRuntime.ovMix += ((mmRuntime.g.phase === 'playing' ? 0 : 1) - mmRuntime.ovMix) * Math.min(1, dt * 3);
    if (Math.abs(mmRuntime.ovMix - (mmRuntime.g.phase === 'playing' ? 0 : 1)) < 0.003) mmRuntime.ovMix = mmRuntime.g.phase === 'playing' ? 0 : 1;
    mmRuntime.playerAtTill = mmRuntime.tillMode || Math.hypot(mmRuntime.player.x - mmRuntime.TILL_SPOT[0], mmRuntime.player.z - mmRuntime.TILL_SPOT[1]) < mmRuntime.TILL_R;
    if (mmRuntime.tillMode && mmRuntime.g.phase === 'playing') { mmRuntime.player.yaw += mmRuntime.angd(mmRuntime.TILL_FACE, mmRuntime.player.yaw) * Math.min(1, dt * 6); mmRuntime.look.pitch *= Math.max(0, 1 - dt * 6); }   // القرب لوحده ما يسرقش الكاميرا من الماوس
    mmRuntime.tillMix = mmRuntime.clamp(mmRuntime.tillMix + (mmRuntime.tillMode ? dt / 0.45 : -dt / 0.35), 0, 1); mmRuntime.camMix = mmRuntime.tillMix;
    if (mmRuntime.cleanJob) {
      const d = ensureV2(mmRuntime.g).dirt.find((x) => x.id === mmRuntime.cleanJob.id);
      if (!d || !mmRuntime.g.broomHeld || mmRuntime.tillMode || Math.hypot(mmRuntime.player.x - d.x, mmRuntime.player.z - d.z) > 2.2) mmRuntime.cleanJob = null;
      else { mmRuntime.cleanJob.t += dt; if (Math.floor(mmRuntime.cleanJob.t * 3) !== Math.floor((mmRuntime.cleanJob.t - dt) * 3)) snd('shelf', 0.35); if (mmRuntime.cleanJob.t >= 1.3) { mmRuntime.cleanJob = null; v2Clean(d); } }
    }
    for (let i = mmRuntime.floats.length - 1; i >= 0; i--) { mmRuntime.floats[i].t += dt; if (mmRuntime.floats[i].t > 1.1) mmRuntime.floats.splice(i, 1); }
    v2Tick(dt);

    if (mmRuntime.g.phase === 'playing') {   // الكاشير الفيزيائي مش بيوقف العالم: نفس التحديث الواحد للوقت والزباين والعمال والطلبيات
      const frozen = mmRuntime.g.tut && mmRuntime.g.tut.step < 5;
      if (!frozen) { mmRuntime.g.timeLeft -= dt; mmRuntime.g.spawnIn -= dt; } else mmRuntime.g.spawnIn = 1.0;
      mmRuntime.player.cool -= dt; tutTick(); checkGoal(); achTick();
      { const _cr = customerRate();
        if (mmRuntime.g.shopOpen && mmRuntime.g.spawnIn <= 0 && !mmRuntime.g.closing && mmRuntime.actors.filter((a) => a.state !== 'leave').length < Math.min(17, _cr.max + (cashierAssignments().second ? 1 : 0) + (mmRuntime.g.ev && mmRuntime.g.ev.type === 'promo' && !mmRuntime.g.ev.done ? 1 : 0))) {
          newCustomer();
          mmRuntime.g.spawnIn = mmRuntime.CONFIG.spawnEverySeconds(mmRuntime.g.day) * Math.max(0.78, 1 - mmRuntime.CONFIG.crowdPerLevel * mmRuntime.levelsTotal(mmRuntime.g)) / _cr.rate * (mmRuntime.lvl(mmRuntime.g, 'island') ? mmRuntime.CONFIG.islandCrowd : 1) * (mmRuntime.g.staff.door ? mmRuntime.guardCrowdV() : 1) * (mmRuntime.g.ev && mmRuntime.g.ev.type === 'promo' && !mmRuntime.g.ev.done ? mmRuntime.CONFIG.events.promoMul : 1) * v2SpawnMul();
        } }
      // الاستلام والتسليم بقى بالتصويب وزرار (نقطة نص الشاشة)
      mmRuntime.g.blink = Math.floor(mmRuntime.clock * 3) % 2;
      if (!mmRuntime.g.tut) { evTick(dt); maintTick(dt); }
      updateWorkers(dt);
      // الطلبيات والمندوب
      for (const o of mmRuntime.g.orders) o.eta -= dt;
      if (!mmRuntime.g.courier) {
        const di = mmRuntime.g.orders.findIndex((o) => o.eta <= 0);
        if (di >= 0) { const o = mmRuntime.g.orders.splice(di, 1)[0]; mmRuntime.g.courier = { st: 'in', x: mmRuntime.ENTRY_OUT[0], z: mmRuntime.ENTRY_OUT[1], yaw: 0, phase: 0, moving: true, t: 0, items: o.items, supplier:o.supplier, contractId:o.contractId, invoice:o.invoice }; snd('door'); }
      }
      if (mmRuntime.g.courier) updateCourier(dt);
      if (mmRuntime.runMode === 'sandbox') sbTick();
      else if (mmRuntime.g.timeLeft <= 0) { mmRuntime.g.timeLeft = 0; mmRuntime.g.closing = true; }
      if (mmRuntime.g.closing && !mmRuntime.actors.length) endDay();
    }

    const qc = mmRuntime.actors.filter((a) => a.state === 'toQueue' || a.state === 'queue' || a.state === 'atCounter' || a.state === 'atCounter2');
    qc.sort((x, y) => x.qid - y.qid);
    // طابوران لما الكاشير التاني موظف: الزبون يختار الأقصر انتظارًا تقديريًا ويثبت عليه.
    // قبل كده كان طابورًا واحدًا وكل أماكن الانتظار ورا الرئيسي، فالتاني ما يلاقيش حد عند
    // نقطة خدمته إلا أول منتظر، والضغط كله يفضل على الأول.
    const asg = cashierAssignments();
    // الرئيسي مفتوح لو موظف أو اللاعب عليه (مهلة قصيرة لو اللاعب بعد لحظة)؛
    // لو التاني موظف والرئيسي فاضي واللاعب بعيد، الكل عند التاني بدل طابور واقف
    if (asg.main || mmRuntime.tillMode) { mmRuntime.mainWasOpen = true; mmRuntime.mainAwayT = 0; }
    else if (asg.second && mmRuntime.mainWasOpen) { mmRuntime.mainAwayT = (mmRuntime.mainAwayT || 0) + dt; if (mmRuntime.mainAwayT >= 4) mmRuntime.mainWasOpen = false; }
    else if (!asg.second) mmRuntime.mainWasOpen = false;
    const mainOpen = !!asg.main || mmRuntime.tillMode || (mmRuntime.mainWasOpen && (mmRuntime.mainAwayT || 0) < 4);   // القرب من غير F ما يفتحش المحطة
    const twoTills = !!asg.second && mainOpen, forcedTill = asg.second && !mainOpen ? 2 : 1;
    const estOf = (a, till) => {   // زمن خدمة تقديري بنفس أرقام الخدمة الفعلية
      const box = till === 2 ? mmRuntime.g.c2 : mmRuntime.g.c1;
      if (box && box.cust === a) return Math.max(0, box.t || 0);   // اللي بيخدم: المتبقي فعلًا
      if (till === 1 && mmRuntime.g.till.cust === a) return (mmRuntime.g.till.units || []).filter((u) => !u.scanned).length * mmRuntime.CONFIG.cashier2.perItem + mmRuntime.CONFIG.cashier2.pay;
      const w = till === 2 ? asg.second : asg.main, sk = w ? mmRuntime.workerCand(w).sk : 1;
      const q = (a.basket || []).reduce((s, b) => s + b.qty, 0);
      return (q * mmRuntime.CONFIG.cashier2.perItem + mmRuntime.CONFIG.cashier2.pay) * (a.kind === 'elder' ? 1.4 : 1) / sk;
    };
    const loadOf = (till, skip) => qc.reduce((s, a) => s + (a !== skip && a.till === till ? estOf(a, till) : 0), 0);
    qc.forEach((a) => { if (a.state === 'atCounter') a.till = 1; else if (a.state === 'atCounter2') a.till = 2; });
    const waiting = qc.filter((a) => a.state === 'toQueue' || a.state === 'queue');
    waiting.forEach((a) => {
      if (!twoTills) {   // محطة واحدة مفتوحة: الكل عليها زي ما كان
        if (a.till !== forcedTill) { a.queuePath = null; if (a.state === 'queue') a.state = 'toQueue'; }
        a.till = forcedTill; return;
      }
      if (a.till !== 1 && a.till !== 2) {   // واصل جديد: الأقصر انتظارًا، وعند التساوي بالتناوب
        const l1 = loadOf(1, a), l2 = loadOf(2, a);
        a.till = Math.abs(l1 - l2) <= 0.75 ? (mmRuntime.queueLastPick === 1 ? 2 : 1) : (l1 < l2 ? 1 : 2);
        mmRuntime.queueLastPick = a.till; a.qSwitches = 0; a.qSwitchT = 2.5 + (a.qid % 5) * 0.5;
        return;
      }
      // ثبات: تبديل نادر بس، لو الفرق واضح والزبون مش في أول طابوره ولسه ما بيخدمش
      if (a.qSwitchT == null) a.qSwitchT = (a.qid % 5) * 0.5;
      a.qSwitchT -= dt;
      if (a.qSwitchT > 0 || (a.qSwitches || 0) >= 2) return;
      a.qSwitchT = 2.5;
      if (waiting.find((x) => x.till === a.till) === a) return;   // أول الطابور ما يبدلش
      const other = a.till === 1 ? 2 : 1;
      const myWait = qc.reduce((s, x) => s + (x.till === a.till && x.qid < a.qid ? estOf(x, a.till) : 0), 0);
      if (loadOf(other, a) < myWait - Math.max(5, myWait * 0.4)) {
        a.till = other; a.qSwitches = (a.qSwitches || 0) + 1; a.queuePath = null;
        if (a.state === 'queue') a.state = 'toQueue';
      }
    });
    [1, 2].forEach((till) => {
      if (!twoTills && till !== forcedTill) return;
      const spots = till === 2 ? mmRuntime.QUEUE2_SPOTS : mmRuntime.QUEUE_SPOTS;
      const occ = qc.some((a) => a.state === (till === 2 ? 'atCounter2' : 'atCounter'));
      const slots = [];
      if (!occ) slots.push({ p: spots[0], face: till === 2 ? mmRuntime.TILL2_SPOT : mmRuntime.TILL_SPOT, key: 'service' + till });
      for (let k = 1; k < spots.length; k++) slots.push({ p: spots[k], face: spots[k - 1], key: 'queue' + till + '_' + k });
      waiting.filter((a) => a.till === till).forEach((a, i) => {
        // أماكن كفاية لأقصى زحمة، ولو حصل أكتر بنمد الذيل بعيدًا عن الطابور التاني
        const dir = till === 2 ? -1 : 1, last = spots[spots.length - 1];
        const sl = slots[i] || { p: [last[0] + dir * (i - slots.length + 1), last[1]], face: i ? (slots[i - 1] || {}).p || last : spots[0], key: 'extra' + till + '_' + i };
        if (a.slotKey !== sl.key && a.state === 'toQueue') a.queuePath = null;
        a.slot = sl.p; a.facePt = sl.face; a.slotKey = sl.key;
      });
    });

    // مساحات وقوف محجوزة أمام كل رف: صف أمامي لزبونين وصفوف انتظار خلفه،
    // كل زبون له نقطة مستقلة بمسافة أكبر من قطر جسمه، فلا يتداخلون ولا
    // يهتزون بين هدف مشترك ودفع الفصل. الإسناد ثابت: صاحب المكان يحتفظ به،
    // والزائد ينتظر خلفًا ويتقدم تلقائيًا لما يفضى مكان. حالة لحظية على
    // الزبون فقط، لا حقول محفوظة جديدة.
    {
      const groups = {};
      for (const a of mmRuntime.actors) {
        if ((a.state === 'toShelf' || a.state === 'shelfWait') && Number.isInteger(a.sec) && a.sec >= 0) {
          const bay = a.sec >> 1;
          (groups[bay] = groups[bay] || []).push(a);
        } else if (a.shelfPt) { a.shelfPt = null; a.shelfSpotBay = -1; a.shelfSpotIdx = -1; a.shelfFront = false; }
      }
      for (const bayKey of Object.keys(groups)) {
        const bay = +bayKey, list = groups[bayKey];
        list.sort((x, y) => {
          const kx = x.shelfSpotBay === bay ? x.shelfSpotIdx : 99, ky = y.shelfSpotBay === bay ? y.shelfSpotIdx : 99;
          if (kx !== ky) return kx - ky;
          const wx = x.state === 'shelfWait' ? 0 : 1, wy = y.state === 'shelfWait' ? 0 : 1;
          return wx !== wy ? wx - wy : x.id - y.id;
        });
        const taken = new Set(), assign = new Map();
        // ثبات الإسناد: صاحب مكان قائم يحتفظ به أولًا، فلا يتبادل زوج الصف
        // الأمامي الأماكن كل إطار ويعلقان في عبور بعضهما (v2-22)
        for (const a of list) if (a.shelfSpotBay === bay && a.shelfSpotIdx >= 0 && !taken.has(a.shelfSpotIdx)) { taken.add(a.shelfSpotIdx); assign.set(a, a.shelfSpotIdx); }
        for (const a of list) if (!assign.has(a)) {
          // الصف الأمامي يتملى الأول (جهة قسمه مفضلة داخل الصف)، ثم صفوف الانتظار
          let idx = -1;
          for (let row = 0; row < 12 && idx < 0; row++) {
            const pref = row * 2 + (a.sec & 1), other = row * 2 + (1 - (a.sec & 1));
            if (!taken.has(pref)) idx = pref; else if (!taken.has(other)) idx = other;
          }
          if (idx < 0) { idx = 0; while (taken.has(idx)) idx++; }
          taken.add(idx); assign.set(a, idx);
        }
        for (const a of list) {
          const idx = assign.get(a);
          const dx = (idx % 2) ? 0.42 : -0.42, dz = (mmRuntime.WAIT_Z - 0.55) + Math.floor(idx / 2) * 0.78;
          const changed = a.shelfSpotBay !== bay || a.shelfSpotIdx !== idx;
          const firstAssign = !(a.shelfSpotBay >= 0);
          if (changed) { a.shelfStandPt = null; a.shelfSideTried = -1; }
          const pt = a.shelfStandPt || bayP(bay, dx, dz);
          const wasFront = a.shelfFront;
          a.shelfSpotBay = bay; a.shelfSpotIdx = idx; a.shelfPt = pt; a.shelfFront = idx < 2;
          if (a.shelfFront && wasFront === false) a.patience = Math.max(a.patience, 45);   // الترقية للصف الأمامي تعيد حدًا أدنى من الصبر
          if (changed && Math.hypot(pt[0] - a.x, pt[1] - a.z) > 0.12 && !(a.state === 'shelfWait' && firstAssign)) {
            a.route = navPath(a.x, a.z, pt[0], pt[1]);
            if (a.state === 'shelfWait') { a.state = 'toShelf'; a.lookT = 0; }
          }
          // علق في ممر ضيق بين صفوف الانتظار: يعيد التوجيه من جنب الرف
          if (a.state === 'toShelf') {
            // كشف علق بنقطة مرساة: الاهتزاز حول نفس المكان علق، مش حركة (v2-22)
            if (a.shelfAnchor && Math.hypot(a.x - a.shelfAnchor[0], a.z - a.shelfAnchor[1]) > 0.12) { a.shelfAnchor = [a.x, a.z]; a.shelfStuckT = 0; a.noProgT = 0; }
            else { if (!a.shelfAnchor) a.shelfAnchor = [a.x, a.z]; a.shelfStuckT = (a.shelfStuckT || 0) + dt; a.noProgT = (a.noProgT || 0) + dt; }
            if (a.shelfStuckT > 1.2 && Math.hypot(pt[0] - a.x, pt[1] - a.z) > 0.3) {
              a.shelfAnchor = null;
              if (a.shelfSideTried !== idx) {
                const sides = [bayP(bay, -1.35, dz), bayP(bay, 1.35, dz)];
                const side = Math.hypot(sides[0][0] - a.x, sides[0][1] - a.z) < Math.hypot(sides[1][0] - a.x, sides[1][1] - a.z) ? sides[0] : sides[1];
                a.route = navPath(a.x, a.z, side[0], side[1]).concat([pt]);
                a.shelfSideTried = idx;
              } else if (mmRuntime.actors.every((b) => b === a || Math.hypot(b.x - a.x, b.z - a.z) >= 0.6)) {
                // نقطة انتظار قريبة فاضية بدل المزاحمة: يقف هنا لحد ما دوره يتقدم
                a.shelfStandPt = [a.x, a.z]; a.shelfPt = a.shelfStandPt;
                a.route = []; a.state = 'shelfWait'; a.lookT = 0;
              }
              a.shelfStuckT = 0;
            }
          }
        }
      }
    }

    // انسحاب منظم للعالق: البضاعة ترجع والزبون يخرج، والحرامي بلا سرقة
    // يخرج من غير غرامة انسحاب زبون (v2-22)
    const stuckLeave = (a) => {
      if (a.kind === 'thief' && !a.stolen) { a.state = 'leave'; a.happy = false; a.mood = 'angry'; a.basket = []; }
      else giveUp(a);
      a.exitPath = null; a.route = []; a.noProgT = 0; a.anchor = null; a.shelfAnchor = null;
    };
    const atExit = (a) => Math.hypot(a.x - mmRuntime.ENTRY_OUT[0], a.z - mmRuntime.ENTRY_OUT[1]) <= 0.75;
    for (let i = mmRuntime.actors.length - 1; i >= 0; i--) {
      const a = mmRuntime.actors[i];
      if (a.state === 'toShelf' || a.state === 'shelfWait') {
        // قسمه فضي أو اتغيّر أو اتشال وفيه قسم تاني لنفس الصنف فيه بضاعة:
        // يعيد التوجيه له فعلًا بدل ما يستنى قدام الفاضي
        const curOk = Number.isInteger(a.sec) && mmRuntime.g.slots[a.sec] === a.itemId && mmRuntime.slotItem(mmRuntime.g, a.sec);
        if (!curOk || mmRuntime.secOf(mmRuntime.g, a.sec).stock <= 0) {
          const alt = mmRuntime.pickSection(mmRuntime.g, a.itemId, { stockedOnly: true, x: a.x, z: a.z });
          if (alt >= 0 && alt !== a.sec) { a.sec = alt; a.lookT = 0; a.state = 'toShelf'; const _w = waitPt(alt, a.shelfOff, 0); a.route = navPath(a.x, a.z, _w[0], _w[1]); }
          else if (!curOk) a.sec = mmRuntime.pickSection(mmRuntime.g, a.itemId, { x: a.x, z: a.z });
        }
      }
      let t, speed = a.spd || 2.2;
      if (a.state === 'leave') {
        if (!a.exitPath) a.exitPath = navPath(a.x, a.z, mmRuntime.ENTRY_OUT[0], mmRuntime.ENTRY_OUT[1]);
        if (!a.exitPath.length) a.exitPath = null;
        t = a.exitPath ? a.exitPath[0] : mmRuntime.ENTRY_OUT; speed = (a.happy ? 2.6 : 3.4) * (a.kind === 'elder' ? 0.62 : 1);
      }
      else if (a.state === 'flee') {
        // الهروب بمسار ملاحة حول الكاشير والعوائق الثابتة زي الخروج الطبيعي،
        // مش خط مستقيم يخترق المجسمات
        if (!a.exitPath) a.exitPath = navPath(a.x, a.z, mmRuntime.ENTRY_OUT[0], mmRuntime.ENTRY_OUT[1]);
        if (!a.exitPath.length) a.exitPath = null;
        t = a.exitPath ? a.exitPath[0] : mmRuntime.ENTRY_OUT; speed = a.spd;
      }
      else if (a.state === 'atCounter') t = mmRuntime.SERVICE_SPOT;
      else if (a.state === 'atCounter2') t = mmRuntime.SERVICE2;
      else if (a.state === 'toQueue' || a.state === 'queue') {
        if (a.state === 'toQueue' && !a.queuePath) a.queuePath = navPath(a.x, a.z, (a.slot || mmRuntime.SERVICE_SPOT)[0], (a.slot || mmRuntime.SERVICE_SPOT)[1]);
        t = (a.state === 'toQueue' && a.queuePath && a.queuePath.length) ? a.queuePath[0] : (a.slot || mmRuntime.SERVICE_SPOT);
      }
      else if (a.route.length) t = a.route[0];
      else t = a.shelfPt || waitPt(a.sec, a.shelfOff, 0);
      t = detour(a.x, a.z, t);
      const dx = t[0] - a.x, dz = t[1] - a.z, d = Math.hypot(dx, dz);
      if (a.hop > 0) a.hop = Math.max(0, a.hop - dt * 2.6);
      animTick(a, dt);
      if (mmRuntime.g.phase === 'playing' || a.state === 'leave') {
        if (d > 0.09) {
          const st = Math.min(d, speed * dt);
          let nx = a.x + dx / d * st, nz = a.z + dz / d * st;
          if (a.state === 'flee' && walkable(a.x, a.z) && !walkable(nx, nz)) {
            // ما يخترقش جسم صلب: ينزلق على المحور المفتوح أو يقف مكانه
            if (walkable(nx, a.z)) nz = a.z;
            else if (walkable(a.x, nz)) nx = a.x;
            else { nx = a.x; nz = a.z; }
          }
          a.x = nx; a.z = nz;
          a.yaw += mmRuntime.angd(Math.atan2(dx, dz), a.yaw) * Math.min(1, dt * 11); a.moving = true; { const pp = Math.floor(a.phase / Math.PI); a.phase += st * 3.88 / a.scale * (a.state === 'leave' && !a.happy ? 0.8 : 1); if (Math.floor(a.phase / Math.PI) !== pp) { const dd = Math.hypot(a.x - mmRuntime.player.x, a.z - mmRuntime.player.z); if (dd < 7) snd('stepc', 1 - dd / 7.5); } }
        } else {
          a.moving = false;
          if (a.state === 'flee' && a.exitPath && a.exitPath.length) {
            a.exitPath.shift();
            if (a.exitPath.length) { /* لسه في الطريق للباب */ }
            else if (!atExit(a)) a.exitPath = null;   // مسار غير قابل للوصول: لا يُحسب هروبًا وهو جوه (v2-22)
            else if (a.stolen) {
              const v = Math.round(a.stolen.qty * mmRuntime.costOf(a.stolen.id) * (mmRuntime.lvl(mmRuntime.g, 'sdoor') ? 0.5 : 1)); mmRuntime.g.loss += v; mmRuntime.g.thefts++;
              addFloat(a.x + 0.4, 2.0, a.z, 'سرق! -' + v, '#ff6b5b'); snd('angry', 0.7); toast('😠 الحرامي هرب بـ ' + a.stolen.qty + ' ' + mmRuntime.ITEMS[mmRuntime.IDX[a.stolen.id]].name, 2800);
              mmRuntime.actors.splice(i, 1); continue;
            }
          }
          else if (a.state === 'flee' && a.stolen && atExit(a)) {
            const v = Math.round(a.stolen.qty * mmRuntime.costOf(a.stolen.id) * (mmRuntime.lvl(mmRuntime.g, 'sdoor') ? 0.5 : 1)); mmRuntime.g.loss += v; mmRuntime.g.thefts++;
            addFloat(a.x + 0.4, 2.0, a.z, 'سرق! -' + v, '#ff6b5b'); snd('angry', 0.7); toast('😠 الحرامي هرب بـ ' + a.stolen.qty + ' ' + mmRuntime.ITEMS[mmRuntime.IDX[a.stolen.id]].name, 2800);
            mmRuntime.actors.splice(i, 1); continue;
          }
          if (a.state === 'leave' && a.exitPath && a.exitPath.length) {
            a.exitPath.shift();
            if (!a.exitPath.length && atExit(a)) { mmRuntime.actors.splice(i, 1); snd('door', 0.5); continue; }
            if (!a.exitPath.length) a.exitPath = null;   // لسه جوه: إعادة توجيه بدل الحذف من أي مكان (v2-22)
          } else if (a.state === 'leave' && atExit(a)) { mmRuntime.actors.splice(i, 1); snd('door', 0.5); continue; }
          else if (a.state === 'toQueue' && a.queuePath && a.queuePath.length) {
            a.queuePath.shift();
            if (!a.queuePath.length) a.state = 'queue';
          }
          else if (a.route.length) a.route.shift();
          else if (a.state === 'toQueue') a.state = 'queue';
        }
      }
      { // الوجه والسلة/العربية على نفس yaw: الكاشير الصح، أو اللي قدامه، أو الرف
        let face = null;
        if (a.state === 'atCounter') face = mmRuntime.TILL_SPOT;
        else if (a.state === 'atCounter2') face = mmRuntime.TILL2_SPOT;
        else if (a.state === 'queue' && a.slot && Math.hypot(a.x - a.slot[0], a.z - a.slot[1]) < 0.24) face = a.facePt || mmRuntime.SERVICE_SPOT;
        else if (a.state === 'shelfWait' && !a.route.length) { const sl2 = a.sec; if (sl2 >= 0) face = bayP(sl2 >> 1, (sl2 & 1) ? 0.3 : -0.3, 0.5); }
        if (face && Math.hypot(face[0] - a.x, face[1] - a.z) > 0.05) a.yaw += mmRuntime.angd(Math.atan2(face[0] - a.x, face[1] - a.z), a.yaw) * Math.min(1, dt * 9);
      }
      // كشف علق عام ومهلات منطقية (v2-22): العالق يعيد التوجيه، وصبره
      // ينقص وهو عالق بس، وبعد مهلة قصوى ينسحب منظمًا فلا يتجمد اليوم
      if (a.lastState !== a.state) { a.lastState = a.state; a.anchor = null; a.anchorT = 0; a.noProgT = 0; a.shelfAnchor = null; a.stateT = 0; } else a.stateT = (a.stateT || 0) + dt;
      if (mmRuntime.g.phase === 'playing' && (a.state === 'toShelf' || a.state === 'toQueue' || a.state === 'leave' || a.state === 'flee')) {
        if (a.anchor && Math.hypot(a.x - a.anchor[0], a.z - a.anchor[1]) > 0.12) { a.anchor = [a.x, a.z]; a.anchorT = 0; if (a.state !== 'toShelf') a.noProgT = 0; }
        else { if (!a.anchor) a.anchor = [a.x, a.z]; a.anchorT = (a.anchorT || 0) + dt; if (a.state !== 'toShelf') a.noProgT = (a.noProgT || 0) + dt; }
        if (a.state === 'toShelf') {
          if ((a.noProgT || 0) > 2) {
            a.patience -= (100 / mmRuntime.CONFIG.patienceSeconds(mmRuntime.g.day)) * dt * a.pk * (mmRuntime.g.closing ? 1.5 : 1) * (mmRuntime.g.staff.door ? mmRuntime.guardCalmV() : 1);
            a.mood = a.patience < 32 ? 'angry' : a.patience < 62 ? 'ok' : 'happy';
          }
          if (a.patience <= 0 || (a.noProgT || 0) > 16 || (a.stateT || 0) > 75) stuckLeave(a);
        } else if (a.state === 'toQueue') {
          // G2: أول الطابور وغيره في toQueue لهم كشف علق ومهلة (v2-22)
          if (a.anchorT > 1.5) { a.queuePath = null; a.anchor = null; a.anchorT = 0; }
          if ((a.noProgT || 0) > 2) {
            a.patience -= (100 / mmRuntime.CONFIG.queuePatienceSeconds(mmRuntime.g.day)) * dt * a.pk * (mmRuntime.g.closing ? 1.5 : 1) * (mmRuntime.g.staff.door ? mmRuntime.guardCalmV() : 1);
            a.mood = a.patience < 32 ? 'angry' : a.patience < 62 ? 'ok' : 'happy';
          }
          if (a.patience <= 0 || (a.noProgT || 0) > 18 || (a.stateT || 0) > 75) stuckLeave(a);
        } else if (a.state === 'flee') {
          if (a.anchorT > 1.5) { a.exitPath = null; a.anchor = null; a.anchorT = 0; }
          if (((a.noProgT || 0) > 12 || (a.stateT || 0) > 45) && a.stolen) {
            // محبوس فعلًا: يسيب البضاعة ويخرج من غير ما يُحسب هاربًا (v2-22)
            mmRuntime.returnUnits(mmRuntime.g, a.stolen.id, a.stolen.qty, a.stolen.sec, a.stolen.fresh);
            a.stolen = null; a.state = 'leave'; a.happy = false; a.mood = 'angry'; a.exitPath = null; a.noProgT = 0; a.anchor = null;
          }
        } else if (a.state === 'leave') {
          if (a.anchorT > 1.5) { a.exitPath = null; a.anchor = null; a.anchorT = 0; }
          if ((a.noProgT || 0) > 20 || (a.stateT || 0) > 75) { mmRuntime.actors.splice(i, 1); continue; }   // محبوس بلا مخرج بعد إعادة توجيه متكررة: لا يجمد اليوم
        }
      }
      if (a.state === 'toShelf' || a.state === 'shelfWait') {
        if (!a.route.length) {
          a.state = 'shelfWait';
          if (mmRuntime.g.phase === 'playing') {
            if (Number.isInteger(a.sec) && mmRuntime.g.slots[a.sec] === a.itemId && mmRuntime.secOf(mmRuntime.g, a.sec).stock > 0) {
              // G1: القرار والأخذ بس لو واقف فعلًا عند نقطة وقوفه قدام الرف،
              // مش لو المسار غير قابل للوصول ووقف مكانه بعيدًا (v2-22)
              const atSpot = !a.shelfPt || Math.hypot(a.shelfPt[0] - a.x, a.shelfPt[1] - a.z) <= 0.38;
              if (a.shelfFront === false) {
                // صف الانتظار الخلفي: صبره ينقص ببطء بدل التجمد للأبد،
                // وأسرع عند الإغلاق عشان اليوم ما يتجمدش (v2-22)
                a.lookT = 0;
                a.patience -= (100 / mmRuntime.CONFIG.patienceSeconds(mmRuntime.g.day)) * dt * a.pk * 0.35 * (mmRuntime.g.closing ? 1.6 : 1) * (mmRuntime.g.staff.door ? mmRuntime.guardCalmV() : 1);
                a.mood = a.patience < 32 ? 'angry' : a.patience < 62 ? 'ok' : 'happy';
                if (a.patience <= 0) stuckLeave(a);
              } else if (!atSpot) {
                // أمامي لكن مش واصل لنقطته: إعادة توجيه دورية وصبر ينقص،
                // وانسحاب منظم لو الوصول مستحيل (v2-22)
                a.lookT = 0;
                a.retryT = (a.retryT || 0) + dt;
                if (a.retryT > 2) { a.retryT = 0; a.route = navPath(a.x, a.z, a.shelfPt[0], a.shelfPt[1]); if (a.route.length > 1 || Math.hypot(a.route[0][0] - a.x, a.route[0][1] - a.z) > 0.2) a.state = 'toShelf'; }
                a.patience -= (100 / mmRuntime.CONFIG.patienceSeconds(mmRuntime.g.day)) * dt * a.pk * (mmRuntime.g.closing ? 1.5 : 1) * (mmRuntime.g.staff.door ? mmRuntime.guardCalmV() : 1);
                a.mood = a.patience < 32 ? 'angry' : a.patience < 62 ? 'ok' : 'happy';
                if (a.patience <= 0) stuckLeave(a);
              } else {
                a.lookT += dt;
                if (a.lookT >= mmRuntime.E.decideSeconds) {
                  if (mmRuntime.priceOf(a.itemId) / mmRuntime.refOf(a.itemId) > a.tol) refuse(a); else takeItems(a);
                }
              }
            } else {
              a.lookT = 0;
              a.patience -= (100 / mmRuntime.CONFIG.patienceSeconds(mmRuntime.g.day)) * dt * a.pk * (mmRuntime.g.staff.door ? mmRuntime.guardCalmV() : 1);
              a.mood = a.patience < 32 ? 'angry' : a.patience < 62 ? 'ok' : 'happy';
              if (a.patience <= 0) giveUp(a);
            }
          }
        }
      } else if (a.state === 'queue' || a.state === 'atCounter' || a.state === 'atCounter2') {
        // الحماية بس للي بيتحاسب فعليًا في صندوق محطة (لاعب/موظف رئيسي/موظف تاني)؛
        // أي atCounter/atCounter2 من غير صندوق صبره بينقص فما يتعلّقش للأبد
        const served = (a.state === 'atCounter' && (mmRuntime.g.till.cust === a || (mmRuntime.g.c1 && mmRuntime.g.c1.cust === a)))
          || (a.state === 'atCounter2' && mmRuntime.g.c2 && mmRuntime.g.c2.cust === a);
        if (mmRuntime.g.phase === 'playing' && !served) {
          a.patience -= (100 / mmRuntime.CONFIG.queuePatienceSeconds(mmRuntime.g.day)) * dt * a.pk * (mmRuntime.g.staff.door ? mmRuntime.guardCalmV() : 1);
          a.mood = a.patience < 32 ? 'angry' : a.patience < 62 ? 'ok' : 'happy';
          if (a.patience <= 0) giveUp(a);
        }
      }
    }
    for (const a of mmRuntime.actors) if (a.state === 'flee' && Math.hypot(a.x - mmRuntime.player.x, a.z - mmRuntime.player.z) < 0.95) caught(a, 'player');
    // الزباين مايدخلوش في بعض ولا في اللاعب
    const pushActor = (p, nx, nz) => { if (p.state === 'flee' && walkable(p.x, p.z) && !walkable(nx, nz)) return; p.x = nx; p.z = nz; };
    for (let i = 0; i < mmRuntime.actors.length; i++) {
      const a = mmRuntime.actors[i], aFixed = a.state === 'atCounter' || a.state === 'atCounter2' || a.state === 'shelfWait';
      for (let j = i + 1; j < mmRuntime.actors.length; j++) {
        const b = mmRuntime.actors[j], bFixed = b.state === 'atCounter' || b.state === 'atCounter2' || b.state === 'shelfWait';
        if (aFixed && bFixed) continue;
        const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
        if (d < 0.62 && d > 0.001) {
          // تصحيح كامل للمتحركين: الأهداف بقت مستقلة، فالفصل القوي ما يعملش اهتزاز
          const k = 0.62 - d;
          if (!aFixed && !bFixed) { pushActor(a, a.x + dx / d * k * 0.5, a.z + dz / d * k * 0.5); pushActor(b, b.x - dx / d * k * 0.5, b.z - dz / d * k * 0.5); }
          else if (aFixed) pushActor(b, b.x - dx / d * k, b.z - dz / d * k);
          else pushActor(a, a.x + dx / d * k, a.z + dz / d * k);
        }
      }
      if (aFixed) continue;
      const px = a.x - mmRuntime.player.x, pz = a.z - mmRuntime.player.z, pd = Math.hypot(px, pz);
      if (pd < 0.78 && pd > 0.001) { const k = (0.78 - pd) * Math.min(1, dt * 5); pushActor(a, a.x + px / pd * k, a.z + pz / pd * k); }
    }
    updateTill(dt);
    updateC1(dt);
    updateC2(dt);
  }

  return {
    init() {
// ---------- تحديث ----------
mmRuntime.playerAtTill = false;
mmRuntime.nearPC = false;
mmRuntime.nearPOS = false;
mmRuntime.nearMgmt = false;
mmRuntime.stuckT = 0;
mmRuntime.lastPosSig = '';
mmRuntime.aim = null;
    },
  };
}
