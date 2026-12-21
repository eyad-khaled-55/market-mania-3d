// حركة المرصفين والمنظمين والحراس.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_employees(mmRuntime) {
  mmRuntime.detour = detour;
  mmRuntime.walkPath = walkPath;
  mmRuntime.workerAgent = workerAgent;
  mmRuntime.updateRestocker = updateRestocker;
  mmRuntime.updateOrganizer = updateOrganizer;
  mmRuntime.updateGuard = updateGuard;
  mmRuntime.updateWorkers = updateWorkers;

// ---------- الموظفين ----------
  function detour(x, z, t) {
    if (!mmRuntime.lvl(mmRuntime.g, 'island')) return t;
    const m = 0.5, x0 = mmRuntime.ISLAND.x - mmRuntime.ISLAND.hw - m, x1 = mmRuntime.ISLAND.x + mmRuntime.ISLAND.hw + m, z0 = mmRuntime.ISLAND.z - mmRuntime.ISLAND.hd - m, z1 = mmRuntime.ISLAND.z + mmRuntime.ISLAND.hd + m;
    const hit = (ax, az, bx, bz) => {
      let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
      for (const [p0, d, lo, hi] of [[ax, dx, x0, x1], [az, dz, z0, z1]]) {
        if (Math.abs(d) < 1e-9) { if (p0 <= lo || p0 >= hi) return false; }
        else { let u0 = (lo - p0) / d, u1 = (hi - p0) / d; if (u0 > u1) { const q = u0; u0 = u1; u1 = q; } t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 >= t1) return false; }
      }
      return true;
    };
    if (x > x0 && x < x1 && z > z0 && z < z1) return t;
    if (!hit(x, z, t[0], t[1])) return t;
    const e = 0.08, cs = [[x0 - e, z0 - e], [x1 + e, z0 - e], [x0 - e, z1 + e], [x1 + e, z1 + e]];
    let best = null, bl = 1e9;
    for (const c of cs) { if (Math.hypot(c[0] - x, c[1] - z) < 0.2 || hit(x, z, c[0], c[1]) || hit(c[0], c[1], t[0], t[1])) continue; const l = Math.hypot(c[0] - x, c[1] - z) + Math.hypot(t[0] - c[0], t[1] - c[1]); if (l < bl) { bl = l; best = c; } }
    return best || t;
  }

// G5 (مرحلة 3): العمال والحارس ما يمشوش خطًا مستقيمًا عبر رف أو حيطة.
// المسارات الثابتة بره المحل (ممر الاستلام) وفي المخزن بتفضل زي ما هي،
// وأي مقطع مسدود بجسم صلب بيتمدد قبل المشي: ملاحة navRoute جوه المحل،
// ممر شرقي + ممر رفوف في المخزن، وبوابة/باب مخزن بين المناطق. الخطوة
// نفسها منزلقة على الأجسام الصلبة، والعلق بيعيد التخطيط بدل الجمود.
function zoneOf(x, z) { return z < mmRuntime.Z0 ? 'out' : x < mmRuntime.LX0 ? 'store' : 'shop'; }

function storageAisle(o, t) {
    const east = mmRuntime.LX0 - 0.55;   // الممر الشرقي قدام باب المخزن، شرق صفوف الرفوف
    if (Math.abs(o.z - t[1]) < 0.3 && mmRuntime.segClear(o.x, o.z, t[0], t[1])) return [t];
    return [[east, o.z], [east, t[1]], t];
  }

function expandPath(o) {
    const t = o.path[0]; if (!t || o._planHead === t) return;
    if (mmRuntime.segClear(o.x, o.z, t[0], t[1])) { o._planHead = t; o.pathBlocked = false; return; }
    const zo = zoneOf(o.x, o.z), zt = zoneOf(t[0], t[1]), lane = mmRuntime.RECV.laneZ;
    const doorIn = [mmRuntime.LX0 + 0.9, mmRuntime.ENTRY_Z];
    let pts = null, ok = true;
    const navTo = (from, to) => { const r = mmRuntime.navRoute(from[0], from[1], to[0], to[1]); if (!r.ok) ok = false; return r.pts; };
    if (zo === 'shop' && zt === 'shop') pts = navTo([o.x, o.z], t);
    else if (zo === 'store' && zt === 'store') pts = storageAisle(o, t);
    else if (zo === 'out' && zt === 'out') pts = [[o.x, lane], [t[0], lane], t];
    else if (zo === 'shop' && zt === 'out') pts = navTo([o.x, o.z], mmRuntime.ENTRY_IN).concat([[0, lane], [t[0], lane], t]);
    else if (zo === 'out' && zt === 'shop') pts = [[o.x, lane], [0, lane], mmRuntime.ENTRY_IN.slice()].concat(navTo(mmRuntime.ENTRY_IN, t));
    else if (zo === 'shop' && zt === 'store') pts = navTo([o.x, o.z], doorIn).concat(mmRuntime.ROUTE_OUT(), storageAisle({ x: mmRuntime.LX0 - 2.2, z: mmRuntime.ENTRY_Z }, t));
    else if (zo === 'store' && zt === 'shop') pts = storageAisle(o, [mmRuntime.LX0 - 2.2, mmRuntime.ENTRY_Z]).concat(mmRuntime.ROUTE_IN(), navTo(doorIn, t));
    else if (zo === 'out' && zt === 'store') pts = [[o.x, lane], [0, lane], mmRuntime.ENTRY_IN.slice()].concat(navTo(mmRuntime.ENTRY_IN, doorIn), mmRuntime.ROUTE_OUT(), storageAisle({ x: mmRuntime.LX0 - 2.2, z: mmRuntime.ENTRY_Z }, t));
    else if (zo === 'store' && zt === 'out') pts = storageAisle(o, [mmRuntime.LX0 - 2.2, mmRuntime.ENTRY_Z]).concat(mmRuntime.ROUTE_IN(), navTo(doorIn, mmRuntime.ENTRY_IN), [[0, lane], [t[0], lane], t]);
    if (!pts || !pts.length) pts = [t];
    // هدف غير قابل للوصول: يقف عند أقرب نقطة فاضية ويتخطى الهدف؛ المستدعي
    // بيفحص مسافته من نقطة الالتقاط/الرص فلا فعل من بعيد (زي G1 للزبائن)
    o.pathBlocked = !ok;
    o.path = ok ? pts.concat(o.path.slice(1)) : pts.slice(0, 1);
    o._planHead = o.path[0];
  }

function walkPath(o, dt, spd) {
    while (o.path.length) {
      expandPath(o);
      const t0 = o.path[0]; if (!t0) break;
      let dd0 = Math.hypot(t0[0] - o.x, t0[1] - o.z);
      if (dd0 < 0.1) { o.path.shift(); o._planHead = null; continue; }
      const t = detour(o.x, o.z, t0), dx = t[0] - o.x, dz = t[1] - o.z, d = Math.hypot(dx, dz);
      const st = Math.min(d, spd * dt), ox = o.x, oz = o.z;
      mmRuntime.slideTo(o, o.x + dx / d * st, o.z + dz / d * st);
      const moved = Math.hypot(o.x - ox, o.z - oz);
      // كشف علق: اهتزاز/وقوف قدام عائق أو شخص يعيد تخطيط المقطع، ونقطة
      // ملاحة قريبة عالقة عند ركن تتخطى بدل الدوران حولها للأبد
      if (!o._anchor || Math.hypot(o.x - o._anchor[0], o.z - o._anchor[1]) > 0.25) { o._anchor = [o.x, o.z]; o._stuckT = 0; o._stuckN = 0; }
      else {
        o._stuckT = (o._stuckT || 0) + dt;
        if (o._stuckT > 1.5) {
          o._stuckT = 0; o._anchor = [o.x, o.z]; o._planHead = null; o._stuckN = (o._stuckN || 0) + 1;
          if (dd0 < 0.4 && o.path.length > 1) o.path.shift();
          else if (o._stuckN >= 4) { o.path = []; o.pathBlocked = true; }   // هدف مسدود فعلًا: المستدعي يفحص المسافة ويجهض بأمان
        }
      }
      o.yaw += mmRuntime.angd(Math.atan2(dx, dz), o.yaw) * Math.min(1, dt * 11); o.moving = moved > 0.001; o.phase += moved * 3.88;
      return false;
    }
    o.moving = false; o._anchor = null; o._stuckT = 0; return true;
  }

function workerAgent(w, idx) {
    if (!mmRuntime.g.agents) mmRuntime.g.agents = {};
    if (!mmRuntime.g.agents[w.uid]) {
      const spots = { restock:[mmRuntime.HELPER_SPOT[0]+(idx%4)*0.75, mmRuntime.HELPER_SPOT[1]+Math.floor(idx/4)*0.8],
        organizer:[-16.5+(idx%4)*0.75, -3.0+Math.floor(idx/4)*0.8],
        door:[mmRuntime.GUARD_SPOT[0]+(idx%4)*0.8, mmRuntime.GUARD_SPOT[1]+Math.floor(idx/4)*0.8] };
      const q = spots[w.role] || mmRuntime.HELPER_SPOT;
      mmRuntime.g.agents[w.uid] = { uid:w.uid, role:w.role, home:q.slice(), x:q[0], z:q[1], yaw:w.role==='door'?-1:Math.PI, phase:w.uid, moving:false, st:'idle', t:0.25+idx*0.13, path:[], id:null, src:null, si:-1, qty:0, targetId:null, wave:0, w:{mv:0,car:0,wave:0} };
    }
    return mmRuntime.g.agents[w.uid];
  }

function updateRestocker(dt0, w, idx) {
    const { smoothTo, slotItem, pileP, doorP, snd, waitPt, addFloat } = mmRuntime;
    const dt = dt0 * mmRuntime.workerCand(w).sk, r = workerAgent(w, idx);
    smoothTo(r.w, 'mv', r.moving ? 1 : 0, dt, 9); smoothTo(r.w, 'car', r.qty > 0 ? 1 : 0, dt, 6);
    // أولوية الرص: الفاضي أولًا ثم الأقل نسبة امتلاء (مخزون/سعة)، وكسر التعادل
    // بالمخزون الأقل ثم رقم القسم الأصغر — أي قسم غير مليان يدخل في دوره بعد
    // الأفرغ منه، فلا قسم فاضي يتساب لصالح شبه مليان ولا شبه المليان يتنسى.
    // التوفر الفعلي يخصم كرتونة محجوزة لكل عامل رص آخر في طريقه لنفس المصدر
    // والصنف (وللمنظّم المتجه لكرتونة الاستلام)، فمحدش يمشي لكرتونة متاخدة.
    const avail = (id, src) => {
      let n = (src === 'store' ? mmRuntime.g.store : mmRuntime.g.door)[id] || 0;
      for (const a of Object.values(mmRuntime.g.agents || {})) {
        if (a.uid === w.uid || (a.st !== 'toSrc' && a.st !== 'pick') || a.id !== id) continue;
        if (a.role === 'restock' && a.src === src) n -= mmRuntime.carton;
        else if (a.role === 'organizer' && src === 'door') n -= mmRuntime.carton;
      }
      return n;
    };
    const pickSection = () => {
      // حجز لكل قسم لوحده: مرصّفين يعبّوا قسمين لنفس الصنف مع بعض، ومحدش
      // يعبّي نفس القسم مرتين. الفاضي من غير صنف ما بيتعيّنش تلقائيًا أبدًا.
      const claimed = mmRuntime.claimedSections(w.uid), cap = mmRuntime.capOf(mmRuntime.g);
      let bi = -1, br = 1e9, bs = 1e9;
      for (let i = 0; i < mmRuntime.NS; i++) {
        const sit = slotItem(mmRuntime.g, i); if (!sit || claimed.has(i)) continue;
        const st = mmRuntime.secOf(mmRuntime.g, i).stock; if (st >= cap) continue;
        if (avail(sit.id, 'store') <= 0 && avail(sit.id, 'door') <= 0) continue;
        const ratio = st / cap;
        if (ratio < br || (ratio === br && st < bs)) { br = ratio; bs = st; bi = i; }
      }
      return bi;
    };
    const assign = (bi) => {
      const id = slotItem(mmRuntime.g, bi).id, src = avail(id, 'store') > 0 ? 'store' : 'door';
      r.id = id; r.si = bi; r.src = src; r.path = [];
      if (src === 'store') {
        const q = pileP(mmRuntime.g, id), pt = [q[0], q[1] + (q[1] > mmRuntime.ENTRY_Z ? -0.85 : 0.85)];
        r.path = r.z < mmRuntime.Z0 ? mmRuntime.routeFromRecv(r, mmRuntime.ROUTE_OUT().concat([pt]))
          : (r.x >= mmRuntime.LX0 ? mmRuntime.ROUTE_OUT() : []).concat([pt]);
      } else r.path = mmRuntime.routeToRecv(r, doorP(mmRuntime.g, id)[0]);
      r.st = 'toSrc';
    };
    if (r.st === 'idle') {
      r.id = null; r.t -= dt;
      if (r.t > 0) {
        if (!r.path.length && Math.hypot(r.x-r.home[0], r.z-r.home[1]) > 0.2) r.path = r.z < mmRuntime.Z0 ? mmRuntime.routeFromRecv(r, [r.home.slice()]) : (r.x < mmRuntime.LX0 ? mmRuntime.ROUTE_IN() : []).concat([r.home.slice()]);
        walkPath(r, dt, 2.6); if (!r.path.length) r.yaw += mmRuntime.angd(Math.PI, r.yaw) * Math.min(1, dt*6); return;
      }
      const bi = pickSection();
      if (bi < 0) { r.t = 1.2; return; }
      assign(bi); return;
    }
    if (r.st === 'toSrc') {
      // قبل الالتقاط بس: لو الهدف اتغيّر/اتملا، أو ظهر قسم أفرغ نسبةً ومتاح
      // وغير محجوز (قسم فضي أثناء المشي)، بدّل له بدل ما تكمل لشبه مليان.
      // بعد الالتقاط الكرتونة في إيدك فتكمل لهدفك. التبديل لأفرغ بفرق مخزون
      // حقيقي على الأقل، فلا تذبذب بين قسمين متساويين.
      const cap = mmRuntime.capOf(mmRuntime.g), cur = slotItem(mmRuntime.g, r.si);
      if (!cur || cur.id !== r.id || mmRuntime.secOf(mmRuntime.g, r.si).stock >= cap) { r.st = 'idle'; r.t = 0.1; r.id = null; r.path = []; return; }
      // إعادة البحث عن قسم أفرغ كل 0.25ث بدل كل إطار (مسح كل الأقسام):
      // التبديل بيتأخر ربع ثانية بالكتير، وصلاحية الهدف بتتفحص كل إطار فوق.
      r._pickT = (r._pickT || 0) + dt;
      if (r._pickT >= 0.25) {
        r._pickT = 0;
        const bi = pickSection();
        if (bi >= 0 && bi !== r.si && mmRuntime.secOf(mmRuntime.g, bi).stock / cap < mmRuntime.secOf(mmRuntime.g, r.si).stock / cap) assign(bi);
      }
      if (walkPath(r, dt, 3.8)) {
        // G5: وصول لمكان قريب من المصدر فعلًا، لا التقاط من بعيد لو الطريق مقطوع
        const exp = r.src === 'store' ? (() => { const q = pileP(mmRuntime.g, r.id); return [q[0], q[1] + (q[1] > mmRuntime.ENTRY_Z ? -0.85 : 0.85)]; })() : [doorP(mmRuntime.g, r.id)[0], mmRuntime.RECV.laneZ];
        if (Math.hypot(r.x - exp[0], r.z - exp[1]) > 0.85) { r.st = 'idle'; r.t = 1; r.id = null; r.path = []; return; }
        r.st = 'pick'; r.t = .3; r.yaw = r.src === 'store' ? Math.PI : 0;
      } return;
    }   // عند الاستلام الكرتونة شماله (وشه للمحل)
    if (r.st==='pick') {
      r.t-=dt; if(r.t>0)return;
      const got=mmRuntime.poolTake(mmRuntime.g,r.src,r.id,mmRuntime.carton), q=got.qty;
      if(q<=0){r.st='idle';r.t=1;r.id=null;return;}
      r.qty=q; r.fresh=got.fresh; snd('pick',.4);   // G11: صلاحية الكرتونة مع العامل لحد الرص/الرجوع
       r.path=r.src==='door' ? mmRuntime.routeFromRecv(r,[waitPt(r.si,0,-0.4)]) : (r.x<mmRuntime.LX0?mmRuntime.ROUTE_IN():[]).concat([waitPt(r.si,0,-0.4)]); r.st='toShelf'; return;
    }
    if (r.st==='toShelf') { if(walkPath(r,dt,3.8)){
      const exp=waitPt(r.si,0,-0.4);
      if(Math.hypot(r.x-exp[0],r.z-exp[1])>0.85){mmRuntime.poolAdd(mmRuntime.g,'store',r.id,r.qty,r.fresh);r.qty=0;r.st='idle';r.t=1;r.id=null;r.path=[];return;}   // رف غير قابل للوصول: الكرتونة ترجع المخزن، لا رص من بعيد
      r.st='place';r.t=.9;r.yaw=Math.PI;} return; }
    if (r.st==='place') {
      r.t-=dt; if(r.t>0)return;
      // القسم المحجوز نفسه لو لسه نفس الصنف، لحد سعته، والباقي للمخزن
      const put=(mmRuntime.g.slots[r.si]===r.id && slotItem(mmRuntime.g,r.si)) ? mmRuntime.addSection(mmRuntime.g,r.si,r.qty,r.fresh) : 0;   // G11: الرص بصلاحية المصدر، لا تجديد 100
      if(r.qty-put>0)mmRuntime.poolAdd(mmRuntime.g,'store',r.id,r.qty-put,r.fresh);
      addFloat(waitPt(r.si,0,-0.4)[0],2,waitPt(r.si,0,-0.4)[1],'+'+put+' 📦','#8be28b'); snd('shelf',.5);
      r.qty=0;r.st='idle';r.t=.7;r.path=[];r.id=null;
    }
  }

function updateOrganizer(dt0, w, idx) {
    const { smoothTo, slotItem, doorP, snd, addFloat } = mmRuntime;
    const dt=dt0*mmRuntime.workerCand(w).sk, o=workerAgent(w,idx);
    smoothTo(o.w,'mv',o.moving?1:0,dt,9); smoothTo(o.w,'car',o.qty>0?1:0,dt,6);
    if(o.st==='idle'){
      o.id=null;o.t-=dt;
      if(o.t>0){walkPath(o,dt,2.6);if(!o.path.length)o.yaw+=mmRuntime.angd(Math.PI,o.yaw)*Math.min(1,dt*6);return;}
      // أي صنف واصل في منطقة الاستلام بره، معروض أو لسه مالوش قسم.
      // G17: حجز موحد بالمصدر+الصنف عبر الأدوار: كرتونة محجوزة لكل منظّم
      // أو مرصّف متجه لكرتونة الاستلام لنفس الصنف، فمحدش يمشي لكرتونة
      // متاخدة ويرجع فاضي، وعدة منظّمين لنفس الصنف مسموحين لو الكراتين تكفي.
      const doorAvail=(id)=>{let n=mmRuntime.g.door[id]||0;
        for(const a of Object.values(mmRuntime.g.agents||{})){
          if(a.uid===w.uid||a.id!==id||(a.st!=='toSrc'&&a.st!=='pick'))continue;
          if(a.role==='organizer'||(a.role==='restock'&&a.src==='door'))n-=mmRuntime.carton;
        } return n;};
      let bid=null,bn=0;
      for(const sit of mmRuntime.ITEMS){const av=doorAvail(sit.id);if(av>bn){bn=av;bid=sit.id;}}
      if(!bid){o.t=1.4;return;}
      o.id=bid;o.path=mmRuntime.routeToRecv(o, doorP(mmRuntime.g,bid)[0]);o.st='toSrc';return;
    }
    if(o.st==='toSrc'){if(walkPath(o,dt,3.6)){
      if(Math.hypot(o.x-doorP(mmRuntime.g,o.id)[0],o.z-mmRuntime.RECV.laneZ)>0.85){o.st='idle';o.t=1;o.id=null;o.path=[];return;}   // لا التقاط من بعيد لو الطريق مقطوع
      o.st='pick';o.t=.35;o.yaw=0;}return;}
    if(o.st==='pick'){
      o.t-=dt;if(o.t>0)return; const got=mmRuntime.poolTake(mmRuntime.g,'door',o.id,mmRuntime.carton), q=got.qty;
      if(q<=0){o.st='idle';o.t=1;o.id=null;return;}
      o.qty=q;o.fresh=got.fresh;snd('pick',.4);o.path=mmRuntime.routeFromRecv(o, mmRuntime.ROUTE_OUT().concat([mmRuntime.OPUT()]));o.st='toStore';return;
    }
    if(o.st==='toStore'){if(walkPath(o,dt,3.6)){
      const exp=mmRuntime.OPUT();
      if(Math.hypot(o.x-exp[0],o.z-exp[1])>0.85){
        o._putRetry=(o._putRetry||0)+1;
        if(o._putRetry<3){o.path=[exp];o._planHead=null;return;}
        mmRuntime.poolAdd(mmRuntime.g,'door',o.id,o.qty,o.fresh);o.qty=0;o.st='idle';o.t=1;o.id=null;o.path=[];o._putRetry=0;return;   // مخزن غير قابل للوصول: البضاعة ترجع الاستلام بدل التخزين من بعيد
      }
      o._putRetry=0;o.st='put';o.t=.6;o.yaw=Math.PI;}return;}
    if(o.st==='put'){
      o.t-=dt;if(o.t>0)return; mmRuntime.poolAdd(mmRuntime.g,'store',o.id,o.qty,o.fresh);   // G11: استلام→مخزن بنفس الصلاحية
      addFloat(mmRuntime.OPUT()[0],2,mmRuntime.OPUT()[1],'+'+o.qty+' 📦','#8be28b');snd('shelf',.45);
      o.qty=0;o.st='idle';o.t=.7;o.path=[];o.id=null;
    }
  }

function updateGuard(dt, w, idx) {
    const { smoothTo, caught } = mmRuntime;
    const gd=workerAgent(w,idx);
    smoothTo(gd.w,'mv',gd.moving?1:0,dt,9); gd.wave=Math.max(0,gd.wave-dt); smoothTo(gd.w,'wave',gd.wave>0?1:0,dt,7);
    let th=mmRuntime.actors.find((a)=>a.id===gd.targetId && a.state==='flee');
    if(!th){
      gd.targetId=null;
      const claimed=new Set(Object.values(mmRuntime.g.agents||{}).filter((a)=>a.uid!==w.uid&&a.targetId!=null).map((a)=>a.targetId));
      th=mmRuntime.actors.filter((a)=>a.state==='flee'&&!claimed.has(a.id)).sort((a,b)=>Math.hypot(a.x-gd.x,a.z-gd.z)-Math.hypot(b.x-gd.x,b.z-gd.z))[0];
      if(th)gd.targetId=th.id;
    }
    if(th){
      const dx=th.x-gd.x,dz=th.z-gd.z,d=Math.hypot(dx,dz);
      // G5: المسك بس لو مفيش جسم صلب بين الحارس والحرامي، لا مسك عبر رف/حيطة
      if(d<0.75&&mmRuntime.segClear(gd.x,gd.z,th.x,th.z)){gd.targetId=null;gd.path=[];caught(th,'guard');return;}
      // مطاردة بملاحة حول الرفوف/الحوائط، إعادة تخطيط دورية أو عند تحرك الهدف
      gd._chaseT=(gd._chaseT||0)-dt;
      const moved=!gd._chaseFor||Math.hypot(th.x-gd._chaseFor[0],th.z-gd._chaseFor[1])>1.2;
      const zg0=zoneOf(gd.x,gd.z), zt0=zoneOf(th.x,th.z);
      // إعادة التخطيط الدورية جوه المحل بس؛ مسار عبور البوابة/الباب بيكمل
      // لآخره بدل ما يرجع الحارس لنقطة الباب كل مرة ويتذبذب عندها
      if(!gd.path.length||moved||(zg0==='shop'&&zt0==='shop'&&gd._chaseT<=0)){
        const lane=mmRuntime.RECV.laneZ, zg=zg0, zt=zt0;
        if(zg==='shop'&&zt==='shop')gd.path=mmRuntime.navRoute(gd.x,gd.z,th.x,th.z).pts;
        else if(zg==='shop'&&zt==='out')gd.path=(gd.z<=mmRuntime.ENTRY_IN[1]&&Math.abs(gd.x)<1.12)
          ? [[0,lane],[th.x,th.z]]
          : mmRuntime.navRoute(gd.x,gd.z,mmRuntime.ENTRY_IN[0],mmRuntime.ENTRY_IN[1]).pts.concat([[0,lane],[th.x,th.z]]);
        else if(zg==='out'&&zt==='shop')gd.path=[[gd.x,lane],[0,lane],mmRuntime.ENTRY_IN.slice()].concat(mmRuntime.navRoute(mmRuntime.ENTRY_IN[0],mmRuntime.ENTRY_IN[1],th.x,th.z).pts);
        else gd.path=[[th.x,th.z]];   // بره/مخزن: توسعة walkPath بتمر بالبوابة/الباب والممرات
        gd._planHead=null;gd._chaseFor=[th.x,th.z];gd._chaseT=0.45;
      }
      walkPath(gd,dt,4.1+0.35*mmRuntime.workerCand(w).sk);
      if(!gd.moving)gd.yaw+=mmRuntime.angd(Math.atan2(dx,dz),gd.yaw)*Math.min(1,dt*11);
    } else {
      gd._chaseFor=null;
      if(Math.hypot(gd.x-gd.home[0],gd.z-gd.home[1])>0.08){
        if(!gd.path.length){gd.path=[gd.home.slice()];gd._planHead=null;}
        walkPath(gd,dt,3.2);
      }
      else{gd.path=[];gd.moving=false;gd.yaw+=mmRuntime.angd(-1,gd.yaw)*Math.min(1,dt*5);}
    }
  }

// فصل خفيف بين العمال وبعضهم وبينهم وبين الزبائن/اللاعب (G5): دفع صغير
// مقصوص ومفحوص المقطع فلا يخترق جسمًا صلبًا، مع مركبة عمودية تساعد
// المتقابلين يعدّوا جنب بعض بدل الجمود وجهًا لوجه. اللي بيشتغل ثابت
// (التقاط/رص/تخزين) ما يتزقش، والحارس ما يتزقش بعيدًا عن حراميه.
function separateWorkers(dt) {
    const agents = Object.values(mmRuntime.g.agents || {}).filter((a) => a && (a.role === 'restock' || a.role === 'organizer' || a.role === 'door'));
    const busy = (a) => a.st === 'pick' || a.st === 'place' || a.st === 'put';
    const push = (o, dx, dz) => {
      if (mmRuntime.segClear(o.x, o.z, o.x + dx, o.z + dz)) mmRuntime.slideTo(o, o.x + dx, o.z + dz);
      else if (mmRuntime.segClear(o.x, o.z, o.x + dx, o.z)) mmRuntime.slideTo(o, o.x + dx, o.z);
      else if (mmRuntime.segClear(o.x, o.z, o.x, o.z + dz)) mmRuntime.slideTo(o, o.x, o.z + dz);
    };
    const cap = dt * 1.6;
    for (let i = 0; i < agents.length; i++) for (let j = i + 1; j < agents.length; j++) {
      const a = agents[i], b = agents[j], dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
      if (d >= 0.55 || d < 0.001 || (busy(a) && busy(b))) continue;
      const k = Math.min(cap, (0.55 - d) * 0.5), ux = dx / d, uz = dz / d;
      const side = a.uid < b.uid ? 1 : -1, px = -uz * side, pz = ux * side;
      if (!busy(a)) push(a, ux * k + px * k * 0.7, uz * k + pz * k * 0.7);
      if (!busy(b)) push(b, -ux * k - px * k * 0.7, -uz * k - pz * k * 0.7);
    }
    for (const a of agents) {
      if (busy(a)) continue;
      for (const c of mmRuntime.actors) {
        if (a.role === 'door' && c.state === 'flee') continue;
        const dx = a.x - c.x, dz = a.z - c.z, d = Math.hypot(dx, dz);
        if (d >= 0.55 || d < 0.001) continue;
        const k = Math.min(cap, 0.55 - d), ux = dx / d, uz = dz / d, side = (a.uid % 2) ? 1 : -1;
        push(a, ux * k - uz * side * k * 0.5, uz * k + ux * side * k * 0.5);
      }
      const dx = a.x - mmRuntime.player.x, dz = a.z - mmRuntime.player.z, d = Math.hypot(dx, dz);
      if (d < 0.55 && d > 0.001) { const k = Math.min(cap, 0.55 - d); push(a, dx / d * k, dz / d * k); }
    }
  }

function updateWorkers(dt) {
    const { syncRoster } = mmRuntime;
    syncRoster();
    mmRuntime.workers('restock').forEach((w,i)=>updateRestocker(dt,w,i));
    mmRuntime.workers('organizer').forEach((w,i)=>updateOrganizer(dt,w,i));
    mmRuntime.workers('door').forEach((w,i)=>updateGuard(dt,w,i));
    separateWorkers(dt);
    const first=(role)=>{const w=mmRuntime.workers(role)[0];return w?mmRuntime.g.agents[w.uid]:null;};
    mmRuntime.g.rs=first('restock'); mmRuntime.g.os=first('organizer'); mmRuntime.g.gd=first('door');
  }

  return {
    init() {
mmRuntime.ROUTE_OUT = () => [[mmRuntime.LX0 + 0.9, mmRuntime.ENTRY_Z], [mmRuntime.LX0 - 0.9, mmRuntime.ENTRY_Z], [mmRuntime.LX0 - 2.2, mmRuntime.ENTRY_Z]];
mmRuntime.ROUTE_IN = () => [[mmRuntime.LX0 - 2.2, mmRuntime.ENTRY_Z], [mmRuntime.LX0 - 0.9, mmRuntime.ENTRY_Z], [mmRuntime.LX0 + 0.9, mmRuntime.ENTRY_Z]];
mmRuntime.OPUT = () => [mmRuntime.LX0 - 3.3, mmRuntime.ENTRY_Z];
// مسارات منطقة الاستلام بره: العامل يطلع من بوابة المحل لممر الرصيف جنوب الساحة
// ويمشي فيه لحد الكرتونة، ويرجع بنفس الطريق — ما يعديش من حيطة ولا يسد البوابة.
mmRuntime.routeToRecv = (o, tx) => {
  const lane = mmRuntime.RECV.laneZ;
  if (o.z < mmRuntime.Z0) return [[o.x, lane], [tx, lane]];
  return (o.x < mmRuntime.LX0 ? mmRuntime.ROUTE_IN() : []).concat([mmRuntime.ENTRY_IN.slice(), [0, lane], [tx, lane]]);
};
mmRuntime.routeFromRecv = (o, inside) => [[o.x, mmRuntime.RECV.laneZ], [0, mmRuntime.RECV.laneZ], mmRuntime.ENTRY_IN.slice()].concat(inside);
// G17: أصناف استلام محجوزة بالكامل عبر الأدوار (منظّم/مرصّف متجه لكرتونة الباب)
mmRuntime.claimedStock = (uid) => { const out = new Set();
  for (const it of mmRuntime.ITEMS) { let n = mmRuntime.g.door[it.id] || 0; if (!n) continue;
    for (const a of Object.values(mmRuntime.g.agents || {})) if (a.uid !== uid && a.id === it.id && (a.st === 'toSrc' || a.st === 'pick') && (a.role === 'organizer' || (a.role === 'restock' && a.src === 'door'))) n -= mmRuntime.carton;
    if (n <= 0) out.add(it.id); }
  return out; };
// حجز كراتين الموردين الموحد (مرحلة 4): وحدات محجوزة لعمال في طريقهم
// لكرتونة مصدر معين (مرصّف من مخزن/استلام، منظّم من استلام)؛ اللاعب ما
// ياخدش المحجوز فيرجع العامل فاضي، والفائض فوق الحجز متاح له عادي.
mmRuntime.cartonReserved = (src, id, exceptUid) => {
  let n = 0;
  for (const a of Object.values(mmRuntime.g.agents || {})) {
    if (!a || a.uid === exceptUid || a.id !== id || (a.st !== 'toSrc' && a.st !== 'pick')) continue;
    if (a.role === 'restock' && a.src === src) n += mmRuntime.carton;
    else if (a.role === 'organizer' && src === 'door') n += mmRuntime.carton;
  }
  return n;
};
mmRuntime.claimedSections = (uid) => new Set(Object.values(mmRuntime.g.agents || {}).filter((a) => a.uid !== uid && a.role === 'restock' && a.id && a.st !== 'idle' && Number.isInteger(a.si)).map((a) => a.si));
    },
  };
}
