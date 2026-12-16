// طلبات الأونلاين والتوصيل.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_online(mmRuntime) {
  mmRuntime.v2MakeOnline = v2MakeOnline;
  mmRuntime.v2ReturnOnline = v2ReturnOnline;
  mmRuntime.v2OnlineAction = v2OnlineAction;
  mmRuntime.v2Collect = v2Collect;
  mmRuntime.v2Deliver = v2Deliver;

function v2MakeOnline(force) {
    const { ensureV2, v2Pick, snd, toast } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    if (!mmRuntime.g.shopOpen || v.online.length >= 3 || (!force && (mmRuntime.g.tut || mmRuntime.g.closing || mmRuntime.g.timeLeft < 75))) return null;
    const pool = mmRuntime.unlocked().filter((it) => mmRuntime.shelfStock(mmRuntime.g, it.id) > 0);
    if (!pool.length) return null;
    const lines = [], used = new Set(), want = Math.min(pool.length, 2 + (Math.random() < 0.45 ? 1 : 0));
    for (let k = 0; k < want; k++) {
      const it = v2Pick(pool.filter((x) => !used.has(x.id))); if (!it) break;
      // الكمية ما تعدّيش أكبر قسم واحد: الجمع فيزيائي من قسم معيّن
      const mx = Math.max.apply(null, mmRuntime.sectionsOf(mmRuntime.g, it.id).map((s) => mmRuntime.secOf(mmRuntime.g, s).stock));
      const qty = Math.min(mx, 1 + (Math.random() < 0.4 ? 1 : 0));
      used.add(it.id); lines.push({ id: it.id, qty: qty, got: false, sec: mmRuntime.pickSection(mmRuntime.g, it.id, { qty: qty }) });
    }
    if (!lines.length) return null;
    const goods = lines.reduce((s, l) => s + mmRuntime.priceOf(l.id) * l.qty, 0), fee = 8 + lines.length * 2;
    const o = { id: v.onlineSeq++, st: 'pending', left: v.weather === 'rain' ? 135 : 120, payout: Math.round(goods * 1.22) + fee, fee: fee, lines: lines };
    v.online.push(o); snd('ding', 0.8); toast('🛵 طلب أونلاين جديد · افتح كمبيوتر الإدارة واقبله قبل الوقت', 3600);
    return o;
  }

function v2ReturnOnline(o) {
    o.lines.forEach((l) => {
      if (!l.got) return;
      mmRuntime.returnUnits(mmRuntime.g, l.id, l.qty, l.sec, l.fresh); l.got = false;   // لقسمها بصلاحيتها، والفائض للمخزن
    });
  }

function v2OnlineAction(str) {
    const { ensureV2, toast, snd, renderShop } = mmRuntime;
    const v = ensureV2(mmRuntime.g), p = String(str).split(':'), o = v.online.find((x) => x.id === +p[1]);
    if (!o) return;
    if (p[0] === 'accept') {
      if (v.online.some((x) => x.st !== 'pending')) { toast('خلّص الطلب اللي شغال الأول', 2200); return; }
      o.st = 'active'; o.left = Math.max(o.left, 100); toast('🛵 قبلت الطلب · اجمعه من الرفوف وودّيه للمندوب عند الباب', 3600); snd('goal', 0.6);
    } else if (p[0] === 'reject' && o.st === 'pending') {
      v.online = v.online.filter((x) => x !== o); toast('رفضت الطلب من غير عقوبة', 1800);
    }
    renderShop();
  }

function v2Collect(o, line, sec) {
    const { toast, snd, addFloat } = mmRuntime;
    if (!o || !line || line.got) return false;
    // القسم المصوّب عليه، أو قسم السطر لو لسه مكفّي، أو أي قسم واحد مكفّي
    const okSec = (s) => Number.isInteger(s) && mmRuntime.g.slots[s] === line.id && mmRuntime.slotItem(mmRuntime.g, s) && mmRuntime.secOf(mmRuntime.g, s).stock >= line.qty;
    let s2 = okSec(sec) ? sec : okSec(line.sec) ? line.sec : mmRuntime.sectionsOf(mmRuntime.g, line.id).find(okSec);
    if (!Number.isInteger(s2)) { toast('مفيش قسم واحد فيه ' + line.qty + ' ' + mmRuntime.ITEMS[mmRuntime.IDX[line.id]].name + ' · عبّي قسم الأول', 2600); snd('angry', 0.35); return false; }
    const got = mmRuntime.takeSection(mmRuntime.g, s2, line.qty);
    line.sec = s2; line.fresh = got.fresh; line.got = true; snd('shelf', 0.8);
    addFloat(mmRuntime.player.x, 1.9, mmRuntime.player.z, 'طلب: ' + mmRuntime.ITEMS[mmRuntime.IDX[line.id]].name + ' ✓', '#7ee0c0');
    if (o.lines.every((l) => l.got)) { o.st = 'ready'; toast('🛵 الطلب جاهز · سلّمه للمندوب عند الباب', 3200); snd('ding', 0.8); }
    return true;
  }

function v2Deliver(o) {
    const { ensureV2, earnAdd, v2Review, addFloat, snd, toast, checkGoal } = mmRuntime;
    const v = ensureV2(mmRuntime.g);
    if (!o || o.st !== 'ready') return false;
    o.lines.forEach((l) => { mmRuntime.g.cogs += l.qty * mmRuntime.costOf(l.id); mmRuntime.g.sold[l.id] = (mmRuntime.g.sold[l.id] || 0) + l.qty; });
    mmRuntime.g.coins += o.payout; mmRuntime.g.dayCoins += o.payout; mmRuntime.g.served++; earnAdd(o.payout); v.stats.onlineDone++;
    v.online = v.online.filter((x) => x !== o); v2Review(o.left > 35 ? 0.07 : 0.035, 'الدليفري وصل في معاده');
    addFloat(mmRuntime.V2_RIDER[0], 2.1, mmRuntime.V2_RIDER[1], 'دليفري +' + o.payout, '#ffd166'); snd('coin');
    toast('🛵 اتسلّم الطلب · +' + o.payout + ' ج', 3000); checkGoal();
    return true;
  }

  return {
    init() {

    },
  };
}
