// الرفوف والتجهيز
// Phase 1: لوحة إدارة منفصلة؛ نفس المنطق والأرقام، والتسجيل في index.js بالترتيب الأصلي.
export function shelvesPanel(mmRuntime) {
function shelfQueueHTML() {
    const { syncBays } = mmRuntime;
    syncBays(mmRuntime.g);
    if (!mmRuntime.g.unplaced.length) return '';
    const counts = {};
    mmRuntime.g.unplaced.forEach((b) => { counts[mmRuntime.g.bays[b]] = (counts[mmRuntime.g.bays[b]] || 0) + 1; });
    const refund = mmRuntime.g.unplaced.reduce((a, b) => a + mmRuntime.BAY_TYPES[mmRuntime.g.bays[b]].cost, 0);
    return '<div class="mm-queue"><b>🪵 رفوف مدفوعة مستنية الوضع: ' + mmRuntime.g.unplaced.length + '</b><span>' +
      Object.keys(counts).map((k) => mmRuntime.BAY_TYPES[k].name + ' ×' + counts[k]).join(' · ') + '</span>' +
      (mmRuntime.g.phase === 'playing' ? '<button class="mm-buy" data-fit="resume:0">' + (mmRuntime.holdBay >= 0 ? 'الرف في إيدك' : '▶ كمّل الوضع') + '</button>' : '<span>هتكون في إيدك أول اليوم الجاي</span>') +
      '<button class="mm-btn2" data-fit="refund:0">استرجع غير الموضوع كله · +' + refund + ' ج</button></div>';
  }

function fitHTML(embedded) {   // embedded: جوه قائمة التطوير الموحدة، من غير عنوان مكرر
    const { syncBays, slotItem, icoImg, slotOf } = mmRuntime;
    syncBays(mmRuntime.g);
    const cards = [];
    for (let b = 0; b < mmRuntime.NB; b++) {
      if (!mmRuntime.bayPlaced(mmRuntime.g, b)) continue;
      const bt = mmRuntime.g.bays[b], T = mmRuntime.BAY_TYPES[bt];
      let inner = '';
      for (let sd = 0; sd < 2; sd++) {
        const s2 = b * 2 + sd, it = slotItem(mmRuntime.g, s2);
        if (it) inner += '<div class="mm-fs">' + icoImg(it.id) + '<span>' + it.name + ' · ' + mmRuntime.secOf(mmRuntime.g, s2).stock + ' قطعة' + (mmRuntime.secOf(mmRuntime.g, s2).stock && mmRuntime.secOf(mmRuntime.g, s2).fresh <= 38 ? ' · قرب يبوظ ⚠️' : '') + '</span><button data-fit="rm:' + s2 + '">شيل</button></div>';
        else if (mmRuntime.ui.pick === s2) {
          const cand = mmRuntime.ITEMS.filter((x) => mmRuntime.g.listed[x.id] && x.cat === T.cat);   // أي صنف مناسب في الكتالوج، حتى لو معروض في أقسام تانية
          inner += '<div class="mm-fs pk">' + (cand.length ? cand.map((x) => '<button data-fit="put:' + s2 + ':' + x.id + '">' + x.emoji + ' ' + x.name + '</button>').join('') : '<small>مفيش منتج مناسب · أضف من كتالوج المورد</small>') + '<button data-fit="cancel:0">إلغاء</button></div>';
        } else inner += '<div class="mm-fs"><button data-fit="pick:' + s2 + '">＋ حط منتج</button></div>';
      }
      inner += '<div class="mm-mv"><span>✋ حرّكه بإيدك من المحل</span></div>';
      cards.push('<div class="mm-card can"><div class="mm-ce">' + T.ico + '</div><b>' + T.name + '</b><small style="min-height:0">' + T.info + '</small>' + inner + '</div>');
    }
    const buyCards = Object.keys(mmRuntime.BAY_TYPES).map((k) => {
      const n = mmRuntime.cleanQty(mmRuntime.ui.shelfQty[k]), tot = n * mmRuntime.BAY_TYPES[k].cost;
      return '<div class="mm-card"><div class="mm-ce">' + (k === 'shelf' ? '🪵' : '❄️') + '</div><b>' + mmRuntime.BAY_TYPES[k].ico + ' ' + mmRuntime.BAY_TYPES[k].name + (k === 'shelf' ? ' خشب' : ' ستانلس وزجاج') + '</b><small>' + mmRuntime.BAY_TYPES[k].info + ' · ' + mmRuntime.BAY_TYPES[k].cost + ' ج للرف</small>' +
        '<div class="mm-qty mm-shelfqty"><button data-shelfstep="' + k + '" data-d="-1">−</button><input data-shelfqty="' + k + '" inputmode="numeric" autocomplete="off" aria-label="عدد ' + mmRuntime.BAY_TYPES[k].name + '" value="' + n + '"><button data-shelfstep="' + k + '" data-d="1">+</button><button class="alt" data-shelfstep="' + k + '" data-d="5">+5</button><button class="alt" data-shelfstep="' + k + '" data-d="10">+10</button></div>' +
        '<small data-shelftotal="' + k + '" style="min-height:0">الإجمالي ' + tot + ' ج' + (tot > mmRuntime.g.coins ? ' · فلوسك مش كفاية' : '') + '</small>' +
        '<button class="mm-buy" data-fit="buy:' + k + '">🪙 اشتري وحطها في المحل</button></div>';
    }).join('');
    let emptySecs = 0; for (let b = 0; b < mmRuntime.NB; b++) if (mmRuntime.bayPlaced(mmRuntime.g, b)) for (let sd = 0; sd < 2; sd++) if (!slotItem(mmRuntime.g, b * 2 + sd)) emptySecs++;
    return (embedded ? '' : mmRuntime.simpleHead('🏪 الرفوف', 'اشتري رفوف، وحط أي منتج مناسب في أي قسم فاضي.', [
      ['رفوفك', cards.length, ''], ['أقسام فاضية', emptySecs, emptySecs ? 'good' : ''], ['مستنية تتحط', mmRuntime.g.unplaced.length, mmRuntime.g.unplaced.length ? 'bad' : 'good']])) +
      shelfQueueHTML() + '<div class="mm-sec">اشتري رف جديد</div><div class="mm-ups mm-shelfbuy">' + buyCards + '</div><div class="mm-sec">رفوفك اللي في المحل (' + cards.length + ')</div><div class="mm-ups mm-shelfcards" style="flex-wrap:wrap">' + cards.join('') + '</div>' +
      mmRuntime.simpleFold('إزاي الرفوف بتشتغل؟', '<div class="mm-chip">كل رف أو تلاجة قسمين. أي منتج مناسب ينفع في أي قسم فاضي، وينفع يتكرر في كذا مكان.</div><div class="mm-chip">تقدر ترص بإيدك من الكرتونة على طول. ولو شلت منتج من قسم، بضاعته ترجع المخزن.</div><div class="mm-chip">الرف الخشب للناشف، وتلاجة المشروبات للمشروبات واللبن، وتلاجة اللحوم للحوم والجبن.</div>');
  }

  return { shelfQueueHTML, fitHTML };
}
