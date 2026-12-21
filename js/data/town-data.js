// طقس ومواسم ومنافس وسمعة وتخصيص: بيانات وتهيئة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_townData(mmRuntime) {
  mmRuntime.v2SeasonForDay = v2SeasonForDay;
  mmRuntime.v2WeatherForDay = v2WeatherForDay;
  mmRuntime.v2RivalForDay = v2RivalForDay;
  mmRuntime.v2Fresh = v2Fresh;
  mmRuntime.v2SetupDay = v2SetupDay;
  mmRuntime.ensureV2 = ensureV2;

function v2SeasonForDay(day) {
  const d = ((Math.max(1, day | 0) - 1) % 12) + 1;
  return d >= 4 && d <= 6 ? 'ramadan' : d >= 7 && d <= 8 ? 'eid' : d >= 9 && d <= 11 ? 'school' : 'normal';
}

function v2WeatherForDay(day) {
  if (day <= 1) return 'clear';
  const r = mmRuntime.hash(day * 19.73 + 3.1);
  return r < 0.18 ? 'rain' : r < 0.44 ? 'hot' : r < 0.60 ? 'cold' : 'clear';
}

function v2RivalForDay(day) {
  if (day < 3 || day % 3 !== 0) return null;
  return { cat: ['drink', 'dry', 'meat'][(day / 3) % 3], off: 0.12 };
}

function v2Fresh(day) {
  return {
    dayKey: day, rep: 3.5, reviews: [], weather: v2WeatherForDay(day), season: v2SeasonForDay(day), rival: v2RivalForDay(day),
    online: [], onlineSeq: 1, onlineT: 55, dirt: [], dirtT: 70, dirtSeq: 1,   // الصلاحية لكل قسم في g.sec، مش عامة
    custom: { name: mmRuntime.CONFIG.title, theme: 'red', floor: 'classic', decor: 'none', owned: ['none'] },
    stats: { onlineDone: 0, onlineLost: 0, cleaned: 0, expired: 0 }, repDay: 0,
  };
}

function v2SetupDay(gg) {
  const v = gg.v2;
  v.dayKey = gg.day; v.weather = v2WeatherForDay(gg.day); v.season = v2SeasonForDay(gg.day); v.rival = v2RivalForDay(gg.day);
  v.online = []; v.onlineT = v.weather === 'rain' ? 28 : 48; v.dirtT = Math.min(v.dirtT || 70, 70); v.repDay = 0;
  return v;
}

function ensureV2(gg) {
  if (!gg) return v2Fresh(1);
  if (gg.v2 && mmRuntime.V2_OK.has(gg.v2)) return gg.v2;
  const d = v2Fresh(gg.day || 1);
  let v = gg.v2 && typeof gg.v2 === 'object' && !Array.isArray(gg.v2) ? gg.v2 : {};
  v = Object.assign({}, d, v);
  v.rep = Number.isFinite(+v.rep) ? mmRuntime.clamp(+v.rep, 1, 5) : 3.5;
  v.reviews = Array.isArray(v.reviews) ? v.reviews.filter((x) => x && typeof x.t === 'string').map((x) => ({ s: mmRuntime.clamp(+x.s || 3, 1, 5), t: x.t.slice(0, 90) })).slice(-8) : [];
  if (!mmRuntime.V2_WEATHER[v.weather]) v.weather = d.weather;
  if (!mmRuntime.V2_SEASONS[v.season]) v.season = d.season;
  if (!v.rival || !['dry', 'drink', 'meat'].includes(v.rival.cat)) v.rival = v.rival ? null : v.rival;
  if (v.rival) v.rival.off = mmRuntime.clamp(+v.rival.off || 0.12, 0.05, 0.25);
  v.online = Array.isArray(v.online) ? v.online.filter((o) => o && Array.isArray(o.lines)).map((o) => ({
    id: +o.id || 1, st: ['pending', 'active', 'ready'].includes(o.st) ? o.st : 'pending', left: mmRuntime.clamp(+o.left || 90, 1, 240),
    payout: Math.max(0, Math.round(+o.payout || 0)), fee: Math.max(0, Math.round(+o.fee || 0)),
    lines: o.lines.filter((l) => l && mmRuntime.IDX[l.id] != null).map((l) => ({ id: l.id, qty: mmRuntime.clamp(Math.round(+l.qty || 1), 1, 4), got: !!l.got, sec: Number.isInteger(l.sec) && l.sec >= 0 ? l.sec : undefined, fresh: Number.isFinite(+l.fresh) ? mmRuntime.clamp(+l.fresh, 0, 100) : undefined,
      // G8: أجزاء الجمع متعدد الأقسام (حقل إضافي؛ حفظ قديم من غيره يرجع بـsec/fresh زي ما كان)
      parts: Array.isArray(l.parts) ? l.parts.filter((pt) => pt && ['sec', 'store', 'door'].includes(pt.src) && Math.floor(+pt.qty) > 0)
        .map((pt) => ({ src: pt.src, sec: Number.isInteger(pt.sec) && pt.sec >= 0 ? pt.sec : undefined, qty: Math.min(4, Math.floor(+pt.qty)), fresh: Number.isFinite(+pt.fresh) ? mmRuntime.clamp(+pt.fresh, 0, 100) : 100 })).slice(0, 8) : undefined })),
  })).filter((o) => o.lines.length).slice(0, 3) : [];
  v.dirt = Array.isArray(v.dirt) ? v.dirt.filter((x) => x && Number.isFinite(+x.x) && Number.isFinite(+x.z)).map((x) => ({ id: +x.id || 1, x: +x.x, z: +x.z, kind: x.kind === 'trash' ? 'trash' : 'spill', age: Math.max(0, +x.age || 0) })).slice(0, 14) : [];
  ['freshness', 'prevStock'].forEach((k) => {   // حفظ قديم بس، لترحيل الصلاحية للأقسام؛ الجديد ما بيكتبهاش
    if (!v[k] || typeof v[k] !== 'object' || Array.isArray(v[k])) { delete v[k]; return; }
    const src = v[k]; v[k] = {}; Object.keys(src).forEach((id) => { if (mmRuntime.IDX[id] != null && Number.isFinite(+src[id])) v[k][id] = mmRuntime.clamp(+src[id], 0, 100); });
  });
  const c = v.custom && typeof v.custom === 'object' && !Array.isArray(v.custom) ? v.custom : {};
  v.custom = {
    name: typeof c.name === 'string' && c.name.trim() ? c.name.trim().slice(0, 24) : mmRuntime.CONFIG.title,
    theme: mmRuntime.V2_THEMES[c.theme] ? c.theme : 'red', floor: mmRuntime.V2_FLOORS[c.floor] ? c.floor : 'classic',
    decor: mmRuntime.V2_DECOR[c.decor] ? c.decor : 'none',
    owned: Array.from(new Set(['none'].concat(Array.isArray(c.owned) ? c.owned.filter((x) => mmRuntime.V2_DECOR[x]) : []))),
  };
  if (!v.custom.owned.includes(v.custom.decor)) v.custom.decor = 'none';
  const st = v.stats && typeof v.stats === 'object' ? v.stats : {};
  v.stats = { onlineDone: Math.max(0, +st.onlineDone || 0), onlineLost: Math.max(0, +st.onlineLost || 0), cleaned: Math.max(0, +st.cleaned || 0), expired: Math.max(0, +st.expired || 0) };
  ['onlineSeq', 'dirtSeq'].forEach((k) => { v[k] = Math.max(1, Math.round(+v[k] || 1)); });
  // طلبات أونلاين بـIDs مكررة في حفظ تالف: الأول يحتفظ برقمه والمكرر ياخد
  // رقم جديد، والتسلسل يفضل فوق كل الموجود فطلب جديد ما يصطدمش بقديم.
  { let nextId = v.online.reduce((m, o) => Math.max(m, Math.floor(+o.id || 0) + 1), 1); const seenIds = new Set();
    v.online.forEach((o) => { const id = Math.floor(+o.id || 0);
      if (id > 0 && !seenIds.has(id)) { o.id = id; seenIds.add(id); } else { o.id = nextId++; seenIds.add(o.id); } });
    v.onlineSeq = Math.max(v.onlineSeq, nextId); }
  ['onlineT', 'dirtT'].forEach((k) => { v[k] = Number.isFinite(+v[k]) ? mmRuntime.clamp(+v[k], 0, 300) : d[k]; });
  v.repDay = Number.isFinite(+v.repDay) ? +v.repDay : 0;
  gg.v2 = v; mmRuntime.V2_OK.add(v);
  if (!Number.isFinite(+v.dayKey)) v2SetupDay(gg);
  return v;
}

  return {
    init() {
// ---------- تحديث الحي: حالة مشتركة آمنة للحفظ القديم ----------
mmRuntime.V2_THEMES = {
  red:  { name: 'أحمر الحي', accent: '#c53028', dark: '#7d1c15', day: 1 },
  teal: { name: 'تركوازي', accent: '#12877a', dark: '#07584f', day: 3 },
  navy: { name: 'كحلي ليلي', accent: '#2f4b9b', dark: '#182a5e', day: 6 },
  gold: { name: 'ذهبي', accent: '#c98a12', dark: '#79500a', day: 10 },
};
mmRuntime.V2_FLOORS = {
  classic: { name: 'بلاط فاتح', a: '#f7f5f0', b: '#ebe9e3', day: 1 },
  mint:    { name: 'نعناعي', a: '#dff2e9', b: '#c9e6da', day: 3 },
  wood:    { name: 'خشب دافي', a: '#d8b58a', b: '#c69d6d', day: 6 },
  marble:  { name: 'رخام غامق', a: '#59636e', b: '#454f59', day: 10 },
};
mmRuntime.V2_DECOR = {
  none:    { name: 'من غير ديكور', ico: '🏪', cost: 0, day: 1 },
  plants:  { name: 'نباتات', ico: '🪴', cost: 80, day: 2 },
  lights:  { name: 'أنوار ملونة', ico: '✨', cost: 160, day: 5 },
  premium: { name: 'واجهة فخمة', ico: '👑', cost: 300, day: 8 },
};
mmRuntime.V2_WEATHER = {
  clear: { ico: '☀️', name: 'جو صافي', spawn: 1, note: 'حركة عادية في الحي' },
  hot:   { ico: '🥵', name: 'حر شديد', spawn: 0.96, note: 'المشروبات والآيس كريم مطلوبين أكتر' },
  rain:  { ico: '🌧️', name: 'مطر', spawn: 1.18, note: 'مشاوير أقل، وطلبات أونلاين وشاي وعيش أكتر' },
  cold:  { ico: '🧣', name: 'برد', spawn: 1.05, note: 'الشاي والقهوة والأكل الدافي مطلوبين أكتر' },
};
mmRuntime.V2_SEASONS = {
  normal:  { ico: '🏘️', name: 'أيام عادية', spawn: 1, note: 'مفيش موسم خاص' },
  ramadan: { ico: '🌙', name: 'رمضان', spawn: 0.88, note: 'بلح وعصاير ورز ولحوم مطلوبين أكتر' },
  eid:     { ico: '🎉', name: 'العيد', spawn: 0.84, note: 'حلويات ومكسرات ومشروبات مطلوبين أكتر' },
  school:  { ico: '🎒', name: 'رجوع المدارس', spawn: 0.92, note: 'عيش ولبن وجبنة وعصير وبسكوت مطلوبين أكتر' },
};
mmRuntime.V2_OK = new WeakSet();
mmRuntime.v2ShopName = (gg) => ensureV2(gg).custom.name;
mmRuntime.v2Theme = (gg) => mmRuntime.V2_THEMES[ensureV2(gg).custom.theme];
mmRuntime.v2Floor = (gg) => mmRuntime.V2_FLOORS[ensureV2(gg).custom.floor];
mmRuntime.v2Esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
  };
}
