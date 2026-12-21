// واجهات الأونلاين والحي والتخصيص.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_townUi(mmRuntime) {
  mmRuntime.v2OnlineHTML = v2OnlineHTML;
  mmRuntime.v2TownHTML = v2TownHTML;
  mmRuntime.v2StyleHTML = v2StyleHTML;
  mmRuntime.v2StyleAction = v2StyleAction;
  mmRuntime.v2ConsAim = v2ConsAim;

function v2OnlineHTML() {
    const { ensureV2 } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    if (!v.online.length) return mmRuntime.simpleHead('🛵 طلبات أونلاين', 'مفيش طلبات دلوقتي. الطلبات بتيجي أثناء اليوم.', [
      ['اتسلّم قبل كده', v.stats.onlineDone, 'good'], ['ضاع', v.stats.onlineLost, v.stats.onlineLost ? 'bad' : 'good']]) + '<div class="mm-tip">لما ييجي طلب: اقبله، اجمع الأصناف من الرفوف، وسلّمه للمندوب عند الباب.</div>';
    return mmRuntime.simpleHead('🛵 طلبات أونلاين', 'اقبل الطلب، اجمع الأصناف، وسلّمه للمندوب عند الباب.', [
      ['طلبات مستنية', v.online.filter((o) => o.st === 'pending').length, ''], ['شغال عليها', v.online.filter((o) => o.st !== 'pending').length, 'good']]) + v.online.map((o) => {
      const lines = o.lines.map((l) => (l.got ? '✅ ' : '⬜ ') + mmRuntime.ITEMS[mmRuntime.IDX[l.id]].name + ' ×' + l.qty + ' (الرفوف ' + mmRuntime.shelfStock(mmRuntime.g, l.id) + ')').join(' · ');
      const act = o.st === 'pending' ? '<button class="mm-buy" data-v2online="accept:' + o.id + '">اقبل الطلب</button> <button class="mm-btn2" data-v2online="reject:' + o.id + '">رفض</button>'
        : o.st === 'ready' ? '<b class="mm-pos">جاهز · سلّمه للمندوب عند الباب 🛵</b>' : '<b class="mm-mid2">شغال · روح للرفوف المعلّمة واجمع الأصناف</b>';
      return '<div class="mm-pnl" style="flex:none"><div class="mm-pr"><span>🛵 هتكسب ' + o.payout + ' ج</span><b>فاضل ' + Math.ceil(o.left) + ' ث</b></div><div>' + lines + '</div><div class="mm-pr sub"><span>منهم رسوم توصيل ' + o.fee + ' ج</span><span>' + act + '</span></div></div>';
    }).join('');
  }

function v2TownHTML() {
    const { ensureV2, v2FreshOf, v2Stars, customerRate, icoImg } = mmRuntime;
    const v = ensureV2(mmRuntime.g), w = mmRuntime.V2_WEATHER[v.weather], s = mmRuntime.V2_SEASONS[v.season];
    const risk = [];   // كل قسم قريب من الانتهاء لوحده؛ الخصم نفسه على سعر الصنف العام
    for (let s2 = 0; s2 < mmRuntime.NS; s2++) { const it = mmRuntime.slotItem(mmRuntime.g, s2), q = mmRuntime.secOf(mmRuntime.g, s2); if (it && q.stock > 0 && q.fresh <= 38) risk.push({ it: it, s: s2, q: q }); }
    // G11: بضاعة مخزن/استلام قربت تنتهي تظهر كمان، مش الرفوف بس
    const poolRisk = [];
    for (const pool of ['store', 'door']) for (const it of mmRuntime.ITEMS) {
      const qty = mmRuntime.g[pool][it.id] || 0, fr = mmRuntime.poolFresh(mmRuntime.g, pool, it.id);
      if (qty > 0 && fr <= 38) poolRisk.push({ it: it, pool: pool, qty: qty, fresh: Math.round(fr) });
    }
    const reviews = v.reviews.slice().reverse().map((r) => '<div class="mm-chip">' + v2Stars(r.s) + ' ' + mmRuntime.v2Esc(r.t) + '</div>').join('') || '<div class="mm-chip">لسه مفيش تقييمات مكتوبة</div>';
    const rate = customerRate();
    const crowd = rate.rate >= 1.15 ? 'زباين أكتر من العادي 👥' : rate.rate <= 0.85 ? 'زباين أقل من العادي' : 'زباين زي العادي';
    const maint = [mmRuntime.g.maint && mmRuntime.g.maint.lamp >= 0 ? 'لمبة بايظة ٢٥ج' : '', mmRuntime.g.maint && mmRuntime.g.maint.belt ? 'سير بطيء ٤٥ج' : '', mmRuntime.g.maint && mmRuntime.g.maint.fridge ? 'تلاجة ٦٠ج' : ''].filter(Boolean);
    return mmRuntime.simpleHead('🌤️ الحي والسمعة', 'سمعتك والجو والمنافس بيأثروا على الزباين.', [
      ['سمعة المحل', v.rep.toFixed(1) + ' من 5 ⭐', v.rep >= 3.5 ? 'good' : 'bad'], ['الزباين النهاردة', crowd, ''], ['محتاج نضافة', v.dirt.length + ' بقعة', v.dirt.length ? 'bad' : 'good'], ['قرب يبوظ', risk.length + ' قسم', risk.length ? 'bad' : 'good']]) +
      '<div class="mm-chip">' + w.ico + ' <b>' + w.name + '</b> · ' + w.note + '</div><div class="mm-chip">' + s.ico + ' <b>' + s.name + '</b> · ' + s.note + '</div>' +
      '<div class="mm-chip">' + (v.rival ? '🏬 المنافس عامل خصم على ' + mmRuntime.CATN[v.rival.cat] + ' · قرّب سعرك منه عشان ما تخسرش زباين' : '🏬 المنافس هادي النهاردة') + '</div>' +
      (maint.length ? '<div class="mm-alert">🔧 محتاج صيانة: ' + maint.join(' · ') + '</div>' : '<div class="mm-okline">🔧 الصيانة: كله سليم ✓</div>') +
      '<div class="mm-sec">صلاحية الرفوف والمخزن</div>' + (poolRisk.length ? '<div class="mm-grid">' + poolRisk.map((r) => '<div class="mm-or low"><div class="mm-ce">' + icoImg(r.it.id) + '</div><div class="mm-oi"><b>' + r.it.name + ' قرب يبوظ</b><small>' + (r.pool === 'store' ? 'في المخزن ' : 'في الاستلام ') + r.qty + ' · صلاحية ' + r.fresh + '</small></div></div>').join('') + '</div>' : '') + (risk.length ? '<div class="mm-grid">' + risk.map((r) => '<div class="mm-or low"><div class="mm-ce">' + icoImg(r.it.id) + '</div><div class="mm-oi"><b>' + r.it.name + ' قرب يبوظ</b><small>في القسم ده ' + r.q.stock + ' · اعمل خصم عشان يتباع بسرعة</small></div><button class="mm-buy" data-v2discount="' + r.it.id + '">خصم</button></div>').join('') + '</div>' : poolRisk.length ? '' : '<div class="mm-tip">✅ مفيش بضاعة قريبة من انتهاء الصلاحية</div>') +
      mmRuntime.simpleFold('التفاصيل: رأي الزباين وليه الزباين كده؟', reviews + '<div class="mm-chip">👥 معدل الزباين ' + Math.round(rate.rate * 100) + '% من العادي · لحد ' + rate.max + ' زبون مع بعض<br>المساحة والسمعة والأسعار هي اللي بتغيّر الرقم ده.</div><div class="mm-chip">🧹 نضّفت ' + v.stats.cleaned + ' بقعة قبل كده</div>');
  }

function v2StyleHTML() {
    const { ensureV2 } = mmRuntime;
    const v = ensureV2(mmRuntime.g), c = v.custom;
    const cards = (kind, obj, cur) => Object.keys(obj).map((k) => {
      const x = obj[k], locked = mmRuntime.g.day < x.day, owned = kind !== 'decor' || c.owned.includes(k);
      const label = cur === k ? 'مستخدم ✓' : locked ? 'يوم ' + x.day : !owned ? '🪙 ' + x.cost : 'اختار';
      return '<div class="mm-card' + (cur === k ? ' can' : locked ? ' max' : '') + '"><div class="mm-ce">' + (x.ico || (kind === 'theme' ? '🎨' : '🧱')) + '</div><b>' + x.name + '</b><small>' + (locked ? 'بيتفتح مع التقدم' : kind === 'decor' && !owned ? 'شراء مرة واحدة' : 'متاح') + '</small><button class="mm-buy" data-v2style="' + kind + ':' + k + '"' + (locked || cur === k || (!owned && mmRuntime.g.coins < x.cost) ? ' disabled' : '') + '>' + label + '</button></div>';
    }).join('');
    return mmRuntime.simpleHead('🎨 ديكور المحل', 'غيّر اسم المحل وألوانه والأرضية.', [['اسم المحل', mmRuntime.v2Esc(c.name), '']]) +
      '<div class="mm-pnl" style="flex:none"><div class="mm-pr"><span>🏪 اسم المحل واليافطة</span></div>' +
      '<div style="display:flex;gap:7px"><input id="mm-v2name" maxlength="24" value="' + mmRuntime.v2Esc(c.name) + '" style="flex:1;min-width:0;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.1);color:#fff;padding:8px;font:800 14px inherit"><button class="mm-buy" data-v2name="1">احفظ الاسم</button></div></div>' +
      '<div class="mm-sec">ألوان اليافطة والمحل</div><div class="mm-ups">' + cards('theme', mmRuntime.V2_THEMES, c.theme) + '</div>' +
      '<div class="mm-sec">الأرضية</div><div class="mm-ups">' + cards('floor', mmRuntime.V2_FLOORS, c.floor) + '</div>';
  }

function v2StyleAction(str) {
    const { ensureV2, snd, writeSave, renderShop } = mmRuntime;
    const v = ensureV2(mmRuntime.g), p = String(str).split(':'), kind = p[0], k = p[1];
    if (kind === 'decor') return;   // الديكور اتشال؛ القديم اتعوّض مرة واحدة في الترحيل
    const obj = kind === 'theme' ? mmRuntime.V2_THEMES : mmRuntime.V2_FLOORS, x = obj[k];
    if (!x || mmRuntime.g.day < x.day) return;
    v.custom[kind] = k; snd('coin', 0.7); if (mmRuntime.g.phase === 'dayEnd') writeSave(); renderShop();
  }

function v2ConsAim(cons) {
    const { ensureV2, slotOf, bayP } = mmRuntime;
    const v = ensureV2(mmRuntime.g), o = v.online.find((x) => x.st !== 'pending');
    if (o && o.st === 'active') o.lines.filter((l) => !l.got).forEach((l) => {
      // G8: الجمع من أقسام متعددة؛ أي قسم فيه بضاعة من الصنف يتصوّب عليه
      mmRuntime.sectionsOf(mmRuntime.g, l.id).filter((s) => mmRuntime.secOf(mmRuntime.g, s).stock > 0).forEach((s) => {
        const cp = bayP(s >> 1, ((s & 1) ? 0.3 : -0.3), 0.95);
        cons(cp[0], 0.9, cp[1], { kind: 'v2collect', pri: 4, minCos: 0.35, id: l.id, sec: s, order: o.id, x: cp[0], z: cp[1], by: 0.85 }, 2.2);
      });
    });
    if (o && o.st === 'ready') cons(mmRuntime.V2_RIDER[0], 1.0, mmRuntime.V2_RIDER[1], { kind: 'v2deliver', pri: 4, order: o.id, x: mmRuntime.V2_RIDER[0], z: mmRuntime.V2_RIDER[1], by: 0.95 }, 2.4);
    v.dirt.forEach((d) => cons(d.x, 0.25, d.z, { kind: 'v2clean', pri: mmRuntime.g.broomHeld ? 4 : 1, minCos: 0.1, dirt: d.id, x: d.x, z: d.z, by: 0.25 }, 1.9));   // البقعة على الأرض: زاوية واسعة، وأولوية وانت شايل المقشة
  }

  return {
    init() {

    },
  };
}
