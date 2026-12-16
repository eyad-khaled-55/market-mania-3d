// الكتالوج
// Phase 1: لوحة إدارة منفصلة؛ نفس المنطق والأرقام، والتسجيل في index.js بالترتيب الأصلي.
export function catalogPanel(mmRuntime) {
function whereIs(id) {
    const ss = mmRuntime.sectionsOf(mmRuntime.g, id);
    return !ss.length ? 'مش معروض · اطلبه وحط كرتونته بإيدك في أي قسم مناسب، أو من 🏪 تجهيز المحل'
      : 'معروض في ' + ss.length + (ss.length === 1 ? ' قسم' : ' أقسام') + ' · على الرفوف ' + mmRuntime.shelfStock(mmRuntime.g, id); }

function catalogHTML() {
    const { icoImg } = mmRuntime;
    const cf = mmRuntime.ui.cf || 'all';
    const chips = '<div class="mm-subs">' + [['all', 'الكل'], ['dry', 'ناشف'], ['drink', 'مشروبات'], ['meat', 'لحوم']].map((c) => '<button class="mm-sub' + (cf === c[0] ? ' on' : '') + '" data-cf="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>';
    const rows = mmRuntime.ITEMS.filter((it) => cf === 'all' || it.cat === cf).map((it) => {
      const has = !!mmRuntime.g.listed[it.id];
      return '<div class="mm-or"><div class="mm-ce">' + icoImg(it.id) + '</div><div class="mm-oi"><b>' + it.name + ' <span style="opacity:.6;font-weight:600">· ' + mmRuntime.CATN[it.cat] + '</span></b><small>تكلفة ' + it.cost + ' · سعر عادي ' + it.price + '</small><small>' + (has ? '✓ في كتالوجك · ' + whereIs(it.id) : 'رسوم إضافة للكتالوج مرة واحدة') + '</small></div>' +
        (has ? '<div class="mm-step"><span style="font-size:20px">✓</span></div>' : '<div class="mm-step"><button class="mm-buy" data-list="' + it.id + '"' + (mmRuntime.g.coins >= it.list ? '' : ' disabled') + '>🪙 ' + it.list + '</button></div>') + '</div>';
    }).join('');
    const cnt = mmRuntime.ITEMS.filter((it) => mmRuntime.g.listed[it.id]).length;
    return chips + '<div class="mm-tip">' + cnt + ' من ' + mmRuntime.ITEMS.length + ' منتج في كتالوجك · المنتج لازم يتضاف هنا الأول، وبعدين ينطلب على طول وتتحط كرتونته بإيدك في أي قسم مناسب فاضي، أو من تجهيز المحل</div><div class="mm-grid">' + rows + '</div>';
  }

  return { whereIs, catalogHTML };
}
