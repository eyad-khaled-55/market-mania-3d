// التحدي اليومي ووضع التجربة.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_modes(mmRuntime) {
  mmRuntime.dateKey = dateKey;
  mmRuntime.hashStr = hashStr;
  mmRuntime.dailyInfo = dailyInfo;
  mmRuntime.dailyBestToday = dailyBestToday;
  mmRuntime.dailyIntro = dailyIntro;
  mmRuntime.startDaily = startDaily;
  mmRuntime.dailyFinish = dailyFinish;
  mmRuntime.sandboxIntro = sandboxIntro;
  mmRuntime.startSandbox = startSandbox;
  mmRuntime.sbTick = sbTick;
  mmRuntime.sbTools = sbTools;

// ---------- التحدي اليومي ----------
  function dateKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

function hashStr(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function dailyInfo(key) {
    key = key || dateKey();
    const sd = hashStr('mm3d:' + key), D = mmRuntime.CONFIG.daily;
    const day = 2 + (sd % 3), ev = ['hike', 'promo', 'hike'][(sd >>> 6) % 3];
    return { key: key, day: day, cash: 120 + ((sd >>> 3) % 5) * 20, ev: ev, target: D.baseTarget + D.perDay * day + ((sd >>> 9) % D.spread) * 5 };
  }

function dailyBestToday() { const v = mmRuntime.meta.daily && mmRuntime.meta.daily[dateKey()]; return v == null ? null : v; }

function dailyIntro() {
    const { setPanel, showStart } = mmRuntime;
    const I = dailyInfo(), b = dailyBestToday();
    setPanel('<h2>📅 التحدي اليومي</h2><p>' + I.key + ' · نفس الهدف لكل اللاعبين النهاردة</p>' +
      '<div class="mm-big">🎯 ' + I.target + ' ج</div><p>صافي ربح بعد المصاريف في يوم واحد</p>' +
      '<div class="mm-list"><span>📆 يوم ' + I.day + ' (زباين مميزين)</span><span>🪙 بتبدأ بـ ' + I.cash + ' ج</span><span>' + mmRuntime.EVN[I.ev] + ' في نص اليوم</span></div>' +
      '<p>' + (b != null ? '🥇 أحسن نتيجة ليك النهاردة: <b>' + b + ' ج</b>' : 'لسه ما جرّبتش النهاردة') + (mmRuntime.meta.dailyBest != null ? ' · أعلى نتيجة على الإطلاق: <b>' + mmRuntime.meta.dailyBest + ' ج</b>' : '') + '</p>' +
      '<div class="mm-row2" style="max-width:340px"><button class="mm-btn2" id="d-back">رجوع</button><button class="mm-btn" id="d-go" style="font-size:16px;padding:8px 20px">ابدأ التحدي</button></div>');
    mmRuntime.panel.classList.add('menu');
    mmRuntime.box.querySelector('#d-back').onclick = showStart; mmRuntime.box.querySelector('#d-go').onclick = startDaily;
  }

function startDaily() {
    if (mmRuntime.togglePhoto) mmRuntime.togglePhoto(false);   // وضع التصوير ما يتسربش لليل/القائمة/لعبة جديدة والHUD يفضل ظاهر
    const { goFullscreen, fresh, hidePanel, closeShop, toast } = mmRuntime;
    mmRuntime.runMode = 'daily';
    const I = dailyInfo();
    goFullscreen();
    mmRuntime.actors = []; mmRuntime.floats = []; mmRuntime.queueSeq = 0; mmRuntime.player.x = mmRuntime.MGMT_SPOT[0]; mmRuntime.player.z = mmRuntime.MGMT_SPOT[1]; mmRuntime.player.yaw = Math.PI; mmRuntime.look.pitch = 0; mmRuntime.player.carry = null;
    mmRuntime.g = fresh(I.day, I.cash, {}); mmRuntime.g.tut = null;
    mmRuntime.g.goal = { type: 'profit', target: I.target, reward: 0, done: false, failed: false };
    mmRuntime.g.evPlan = { type: I.ev, at: mmRuntime.CONFIG.daySeconds * 0.5, fired: false };
    hidePanel(); mmRuntime.panel.classList.remove('menu'); closeShop(); mmRuntime.paused = false;
    toast('📅 التحدي: صافي ربح ' + I.target + ' ج في يوم واحد', 3600);
  }

function dailyFinish() {
    if (mmRuntime.g._dailyDone) return;   // G16: إنهاء تحدي مكرر ما يعيدش النتيجة/الإنجاز
    mmRuntime.g._dailyDone = true;
    const { exitTill, closeShop, unlockAch, saveMeta, snd, setPanel, toMenu } = mmRuntime;
    exitTill();
    const I = dailyInfo();
    const score = Math.round(mmRuntime.g.net);
    mmRuntime.g.phase = 'gameOver'; closeShop();
    const prev = mmRuntime.meta.daily[I.key];
    const isRec = prev == null || score > prev;
    if (isRec) mmRuntime.meta.daily[I.key] = score;
    const newBest = mmRuntime.meta.dailyBest == null || score > mmRuntime.meta.dailyBest;
    if (newBest) mmRuntime.meta.dailyBest = score;
    Object.keys(mmRuntime.meta.daily).sort().slice(0, -30).forEach((k) => { delete mmRuntime.meta.daily[k]; });
    const hit = score >= I.target;
    if (hit) unlockAch('daily');
    saveMeta();
    snd(hit ? 'goal' : 'dayend');
    setPanel('<h2>📅 نتيجة التحدي</h2><p>😡 زباين زعلانين: ' + mmRuntime.g.walkouts + ' · غرامات كل ٥: ' + (mmRuntime.g.walkoutFines || 0) + ' ج داخلة في الصافي · المحل ما قفلش بدري</p>' +
      '<div class="mm-big">' + score + ' ج</div><p>صافي الربح · الهدف ' + I.target + ' ج · ' + (hit ? '✅ حققت التحدي' : '❌ لسه') + '</p>' +
      '<p>🥇 أحسن نتيجة النهاردة: <b>' + mmRuntime.meta.daily[I.key] + ' ج</b>' + (isRec && prev != null ? ' · 🔥 كسرت رقمك!' : '') + ' · أعلى نتيجة على الإطلاق: <b>' + mmRuntime.meta.dailyBest + ' ج</b>' + (newBest ? ' 🏆' : '') + '</p>' +
      '<div class="mm-row2" style="max-width:340px"><button class="mm-btn2" id="d-menu">القايمة</button><button class="mm-btn" id="d-again" style="font-size:16px;padding:8px 20px">جرّب تاني</button></div>');
    mmRuntime.panel.classList.add('menu');
    mmRuntime.box.querySelector('#d-menu').onclick = () => toMenu(false); mmRuntime.box.querySelector('#d-again').onclick = startDaily;
  }

function sandboxIntro() {
    const { setPanel, showStart } = mmRuntime;
    setPanel('<h2>🧪 وضع التجربة</h2><div class="mm-list" style="max-width:420px"><span>♾️ فلوس مالهاش آخر</span><span>🕛 مفيش قفل ولا خسارة</span><span>💾 مش بيلمس محلك المحفوظ</span><span>🛠️ ⚙️ ← أدوات: ترقيات وموظفين وأحداث وزباين</span></div>' +
      '<div class="mm-row2" style="max-width:340px"><button class="mm-btn2" id="sb-back">رجوع</button><button class="mm-btn" id="sb-go" style="font-size:16px;padding:8px 20px">ادخل</button></div>');
    mmRuntime.panel.classList.add('menu');
    mmRuntime.box.querySelector('#sb-back').onclick = showStart; mmRuntime.box.querySelector('#sb-go').onclick = startSandbox;
  }

function startSandbox() {
    if (mmRuntime.togglePhoto) mmRuntime.togglePhoto(false);   // وضع التصوير ما يتسربش لليل/القائمة/لعبة جديدة والHUD يفضل ظاهر
    const { goFullscreen, fresh, hidePanel, closeShop, toast } = mmRuntime;
    mmRuntime.runMode = 'sandbox'; mmRuntime.sbAngry = 0;
    goFullscreen();
    mmRuntime.actors = []; mmRuntime.floats = []; mmRuntime.queueSeq = 0; mmRuntime.player.x = mmRuntime.MGMT_SPOT[0]; mmRuntime.player.z = mmRuntime.MGMT_SPOT[1]; mmRuntime.player.yaw = Math.PI; mmRuntime.look.pitch = 0; mmRuntime.player.carry = null;
    mmRuntime.g = fresh(3, 99999, {}); mmRuntime.g.tut = null; mmRuntime.g.goal = null; mmRuntime.g.evPlan = null;
    mmRuntime.unlocked().forEach((it) => { mmRuntime.g.store[it.id] = 24; mmRuntime.g.storeFresh[it.id] = 100; });
    hidePanel(); mmRuntime.panel.classList.remove('menu'); closeShop(); mmRuntime.paused = false;
    toast('🧪 وضع التجربة · ⚙️ فيه أدوات', 3200);
  }

function sbTick() {
    if (mmRuntime.g.coins < 50000) mmRuntime.g.coins = 99999;
    if (mmRuntime.g.walkouts > 0) { mmRuntime.sbAngry += mmRuntime.g.walkouts; mmRuntime.g.walkouts = 0; }
    mmRuntime.g.failing = false; mmRuntime.g.closing = false;
    if (mmRuntime.g.timeLeft < mmRuntime.CONFIG.daySeconds * 0.07) mmRuntime.g.timeLeft = mmRuntime.CONFIG.daySeconds * 0.96;
  }

function sbTools() {
    const { setPanel, startEvent, hidePanel, newCustomer, toast, syncRoster, snd } = mmRuntime;
    const kinds = [['impatient', '😠 مستعجل'], ['kid', '🧒 طفل'], ['elder', '👴 كبير'], ['trolley', '🛒 عربية'], ['thief', '🕵️ حرامي']];
    const evs = [['hike', '📈 غلاء'], ['promo', '🎉 عروض']];
    setPanel('<h2>🧪 أدوات التجربة</h2>' +
      '<div class="mm-tg">' + evs.map((e) => '<button class="mm-btn2" data-ev="' + e[0] + '">' + e[1] + '</button>').join('') + '<button class="mm-btn2" data-t="noev">↩️ رجّع الأسعار</button></div>' +
      '<div class="mm-tg">' + kinds.map((k) => '<button class="mm-btn2" data-k="' + k[0] + '">' + k[1] + '</button>').join('') + '</div>' +
      '<div class="mm-tg"><button class="mm-btn2" data-t="ups">🏗️ كل الترقيات</button><button class="mm-btn2" data-t="staff">👥 وظّف الكل</button><button class="mm-btn2" data-t="fill">📦 املا الرفوف</button></div>' +
      '<button class="mm-btn" id="tl-back" style="font-size:15px;padding:8px 24px">▶ كمّل</button>');
    mmRuntime.panel.classList.add('menu');
    mmRuntime.panel.querySelectorAll('button[data-ev],button[data-k],button[data-t]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.ev) { mmRuntime.g.costMul = 1; startEvent(b.dataset.ev); mmRuntime.paused = false; hidePanel(); return; }
        if (b.dataset.k) { newCustomer(b.dataset.k); mmRuntime.paused = false; hidePanel(); return; }
        const t = b.dataset.t;
        if (t === 'noev') { mmRuntime.g.costMul = 1; mmRuntime.g.ev = null; toast('رجعت الأسعار', 1500); }
        if (t === 'ups') { mmRuntime.CONFIG.upgrades.forEach((u) => { mmRuntime.g.up[u.id] = u.costs.length; }); toast('كل الترقيات اتفتحت', 1800); }
        if (t === 'staff') { mmRuntime.CONFIG.upgrades.forEach((u) => { mmRuntime.g.up[u.id] = u.costs.length; }); mmRuntime.g.roster = Object.keys(mmRuntime.CONFIG.staff).map((k) => ({ uid: mmRuntime.g.staffSeq++, role: k, level: 2 })); syncRoster(); toast('كل الموظفين اشتغلوا', 1800); }
        if (t === 'fill') { for (let s2 = 0; s2 < mmRuntime.NS; s2++) if (mmRuntime.slotItem(mmRuntime.g, s2)) { mmRuntime.g.sec[s2].stock = mmRuntime.capOf(mmRuntime.g); mmRuntime.g.sec[s2].fresh = 100; } mmRuntime.listedItems(mmRuntime.g).forEach((it) => { const cur = mmRuntime.g.store[it.id] || 0; if (cur < 60) mmRuntime.poolAdd(mmRuntime.g, 'store', it.id, 60 - cur, 100); }); toast('كل الأقسام اتملت والمخزن اتزوّد', 1800); }
        snd('click');
      };
    });
    mmRuntime.box.querySelector('#tl-back').onclick = () => { mmRuntime.paused = false; hidePanel(); };
  }

  return {
    init() {
mmRuntime.EVN = { fridge: '🧊 التلاجة هتبوظ', hike: '📈 المورد هيغلّي', promo: '🎉 يوم عروض' };
// ---------- وضع التجربة (مفيش حفظ ولا خسارة) ----------
mmRuntime.sbAngry = 0;
    },
  };
}
