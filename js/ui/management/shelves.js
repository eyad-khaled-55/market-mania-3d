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

function fitHTML() {
    const { syncBays, slotItem, icoImg, slotOf } = mmRuntime;
    syncBays(mmRuntime.g);
    const cards = [];
    for (let b = 0; b < mmRuntime.NB; b++) {
      if (!mmRuntime.bayPlaced(mmRuntime.g, b)) continue;
      const bt = mmRuntime.g.bays[b], T = mmRuntime.BAY_TYPES[bt];
      let inner = '';
      for (let sd = 0; sd < 2; sd++) {
        const s2 = b * 2 + sd, it = slotItem(mmRuntime.g, s2);
        if (it) inner += '<div class="mm-fs">' + icoImg(it.id) + '<span>' + it.name + ' · ' + mmRuntime.secOf(mmRuntime.g, s2).stock + '/' + mmRuntime.capOf(mmRuntime.g) + (mmRuntime.secOf(mmRuntime.g, s2).stock ? ' · طازة ' + Math.round(mmRuntime.secOf(mmRuntime.g, s2).fresh) + '%' : '') + '</span><button data-fit="rm:' + s2 + '">✕</button></div>';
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
        '<button class="mm-buy" data-fit="buy:' + k + '">🪙 اشتري الكمية وحطها ورا بعضها</button></div>';
    }).join('');
    return '<div class="mm-tip">🗄️ مفيش مكان ثابت لأي صنف: كل وحدة قسمين مستقلين، وأي صنف مناسب لنوعها ينفع في أي قسم فاضي ويتكرر في أقسام ورفوف كتير، وكل قسم له مخزونه وصلاحيته · تقدر ترص بإيدك من الكرتونة على طول من غير ما تجهّز هنا، وهنا بديل للإدارة · شيل قسم بيرجّع بضاعة القسم ده بس للمخزن</div>' +
      '<div class="mm-tip">🪵 مفيش عدد رفوف محدود · اشتري أي كمية تقدر تدفعها، الأول ييجي في إيدك واللي بعده تلقائيًا بعد كل وضع · تقدر توقف وترجع تكمل من هنا من غير دفع تاني · الحدود الطبيعية بس: المساحة والتصادم وعدم سد باب أو طابور</div>' +
      shelfQueueHTML() + '<div class="mm-ups">' + buyCards + '</div><div class="mm-sec">رفوفك الموضوعة (' + cards.length + ')' + (mmRuntime.g.unplaced.length ? ' · مستنية الوضع (' + mmRuntime.g.unplaced.length + ')' : '') + '</div><div class="mm-ups" style="flex-wrap:wrap">' + cards.join('') + '</div>';
  }

  return { shelfQueueHTML, fitHTML };
}
