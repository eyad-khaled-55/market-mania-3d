// العمال
// Phase 1: لوحة إدارة منفصلة؛ نفس المنطق والأرقام، والتسجيل في index.js بالترتيب الأصلي.
export function workersPanel(mmRuntime) {
function staffHTML() {
    const { projectedRoster, staffCap, pendingList, cashierStations } = mmRuntime;
    const proj = projectedRoster(), stars = (n) => '⭐'.repeat(n >= 1.6 ? 3 : n >= 1.25 ? 2 : 1);
    const coming = pendingList().filter((e) => e.kind === 'staffAdd');
    const wages = (mmRuntime.g.roster || []).reduce((a, w) => a + mmRuntime.workerCand(w).wage, 0);
    const capH = mmRuntime.simpleHead('👥 التوظيف', 'شوف مين شغال، ووظّف اللي ناقصك. الجديد ييجي بكرة.', [
      ['شغالين دلوقتي', mmRuntime.staffCount() + ' من ' + staffCap(), ''], ['جايين بكرة', coming.length ? coming.map((e) => mmRuntime.CONFIG.cands[e.role][e.level-1].n).join('، ') : 'مفيش', ''], ['مرتبات اليوم', wages + ' ج', '']]);
    const jobs = { restock: 'بيرص البضاعة على الرفوف', cashier: 'بيحاسب الزباين', door: 'بيحمي الباب ويمسك الحرامية', organizer: 'بينقل الكراتين للمخزن' };
    return capH + Object.keys(mmRuntime.CONFIG.staff).map((k) => {
      const S = mmRuntime.CONFIG.staff[k], cur = mmRuntime.workers(k), adds = pendingList().filter((e) => e.kind === 'staffAdd' && e.role === k);
      const fires = new Set(pendingList().filter((e) => e.kind === 'staffFire').map((e) => e.uid));
      const stationFull = k === 'cashier' && proj.filter((w) => w.role === k).length >= cashierStations();
      const hasType = proj.filter((w) => w.role === k).length > 0;
      const typeLocked = mmRuntime.stageOf(mmRuntime.g) < 1 && hasType;
      const people = '<div class="mm-worker">' + (cur.length || adds.length ? cur.map((w) => '<span>' + mmRuntime.workerCand(w).e + ' ' + mmRuntime.workerLabel(w) + ' · ' + mmRuntime.workerCand(w).wage + ' ج' + (fires.has(w.uid) ? ' · هيمشي بكرة' : mmRuntime.runMode === 'daily' ? '' : ' <button data-fire="' + w.uid + '">سرّحه' + (mmRuntime.runMode === 'story' ? ' من بكرة' : '') + '</button>') + '</span>').join('') +
        adds.map((e) => '<span>⏳ ' + mmRuntime.CONFIG.cands[k][e.level-1].n + ' #' + e.uid + ' هييجي بكرة</span>').join('') : '<span>مفيش حد في النوع ده</span>') + '</div>';
      const cards = mmRuntime.CONFIG.cands[k].map((c, i) => {
        const act = mmRuntime.runMode === 'daily' ? '<span class="mm-done">تصفح بس</span>'
          : stationFull ? '<span class="mm-done">المحطات كاملة</span>'
          : typeLocked ? '<span class="mm-done">وسع المحل الأول عشان تزود من نفس النوع</span>'
          : proj.length >= staffCap() ? '<span class="mm-done">المحل ضيق · وسّعه</span>'
          : '<button class="mm-hire" data-hire="' + k + ':' + (i + 1) + '">＋ وظّف' + (hasType ? ' واحد كمان' : '') + (mmRuntime.runMode === 'story' ? ' · ييجي بكرة' : '') + '</button>';
        return '<div class="mm-card"><div class="mm-ce">' + c.e + '</div><b>' + c.n + '</b><small>' + c.d + '</small><small style="min-height:0">' + stars(c.sk) + ' · <b>' + c.wage + ' ج</b>/يوم</small>' + act + '</div>';
      }).join('');
      const note = k === 'cashier' ? ' · حد حقيقي ' + cashierStations() + ' محطة: الرئيسي' + (mmRuntime.lvl(mmRuntime.g,'till2') ? ' + التاني' : ' بس لحد ما تشتري التاني') + '، وانت ليك الأولوية على الرئيسي' : '';
      return '<div class="mm-sec">' + S.emoji + ' ' + S.name + ' (' + cur.length + ') <small>· ' + (jobs[k] || S.info) + '</small></div>' + people + '<div class="mm-ups">' + cards + '</div>';
    }).join('') + mmRuntime.simpleFold('التفاصيل: السعة والكاشير', '<div class="mm-chip">قبل أول توسعة: شخص واحد من كل نوع، وبعد ما توسّع تقدر تزود من نفس النوع.</div><div class="mm-chip">المحل يستحمل ' + staffCap() + ' موظف دلوقتي، وكل ما توسّع يستحمل أكتر.</div><div class="mm-chip">الكاشير: عندك ' + cashierStations() + ' محطة' + (mmRuntime.lvl(mmRuntime.g,'till2') ? ' (الرئيسية والتانية)' : ' (الرئيسية بس لحد ما تشتري التانية)') + '، وانت ليك الأولوية على الرئيسية.</div><div class="mm-chip">الموظف الجديد ييجي بكرة، ومرتبه ما يتخصمش النهاردة.</div>');
  }

  return { staffHTML };
}
