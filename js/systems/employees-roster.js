// قائمة العمال المتعددين ومحطات الكاشير.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_roster(mmRuntime) {
  mmRuntime.sanitizeRoster = sanitizeRoster;
  mmRuntime.syncRoster = syncRoster;
  mmRuntime.cashierStations = cashierStations;
  mmRuntime.cashierAssignments = cashierAssignments;
  mmRuntime.projectedRoster = projectedRoster;
  mmRuntime.convertOldPending = convertOldPending;

// ---------- عمال بأفراد حقيقيين ----------
  function sanitizeRoster(list) {
    const seen = new Set(), out = [];
    (Array.isArray(list) ? list : []).forEach((w) => {
      if (!w || !mmRuntime.CONFIG.staff[w.role]) return;
      const uid = Math.max(1, Math.floor(+w.uid) || 0), level = Math.max(1, Math.min(3, Math.floor(+w.level) || 1));
      if (!uid || seen.has(uid)) return; seen.add(uid); out.push({ uid: uid, role: w.role, level: level });
    });
    return out;
  }

function syncRoster() {
    mmRuntime.g.roster = sanitizeRoster(mmRuntime.g.roster); if (!mmRuntime.g.agents) mmRuntime.g.agents = {};
    Object.keys(mmRuntime.CONFIG.staff).forEach((k) => {
      const ws = mmRuntime.g.roster.filter((w) => w.role === k);
      mmRuntime.g.staff[k] = !!ws.length; mmRuntime.g.staffLv[k] = ws.length ? Math.max.apply(null, ws.map((w) => w.level)) : 1;
    });
    Object.keys(mmRuntime.g.agents).forEach((uid) => { if (!mmRuntime.g.roster.some((w) => w.uid === +uid)) { const a = mmRuntime.g.agents[uid]; if (a && a.qty > 0 && a.id && mmRuntime.g.store) mmRuntime.g.store[a.id] = (mmRuntime.g.store[a.id] || 0) + a.qty; delete mmRuntime.g.agents[uid]; } });
    return mmRuntime.g.roster;
  }

function cashierStations() { return 1 + (mmRuntime.lvl(mmRuntime.g, 'till2') ? 1 : 0); }

function cashierAssignments(list) {
    const cs = (list || mmRuntime.workers('cashier')).slice(0, cashierStations());
    // المحطة ثابتة بترتيب التوظيف: أول كاشير على الرئيسي دايمًا، فشراء الكاشير التاني
    // أثناء خدمته ما ينقلوش ويعلّق زبونه، والكاشير الإضافي هو اللي يملا المحطة التانية.
    return { main: cs[0] || null, second: mmRuntime.lvl(mmRuntime.g, 'till2') ? (cs[1] || null) : null };
  }

function projectedRoster() {
    const { pendingList } = mmRuntime;
    const fires = new Set(pendingList().filter((e) => e.kind === 'staffFire').map((e) => e.uid));
    return mmRuntime.workers().filter((w) => !fires.has(w.uid)).concat(pendingList().filter((e) => e.kind === 'staffAdd').map((e) => ({ uid: e.uid, role: e.role, level: e.level })));
  }

function convertOldPending(list) {
    const { sanitizePending } = mmRuntime;
    const out = [];
    (list || []).forEach((e) => {
      if (e.kind !== 'staff') { out.push(e); return; }
      const cur = mmRuntime.workers(e.role)[0];
      if (e.level === 0) { if (cur) out.push({ kind:'staffFire', uid:cur.uid, role:e.role, day:e.day }); return; }
      if (cur && cur.level === e.level) return;
      if (cur) out.push({ kind:'staffFire', uid:cur.uid, role:e.role, day:e.day });
      out.push({ kind:'staffAdd', uid:mmRuntime.g.staffSeq++, role:e.role, level:e.level, day:e.day });
    });
    return sanitizePending(out);
  }

  return {
    init() {
mmRuntime.workers = (role) => (mmRuntime.g.roster || []).filter((w) => !role || w.role === role);
mmRuntime.workerCand = (w) => mmRuntime.CONFIG.cands[w.role][w.level - 1];
mmRuntime.workerLabel = (w) => mmRuntime.workerCand(w).n + ' #' + w.uid;
    },
  };
}
