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

function walkPath(o, dt, spd) {
    while (o.path.length) {
      const t0 = o.path[0]; let dd0 = Math.hypot(t0[0] - o.x, t0[1] - o.z);
      if (dd0 < 0.1) { o.path.shift(); continue; }
      const t = detour(o.x, o.z, t0), dx = t[0] - o.x, dz = t[1] - o.z, d = Math.hypot(dx, dz);
      const st = Math.min(d, spd * dt);
      o.x += dx / d * st; o.z += dz / d * st;
      o.yaw += mmRuntime.angd(Math.atan2(dx, dz), o.yaw) * Math.min(1, dt * 11); o.moving = true; o.phase += st * 3.88;
      return false;
    }
    o.moving = false; return true;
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
      const bi = pickSection();
      if (bi >= 0 && bi !== r.si && mmRuntime.secOf(mmRuntime.g, bi).stock / cap < mmRuntime.secOf(mmRuntime.g, r.si).stock / cap) assign(bi);
      if (walkPath(r, dt, 3.8)) { r.st = 'pick'; r.t = .3; r.yaw = r.src === 'store' ? Math.PI : 0; } return;
    }   // عند الاستلام الكرتونة شماله (وشه للمحل)
    if (r.st==='pick') {
      r.t-=dt; if(r.t>0)return;
      const src=r.src==='store'?mmRuntime.g.store:mmRuntime.g.door, q=Math.min(mmRuntime.carton,src[r.id]||0);
      if(q<=0){r.st='idle';r.t=1;r.id=null;return;}
      src[r.id]-=q; r.qty=q; snd('pick',.4); r.path=r.src==='door' ? mmRuntime.routeFromRecv(r,[waitPt(r.si,0,-0.4)]) : (r.x<mmRuntime.LX0?mmRuntime.ROUTE_IN():[]).concat([waitPt(r.si,0,-0.4)]); r.st='toShelf'; return;
    }
    if (r.st==='toShelf') { if(walkPath(r,dt,3.8)){r.st='place';r.t=.9;r.yaw=Math.PI;} return; }
    if (r.st==='place') {
      r.t-=dt; if(r.t>0)return;
      // القسم المحجوز نفسه لو لسه نفس الصنف، لحد سعته، والباقي للمخزن
      const put=(mmRuntime.g.slots[r.si]===r.id && slotItem(mmRuntime.g,r.si)) ? mmRuntime.addSection(mmRuntime.g,r.si,r.qty,100) : 0;
      if(r.qty-put>0)mmRuntime.g.store[r.id]=(mmRuntime.g.store[r.id]||0)+r.qty-put;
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
      // أي صنف واصل في منطقة الاستلام بره، معروض أو لسه مالوش قسم؛ الحجز بالصنف بين المنظمين بس
      const claimed=mmRuntime.claimedStock(w.uid); let bid=null,bn=0;
      for(const sit of mmRuntime.ITEMS){if(claimed.has(sit.id))continue;if((mmRuntime.g.door[sit.id]||0)>bn){bn=mmRuntime.g.door[sit.id];bid=sit.id;}}
      if(!bid){o.t=1.4;return;}
      o.id=bid;o.path=mmRuntime.routeToRecv(o, doorP(mmRuntime.g,bid)[0]);o.st='toSrc';return;
    }
    if(o.st==='toSrc'){if(walkPath(o,dt,3.6)){o.st='pick';o.t=.35;o.yaw=0;}return;}
    if(o.st==='pick'){
      o.t-=dt;if(o.t>0)return; const q=Math.min(mmRuntime.carton,mmRuntime.g.door[o.id]||0);
      if(q<=0){o.st='idle';o.t=1;o.id=null;return;}
      mmRuntime.g.door[o.id]-=q;o.qty=q;snd('pick',.4);o.path=mmRuntime.routeFromRecv(o, mmRuntime.ROUTE_OUT().concat([mmRuntime.OPUT()]));o.st='toStore';return;
    }
    if(o.st==='toStore'){if(walkPath(o,dt,3.6)){o.st='put';o.t=.6;o.yaw=Math.PI;}return;}
    if(o.st==='put'){
      o.t-=dt;if(o.t>0)return; mmRuntime.g.store[o.id]=(mmRuntime.g.store[o.id]||0)+o.qty;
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
      if(d<0.75){gd.targetId=null;caught(th,'guard');return;}
      const st=Math.min(d,(4.1+0.35*mmRuntime.workerCand(w).sk)*dt); gd.x+=dx/d*st;gd.z+=dz/d*st;
      gd.yaw+=mmRuntime.angd(Math.atan2(dx,dz),gd.yaw)*Math.min(1,dt*11);gd.moving=true;gd.phase+=st*3.4;
    } else {
      gd.path=[gd.home.slice()];
      if(Math.hypot(gd.x-gd.home[0],gd.z-gd.home[1])>0.08)walkPath(gd,dt,3.2);
      else{gd.moving=false;gd.yaw+=mmRuntime.angd(-1,gd.yaw)*Math.min(1,dt*5);}
    }
  }

function updateWorkers(dt) {
    const { syncRoster } = mmRuntime;
    syncRoster();
    mmRuntime.workers('restock').forEach((w,i)=>updateRestocker(dt,w,i));
    mmRuntime.workers('organizer').forEach((w,i)=>updateOrganizer(dt,w,i));
    mmRuntime.workers('door').forEach((w,i)=>updateGuard(dt,w,i));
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
mmRuntime.claimedStock = (uid) => new Set(Object.values(mmRuntime.g.agents || {}).filter((a) => a.uid !== uid && a.role === 'organizer' && a.id && a.st !== 'idle').map((a) => a.id));
mmRuntime.claimedSections = (uid) => new Set(Object.values(mmRuntime.g.agents || {}).filter((a) => a.uid !== uid && a.role === 'restock' && a.id && a.st !== 'idle' && Number.isInteger(a.si)).map((a) => a.si));
    },
  };
}
