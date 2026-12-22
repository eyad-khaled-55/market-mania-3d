// v2-25 photoreal — state adapter (pure, no THREE, no DOM).
// Reads mmRuntime game state and returns plain view data. It never writes
// gameplay state: economy/inventory/customers/save stay owned by the
// original systems. Node-testable (tools/test-three-adapter.mjs).

export const BANNED_CHARACTER = /hijab|veil|headscarf|محجب/i;

// Owner decision 2026-12-22: no hijabi appearance anywhere. Any legacy
// actor/save value maps to a non-hijab hairstyle in the view layer.
export function safeHairStyle(hs) {
  if (!hs || BANNED_CHARACTER.test(String(hs))) return 'long';
  return hs;
}

export function validateManifest(manifest) {
  const out = { ok: false, characters: [], rejected: [] };
  if (!manifest || !Array.isArray(manifest.characters)) return out;
  for (const c of manifest.characters) {
    if (!c || !c.id || !c.file) { out.rejected.push(String(c && c.id)); continue; }
    if (BANNED_CHARACTER.test(c.id) || BANNED_CHARACTER.test(c.file)) {
      out.rejected.push(c.id); continue;
    }
    out.characters.push({
      id: String(c.id), file: String(c.file),
      source: c.source === 'team' ? 'team' : 'fallback',
      roles: Array.isArray(c.roles) ? c.roles.map(String) : ['customer'],
      gender: c.gender || null, age: c.age || 'adult',
      heightM: Number.isFinite(+c.heightM) && +c.heightM > 0.5 ? +c.heightM : 1.7,
      facing: c.facing === '-Z' ? '-Z' : '+Z',
      clips: (c.clips && typeof c.clips === 'object') ? c.clips : {}, walkOnly: !!c.walkOnly,
    });
  }
  // Team-provided models win over fallback for the same role.
  out.characters.sort((a, b) => (a.source === b.source ? 0 : a.source === 'team' ? -1 : 1));
  out.ok = out.characters.length > 0;
  return out;
}

export function pickCharacter(characters, role, seed) {
  const pool = characters.filter((c) => c.roles.includes(role));
  const list = pool.length ? pool : characters.filter((c) => c.roles.includes('customer'));
  if (!list.length) return null;
  const i = Math.abs(Math.floor(seed || 0)) % list.length;
  return list[i];
}

// Animation state for a customer actor. Shoppers never run: flee/leave
// still use the calm walk clip (sped up slightly), per owner instruction.
export function actorAnim(a) {
  if (!a) return 'idle';
  if (a.moving) return (a.kind === 'trolley' || a.cart) ? 'pushCart' : 'walk';
  switch (a.state) {
    case 'shelfWait': return 'pick';
    case 'queue': case 'toQueue': return 'wait';
    case 'atCounter': case 'atCounter2': return 'pay';
    default: return 'idle';
  }
}

export function workerAnim(agent) {
  if (!agent) return 'idle';
  if (agent.st === 'place' || agent.st === 'put') return 'stock';
  if (agent.st === 'pick') return 'pick';
  if (agent.moving) return agent.qty > 0 ? 'carry' : 'walk';
  return 'idle';
}

// Quality: gfx preset (auto/low/medium/high/ultra) + adaptive qLevel.
// Low really turns shadows and reflections off.
export function resolveQuality(gfx, qLevel) {
  const preset = (gfx && gfx.preset) || 'auto';
  const q = Math.max(0, Math.min(3, qLevel | 0));
  const table = {
    low:    { tier: 'low',    shadow: false, shadowSize: 0,    reflection: 0,    pixelCap: 1,    aniso: 1,  textures: false, env: 0,    glbActors: 0,  lodFar: 9,  detail: 0 },
    medium: { tier: 'medium', shadow: true,  shadowSize: 1024, reflection: 512,  pixelCap: 1.5,  aniso: 2,  textures: true,  env: 0.45, glbActors: 10, lodFar: 14, detail: 1 },
    high:   { tier: 'high',   shadow: true,  shadowSize: 2048, reflection: 1024, pixelCap: 2,    aniso: 4,  textures: true,  env: 0.7,  glbActors: 16, lodFar: 20, detail: 2 },
    ultra:  { tier: 'ultra',  shadow: true,  shadowSize: 4096, reflection: 2048, pixelCap: 2,    aniso: 8,  textures: true,  env: 0.9,  glbActors: 24, lodFar: 26, detail: 2 },
  };
  if (preset !== 'auto' && table[preset]) return Object.assign({ preset }, table[preset]);
  // auto follows the existing fps governor: q0 best .. q3 weakest.
  const autoTier = ['high', 'medium', 'medium', 'low'][q];
  const base = Object.assign({ preset: 'auto' }, table[autoTier]);
  if (q === 2) { base.reflection = 0; base.shadowSize = 512; base.pixelCap = 1.25; }
  return base;
}

// Visible shelf units for a section: exactly the stock count, in the same
// fixed slots the previous renderer used (mm.shelfSlots when available).
export function shelfUnitSlots(mm, stock) {
  const n = Math.max(0, Math.floor(stock || 0));
  if (mm && typeof mm.shelfSlots === 'function') return mm.shelfSlots(n);
  const out = [], rows = Math.ceil(n / 6), shrink = rows > 2 ? 2 / rows : 1;
  for (let i = 0; i < n; i++) {
    const tier = Math.floor(i / (2 * rows)) % 3, j = i % (2 * rows);
    const c = j % 2, r = Math.floor(j / 2);
    out.push({ tier, dx: (c - 0.5) * 0.27,
      dz: rows === 1 ? 0.10 : (0.5 - r / Math.max(1, rows - 1)) * 0.30 * shrink + 0.02,
      k: shrink });
  }
  return out;
}

// Plain snapshot of everything the view draws. Functions on mmRuntime are
// read-only helpers from the game (slotItem/bayP/...); nothing is mutated.
export function snapshot(mm) {
  const g = mm.g;
  const stage = mm.stageRect ? mm.stageRect(g) : { x0: mm.X0, z0: mm.Z0, x1: mm.X1, z1: mm.Z1, stage: 0 };
  const stor = mm.storRect ? mm.storRect(g) : { x0: mm.X0 - 6.6, x1: mm.X0, z0: -11, z1: -2, level: 0 };
  const bays = [];
  const nb = (g.bays || []).length;
  for (let b = 0; b < nb; b++) {
    const type = g.bays[b];
    if (!type) continue;
    const placed = mm.bayPlaced ? mm.bayPlaced(g, b) : true;
    const unplaced = (g.unplaced || []).includes(b);
    let x = mm.bayX(b), z = mm.bayZ(b), a = mm.bayA(b);
    if (unplaced && mm.recvShelfP) { const q = mm.recvShelfP(g, b); x = q[0]; z = q[1]; a = Math.PI; }
    const sections = [];
    for (let sd = 0; sd < 2; sd++) {
      const s = b * 2 + sd;
      const it = mm.slotItem ? mm.slotItem(g, s) : null;
      const sec = mm.secOf ? mm.secOf(g, s) : (g.sec && g.sec[s]) || { stock: 0 };
      sections.push({
        s, side: sd, itemId: it ? it.id : (g.slots[s] || null),
        stocked: !!it, stock: Math.max(0, Math.floor(sec.stock || 0)),
        price: it ? (g.prices && g.prices[it.id] != null ? g.prices[it.id] : it.price) : null,
      });
    }
    bays.push({ b, type, x, z, a, placed, unplaced, held: g.hold === b, sections });
  }
  const asg = mm.cashierAssignments ? mm.cashierAssignments() : {};
  return {
    g, stage, stor, bays,
    actors: mm.actors || [],
    workers: (mm.workers ? mm.workers() : []).filter((w) => w.role !== 'cashier')
      .map((w) => ({ worker: w, agent: g.agents ? g.agents[w.uid] : null })),
    cashierMain: asg.main || null,
    cashierSecond: asg.second || null,
    courier: g.courier || null,
    player: mm.player, look: mm.look, tillMode: !!mm.tillMode,
    tillMix: mm.tillMix || 0, ovMix: mm.ovMix || 0,
    clock: mm.clock || 0, fdt: mm.fdt || 1 / 60,
    theme: mm.v2Theme ? mm.v2Theme(g) : { accent: '#c53028', dark: '#7d1c15' },
    floor: mm.v2Floor ? mm.v2Floor(g) : { a: '#f7f5f0', b: '#ebe9e3' },
    shopName: mm.v2ShopName ? mm.v2ShopName(g) : 'ماركت مانيا',
    shopOpen: g.shopOpen !== false,
    quality: resolveQuality(mm.gfx, mm.qLevel),
  };
}

// Signature helpers: rebuild a view layer only when its inputs change.
export function baySignature(snap) {
  return snap.bays.map((b) => [b.b, b.type, b.x.toFixed(2), b.z.toFixed(2), b.a.toFixed(2),
    b.placed ? 1 : 0, b.unplaced ? 1 : 0, b.held ? 1 : 0,
    b.sections.map((s) => s.itemId + ':' + s.stock + ':' + s.price).join(',')].join('|')).join(';');
}
export function envSignature(snap, mm) {
  const g = snap.g, v = mm.ensureV2 ? mm.ensureV2(g) : {};
  return [snap.stage.stage, snap.stor.level, snap.theme.accent, snap.floor.a, snap.floor.b,
    snap.shopName, snap.shopOpen ? 1 : 0, v.custom && v.custom.decor,
    mm.lvl ? mm.lvl(g, 'till2') : 0, mm.lvl ? mm.lvl(g, 'island') : 0,
    mm.lvl ? mm.lvl(g, 'carts') : 0, mm.lvl ? mm.lvl(g, 'shelf') : 0,
    g.maint && g.maint.fridge ? 1 : 0, g.maint && g.maint.lamp,
    mm.ITEMS.map((it) => (g.prices && g.prices[it.id] != null ? g.prices[it.id] : it.price)).join(',')].join('|');
}
export function cartonSignature(snap, mm) {
  const g = snap.g;
  return mm.ITEMS.map((it) => (g.store[it.id] || 0) + '/' + (g.door[it.id] || 0)).join(',');
}
