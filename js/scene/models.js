// نماذج ثلاثية محوّلة (v2-24 مرحلة 3+4): emitter صغير يرسم بيانات
// model-data.js المضغوطة عبر pushFace نفسه، فتشتغل في WebGL2 وCanvas
// fallback من غير مكتبات ولا model loader وقت التشغيل.
// flag داخلي: ?models=0 في الرابط أو window.__mmModels=false يرجّع الرسم
// الإجرائي القديم كله كما هو (المسارات القديمة لم تُحذف).
import { MODEL_DATA } from './model-data.js';

export function install_models(mmRuntime) {
  mmRuntime.drawModel = drawModel;
  mmRuntime.drawModelPerson = drawModelPerson;
  mmRuntime.modelProduct = modelProduct;
  mmRuntime.shelfSlots = shelfSlots;
  mmRuntime.MODEL_STATS = { tris: 0, persons: 0, products: 0, fixtures: 0, cacheHits: 0 };

  // ---------- فك البيانات مرة واحدة ----------
  function dec(b64, Type) {
    const bin = atob(b64), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Type(buf);
  }
  // فك كسول (مرحلة 6): البيانات ما تتفكش إلا عند أول رسم فعلي بالموديلات،
  // فشاشة البداية ومسار ?models=0 ما يدفعوش تكلفة الفك خالص. نفس البيانات
  // ونفس الناتج حرفيًا، التوقيت بس هو اللي اتأجل لأول استخدام.
  const MODELS = {};
  let _decoded = false;
  function ensureDecoded() {
    if (_decoded) return;
    _decoded = true;
    decodeAll();
  }
  function decodeAll() {
  for (const key of Object.keys(MODEL_DATA)) {
    const d = MODEL_DATA[key];
    const m = {
      tris: d.t, verts: d.v, pal: d.pal,
      pos: dec(d.p, Int16Array), nrm: dec(d.n, Int8Array),
      idx: dec(d.i, Uint16Array), ci: dec(d.c, Uint8Array),
      joints: d.j ? dec(d.j, Uint8Array) : null,
      bones: d.bones || null, ibm: d.ibm || null, anims: null,
      _sp: null, _sn: null,
    };
    if (d.anims) {
      m.anims = {};
      for (const name of Object.keys(d.anims)) {
        const a = d.anims[name], chans = {};
        for (const ji of Object.keys(a.ch)) {
          chans[ji] = {};
          for (const path of Object.keys(a.ch[ji])) {
            const ch = a.ch[ji][path];
            chans[ji][path] = {
              times: dec(ch.k, Uint16Array), values: dec(ch.v, Int16Array),
              n: ch.n, step: !!ch.step,
              vscale: path === 'r' ? 1 / 32767 : 1 / 1000,
            };
          }
        }
        m.anims[name] = { duration: a.d, chans };
      }
    }
    MODELS[key] = m;
  }
  }
  mmRuntime.MODELS = MODELS;
  mmRuntime.ensureModelsDecoded = ensureDecoded;

  // ---------- رياضيات عظام (rigid-part: وزن واحد لكل رأس) ----------
  // مرحلة 6: نفس الحساب حرفيًا لكن بمخازن scratch معاد استخدامها بدل
  // تخصيص مصفوفات جديدة لكل عظمة/شخص/إطار (ضغط GC على الأجهزة الضعيفة).
  // الناتج يُستهلك فورًا داخل drawModel قبل أي استدعاء تاني، فإعادة
  // الاستخدام آمنة ولا تغيّر أي قيمة.
  function matMul(A, B, o) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += A[k * 4 + r] * B[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }
  const _R = new Array(16), _S = new Array(16), _T = new Array(16), _RS = new Array(16);
  function trsMat(t, r, s, o) {
    const x = r[0], y = r[1], z = r[2], w = r[3];
    _R[0] = 1 - 2 * (y * y + z * z); _R[1] = 2 * (x * y + z * w); _R[2] = 2 * (x * z - y * w); _R[3] = 0;
    _R[4] = 2 * (x * y - z * w); _R[5] = 1 - 2 * (x * x + z * z); _R[6] = 2 * (y * z + x * w); _R[7] = 0;
    _R[8] = 2 * (x * z + y * w); _R[9] = 2 * (y * z - x * w); _R[10] = 1 - 2 * (x * x + y * y); _R[11] = 0;
    _R[12] = 0; _R[13] = 0; _R[14] = 0; _R[15] = 1;
    _S.fill(0); _S[0] = s[0]; _S[5] = s[1]; _S[10] = s[2]; _S[15] = 1;
    _T.fill(0); _T[0] = 1; _T[5] = 1; _T[10] = 1; _T[15] = 1;
    _T[12] = t[0]; _T[13] = t[1]; _T[14] = t[2];
    return matMul(_T, matMul(_R, _S, _RS), o);
  }
  function slerp(a, b, t, o) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    let s0 = 1, s1 = 1, s2 = 1, s3 = 1;
    if (d < 0) { d = -d; s0 = s1 = s2 = s3 = -1; }
    const b0 = b[0] * s0, b1 = b[1] * s1, b2 = b[2] * s2, b3 = b[3] * s3;
    if (d > 0.9995) {
      o[0] = a[0] + (b0 - a[0]) * t; o[1] = a[1] + (b1 - a[1]) * t;
      o[2] = a[2] + (b2 - a[2]) * t; o[3] = a[3] + (b3 - a[3]) * t;
      const l = Math.hypot(o[0], o[1], o[2], o[3]) || 1;
      o[0] /= l; o[1] /= l; o[2] /= l; o[3] /= l;
      return o;
    }
    const th = Math.acos(Math.min(1, d)), sn = Math.sin(th);
    const wa = Math.sin((1 - t) * th) / sn, wb = Math.sin(t * th) / sn;
    o[0] = wa * a[0] + wb * b0; o[1] = wa * a[1] + wb * b1;
    o[2] = wa * a[2] + wb * b2; o[3] = wa * a[3] + wb * b3;
    return o;
  }
  function sampleChan(ch, time, fallback, isRot, o) {
    if (!ch) { for (let k = 0; k < o.length; k++) o[k] = fallback[k]; return o; }
    const times = ch.times, n = ch.n, vs = ch.vscale;
    const at = (i) => { for (let k = 0; k < n; k++) o[k] = ch.values[i * n + k] * vs; return o; };
    const tms = time * 1000;
    if (tms <= times[0]) return at(0);
    if (tms >= times[times.length - 1]) return at(times.length - 1);
    // بحث ثنائي بدل المسح من الأول كل مرة: أول فهرس times[idx] >= tms،
    // وi = idx-1 هو نفس فاصل الحلقة القديمة (while times[i+1] < tms) حرفيًا.
    let lo = 0, hi = times.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (times[mid] < tms) lo = mid + 1; else hi = mid; }
    const i = lo - 1;
    if (ch.step) return at(i);
    const t = (tms - times[i]) / Math.max(1, times[i + 1] - times[i]);
    const a0 = ch.values[i * n] * vs, a1 = ch.values[i * n + 1] * vs,
      a2 = n > 2 ? ch.values[i * n + 2] * vs : 0, a3 = n > 3 ? ch.values[i * n + 3] * vs : 0;
    const j = (i + 1) * n;
    if (isRot) {
      _sa[0] = a0; _sa[1] = a1; _sa[2] = a2; _sa[3] = a3;
      _sb[0] = ch.values[j] * vs; _sb[1] = ch.values[j + 1] * vs;
      _sb[2] = ch.values[j + 2] * vs; _sb[3] = ch.values[j + 3] * vs;
      return slerp(_sa, _sb, t, o);
    }
    for (let k = 0; k < n; k++) {
      const av = ch.values[i * n + k] * vs;
      o[k] = av + (ch.values[j + k] * vs - av) * t;
    }
    return o;
  }
  const _sa = [0, 0, 0, 0], _sb = [0, 0, 0, 0];
  const _t = [0, 0, 0], _r = [0, 0, 0, 1], _sc = [1, 1, 1];
  const _t2 = [0, 0, 0], _r2 = [0, 0, 0, 1], _sc2 = [1, 1, 1], _rm = [0, 0, 0, 1];
  const _world = [], _skin = [], _local = [];
  // مصفوفات العظام مع مزج اختياري بين حركتين (مشي/وقوف من غير قفزة)
  function boneMatrices(model, animA, timeA, animB, timeB, wB) {
    const A = model.anims[animA], B = animB ? model.anims[animB] : null;
    const wrap = (a, t) => a ? ((t % a.duration) + a.duration) % a.duration : 0;
    const ta = wrap(A, timeA), tb = wrap(B, timeB);
    model.bones.forEach((b, bi) => {
      if (!_world[bi]) { _world[bi] = new Array(16); _skin[bi] = new Array(16); _local[bi] = new Array(16); }
      const ca = A ? A.chans[bi] : null, cb = B ? B.chans[bi] : null;
      sampleChan(ca && ca.t, ta, b.t, false, _t);
      sampleChan(ca && ca.r, ta, b.r, true, _r);
      sampleChan(ca && ca.s, ta, b.s, false, _sc);
      if (B && wB > 0) {
        sampleChan(cb && cb.t, tb, b.t, false, _t2);
        sampleChan(cb && cb.r, tb, b.r, true, _r2);
        sampleChan(cb && cb.s, tb, b.s, false, _sc2);
        for (let k = 0; k < 3; k++) {
          _t[k] = _t[k] + (_t2[k] - _t[k]) * wB;
          _sc[k] = _sc[k] + (_sc2[k] - _sc[k]) * wB;
        }
        slerp(_r, _r2, wB, _rm);
        _r[0] = _rm[0]; _r[1] = _rm[1]; _r[2] = _rm[2]; _r[3] = _rm[3];
      }
      trsMat(_t, _r, _sc, _local[bi]);
      if (b.p >= 0) matMul(_world[b.p], _local[bi], _world[bi]);
      else for (let k = 0; k < 16; k++) _world[bi][k] = _local[bi][k];
    });
    model.bones.forEach((b, bi) => { matMul(_world[bi], model.ibm[bi], _skin[bi]); });
    return _skin;
  }

  // ---------- رسم نموذج واحد عبر pushFace ----------
  const _pts = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const _nrm = [0, 0, 0];
  const _L = [1, 1, 1];
  const _opt = {};
  const _cache = new Map();   // هندسة ثابتة محوّلة (رفوف/منتجات/كاشير)
  const _colCache = new Map();
  const GLASS = '154,205,230';

  function drawModel(key, x, y, z, yaw, sx, sy, sz, opt) {
    opt = opt || {};
    if (!mmRuntime.MODELS_ON) return false;
    ensureDecoded();
    const model = MODELS[key];
    if (!model) return false;
    if (mmRuntime.TF) { const q = mmRuntime.tfp(x, z); x = q[0]; z = q[1]; yaw = mmRuntime.tfa(yaw); }
    yaw = yaw || 0;
    const region = opt.region === undefined ? mmRuntime.regionLight(x) : opt.region;
    const recolor = opt.recolor || null;
    const colKey = key + '|' + (opt.cacheId || '') + '|' + (opt.glassAlpha ?? '') + '|' + (opt.alpha ?? '');
    let ca = _colCache.get(colKey);
    if (!ca) {
      if (_colCache.size > 256) _colCache.clear();
      ca = {
        cols: model.pal.map((c) => {
          const k = c[0] + ',' + c[1] + ',' + c[2];
          return recolor && recolor[k] !== undefined ? mmRuntime.rgbOf(recolor[k]) : c;
        }),
        alphas: model.pal.map((c) =>
          (c[0] + ',' + c[1] + ',' + c[2]) === GLASS && opt.glassAlpha !== undefined
            ? opt.glassAlpha : opt.alpha),
      };
      _colCache.set(colKey, ca);
    }
    const cols = ca.cols, alphas = ca.alphas;

    let tris = null;   // [x0,y0,z0, x1.., nx,ny,nz, palIdx] لكل مثلث
    const animated = !!model.anims;
    // مفتاح كاش بأعداد صحيحة مقربة (نفس دقة 0.001 القديمة) بدل toFixed×6
    // وبناء مصفوفة كل رسمة ثابتة كل إطار (منتجات الرفوف بالمئات).
    const cacheKey = animated ? null :
      key + '|' + Math.round(x * 1000) + '|' + Math.round(y * 1000) + '|' +
      Math.round(z * 1000) + '|' + Math.round(yaw * 1000) + '|' +
      Math.round(sx * 1000) + '|' + Math.round(sy * 1000) + '|' + Math.round(sz * 1000) + '|' +
      (opt.cacheId || (recolor ? Object.keys(recolor).sort().map((k) => k + '=' + recolor[k]).join(';') : ''));
    let cachedLights = null;
    if (cacheKey && _cache.has(cacheKey)) {
      const entry = _cache.get(cacheKey);
      tris = entry.t;
      if (entry.region === region) cachedLights = entry.l;
      mmRuntime.MODEL_STATS.cacheHits++;
    } else {
      // تحويل الرؤوس: skinning لو متحرك، وإلا تحويل ثابت يتخزن
      const nv = model.verts;
      if (!model._sp || model._sp.length < nv * 3) {
        model._sp = new Float32Array(nv * 3); model._sn = new Float32Array(nv * 3);
      }
      const pos = model._sp, nrm = model._sn;
      if (animated) {
        const bm = boneMatrices(model, opt.anim || 'Idle', opt.time || 0,
          opt.animB || null, opt.timeB || 0, opt.wB || 0);
        for (let i = 0; i < nv; i++) {
          const m = bm[model.joints[i]];
          const px = model.pos[i * 3] / 1000, py = model.pos[i * 3 + 1] / 1000, pz = model.pos[i * 3 + 2] / 1000;
          pos[i * 3] = m[0] * px + m[4] * py + m[8] * pz + m[12];
          pos[i * 3 + 1] = m[1] * px + m[5] * py + m[9] * pz + m[13];
          pos[i * 3 + 2] = m[2] * px + m[6] * py + m[10] * pz + m[14];
          const ax = model.nrm[i * 3] / 127, ay = model.nrm[i * 3 + 1] / 127, az = model.nrm[i * 3 + 2] / 127;
          nrm[i * 3] = m[0] * ax + m[4] * ay + m[8] * az;
          nrm[i * 3 + 1] = m[1] * ax + m[5] * ay + m[9] * az;
          nrm[i * 3 + 2] = m[2] * ax + m[6] * ay + m[10] * az;
        }
      } else {
        for (let i = 0; i < nv * 3; i++) {
          pos[i] = model.pos[i] / 1000; nrm[i] = model.nrm[i] / 127;
        }
      }
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      // المتحرك: مخزن واحد معاد استخدامه لكل موديل (يُستهلك فورًا في نفس
      // الاستدعاء ولا يُحتفظ به) بدل تخصيص Float32Array لكل شخص كل إطار.
      if (animated) {
        if (!model._tris || model._tris.length < model.tris * 13) model._tris = new Float32Array(model.tris * 13);
        tris = model._tris;
      } else tris = new Float32Array(model.tris * 13);
      for (let t = 0; t < model.tris; t++) {
        const o = t * 13;
        let anx = 0, any = 0, anz = 0;
        for (let k = 0; k < 3; k++) {
          const vi = model.idx[t * 3 + k];
          const lx = pos[vi * 3] * sx, ly = pos[vi * 3 + 1] * sy, lz = pos[vi * 3 + 2] * sz;
          tris[o + k * 3] = x + lx * cos + lz * sin;
          tris[o + k * 3 + 1] = y + ly;
          tris[o + k * 3 + 2] = z - lx * sin + lz * cos;
          const nx = nrm[vi * 3], nz = nrm[vi * 3 + 2];
          anx += nx * cos + nz * sin; any += nrm[vi * 3 + 1]; anz += -nx * sin + nz * cos;
        }
        // نورمال الوجه من الهندسة، واتجاهه من نورمالات الرؤوس (موديلات double-sided)
        const ax = tris[o], ay = tris[o + 1], az = tris[o + 2];
        const e1x = tris[o + 3] - ax, e1y = tris[o + 4] - ay, e1z = tris[o + 5] - az;
        const e2x = tris[o + 6] - ax, e2y = tris[o + 7] - ay, e2z = tris[o + 8] - az;
        let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
        const il = 1 / (Math.hypot(nx, ny, nz) || 1);
        nx *= il; ny *= il; nz *= il;
        if (nx * anx + ny * any + nz * anz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        tris[o + 9] = nx; tris[o + 10] = ny; tris[o + 11] = nz;
        tris[o + 12] = model.ci[t];
      }
      if (cacheKey) {
        if (_cache.size > 384) _cache.clear();
        _cache.set(cacheKey, { t: tris, l: null, region });
      }
    }
    if (cacheKey && !cachedLights) {
      // إضاءة ثابتة لكل مثلث تتخزن مع الهندسة (نفس region) بدل حسابها كل إطار
      cachedLights = new Float32Array(model.tris * 3);
      for (let t = 0; t < model.tris; t++) {
        _nrm[0] = tris[t * 13 + 9]; _nrm[1] = tris[t * 13 + 10]; _nrm[2] = tris[t * 13 + 11];
        const L = mmRuntime.lightAt(_nrm, region);
        cachedLights[t * 3] = L[0]; cachedLights[t * 3 + 1] = L[1]; cachedLights[t * 3 + 2] = L[2];
      }
      const entry = _cache.get(cacheKey);
      if (entry) { entry.l = cachedLights; entry.region = region; }
    }
    const camP = mmRuntime.cam.p;
    for (let t = 0; t < model.tris; t++) {
      const o = t * 13, ci = tris[o + 12] | 0;
      _nrm[0] = tris[o + 9]; _nrm[1] = tris[o + 10]; _nrm[2] = tris[o + 11];
      // قصّ backface مبكر (نفس قصّ pushFace) قبل أي حساب إسقاط
      const cx = (tris[o] + tris[o + 3] + tris[o + 6]) / 3;
      const cy = (tris[o + 1] + tris[o + 4] + tris[o + 7]) / 3;
      const cz = (tris[o + 2] + tris[o + 5] + tris[o + 8]) / 3;
      if (_nrm[0] * (camP[0] - cx) + _nrm[1] * (camP[1] - cy) + _nrm[2] * (camP[2] - cz) <= 0) continue;
      for (let k = 0; k < 3; k++) {
        _pts[k][0] = tris[o + k * 3]; _pts[k][1] = tris[o + k * 3 + 1]; _pts[k][2] = tris[o + k * 3 + 2];
      }
      let L;
      if (cachedLights) {
        _L[0] = cachedLights[t * 3]; _L[1] = cachedLights[t * 3 + 1]; _L[2] = cachedLights[t * 3 + 2];
        L = _L;
      } else L = mmRuntime.lightAt(_nrm, region);
      _opt.alpha = alphas[ci]; _opt.bias = opt.bias; _opt.noedge = opt.noedge; _opt.base = opt.base;
      mmRuntime.pushFace(_pts, _nrm, cols[ci], L, _opt);
    }
    mmRuntime.MODEL_STATS.tris += model.tris;
    return true;
  }

  // ---------- أشخاص: موديل قريب + إكسسوارات إجرائية فوقه ----------
  const SHOPPER_RECOLOR = (P) => ({
    '176,160,206': P.shirt, '240,196,160': P.skin, '70,90,140': P.pants,
    '60,42,32': P.hair, '194,66,56': P.stripe || P.inner || P.shirt,
    '36,36,40': P.shoe,
  });
  const CASHIER_RECOLOR = (P) => ({
    '118,190,72': P.shirt, '196,140,100': P.skin, '150,70,40': P.hair,
  });

  // v2-25 phase4: crossfade state per person (seed-keyed; P objects are
  // rebuilt every frame by callers, so identity cannot live on P itself).
  const _animBlend = new Map();
  function drawModelPerson(P, LOD) {
    if (!mmRuntime.MODELS_ON) return false;
    // LOD by quality preset: low keeps models close-only (weak devices),
    // medium/high extend the model to LOD1 so the body does not swap
    // abruptly at 5.2m, ultra keeps the model at every distance.
    const preset = (mmRuntime.gfx && mmRuntime.gfx.preset) || 'auto';
    const maxLod = preset === 'ultra' ? 2 : preset === 'low' ? 0 : 1;
    if (LOD > maxLod) return false;
    ensureDecoded();
    // هويات بصرية الموديل ما يعرفش يعملها (فستان/مسن/عصاية): تفضل إجرائية.
    // phase4 adds kid (head proportion headS) and bald (model has hair):
    // procedural keeps their identity at every distance, no sudden swap.
    if (P.style === 'dress' || P.elder || P.cane ||
        P.hairStyle === 'bald' || (P.headS || 1) > 1.1) return false;
    const w = P.w || {};
    const mv = w.mv !== undefined ? w.mv : (P.moving ? 1 : 0);
    const t = P.t || 0, seed = P.seed || 0;
    let anim = P.animHint || null, animB = null, wB = 0;
    if (!anim) {
      if ((w.reach || 0) > 0.5) anim = 'Pick';
      else if ((w.off || 0) > 0.5) anim = P.staff ? 'Scan' : 'Pay';
      else if ((w.wave || 0) > 0.5) anim = 'Wave';
      else if (mv > 0.5) anim = (w.car || 0) > 0.5 ? 'Carry' : 'Walk';
      else if ((w.ang || 0) > 0.5 || (w.hold || 0) > 0.5) anim = 'Wait';
      else anim = 'Idle';
    }
    // Talk (phase4): queue/counter conversation weight from animTick, or a
    // waiting customer who is not angry; never overrides work animations.
    if ((anim === 'Wait' || anim === 'Idle') && (w.talk || 0) > 0.5 && P.mood !== 'angry') anim = 'Talk';
    // مزج وقوف/مشي بحسب وزن الحركة الفعلي بدل القفز بين الحركتين
    if ((anim === 'Walk' || anim === 'Idle') && mv > 0.03 && mv < 0.97) {
      animB = anim === 'Walk' ? 'Idle' : 'Walk';
      wB = anim === 'Walk' ? 1 - mv : mv;
    }
    const cyc = (name) => {
      const d = MODELS.shopper.anims[name] ? MODELS.shopper.anims[name].duration : 1;
      return (P.phase || 0) / (2 * Math.PI) * d;
    };
    const movingAnim = anim === 'Walk' || anim === 'Run' || anim === 'PushCart' || anim === 'Carry';
    const time = movingAnim ? cyc(anim) : t + seed;
    let timeB = animB === 'Walk' ? cyc('Walk') : t + seed;
    // Crossfade on any animation change (0.28s) instead of a hard pose jump.
    // Walk/Idle weight blending above already covers locomotion, so only
    // blend when that path is not active.
    if (!animB) {
      const bkey = (P.modelKind || 'shopper') + '|' + seed;
      const prev = _animBlend.get(bkey);
      if (!prev || prev.anim !== anim) {
        if (prev && prev.anim && MODELS.shopper.anims[prev.anim]) {
          _animBlend.set(bkey, { anim, from: prev.anim, t0: t });
        } else _animBlend.set(bkey, { anim, from: null, t0: t });
        if (_animBlend.size > 256) _animBlend.clear();
      }
      const cur = _animBlend.get(bkey);
      if (cur && cur.from && t - cur.t0 < 0.28) {
        animB = cur.from; wB = 1 - Math.max(0, (t - cur.t0) / 0.28);
        timeB = (animB === 'Walk' || animB === 'Run' || animB === 'PushCart' || animB === 'Carry')
          ? cyc(animB) : t + seed;
      }
    }
    P = Object.assign({ x: 0, z: 0, yaw: 0 }, P);
    const s = P.scale || 1, ms = 1.18 * s;   // 1.43م × 1.18 ≈ 1.69م
    const kind = P.modelKind === 'cashier' ? 'cashier' : 'shopper';
    const ok = drawModel(kind, P.x, P.hop || 0, P.z, P.yaw,
      ms * (P.build || 1), ms, ms,
      { anim, time, animB, timeB, wB, cacheId: kind + P.shirt + P.skin + P.pants + P.hair + P.shoe,
        recolor: kind === 'cashier' ? CASHIER_RECOLOR(P) : SHOPPER_RECOLOR(P),
        region: mmRuntime.regionLight(P.x) });
    if (!ok) return false;
    mmRuntime.MODEL_STATS.persons++;

    // إكسسوارات/حاجات في الإيد: إجرائية فوق الموديل عشان تفضل مقروءة وظيفيًا
    const yaw = P.yaw, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const LP = (lx, ly, lz) => [P.x + (lx * cy + lz * sy) * s, ly * s + (P.hop || 0),
      P.z + (-lx * sy + lz * cy) * s];
    const box = (lx, ly, lz, sx, sy2, sz, col, o) =>
      mmRuntime.boxR(...LP(lx, ly, lz), sx * s, sy2 * s, sz * s, yaw, 0, 0, col,
        o || { region: mmRuntime.regionLight(P.x) });
    if (P.apron) { box(0, 1.02, 0.145, 0.34, 0.52, 0.03, P.apron); box(0, 0.92, 0.165, 0.16, 0.1, 0.014, '#efe4cf'); }
    if (P.tag) box(0.1, 1.22, 0.16, 0.07, 0.04, 0.012, '#fff');
    if (P.cap) { box(0, 1.63, -0.01, 0.36, 0.11, 0.36, P.cap); box(0, 1.59, 0.24, 0.27, 0.03, 0.17, P.cap); }
    if (P.glasses) box(0, 1.47, 0.235, 0.3, 0.045, 0.02, '#2c2c34');
    if (P.bag) { box(-0.36, 0.82, 0.02, 0.1, 0.24, 0.22, P.bag); box(0, 1.12, 0.14, 0.025, 0.5, 0.02, '#4a3b2a'); }
    if (P.pack) box(0, 1.14, -0.26, 0.32, 0.38, 0.15, P.pack, { region: mmRuntime.regionLight(P.x), grad: true });
    // ---- phase4 identity overlays: real variety beyond recolor ----
    // Hair silhouette per hairStyle (model hair is one shape), clothing
    // construction per style, beard and face expression at close range.
    // All procedural boxes over the model; recolor palette untouched.
    if (LOD === 0) {
      const hs = P.hairStyle || 'short', hairC = P.hair || '#1b1b1b';
      if (hs === 'bun') box(0, 1.685, -0.13, 0.13, 0.12, 0.13, hairC);
      else if (hs === 'pony') { box(0, 1.62, -0.22, 0.13, 0.13, 0.13, hairC);
        box(0, 1.34, -0.27, 0.11, 0.42, 0.11, hairC); }
      else if (hs === 'long') { for (const sd of [-1, 1]) box(0.19 * sd, 1.28, -0.05, 0.09, 0.5, 0.2, hairC);
        box(0, 1.3, -0.19, 0.34, 0.52, 0.08, hairC); }
      else if (hs === 'bob') { for (const sd of [-1, 1]) box(0.2 * sd, 1.42, -0.02, 0.09, 0.3, 0.24, hairC); }
      else if (hs === 'curly' || hs === 'afro') {
        const rr = hs === 'afro' ? 0.24 : 0.19;
        for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283;
          box(Math.cos(a) * rr, 1.66 + Math.sin(a * 2) * 0.03, Math.sin(a) * rr - 0.03, 0.15, 0.14, 0.15, hairC); } }
      else if (hs === 'buzz') box(0, 1.665, -0.02, 0.34, 0.07, 0.34, hairC);
      else if (hs === 'sidepart') box(-0.07, 1.7, 0.08, 0.24, 0.08, 0.2, hairC);
      if (P.beard) { box(0, 1.335, 0.17, 0.24, 0.16, 0.1, hairC);
        box(0, 1.42, 0.225, 0.16, 0.04, 0.04, hairC); }
      const st = P.style || 'tee';
      if (st === 'stripe') { for (let k = 0; k < 3; k++)
        box(0, 0.92 + k * 0.16, 0.165, 0.4, 0.05, 0.03, P.stripe || '#f4efe2'); }
      else if (st === 'jacket') { box(0, 1.08, 0.17, 0.16, 0.46, 0.03, P.inner || '#f4efe2');
        box(0, 1.08, 0.19, 0.025, 0.46, 0.02, '#2b2b30');
        for (const sd of [-1, 1]) box(0.15 * sd, 1.3, 0.13, 0.12, 0.07, 0.12, P.shirt); }
      else if (st === 'hoodie') { box(0, 1.42, -0.2, 0.3, 0.16, 0.14, P.shirt);
        box(0, 0.94, 0.17, 0.24, 0.12, 0.03, P.shirt);
        for (const sd of [-1, 1]) box(0.05 * sd, 1.18, 0.19, 0.02, 0.16, 0.02, '#f4efe2'); }
      else if (st === 'vest') { for (const sd of [-1, 1])
        box(0.13 * sd, 1.1, 0.165, 0.14, 0.44, 0.03, P.apron || '#2a9d8f'); }
      else if (st === 'shorts') { for (const sd of [-1, 1])
        box(0.11 * sd, 0.42, 0.02, 0.17, 0.3, 0.2, P.skin); }
      // face expression: brows + mouth (angry / happy / talking)
      if (P.mood === 'angry' || P.mood === 'happy' || anim === 'Talk') {
        for (const sd of [-1, 1])
          box(0.085 * sd, 1.545, 0.235, 0.11, 0.025, 0.02, hairC);
        const mo = anim === 'Talk' ? 0.035 + 0.03 * Math.abs(Math.sin(t * 9 + seed))
          : P.mood === 'happy' ? 0.045 : 0.02;
        box(0, 1.375, 0.24, P.mood === 'happy' ? 0.11 : 0.08, mo, 0.02,
          P.mood === 'angry' ? '#5b2b2b' : '#8c4a45');
      }
    }
    if (P.basketOn && (w.hold || 0) > 0.35) {
      const bp = LP(0, 0.62, 0.36);
      drawModel('basket', bp[0], bp[1], bp[2], yaw, 1.05 * s, 1.05 * s, 1.05 * s,
        { region: mmRuntime.regionLight(P.x), cacheId: 'basket' + (P.basketCol || ''), recolor: { '220,36,24': P.basketCol || '#d9a441' } });
      const bs = P.basket || [];
      for (let b = 0; b < Math.min(3, bs.length); b++) {
        const it = mmRuntime.ITEMS[mmRuntime.IDX[typeof bs[b] === 'string' ? bs[b] : bs[b].id]];
        if (it) box(-0.11 + b * 0.11, 1.06, 0.36, 0.1, 0.14, 0.1, it.color, { region: mmRuntime.regionLight(P.x), grad: true });
      }
    }
    if (P.carry && (w.car || 0) > 0.3) {
      const it = mmRuntime.ITEMS[mmRuntime.IDX[P.carry]];
      box(0, 1.02, 0.38, 0.36, 0.3, 0.3, '#c8955a', { region: mmRuntime.regionLight(P.x), grad: true });
      if (it) box(0, 1.02, 0.535, 0.26, 0.18, 0.012, it.color);
      box(0, 1.185, 0.38, 0.37, 0.035, 0.31, '#a97b47');
    }
    if (P.offerItem && (w.off || 0) > 0.4) {
      const oi = P.offerItem;
      const oc = oi === 'cash' ? '#8fcf88' : oi === 'card' ? '#2b4c8c' :
        oi === 'wallet' ? '#222831' : oi === 'item' ? (P.offerCol || '#e4572e') : null;
      if (oc) box(0.26, 1.02, 0.44, oi === 'item' ? 0.1 : 0.12,
        oi === 'item' ? 0.14 : 0.075, oi === 'item' ? 0.1 : 0.012, oc,
        { region: mmRuntime.regionLight(P.x), bias: -0.05 });
    }
    return true;
  }

  // ---------- منتجات: شكل موديل مميز لكل فئة + لون الصنف نفسه ----------
  const CAN_DRINKS = new Set(['cola', 'soda', 'energy', 'malt', 'sparkling', 'tonic', 'sports_drink']);
  function modelProduct(i, x, y, z, k, region) {
    if (!mmRuntime.MODELS_ON) return false;
    const it = mmRuntime.ITEMS[i], col = it.color;
    k = k || 1;
    let key, sx, sy, sz, recolor;
    if (it.id === 'bread') { key = 'bread'; sx = sy = sz = 1.05 * k; recolor = null; }
    else if (it.id === 'apple') { key = 'apple'; sx = sy = sz = 1.5 * k; recolor = null; }
    else if (it.cat === 'drink' && CAN_DRINKS.has(it.id)) {
      key = 'soda_can'; sx = sy = sz = 1.55 * k;
      recolor = { '84,200,222': col };
    } else if (it.cat === 'drink') {
      key = 'milk'; sx = sy = sz = 0.95 * k;
      recolor = { '136,196,232': col };
    } else if (mmRuntime.CANS.has(it.id)) {
      key = 'can'; sx = sy = sz = 1.25 * k;
      recolor = { '214,62,52': col };
    } else if (['chips', 'biscuits', 'popcorn', 'candy', 'choco'].includes(it.id)) {
      key = 'chips'; sx = sy = sz = 0.78 * k;
      recolor = { '238,128,44': col, '246,204,52': '#fff4d6' };
    } else if (it.cat === 'meat') {
      // صينية لحوم/جبن/بيض: علبة مسطحة بلون الصنف على قاعدة فاتحة
      key = 'cereal'; sx = 0.85 * k; sy = 0.38 * k; sz = 1.6 * k;
      recolor = { '246,204,52': col, '238,238,232': '#f3f3f3',
        '214,150,76': col, '214,62,52': '#fff4d6' };
    } else {
      key = 'cereal'; sx = sy = sz = 0.74 * k;
      recolor = { '246,204,52': col, '214,150,76': col, '214,62,52': '#fff4d6' };
    }
    const ok = drawModel(key, x, y, z, 0, sx, sy, sz, { region, recolor, cacheId: 'prod:' + it.id });
    if (ok) mmRuntime.MODEL_STATS.products++;
    return ok;
  }

  // ---------- خانات الرف: العدد المرئي = المخزون الفعلي حرفيًا ----------
  // 3 أرفف × (عمودين × صفين عمق) = 12 = أقصى سعة قسم؛ مخزون قديم أكبر
  // من كده بيكمل صفوف عمق أصغر بدل ما يخفي بضاعة موجودة.
  function shelfSlots(stock) {
    const n = Math.max(0, Math.floor(stock || 0));
    const out = [];
    if (!n) return out;
    // ترتيب خانات ثابت: تحت قدام، تحت ورا، وسط، فوق — الأخذ بينقص من
    // آخر خانة مليانة والتعبئة بتكمل لفوق، من غير ما الباقي يتنقل.
    const rows = Math.ceil(n / 6);            // صفوف عمق لكل رف (2 في السعة العادية)
    const shrink = rows > 2 ? 2 / rows : 1;
    for (let i = 0; i < n; i++) {
      const tier = Math.floor(i / (2 * rows)) % 3;
      const j = i % (2 * rows);
      const c = j % 2, r = Math.floor(j / 2);
      out.push({
        tier,
        dx: (c - 0.5) * 0.27,
        dz: rows === 1 ? 0.10 : (0.5 - r / Math.max(1, rows - 1)) * 0.30 * shrink + 0.02,
        k: shrink,
      });
    }
    return out;
  }

  return {
    init() {
      let on = true;
      try {
        if (typeof location !== 'undefined' && /[?&]models=0\b/.test(location.search)) on = false;
        if (typeof window !== 'undefined' && window.__mmModels === false) on = false;
      } catch (e) { /* بيئة اختبار من غير DOM: الافتراضي شغال */ }
      mmRuntime.MODELS_ON = on;
    },
  };
}
