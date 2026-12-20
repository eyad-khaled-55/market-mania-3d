// الحسابات
// Phase 1: لوحة إدارة منفصلة؛ نفس المنطق والأرقام، والتسجيل في index.js بالترتيب الأصلي.
export function accountsPanel(mmRuntime) {
function rateOf(id) {
    const r = mmRuntime.priceOf(id) / mmRuntime.refOf(id);
    if (r <= 0.8) return ['رخيص جدًا 😍', 'mm-mid2'];
    if (r <= 0.99) return ['رخيص 🙂', 'mm-pos'];
    if (r <= 1.15) return ['سعر مظبوط 👌', 'mm-pos'];
    if (r <= 1.4) return ['غالي شوية 🤨', 'mm-mid2'];
    if (r <= 1.7) return ['غالي · ناس هتمشي 😒', 'mm-neg'];
    return ['غالي جدًا 😡', 'mm-neg'];
  }

// حساب واحد مشترك: ملخص القائمة الموحدة وقسم الحساب بياخدوا نفس الأرقام من هنا.
function accCalc(night) {
    const { fixedCosts, debtSummary } = mmRuntime;
    const f = night ? (mmRuntime.g.fixed || fixedCosts()) : fixedCosts();
    const gross = mmRuntime.g.dayCoins - mmRuntime.g.cogs;
    const net = night ? (mmRuntime.g.net != null && mmRuntime.g.fixed ? mmRuntime.g.net : gross - f.total - mmRuntime.g.loss - mmRuntime.g.extra) : gross - mmRuntime.g.loss - mmRuntime.g.extra;
    const d = debtSummary();
    const expenses = mmRuntime.g.cogs + mmRuntime.g.loss + mmRuntime.g.extra + (night ? f.total : 0);
    return { f, gross, net, d, expenses };
  }

function accSummary(night) {
    const c = accCalc(night);
    return [['دخل النهاردة', mmRuntime.g.dayCoins + ' ج', 'good'], ['مصروف النهاردة', c.expenses + ' ج', ''], [(night ? 'الصافي' : 'ربحك لحد دلوقتي'), (c.net >= 0 ? '+' : '') + c.net + ' ج', c.net >= 0 ? 'good' : 'bad'], ['ديون الموردين', c.d.total + ' ج', c.d.overdue ? 'bad' : '']];
  }

// embedded: جوه قائمة «الحساب والإحصائيات» الموحدة — الملخص بقى بتاع القائمة، فمن غير عنوان مكرر.
function accHTML(night, embedded) {
    const { goalChip, goalText, makeGoal, debtSummary } = mmRuntime;
    const { f, gross, net, d } = accCalc(night);
    const cls = (v) => (v >= 0 ? 'mm-pos' : 'mm-neg');
    const rows = '<div class="mm-pr"><span>💰 مبيعات ' + (night ? 'اليوم' : 'لحد دلوقتي') + '</span><b class="mm-pos">+' + mmRuntime.g.dayCoins + '</b></div>' +
      '<div class="mm-pr"><span>📦 تكلفة البضاعة اللي اتباعت</span><b class="mm-neg">-' + mmRuntime.g.cogs + '</b></div>' +
      '<div class="mm-pr sub"><span>ربح المبيعات</span><b class="' + cls(gross) + '">' + (gross >= 0 ? '+' : '') + gross + '</b></div>' +
      (night
        ? '<div class="mm-pr"><span>🏠 إيجار</span><b class="mm-neg">-' + f.rent + '</b></div>' +
          '<div class="mm-pr"><span>💡 كهربا</span><b class="mm-neg">-' + f.power + '</b></div>' +
          '<div class="mm-pr"><span>👷 مرتبات' + (f.wages ? '' : ' (مفيش موظفين)') + '</span><b class="mm-neg">-' + f.wages + '</b></div>' +
          ((mmRuntime.g.walkoutFines || 0) ? '<div class="mm-pr"><span>😡 غرامات كل ٥ زباين زعلانين</span><b class="mm-neg">-' + mmRuntime.g.walkoutFines + '</b></div>' : '') +
          ((mmRuntime.g.loss + mmRuntime.g.extra - (mmRuntime.g.walkoutFines || 0)) ? '<div class="mm-pr"><span>⚡ خسائر وفرق أسعار الموردين/الخصومات وفني</span><b class="' + cls(-(mmRuntime.g.loss + mmRuntime.g.extra - (mmRuntime.g.walkoutFines || 0))) + '">' + (-(mmRuntime.g.loss + mmRuntime.g.extra - (mmRuntime.g.walkoutFines || 0)) >= 0 ? '+' : '') + (-(mmRuntime.g.loss + mmRuntime.g.extra - (mmRuntime.g.walkoutFines || 0))) + '</b></div>' : '')
        : '<div class="mm-pr sub"><span>الإيجار والكهربا والمرتبات (-' + f.total + ') بتتخصم آخر اليوم</span></div>') +
      '<div class="mm-pr net"><span>' + (night ? '✅ صافي الربح' : 'ربح لحد دلوقتي') + '</span><b class="' + cls(net) + '">' + (net >= 0 ? '+' : '') + net + ' ج</b></div>';
    const tips = [];
    mmRuntime.g.evLog.forEach((t) => tips.push(t));
    if (mmRuntime.g.thefts) tips.push('🕵️ حرامي سرق ' + mmRuntime.g.thefts + ' مرة · وظّف أمن الباب أو امسكه بنفسك');
    if (mmRuntime.g.caught) tips.push('💪 مسكت ' + mmRuntime.g.caught + ' حرامي النهاردة');
    if (mmRuntime.g.tips) tips.push('💝 بقشيش النهاردة: ' + mmRuntime.g.tips + ' ج');
    if (night && mmRuntime.g.rescued) tips.push('🤝 البضاعة والفلوس خلصوا · أهلك ساعدوك بـ ' + mmRuntime.g.rescued + ' ج');
    if (mmRuntime.g.refused >= 2) tips.push('💸 ' + mmRuntime.g.refused + ' زبون مشوا عشان السعر غالي · جرب تنزّل شوية');
    if (mmRuntime.g.stockouts >= 2) tips.push('📭 ' + mmRuntime.g.stockouts + ' زبون مالقوش حاجتهم · اطلب كراتين أكتر');
    if (night && net < 0) tips.push('📉 خسران النهاردة · غلّي شوية أو قلل مصاريفك');
    const lw = mmRuntime.lowItems();
    if (lw.length) tips.push('⚠️ قربت تخلص: ' + lw.map((it) => it.name).join('، '));
    if (mmRuntime.stockValue() > 220) tips.push('🧊 معاك بضاعة كتير بـ ' + mmRuntime.stockValue() + ' ج · فلوسك واقفة فيها');
    const stats = goalChip(night) + (night ? '<div class="mm-chip">🎯 هدف بكرة: ' + goalText(makeGoal(mmRuntime.g.day + 1)) + ' · مكافأة ' + makeGoal(mmRuntime.g.day + 1).reward + ' ج</div>' : '') + '<div class="mm-chip">🧍 خدمت <b>' + mmRuntime.g.served + '</b> · 😡 مشيوا زعلانين <b>' + mmRuntime.g.walkouts + '</b> · للمجموعة الجاية <b>' + (mmRuntime.g.walkouts % mmRuntime.CONFIG.walkoutGroup) + '/' + mmRuntime.CONFIG.walkoutGroup + '</b> · غرامات <b>' + (mmRuntime.g.walkoutFines || 0) + ' ج</b> · مفيش قفل أو إعادة</div>' +
      '<div class="mm-chip">🪙 الخزنة <b>' + mmRuntime.g.coins + '</b> ج · 📦 بضاعة معاك بـ <b>' + mmRuntime.stockValue() + '</b> ج</div>' +
      (debtSummary().total ? '<div class="mm-chip">🧾 ديون موردين <b>' + debtSummary().total + ' ج</b>' + (debtSummary().overdue ? ' · متأخر ' + debtSummary().overdue + ' ج والعقود واقفة' : '') + '</div>' : '') +
      (mmRuntime.g.orders.length ? '<div class="mm-chip">🚚 طلبية في الطريق' + (night ? ' · هتوصل أول اليوم' : '') + '</div>' : '') +
      tips.slice(0, 4).map((t) => '<div class="mm-tip">' + mmRuntime.v2Esc(t) + '</div>').join('');
    const head = embedded ? '' : mmRuntime.simpleHead('🧮 حساب النهاردة', night ? 'ده ملخص اليوم كله.' : 'ده اللي حصل لحد دلوقتي، والإيجار والمرتبات آخر اليوم.', accSummary(night));
    return head + (d.overdue ? '<div class="mm-alert">⛔ منهم ' + d.overdue + ' ج متأخرة، وعقود المورد ده واقفة لحد ما تدفع.</div>' : '') +
      tips.slice(0, 2).map((t) => '<div class="mm-tip">' + mmRuntime.v2Esc(t) + '</div>').join('') +
      mmRuntime.simpleFold('التفاصيل: ليه الرقم ده؟', '<div class="mm-acc"><div class="mm-pnl">' + rows + '</div><div class="mm-st">' + stats + '</div></div>');
  }

  return { rateOf, accHTML, accSummary };
}
