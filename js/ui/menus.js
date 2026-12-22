// القوائم والبدء والاستمرار والإعدادات.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_menus(mmRuntime) {
  mmRuntime.howTo = howTo;
  mmRuntime.showTutCard = showTutCard;
  mmRuntime.showStart = showStart;
  mmRuntime.confirmPanel = confirmPanel;
  mmRuntime.showSettings = showSettings;
  mmRuntime.resetAll = resetAll;
  mmRuntime.toMenu = toMenu;
  mmRuntime.showPause = showPause;
  mmRuntime.startRun = startRun;
  mmRuntime.continueRun = continueRun;

function howTo() {
    const { setPanel } = mmRuntime;
    setPanel('<h2>❓ طريقة اللعب</h2>' +
      '<div class="mm-list">' +
      '<span>🔴 كل يوم يبدأ مغلق · رص ورتّب وبعدين اقلب يافطة «مفتوح» عند الباب</span>' +
      '<span>💻 اللاب: W قدام · S ورا · A شمال · D يمين (على حسب نظر الكاميرا وبأي لغة كيبورد) · الأسهم فوق/تحت حركة ويمين/شمال لف</span>' +
      '<span>🖱️ دوس مرة واحدة على اللعبة تمسك الماوس، وبعدين حرّكه لوحده من غير أي كليك للنظر يمين وشمال وفوق وتحت · Esc يحرره · E تفاعل · F كاشير/إدارة · R/Q لف الرف</span>' +
      '<span>👥 التوظيف والترقيات مفتوحين في أي وقت من كمبيوتر الإدارة · اللي تشتريه يفضل «هيوصل بكرة» ويتفعل أول اليوم الجديد</span>' +
      '<span>👆 الموبايل: اسحب بصباعك الشمال تتحرك</span>' +
      '<span>👀 اسحب بصباعك اليمين تبص حواليك</span>' +
      '<span>🛠️ كمبيوتر الإدارة شمال غرب المحل · المورد والأسعار والأونلاين، وقائمة واحدة للترقيات والرفوف والتوسعة</span>' +
      '<span>🪵 الرفوف خشب وبوضع حر · اشتري أو شيل رف وحطه في أي مكان ولفّه</span>' +
      '<span>📦 المخزن أوضة ملحقة بباب داخلي في الحيطة الغربية</span>' +
      '<span>📦 رف فضي؟ هات كرتونة من المخزن أو من منطقة الاستلام بره المحل</span>' +
      '<span>🪵 الرفوف والبضاعة الجديدة توصل منطقة الاستلام بره غرب البوابة · شيلها وادخل بيها</span>' +
      '<span>🗄️ مفيش مكان ثابت لأي صنف: كل رف قسمين مستقلين، حط أي صنف مناسب في أي قسم فاضي بإيدك وكرّره في أقسام كتير لو عايز · الرف الخشب للناشف، واللبن والمشروبات لتلاجة العصاير، واللحوم والجبن لتلاجتهم</span>' +
      '<span>🧾 كاشير فيزيائي غرب البوابة · F عنده، دوس المنتجات على السير وأزرار شاشته بنفسك · Esc للخروج</span>' +
      '<span>💸 غالي = زباين تمشي · رخيص = ربح أقل</span>' +
      '<span>🎯 كل يوم له هدف · لو حققته بتاخد مكافأة</span>' +
      '<span>🧮 آخر اليوم: إيجار وكهربا ومرتبات وصافي ربحك</span>' +
      '<span>🕛 اليوم من ١٢ لـ ٩ · وبيخلص لما آخر زبون يمشي</span>' +
      '<span>🛵 طلبات أونلاين من كمبيوتر الإدارة · اجمعها من الرفوف وسلّمها للمندوب</span>' +
      '<span>⭐ سمعتك و🌦️ الطقس والمواسم والمنافس بيغيّروا الزباين والطلب</span>' +
      '<span>🧹 خد المقشة من جنب باب المخزن ونضّف البقع · وصلّح اللمبات والسير والتلاجة لو عطلوا</span>' +
      '<span>😡 كل زبون زعلان بيأثر على السمعة، وكل ٥ في نفس اليوم خصم ١٠٠ جنيه مرة واحدة · المحل ما بيقفلش ومفيش إعادة من الأول</span>' +
      '<span>🧾 وانت على الكاشير العالم بيكمل: الوقت والزباين والعمال والطلبيات شغالين، والزبون اللي بتحاسبه بس صبره محمي لحد ما تخرج</span>' +
      '<span>💾 تقدم القصة بيتحفظ تلقائيًا بعد كل يوم مكتمل في نفس المتصفح والموقع</span>' +
      '<span>🚚 البضاعة بلا حد كراتين أو سعة مخزن: ابحث وفلتر واكتب الكمية أو استخدم +٥/+١٠، والفلوس بس هي الحد</span>' +
      '<span>🪵 الرفوف بلا عدد محدود: اشتري كمية مرة واحدة وحطها ورا بعضها، والمساحة والتصادم والفلوس بس الحدود</span>' +
      '<span>👥 تقدر تشغّل كذا عامل من نفس النوع داخل سعة المحل · الكاشيرين على محطتين حقيقيتين بس، وانت ليك أولوية الكاشير الرئيسي</span>' +
      '<span>🚚 قارن ٣ موردين، كل واحد بسعره، وخد خصم كمية · العقود توصل كل يوم آجل، والتأخير عن الاستحقاق يوقف عقود المورد ده لحد السداد</span>' +
      '</div><button class="mm-btn" id="mm-back">رجوع</button>');
    mmRuntime.box.querySelector('#mm-back').onclick = () => (mmRuntime.g.phase === 'start' ? showStart() : showPause());
  }

// بطاقة التعليم الأولى / المساعدة (مرحلة 5، واجهة بس): ٦ خطوات اختيارية
// قابلة للتخطي. mode: 'first' أول محل جديد، 'help' إعادة فتح من الاستراحة،
// 'info' قراءة من القائمة الرئيسية من غير ما تستهلك أول مرة.
// الحالة في meta.tutSeen (حقل إضافي آمن جنب tutDone): بعد الإكمال/التخطي
// ما تظهرش تاني إلا بطلب اللاعب، واللاعب القديم (متابعة) ما بتظهرلوش أصلًا.
function showTutCard(mode) {
    const { setPanel, hidePanel, saveMeta, toast } = mmRuntime;
    const steps = [
      ['🎮 التحكم', 'لاب: WASD للحركة والماوس للنظر، E تفاعل، F كاشير/إدارة، Esc تحرير الماوس. موبايل: اسحب شمال تتحرك ويمين تبص حواليك.'],
      ['🔴 افتح المحل', 'كل يوم يبدأ مغلق. رصّ ورتّب الأول، وبعدين اقلب يافطة «مفتوح» عند باب الشارع بـ E.'],
      ['🚚 اطلب منتجات', 'من كمبيوتر الإدارة افتح «المورد»، زوّد كراتين بالـ + ودوس «اطلب». المندوب هيوصلها لمنطقة الاستلام بره.'],
      ['📦 عبّي الرفوف', 'خد الكرتونة بـ E وحطها في أي قسم فاضي مناسب: الناشف للرف الخشب، والمشروبات واللحوم لتلاجاتهم.'],
      ['🧾 الكاشير', 'روح للكاشير الفيزيائي ودوس F. دوس كل منتج نفسه على السير، وبعد آخر قطعة اختار الدفع من الشاشة وطلّع الباقي.'],
      ['🌙 إنهاء اليوم', 'اليوم من ١٢ لـ ٩ وبيخلص لما آخر زبون يمشي. شوف حسابك (إيجار وكهربا ومرتبات وصافي)، والحفظ بيتم آخر اليوم.'],
    ];
    const first = mode === 'first', info = mode === 'info';
    setPanel('<section class="mm-tutcard"><h2>🎓 ' + (first ? 'أهلًا بيك في محلك!' : 'التعليم والمساعدة') + '</h2>' +
      '<p class="sub">' + (first ? '٦ خطوات سريعة تخليك تبدأ صح. التعليم اختياري وتقدر تتخطاه في أي وقت.' : '٦ خطوات الأساس: تحكم، فتح، طلب، تعبئة، كاشير، وإنهاء اليوم.') + '</p>' +
      '<div class="mm-tutsteps">' + steps.map((s, i) =>
        '<div class="mm-tutstep"><span class="n">' + (i + 1) + '</span><div><b>' + s[0] + '</b><small>' + s[1] + '</small></div></div>').join('') + '</div>' +
      '<div class="mm-tutbtns">' +
      (info ? '<button class="mm-btn" id="mm-tut-ok">تمام، فهمت</button>'
        : '<button class="mm-btn" id="mm-tut-go">🎓 ' + (first ? 'ابدأ التعليم خطوة بخطوة' : 'ابدأ التعليم من الأول') + '</button>' +
          '<button class="mm-btn2" id="mm-tut-no">' + (first ? 'تخطّي · هلعب لوحدي' : 'إغلاق') + '</button>') +
      '</div>' +
      (first ? '<p class="mm-tutnote">تقدر ترجع للتعليم في أي وقت من زر «🎓 التعليم والمساعدة» في شاشة الاستراحة (⚙️).</p>' : '') +
      '</section>');
    mmRuntime.panel.classList.add('menu');
    const back = () => { if (info || mmRuntime.g.phase !== 'playing') showStart(); else showPause(); };
    const ok = mmRuntime.box.querySelector('#mm-tut-ok');
    if (ok) ok.onclick = back;
    const go = mmRuntime.box.querySelector('#mm-tut-go');
    if (go) go.onclick = () => {
      mmRuntime.meta.tutSeen = true; saveMeta();
      mmRuntime.g.tut = { step: 0, ordered: false, placed: false, priced: false, sold: false };
      mmRuntime.paused = false; hidePanel(); mmRuntime.panel.classList.remove('menu');
    };
    const no = mmRuntime.box.querySelector('#mm-tut-no');
    if (no) no.onclick = () => {
      if (first) {   // التخطي قرار نهائي لحد ما اللاعب يطلب التعليم بنفسه
        mmRuntime.meta.tutSeen = true; mmRuntime.meta.tutDone = true; saveMeta();
        mmRuntime.g.tut = null; mmRuntime.paused = false; hidePanel(); mmRuntime.panel.classList.remove('menu');
        toast('تمام · كمّل يومك، والتعليم موجود في الاستراحة لو احتجته', 3000);
      } else back();
    };
    const f = go || ok; if (f) f.focus();
  }

function showStart() {
    if (mmRuntime.togglePhoto) mmRuntime.togglePhoto(false);   // القائمة الرئيسية: لا تصوير ولا HUD مخفي
    const { loadSave, setPanel, stageRect, achCount, dailyBestToday, showAch, dailyIntro, sandboxIntro } = mmRuntime;
    mmRuntime.paused = false;
    const sd = loadSave();
    const shopNm = sd && sd.v2 && sd.v2.custom && sd.v2.custom.name ? sd.v2.custom.name : '';
    const baysN = sd && sd.bays ? sd.bays.filter(Boolean).length : 0;
    setPanel('<div class="mm-home"><section class="mm-hero"><div class="awn">' + '<i></i>'.repeat(10) + '</div>' +
      '<h1>🛒 ' + mmRuntime.CONFIG.title + '</h1><div class="tag">محل صغير يكبر بجد · رصّ، رتّب، اقلب اليافطة، وبِع</div>' +
      '<div class="goods">🍞 🍎 🥛 🧀 🧃 🍫</div></section>' +
      '<section class="mm-side">' +
      (sd ? '<div class="mm-savecard"><b>🏪 ' + mmRuntime.v2Esc(shopNm || 'محلك المحفوظ') + '</b><small>اليوم ' + sd.day + ' · 🪙 ' + sd.coins + ' جنيه · ' + baysN + ' رفوف' + (sd.r4 === 1 ? ' · مساحة ' + stageRect({ up: sd.up || {} }).area + ' م²' : sd.up && sd.up.floor ? ' · المحل الكامل محفوظ' : '') + (mmRuntime.best ? ' · 🏆 أعلى نتيجة ' + mmRuntime.best : '') + '</small><small>اليوم هيبدأ مغلق لحد ما تقلب اليافطة</small></div>'
          : '<div class="mm-savecard"><b>🏪 محل جديد من الصفر</b><small>بداية ٣٤٢ م² و١٠ توسعات لحد ١٢٠٠، ومخزن ملحق، وكاشير فيزيائي' + (mmRuntime.best ? ' · 🏆 أعلى نتيجة ' + mmRuntime.best : '') + '</small></div>') +
      (sd ? '<button class="mm-btn" id="mm-cont">▶ متابعة · اليوم ' + sd.day + '</button><button class="mm-btn2" id="mm-go">🏪 لعبة جديدة</button>'
          : '<button class="mm-btn" id="mm-go">▶ ابدأ محل جديد</button>') +
      '<div class="mm-row2"><button class="mm-btn2" id="mm-how">❓ طريقة اللعب</button><button class="mm-btn2" id="mm-set">⚙️ الإعدادات</button></div>' +
      '<div class="mm-row2"><button class="mm-btn2" id="mm-ach">🏆 الإنجازات ' + achCount() + '/' + mmRuntime.CONFIG.achievements.length + '</button><button class="mm-btn2" id="mm-daily">📅 التحدي اليومي' + (dailyBestToday() != null ? ' · ' + dailyBestToday() : '') + '</button><button class="mm-btn2" id="mm-sb">🧪 التجربة</button></div>' +
      '<div class="mm-keys">💻 <b>W</b> قدام · <b>S</b> ورا · <b>A</b> شمال · <b>D</b> يمين · نقرة واحدة تمسك الماوس وبعدها النظر بحركته لوحده · <b>Esc</b> تحرير · <b>E</b> تفاعل · <b>F</b> كاشير/إدارة &nbsp;|&nbsp; 👆 أو باللمس</div>' +
      '<button class="mm-btn2" id="mm-tuthelp">🎓 التعليم والمساعدة</button>' +
      '</section></div>');
    mmRuntime.panel.classList.add('menu');
    const b = mmRuntime.box.querySelector('#mm-go');
    b.onclick = () => { if (sd) confirmPanel('تبدأ محل جديد؟', 'المحل المحفوظ (اليوم ' + sd.day + ') هيتمسح.', 'ابدأ محل جديد', startRun, showStart); else startRun(); };
    const c = mmRuntime.box.querySelector('#mm-cont');
    if (c) c.onclick = () => continueRun(sd);
    mmRuntime.box.querySelector('#mm-set').onclick = () => showSettings(showStart);
    mmRuntime.box.querySelector('#mm-how').onclick = howTo;
    mmRuntime.box.querySelector('#mm-tuthelp').onclick = () => showTutCard('info');
    mmRuntime.box.querySelector('#mm-ach').onclick = () => showAch(showStart);
    mmRuntime.box.querySelector('#mm-daily').onclick = dailyIntro;
    mmRuntime.box.querySelector('#mm-sb').onclick = sandboxIntro;
    { const f = mmRuntime.box.querySelector('#mm-cont') || b; if (f) f.focus(); }
  }

function confirmPanel(title, msg, yesTxt, yes, no) {
    const { setPanel } = mmRuntime;
    setPanel('<section class="mm-dialog" role="alertdialog" aria-label="' + title + '"><h2>' + title + '</h2><p>' + msg + '</p><div class="mm-row2"><button class="mm-btn2" id="mm-no">لأ، رجوع</button><button class="mm-btn2 mm-danger" id="mm-yes">' + yesTxt + '</button></div></section>');
    mmRuntime.box.querySelector('#mm-no').onclick = no; mmRuntime.box.querySelector('#mm-yes').onclick = yes;
    mmRuntime.box.querySelector('#mm-no').focus();   // الافتراضي الآمن أولًا للكيبورد
  }

function showSettings(back) {
    const { setPanel, saveMeta, sndSetOn, sndInit, snd } = mmRuntime;
    setPanel('<section class="mm-dialog mm-settings"><h2>⚙️ الإعدادات</h2>' +
      '<div class="mm-set"><span>🔊 الصوت</span><button class="mm-btn2 mm-toggle" id="s-snd" aria-pressed="' + !!mmRuntime.meta.sound + '">' + (mmRuntime.meta.sound ? 'شغال' : 'مقفول') + '</button></div>' +
      '<div class="mm-note">خطوات، كاشير، باب، كراتين، وموسيقى هادية · كلها متولّدة جوه اللعبة</div>' +
      '<div class="mm-set"><span>👀 حساسية النظر</span><input type="range" id="s-sens" aria-label="حساسية النظر" min="40" max="200" value="' + Math.round(mmRuntime.meta.sens * 100) + '"><b id="s-sv">' + mmRuntime.meta.sens.toFixed(1) + '×</b></div>' +
      '<div class="mm-set"><span>🎨 جودة الجرافيك</span><button class="mm-btn2 mm-toggle" id="s-gfx">' + (mmRuntime.GFX_LABELS && mmRuntime.gfx ? mmRuntime.GFX_LABELS[mmRuntime.gfx.preset] : 'تلقائي') + '</button></div>' +
      '<div class="mm-note">منخفضة بتطفي الظلال والانعكاسات خالص · فائقة للأجهزة القوية بس · الإعدادات بتتحفظ تلقائيًا</div>' +
      '<div class="mm-set"><span>🎓 التعليم في المحل الجديد</span><button class="mm-btn2 mm-toggle" id="s-tut" aria-pressed="' + !mmRuntime.meta.tutDone + '">' + (mmRuntime.meta.tutDone ? 'متخطّي' : 'هيشتغل') + '</button></div>' +
      '<div class="mm-row2"><button class="mm-btn2 mm-danger" id="s-reset">🗑️ مسح التقدم</button><button class="mm-btn" id="s-back">رجوع</button></div></section>');
    mmRuntime.panel.classList.add('menu');
    mmRuntime.box.querySelector('#s-snd').onclick = (e) => { mmRuntime.meta.sound = !mmRuntime.meta.sound; saveMeta(); sndSetOn(mmRuntime.meta.sound); sndInit(); if (mmRuntime.meta.sound) snd('ding'); e.target.textContent = mmRuntime.meta.sound ? 'شغال' : 'مقفول'; e.target.setAttribute('aria-pressed', !!mmRuntime.meta.sound); };
    mmRuntime.box.querySelector('#s-sens').oninput = (e) => { mmRuntime.meta.sens = +e.target.value / 100; mmRuntime.box.querySelector('#s-sv').textContent = mmRuntime.meta.sens.toFixed(1) + '×'; saveMeta(); };
    mmRuntime.box.querySelector('#s-tut').onclick = (e) => { mmRuntime.meta.tutDone = !mmRuntime.meta.tutDone; if (!mmRuntime.meta.tutDone) mmRuntime.meta.tutSeen = false; saveMeta(false, true); e.target.textContent = mmRuntime.meta.tutDone ? 'متخطّي' : 'هيشتغل'; e.target.setAttribute('aria-pressed', !mmRuntime.meta.tutDone); };
    const gfxBtn = mmRuntime.box.querySelector('#s-gfx');
    if (gfxBtn) gfxBtn.onclick = (e) => { const order = mmRuntime.GFX_PRESETS || ['auto']; const cur = mmRuntime.gfx ? mmRuntime.gfx.preset : 'auto'; const next = order[(order.indexOf(cur) + 1) % order.length]; mmRuntime.setGfxPreset(next, true); e.target.textContent = mmRuntime.GFX_LABELS[next]; };
    mmRuntime.box.querySelector('#s-back').onclick = back;
    mmRuntime.box.querySelector('#s-reset').onclick = () => confirmPanel('تمسح كل التقدم؟', 'المحل المحفوظ وأعلى نتيجة والإنجازات ونتايج التحدي والتعليم هيرجعوا من الأول. مش هينفع تتراجع.', 'امسح كله', resetAll, () => showSettings(back));
  }

function resetAll() {
    const { clearSave, saveMeta } = mmRuntime;
    mmRuntime.runMode = 'story'; clearSave(); mmRuntime.best = 0; try { mmRuntime.store.set(0); } catch (e) {}
    mmRuntime.meta.tutDone = false; mmRuntime.meta.tutSeen = false; mmRuntime.meta.ach = {}; mmRuntime.meta.earned = 0; mmRuntime.meta.daily = {}; mmRuntime.meta.dailyBest = null; saveMeta(true);
    toMenu(true);
  }

function toMenu(quiet) {
    if (mmRuntime.togglePhoto) mmRuntime.togglePhoto(false);   // وضع التصوير ما يتسربش لليل/القائمة/لعبة جديدة والHUD يفضل ظاهر
    const { closeShop, fresh, toast } = mmRuntime;
    mmRuntime.runMode = 'story'; closeShop(); mmRuntime.actors = []; mmRuntime.floats = []; mmRuntime.paused = false;
    mmRuntime.g = fresh(1, 0, {}); mmRuntime.g.phase = 'start';
    showStart();
    if (quiet) toast('اتمسح · رجعت من الأول', 2500);
  }

function showPause() {
    const { setPanel, hidePanel, showAch, sbTools, togglePhoto } = mmRuntime;
    mmRuntime.paused = true;
    setPanel('<h2>⏸️ استراحة</h2><div class="mm-menu-b">' +
      '<button class="mm-btn" id="p-res">▶ كمّل اللعب</button>' +
      (mmRuntime.runMode === 'sandbox' ? '<button class="mm-btn2" id="p-tools" style="border-color:#7ee0c0;color:#9af0d2">🧪 أدوات التجربة</button>' : '') +
      '<div class="mm-row2"><button class="mm-btn2" id="p-ach">🏆 الإنجازات</button><button class="mm-btn2" id="p-set">⚙️ الإعدادات</button></div>' +
      '<button class="mm-btn2" id="p-photo">📸 وضع التصوير</button>' +
      '<button class="mm-btn2" id="p-tut">🎓 التعليم والمساعدة</button>' +
      '<button class="mm-btn2" id="p-how">❓ إزاي ألعب</button>' +
      '<button class="mm-btn2" id="p-menu">🏠 القايمة الرئيسية</button></div>');
    mmRuntime.panel.classList.add('menu');
    mmRuntime.box.querySelector('#p-res').onclick = () => { mmRuntime.paused = false; hidePanel(); };
    mmRuntime.box.querySelector('#p-set').onclick = () => showSettings(showPause);
    mmRuntime.box.querySelector('#p-ach').onclick = () => showAch(showPause);
    { const tb = mmRuntime.box.querySelector('#p-tools'); if (tb) tb.onclick = sbTools; }
    mmRuntime.box.querySelector('#p-photo').onclick = () => { mmRuntime.paused = false; hidePanel(); togglePhoto(true); };
    mmRuntime.box.querySelector('#p-how').onclick = howTo;
    mmRuntime.box.querySelector('#p-tut').onclick = () => showTutCard('help');
    mmRuntime.box.querySelector('#p-menu').onclick = () => confirmPanel('ترجع للقايمة؟', mmRuntime.runMode === 'sandbox' ? 'وضع التجربة مش بيتحفظ · محلك الأصلي سليم زي ما هو.' : mmRuntime.runMode === 'daily' ? 'التحدي هيضيع · تقدر تجرّبه تاني.' : 'اليوم الحالي هيضيع · الحفظ بيتعمل آخر كل يوم.', 'ارجع للقايمة', () => toMenu(false), showPause);
  }

function startRun() {
    if (mmRuntime.togglePhoto) mmRuntime.togglePhoto(false);   // وضع التصوير ما يتسربش لليل/القائمة/لعبة جديدة والHUD يفضل ظاهر
    const { goFullscreen, clearSave, fresh, hidePanel, closeShop } = mmRuntime;
    mmRuntime.runMode = 'story';
    goFullscreen();
    clearSave();
    mmRuntime.actors = []; mmRuntime.floats = []; mmRuntime.queueSeq = 0; mmRuntime.player.x = mmRuntime.MGMT_SPOT[0]; mmRuntime.player.z = mmRuntime.MGMT_SPOT[1]; mmRuntime.player.yaw = Math.PI; mmRuntime.look.pitch = 0; mmRuntime.player.carry = null; mmRuntime.player.carryQty = 0;
    mmRuntime.g = fresh(1, mmRuntime.E.startCash, {}); mmRuntime.g.evPlan = null; hidePanel(); mmRuntime.panel.classList.remove('menu'); closeShop(); mmRuntime.paused = false;
    // أول محل جديد بس: بطاقة تعليم اختيارية (موقوفة لحد ما يختار). اللي شافها
    // قبل كده ولسه ما خلصش/تخطاش يكمل التعليم الموجه زي ما كان، والمتابعة
    // (لاعب قديم عنده تقدم) ما بتظهرلوش البطاقة أبدًا.
    if (!mmRuntime.meta.tutDone && !mmRuntime.meta.tutSeen) { mmRuntime.paused = true; showTutCard('first'); }
    else if (!mmRuntime.meta.tutDone) { mmRuntime.g.tut = { step: 0, ordered: false, placed: false, priced: false, sold: false }; }
  }

function continueRun(sd) {
    if (mmRuntime.togglePhoto) mmRuntime.togglePhoto(false);   // وضع التصوير ما يتسربش لليل/القائمة/لعبة جديدة والHUD يفضل ظاهر
    const { goFullscreen, fresh, ensureV2, syncBays, rectCorners, stageRect, sanitizeRoster, syncRoster, supplyFresh, ensureSupply, fixedCosts, convertOldPending, sanitizePending, hidePanel, closeShop, toast, pendingLabel, endDay } = mmRuntime;
    mmRuntime.runMode = 'story';
    goFullscreen();
    mmRuntime.actors = []; mmRuntime.floats = []; mmRuntime.queueSeq = 0; mmRuntime.player.x = mmRuntime.MGMT_SPOT[0]; mmRuntime.player.z = mmRuntime.MGMT_SPOT[1]; mmRuntime.player.yaw = Math.PI; mmRuntime.look.pitch = 0; mmRuntime.player.carry = null; mmRuntime.player.carryQty = 0;
    mmRuntime.g = fresh(sd.day, sd.coins, sd.up);
    if (sd.v2) { mmRuntime.g.v2 = sd.v2; ensureV2(mmRuntime.g); }
    if (sd.sl) Object.assign(mmRuntime.g.staffLv, sd.sl);
    mmRuntime.g.sec = [];   // أقسام اللعبة الجديدة الابتدائية ما تتلزقش على حفظ قديم؛ الترحيل تحت بعد المخزن والباب
    if (sd.bays) mmRuntime.g.bays = sd.bays; if (sd.slots) mmRuntime.g.slots = sd.slots; if (sd.listed) mmRuntime.g.listed = sd.listed; if (sd.bpos) mmRuntime.g.bpos = sd.bpos; if (sd.bplace) mmRuntime.g.bplace = sd.bplace; mmRuntime.g.unplaced = Array.isArray(sd.unplaced) ? sd.unplaced.slice() : []; if (Number.isInteger(sd.pendingHold) && !mmRuntime.g.unplaced.includes(sd.pendingHold)) mmRuntime.g.unplaced.push(sd.pendingHold); mmRuntime.g.placementPaused = !!sd.placementPaused; if (sd.room) mmRuntime.g.room = sd.room; if (sd.hist) mmRuntime.g.hist = sd.hist; if (sd.soldAll) mmRuntime.g.soldAll = sd.soldAll;
    syncBays(mmRuntime.g);
    if (sd.maint) mmRuntime.g.maint = { lamp: Number.isInteger(sd.maint.lamp) ? sd.maint.lamp : -1, belt: !!sd.maint.belt, fridge: !!sd.maint.fridge, t: Number.isFinite(+sd.maint.t) ? +sd.maint.t : 110 };
    mmRuntime.g.broomHeld = !!sd.broomHeld; if (sd.payStat) mmRuntime.g.payStat = sd.payStat; if (Array.isArray(sd.salesLog)) mmRuntime.g.salesLog = sd.salesLog;
    if (sd.r4 !== 1) {
      // ترحيل جولة٤ مرة واحدة بعلامة r4: floor=1 القديم كان ١٢٠٠ كاملة؛ غيره أصغر مرحلة تحتوي أركان كل رف مملوك والأساسيات
      if (mmRuntime.lvl(mmRuntime.g, 'floor') >= 1) mmRuntime.g.up.floor = 10;
      else {
        const pts = [[mmRuntime.TILL_X, mmRuntime.TILL_Z], [mmRuntime.MGMT_X, mmRuntime.MGMT_Z], [mmRuntime.LX0, mmRuntime.ENTRY_Z], [mmRuntime.DOCK.x + mmRuntime.DOCK.hw, mmRuntime.DOCK.z + mmRuntime.DOCK.hd]];
        if (mmRuntime.lvl(mmRuntime.g, 'island')) pts.push([mmRuntime.ISLAND.x + mmRuntime.ISLAND.hw, mmRuntime.ISLAND.z + mmRuntime.ISLAND.hd]);
        if (mmRuntime.lvl(mmRuntime.g, 'till2')) pts.push([mmRuntime.TILL2_X + mmRuntime.TILL_W / 2, mmRuntime.TILL2_Z + mmRuntime.TILL_D / 2]);
        mmRuntime.g.bays.forEach((t, i) => { if (mmRuntime.bayPlaced(mmRuntime.g, i)) rectCorners(mmRuntime.g.bplace[i].x, mmRuntime.g.bplace[i].z, 0.68, 0.46, mmRuntime.g.bplace[i].a).forEach((c) => pts.push(c)); });
        let st = 10; for (let k = 0; k <= 10; k++) if (pts.every((c) => c[0] <= mmRuntime.STAGES[k].x1 + 0.001 && c[1] <= mmRuntime.STAGES[k].z1 + 0.001)) { st = k; break; }
        mmRuntime.g.up.floor = st;
      }
      mmRuntime.g.migratedStage = mmRuntime.g.up.floor;
      const _v = ensureV2(mmRuntime.g), _ref = (_v.custom.owned || []).reduce((a, k) => a + (mmRuntime.V2_DECOR[k] ? mmRuntime.V2_DECOR[k].cost : 0), 0);
      if (_ref) { mmRuntime.g.coins += _ref; mmRuntime.g.decorRefund = _ref; }
      _v.custom.decor = 'none'; _v.custom.owned = ['none'];
      { const _R = stageRect(mmRuntime.g); _v.dirt = _v.dirt.filter((d) => d.x <= _R.x1 && d.z <= _R.z1); }   // وسخ قديم في جزء لسه مقفول ما يعاقبش اللاعب
    } else mmRuntime.g.up.floor = mmRuntime.stageOf(mmRuntime.g);
    mmRuntime.g.r4 = 1; mmRuntime.CURG = mmRuntime.g;
    mmRuntime.g.shopOpen = false; mmRuntime.g.pendingHold = null; mmRuntime.dayEndSave = null;   // كل يوم/استكمال يبدأ مغلق لحد قلب اليافطة
    if (sd.pos && sd.pos.accept) Object.assign(mmRuntime.g.pos.accept, sd.pos.accept);
    if (sd.staff) Object.assign(mmRuntime.g.staff, sd.staff);
    else { if (mmRuntime.lvl(mmRuntime.g, 'till2')) mmRuntime.g.staff.cashier = true; if (mmRuntime.lvl(mmRuntime.g, 'restock') >= 2) mmRuntime.g.staff.restock = true; }
    mmRuntime.g.staffSeq = Math.max(1, Math.floor(+sd.staffSeq) || 1);
    if (Array.isArray(sd.roster)) mmRuntime.g.roster = sanitizeRoster(sd.roster);
    else mmRuntime.g.roster = Object.keys(mmRuntime.CONFIG.staff).filter((k) => mmRuntime.g.staff[k]).map((k) => ({ uid: mmRuntime.g.staffSeq++, role: k, level: Math.max(1, Math.min(3, (mmRuntime.g.staffLv && mmRuntime.g.staffLv[k]) || 1)) }));
    mmRuntime.g.staffSeq = Math.max(mmRuntime.g.staffSeq, mmRuntime.g.roster.reduce((m, w) => Math.max(m, w.uid + 1), 1)); syncRoster();
    mmRuntime.g.supply = sd.supply || supplyFresh(); ensureSupply();
    mmRuntime.g.loss = sd.loss || 0; mmRuntime.g.extra = sd.extra || 0; mmRuntime.g.thefts = sd.thefts || 0; mmRuntime.g.caught = sd.caught || 0; mmRuntime.g.tips = sd.tips || 0; mmRuntime.g.evLog = sd.evLog || [];
    mmRuntime.g.dayCoins = sd.dayCoins || 0; mmRuntime.g.served = sd.served || 0; mmRuntime.g.walkouts = sd.walkouts || 0; mmRuntime.g.walkoutFineGroups = sd.walkoutFineGroups || 0; mmRuntime.g.walkoutFines = sd.walkoutFines || 0; mmRuntime.g.failing = false;
    mmRuntime.ITEMS.forEach((it) => {
      if (sd.prices && sd.prices[it.id] != null) mmRuntime.g.prices[it.id] = sd.prices[it.id];
      if (sd.store && sd.store[it.id] != null) mmRuntime.g.store[it.id] = sd.store[it.id];
      if (sd.door && sd.door[it.id] != null) mmRuntime.g.door[it.id] = sd.door[it.id];
      // G11: صلاحية مخزن/استلام محفوظة (حفظ قديم من غيرها يفضل 100 الافتراضية)
      if (sd.storeFresh && Number.isFinite(+sd.storeFresh[it.id])) mmRuntime.g.storeFresh[it.id] = Math.max(0, Math.min(100, +sd.storeFresh[it.id]));
      if (sd.doorFresh && Number.isFinite(+sd.doorFresh[it.id])) mmRuntime.g.doorFresh[it.id] = Math.max(0, Math.min(100, +sd.doorFresh[it.id]));
    });
    if (Array.isArray(sd.sec)) { mmRuntime.g.sec = sd.sec; syncBays(mmRuntime.g); }   // v6: كل قسم بمخزونه وصلاحيته، وsyncBays بينضف ويرجّع بضاعة أي قسم مش صالح للمخزن
    else if (sd.stock) {
      // ترحيل المخزون العام القديم للأقسام، من غير هدايا: المعروض الصالح يروح
      // لأقسامه لحد سعة كل قسم والفائض للمخزن؛ اللي في الكتالوج أو كان في
      // خانة مش صالحة يروح المخزن كامل؛ واللي لا في الكتالوج ولا عمره اتعرض
      // كان ٣ قطع وهمية من إنشاء اللعبة القديم لكل صنف في الكتالوج، فبيتساب.
      const oldFresh = (sd.v2 && sd.v2.freshness) || {};
      mmRuntime.ITEMS.forEach((it) => {
        if (sd.stock[it.id] == null) return;
        let n = Number.isFinite(+sd.stock[it.id]) ? Math.max(0, Math.floor(+sd.stock[it.id])) : 0;
        if (!n) return;
        const fr = Number.isFinite(+oldFresh[it.id]) ? mmRuntime.clamp(+oldFresh[it.id], 0, 100) : 100;
        const ss = mmRuntime.sectionsOf(mmRuntime.g, it.id);
        if (ss.length) {
          ss.forEach((s2) => { if (n > 0) { const put = Math.min(n, mmRuntime.capOf(mmRuntime.g)); mmRuntime.g.sec[s2] = { stock: put, fresh: fr }; n -= put; } });
          if (n > 0) mmRuntime.poolAdd(mmRuntime.g, 'store', it.id, n, fr);
        } else if (mmRuntime.g.listed[it.id] || mmRuntime.g.slots.includes(it.id)) mmRuntime.poolAdd(mmRuntime.g, 'store', it.id, n, fr);
      });
      syncBays(mmRuntime.g);
    }
    { const _v2 = ensureV2(mmRuntime.g); delete _v2.freshness; delete _v2.prevStock; }   // الصلاحية العامة خلص دورها
    mmRuntime.g.cart = sd.cart || {};   // سلة الطلب المحفوظة (حفظ قديم من غيرها = فاضية)
    if (sd.orders) mmRuntime.g.orders = sd.orders.slice();
    if (sd.courier && Object.keys(sd.courier.items).length) mmRuntime.g.orders.unshift(Object.assign({}, sd.courier, { eta: 0 }));
    if (sd.ds) { mmRuntime.g.supplyExtra = sd.ds.supplyExtra || {}; mmRuntime.g.cogs = sd.ds.cogs || 0; mmRuntime.g.refused = sd.ds.refused || 0; mmRuntime.g.stockouts = sd.ds.stockouts || 0; mmRuntime.g.fixed = sd.ds.fixed || null; mmRuntime.g.net = sd.ds.net || 0; mmRuntime.g.rescued = sd.ds.rescued || 0; mmRuntime.g.sold = sd.ds.sold || {}; }
    if (!mmRuntime.g.fixed) mmRuntime.g.fixed = fixedCosts();
    if (sd.ds && sd.ds.goal) mmRuntime.g.goal = sd.ds.goal;
    if (sd.evPlan !== undefined) mmRuntime.g.evPlan = sd.evPlan;
    if (sd.ev !== undefined) mmRuntime.g.ev = sd.ev;
    if (sd.costMul != null) mmRuntime.g.costMul = sd.costMul;
    if (sd.tut !== undefined) mmRuntime.g.tut = sd.tut;
    mmRuntime.g.spoiled = sd.spoiled || 0; mmRuntime.g.missed = sd.missed || 0;
    mmRuntime.g.pending = convertOldPending(sanitizePending(sd.pending));
    mmRuntime.panel.classList.remove('menu'); mmRuntime.paused = false;
    if (sd.phase === 'playing') {   // لقطة بداية يوم (أو حفظ وسط يوم قديم): اليوم يبدأ من أوله، مقفول لحد اليافطة
      mmRuntime.g.phase = 'playing'; mmRuntime.g.timeLeft = mmRuntime.CONFIG.daySeconds; mmRuntime.g.closing = false; mmRuntime.g.failing = false; mmRuntime.g.shopOpen = false;
      // عدّادات اليوم تتصفر عشان مكافآت/غرامات اليوم ما تتكررش، وgoal.done
      // يفضل زي ما هو فمكافأة هدف مدفوعة قبل الحفظ القديم ما تتدفعش تاني.
      mmRuntime.g.dayCoins = 0; mmRuntime.g.served = 0; mmRuntime.g.walkouts = 0; mmRuntime.g.walkoutFineGroups = 0; mmRuntime.g.walkoutFines = 0;
      mmRuntime.g.loss = 0; mmRuntime.g.extra = 0; mmRuntime.g.thefts = 0; mmRuntime.g.caught = 0; mmRuntime.g.tips = 0;
      mmRuntime.g.cogs = 0; mmRuntime.g.refused = 0; mmRuntime.g.stockouts = 0; mmRuntime.g.net = 0; mmRuntime.g.rescued = 0; mmRuntime.g.sold = {};
      mmRuntime.g.spoiled = 0; mmRuntime.g.missed = 0; mmRuntime.g.ev = null; mmRuntime.g.costMul = 1;
      if (mmRuntime.g.evPlan) mmRuntime.g.evPlan.fired = false;
      hidePanel(); closeShop();
      if (mmRuntime.g.pending.length) toast('⏳ عندك حاجات هتوصل بكرة: ' + mmRuntime.g.pending.map(pendingLabel).join(' · '), 4600);
    } else endDay(true);
  }

  return {
    init() {
mmRuntime.gearEl.addEventListener('click', () => { if (mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open && !mmRuntime.paused) showPause(); });
    },
  };
}
