// المنتجات والرفوف والخانات والمراحل المساعدة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_catalog(mmRuntime) {
  mmRuntime.syncBays = syncBays;
  mmRuntime.stageRect = stageRect;
  mmRuntime.storRect = storRect;
  mmRuntime.bayP = bayP;
  mmRuntime.tfOn = tfOn;
  mmRuntime.tfOff = tfOff;
  mmRuntime.tfp = tfp;
  mmRuntime.tfa = tfa;
  mmRuntime.doorP = doorP;
  mmRuntime.pileP = pileP;
  mmRuntime.slotItem = slotItem;
  mmRuntime.waitPt = waitPt;
  mmRuntime.slotOf = slotOf;

function syncBays(gg) {
  if (!gg) return;
  if (!Array.isArray(gg.bays)) gg.bays = [];
  if (!Array.isArray(gg.slots)) gg.slots = [];
  if (!Array.isArray(gg.bplace)) gg.bplace = [];
  if (!Array.isArray(gg.bpos)) gg.bpos = [];
  if (!Array.isArray(gg.unplaced)) gg.unplaced = [];
  // مفيش سقف عددي: الطول من الحالة نفسها، والحفظ القديم بمواضعه وخاناته كما هو
  const n = Math.max(gg.bays.length, Math.ceil(gg.slots.length / 2), gg.bplace.length, gg.bpos.length,
    gg.unplaced.reduce((m, b) => Number.isInteger(b) ? Math.max(m, b + 1) : m, 0));
  gg.bays = Array.from({ length: n }, (_, i) => mmRuntime.BAY_TYPES[gg.bays[i]] ? gg.bays[i] : null);
  gg.slots = Array.from({ length: n * 2 }, (_, i) => mmRuntime.IDX[gg.slots[i]] != null ? gg.slots[i] : null);
  gg.bplace = Array.from({ length: n }, (_, i) => {
    const q = gg.bplace[i] || {}, d = mmRuntime.BAY_L[i] || [0, 0, 0];
    return { x: Number.isFinite(+q.x) ? +q.x : (Number.isFinite(+gg.bpos[i]) ? +gg.bpos[i] : d[0]),
      z: Number.isFinite(+q.z) ? +q.z : d[1], a: Number.isFinite(+q.a) ? +q.a : d[2] };
  });
  gg.unplaced = [...new Set(gg.unplaced.filter((b) => Number.isInteger(b) && gg.bays[b]))];
  gg.bpos = gg.bplace.map((q) => q.x); mmRuntime.BPLACE = gg.bplace; mmRuntime.BAYP = gg.bpos; mmRuntime.NB = n; mmRuntime.NS = n * 2;
}

// «مفتوح كله» بس؛ كل الحدود من stageRect
function stageRect(gg) { const st = mmRuntime.stageOf(gg), q = mmRuntime.STAGES[st]; return { stage: st, x0: mmRuntime.X0, z0: mmRuntime.Z0, x1: q.x1, z1: q.z1, area: +((q.x1 - mmRuntime.X0) * (q.z1 - mmRuntime.Z0)).toFixed(1) }; }

function storRect(gg) { const l = Math.max(0, Math.min(4, mmRuntime.lvl(gg, 'store') | 0)), q = mmRuntime.STOR_STAGES[l]; return { level: l, w: q.w, x0: mmRuntime.X0 - q.w, x1: mmRuntime.X0, z0: q.z0, z1: q.z1, need: q.need, area: +(q.w * (q.z1 - q.z0)).toFixed(1) }; }

// آخر حالة مرسومة/متزامنة: للإضاءة والمناطق العالمية بس
// تحويل نقطة من إطار الوحدة (حول مركزها عند z=0.55) للإحداثيات العالمية
function bayP(b, dx, dz) {
  const a = mmRuntime.bayA(b), c = Math.cos(a), s = Math.sin(a);
  return [mmRuntime.bayX(b) + dx * c + dz * s, mmRuntime.bayZ(b) - dx * s + dz * c];
}

function tfOn(px, pz, a, ox, oz) { mmRuntime.TF = { px: px, pz: pz, a: a, c: Math.cos(a), s: Math.sin(a), ox: ox || 0, oz: oz || 0 }; }

function tfOff() { mmRuntime.TF = null; }

function tfp(x, z) {
  if (!mmRuntime.TF) return [x, z];
  const dx = x - mmRuntime.TF.px, dz = z - mmRuntime.TF.pz;
  return [mmRuntime.TF.px + mmRuntime.TF.ox + dx * mmRuntime.TF.c + dz * mmRuntime.TF.s, mmRuntime.TF.pz + mmRuntime.TF.oz - dx * mmRuntime.TF.s + dz * mmRuntime.TF.c];
}

function tfa(yaw) { return mmRuntime.TF ? (yaw || 0) + mmRuntime.TF.a : yaw; }

function doorP(gg, s) {   // منصة استلام جنب الحيطة الغربية جوه بداية ٣٤٢م²؛ الكراتين اللي وصلت بس، من غير تراكب
  let k = 0, n = 0;
  if (gg) for (let i = 0; i < mmRuntime.NS; i++) { const it = slotItem(gg, i); if (it && (gg.door[it.id] || 0) > 0) { if (i < s) k++; n++; } }
  const cols = Math.max(1, Math.min(4, Math.ceil(Math.max(1, n) / 7)));
  return [-19.35 + (k % cols) * 0.56, -4.25 + Math.floor(k / cols) * 0.56];
}

function pileP(gg, s) {   // أكوام المخزن من مستطيل مرحلته: ممر باب فاضي وممر شرقي، ومواضع مختلفة لكل صنف معروض
  let k = 0; if (gg) { for (let i = 0; i < s; i++) if (slotItem(gg, i)) k++; }
  const R = storRect(gg || {}), cols = Math.max(4, Math.floor((R.w - 1.9) / 0.47) + 1);
  const rows = [];
  for (let z = R.z0 + 0.68; z <= R.z1 - 0.55; z += 1.28) if (Math.abs(z - (-6.5)) > 1.05) rows.push(+z.toFixed(2));
  if (!rows.length) rows.push(R.z0 + 0.8);
  const per = cols * rows.length, kk = k % per, tier = Math.floor(k / per);
  return [R.x0 + 0.58 + (kk % cols) * 0.47 + tier * 0.07, rows[Math.floor(kk / cols)] + tier * 0.09];
}

function slotItem(g, s) { const id = g.slots[s]; if (!id || !mmRuntime.bayPlaced(g, s >> 1)) return null; const t = g.bays[s >> 1]; const it = mmRuntime.ITEMS[mmRuntime.IDX[id]]; return t && it && mmRuntime.BAY_TYPES[t].cat === it.cat ? it : null; }

function waitPt(slot, off, extra) {
  if (slot < 0) return [0, mmRuntime.Z0 + 3];
  const b = slot >> 1, dx = ((slot & 1) ? 0.3 : -0.3) + (off || 0);
  return bayP(b, dx, (mmRuntime.WAIT_Z - 0.55) + (extra || 0));
}

function slotOf(g, id) { for (let s = 0; s < mmRuntime.NS; s++) if (g.slots[s] === id && slotItem(g, s)) return s; return -1; }

  return {
    init() {
mmRuntime.refOf = (id) => mmRuntime.ITEMS[mmRuntime.IDX[id]].price;
mmRuntime.costOf = (id) => mmRuntime.ITEMS[mmRuntime.IDX[id]].cost;
mmRuntime.doorX = (i) => -5.24 + i * 0.42;
mmRuntime.ITEMS = mmRuntime.CONFIG.items;
mmRuntime.IDX = Object.fromEntries(mmRuntime.ITEMS.map((it, i) => [it.id, i]));
mmRuntime.lvl = (g, id) => (g && g.up && g.up[id]) || 0;
mmRuntime.capOf = (g) => mmRuntime.CONFIG.shelfCaps[mmRuntime.lvl(g, 'shelf')];
mmRuntime.NS = 12;
mmRuntime.NB = 6;
mmRuntime.nItems = (g) => mmRuntime.NS;
mmRuntime.BAY_TYPES = { shelf: { cat: 'dry', name: 'رف عادي', ico: '🗄️', cost: 150, info: 'عيش · تفاح · شوكولاتة · رز' }, juice: { cat: 'drink', name: 'تلاجة عصاير', ico: '🧃', cost: 320, info: 'لبن · عصير · مية · كولا' }, meat: { cat: 'meat', name: 'تلاجة لحوم وجبن', ico: '🥩', cost: 380, info: 'جبنة · بيض · فراخ · سجق' } };
mmRuntime.CATN = { dry: 'رف عادي', drink: 'تلاجة عصاير', meat: 'تلاجة لحوم' };
mmRuntime.BPLACE = null;
// مكان كل رف الحر المحفوظ {x,z,a} — مش خانات
mmRuntime.bayX = (b) => (mmRuntime.BPLACE && mmRuntime.BPLACE[b]) ? mmRuntime.BPLACE[b].x : (mmRuntime.BAYP && mmRuntime.BAYP[b] != null) ? mmRuntime.BAYP[b] : (mmRuntime.BAY_L[b] ? mmRuntime.BAY_L[b][0] : (-4.9 + b * 1.45));
mmRuntime.slotX = (s) => mmRuntime.bayX(s >> 1) + ((s & 1) ? 0.3 : -0.3);
// ===== إحداثيات 2D للرفوف (خريطة 80×60) =====
// كل وحدة: [x, z, yaw] بالمتر من خريطة الهايبر ماركت المعتمدة.
mmRuntime.SC = 0.5;
// تصغير المساحة لربعها (80x60 -> 40x30) بنفس التوزيع
mmRuntime.BAY_L = [
  // خضار وفواكه (8)
  [-37, -19, 0], [-29.5, -19, 0], [-22, -19, 0], [-14.5, -19, 0],
  [-37, -13.3, 0], [-29.5, -13.3, 0], [-22, -13.3, 0], [-14.5, -13.3, 0],
  // ألبان وبيض (6)
  [33, -27, 0], [25.5, -27, 0], [18, -27, 0], [33, -21.3, 0], [25.5, -21.3, 0], [18, -21.3, 0],
  // بقالة معلبة (9)
  [-16, 7, 0], [-8.5, 7, 0], [-1, 7, 0], [-16, 11.7, 0], [-8.5, 11.7, 0], [-1, 11.7, 0],
  [-16, 16.4, 0], [-8.5, 16.4, 0], [-1, 16.4, 0],
  // وجبات خفيفة (9)
  [6, 7, 0], [13.5, 7, 0], [21, 7, 0], [6, 11.7, 0], [13.5, 11.7, 0], [21, 11.7, 0],
  [6, 16.4, 0], [13.5, 16.4, 0], [21, 16.4, 0],
  // لحوم ودواجن (4)
  [-37, 27, Math.PI], [-29.5, 27, Math.PI], [-22, 27, Math.PI], [-14.5, 27, Math.PI],
  // مجمدات (4)
  [6, 27, Math.PI], [13.5, 27, Math.PI], [21, 27, Math.PI], [28.5, 27, Math.PI],
  // مشروبات (4) على الحيطة الشرقية
  [38.5, -1, -Math.PI / 2], [38.5, 6.5, -Math.PI / 2], [38.5, 14, -Math.PI / 2], [38.5, 21.5, -Math.PI / 2],
].map((b) => [b[0] * mmRuntime.SC - (Math.abs(Math.abs(b[2]) - Math.PI / 2) < 0.1 ? 0.55 : 0), b[1] * mmRuntime.SC, b[2]]);
mmRuntime.NB = mmRuntime.BAY_L.length;
mmRuntime.NS = mmRuntime.NB * 2;
mmRuntime.BAY_Z = mmRuntime.BAY_L.map((b) => b[1]);
mmRuntime.BAY_A = mmRuntime.BAY_L.map((b) => b[2]);
mmRuntime.bayZ = (b) => (mmRuntime.BPLACE && mmRuntime.BPLACE[b]) ? mmRuntime.BPLACE[b].z : (mmRuntime.BAY_Z[b] != null ? mmRuntime.BAY_Z[b] : 0.55);
mmRuntime.bayA = (b) => (mmRuntime.BPLACE && mmRuntime.BPLACE[b]) ? mmRuntime.BPLACE[b].a : (mmRuntime.BAY_A[b] != null ? mmRuntime.BAY_A[b] : 0);
mmRuntime.bayPlaced = (gg, b) => !!(gg && gg.bays && gg.bays[b] && !(gg.unplaced || []).includes(b));
mmRuntime.stageOf = (gg) => Math.max(0, Math.min(10, mmRuntime.lvl(gg, 'floor') | 0));
mmRuntime.floorOpen = (gg) => mmRuntime.stageOf(gg) >= 10;
mmRuntime.openX1 = (gg) => stageRect(gg).x1;
mmRuntime.openZ1 = (gg) => stageRect(gg).z1;
mmRuntime.listedCount = (gg) => gg && gg.listed ? Object.keys(gg.listed).filter((k) => gg.listed[k] && mmRuntime.IDX[k] != null).length : 0;
mmRuntime.CURG = null;
// ===== تحويل مؤقت لكل وحدة أثناء الرسم =====
mmRuntime.TF = null;
mmRuntime.doorS = (s) => -7.6 + (s % 22) * 0.42;
mmRuntime.pileS = (s) => mmRuntime.LX0 - 5.9 + (s % 13) * 0.42;
mmRuntime.levelsTotal = (g) => Object.entries(g.up || {}).reduce((a, [k, b]) => a + (k === 'floor' ? 0 : (+b || 0)), 0);
    },
  };
}
