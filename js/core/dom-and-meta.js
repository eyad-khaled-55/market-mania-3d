// DOM والإعدادات المحفوظة والتنبيهات.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_dom(mmRuntime) {
  mmRuntime.saveMeta = saveMeta;
  mmRuntime.toast = toast;

function saveMeta(force, keepTut) {
    // دمج مع المخزن قبل الكتابة: تبويب قديم ما يمسحش إنجازات/earned أحدث
    // من تبويب تاني. force للمسح المتعمد بس (resetAll).
    try {
      if (!force) {
        const mr = localStorage.getItem(mmRuntime.CONFIG.metaKey), mp = mr ? JSON.parse(mr) : null;
        if (mp && typeof mp === 'object' && !Array.isArray(mp)) {
          if (mp.ach && typeof mp.ach === 'object' && !Array.isArray(mp.ach)) mmRuntime.meta.ach = Object.assign({}, mp.ach, mmRuntime.meta.ach);
          if (Number.isFinite(+mp.earned)) mmRuntime.meta.earned = Math.max(mmRuntime.meta.earned || 0, +mp.earned);
          if (mp.daily && typeof mp.daily === 'object' && !Array.isArray(mp.daily)) Object.keys(mp.daily).forEach((k) => {
            if (Number.isFinite(+mp.daily[k])) mmRuntime.meta.daily[k] = Math.max(+mmRuntime.meta.daily[k] || 0, +mp.daily[k]);
          });
          if (mp.dailyBest != null && Number.isFinite(+mp.dailyBest)) mmRuntime.meta.dailyBest = mmRuntime.meta.dailyBest == null ? +mp.dailyBest : Math.max(mmRuntime.meta.dailyBest, +mp.dailyBest);
          // إكمال/تخطي التعليم من تبويب تاني ما يرجعش يظهر هنا (اتجاه واحد بس)،
          // إلا لو اللاعب نفسه أعاد تفعيله من الإعدادات في التبويب ده (keepTut).
          if (!keepTut && mp.tutDone) mmRuntime.meta.tutDone = true;
          if (!keepTut && mp.tutSeen) mmRuntime.meta.tutSeen = true;
          if (!mmRuntime.meta.gfx && mp.gfx && typeof mp.gfx === 'object') mmRuntime.meta.gfx = mp.gfx;
        }
      }
      localStorage.setItem(mmRuntime.CONFIG.metaKey, JSON.stringify(mmRuntime.meta));
    } catch (e) {
      const now = Date.now();
      if (mmRuntime.toast && now - (mmRuntime.metaSaveWarnAt || 0) > 10000) { mmRuntime.metaSaveWarnAt = now; mmRuntime.toast('⚠️ حفظ الإنجازات والإعدادات ما نجحش في المتصفح · مساحة التخزين مليانة أو محظورة', 6500); }
    }
  }

function toast(txt, ms) {
    mmRuntime.toastEl.textContent = txt; mmRuntime.toastEl.style.display = 'block';
    clearTimeout(mmRuntime.toastT); mmRuntime.toastT = setTimeout(() => { mmRuntime.toastEl.style.display = 'none'; }, ms || 3200);
  }

  return {
    init() {
    const { opts, root, sndSetOn, sndInit, snd } = mmRuntime;
mmRuntime.opts = opts || {};
mmRuntime.store = opts.storage || { get: function () { return 0; }, set: function () {} };
mmRuntime.style = document.getElementById('mm-game-css');
mmRuntime.box = document.createElement('div');
mmRuntime.box.className = 'mm';
mmRuntime.box.innerHTML =
    '<canvas></canvas>' +
    '<div class="mm-hud"><div class="mm-hud-side"><div class="mm-pill" id="mm-angry" title="زباين زعلانين النهارده">😡 0/5</div><div class="mm-pill mm-today" id="mm-today" title="مبيعات النهارده وعدد اللي اتخدموا">📈 +0 ج</div></div>' +
    '<div class="mm-mid"><b id="mm-day">اليوم 1</b><canvas id="mm-clk" width="64" height="64"></canvas><b id="mm-clock">12:00 ظ</b></div>' +
    '<div class="mm-pill mm-coins" id="mm-coins" title="فلوسك الحالية">🪙 0</div></div>' +
    '<div class="mm-hint" id="mm-hint"></div>' +
    '<div class="mm-mousehint" id="mm-mousehint">🖱️ دوس مرة واحدة على اللعبة تمسك الماوس · بعدين حرّكه لوحده للنظر · Esc لتحريره</div>' +
    '<div class="mm-tut" id="mm-tut"><span class="n" id="mm-tutn"></span><span id="mm-tutt"></span><button id="mm-tuts">تخطّي التعليم</button></div>' +
    '<div class="mm-goal" id="mm-goal"></div>' +
    '<button class="mm-gear" id="mm-gear" aria-label="القايمة">⚙️</button>' +
    '<button class="mm-photoexit" id="mm-photo">📸 اخرج من وضع التصوير</button>' +
    '<div class="mm-toast" id="mm-toast" role="status" aria-live="polite"></div>' +
    '<div class="mm-evb" id="mm-evb" role="alert"></div><div class="mm-evc" id="mm-evc"></div>' +
    '<div class="mm-panel on" id="mm-panel" role="dialog" aria-modal="true" aria-label="قائمة اللعبة"></div>' +
    '<button class="mm-phonebtn" id="mm-pb"></button>' +
    '<button class="mm-phonebtn mm-actbtn" id="mm-act"></button>' +
    '<button class="mm-phonebtn" id="mm-rotb" style="top:auto;bottom:128px;right:50%;transform:translateX(110%);font-size:15px;padding:8px 16px">⟳ لف ٩٠° (R)</button>' +
    '<button class="mm-phonebtn" id="mm-rotlb" style="top:auto;bottom:172px;right:50%;transform:translateX(110%);font-size:15px;padding:8px 16px">⟲ لف عكس ٩٠° (Q)</button>' +
    '<button class="mm-phonebtn" id="mm-canb" style="top:auto;bottom:128px;right:50%;transform:translateX(-10%);font-size:15px;padding:8px 16px">↩ رجّعه</button>' +
    '<div class="mm-panel mm-sp" id="mm-sp"></div>' +
    '<button class="mm-phonebtn" id="mm-tillexit" style="top:auto;bottom:10px;right:10px">✕ اخرج من الكاشير</button>';
const _bm = document.getElementById('mm-bootmsg'); if (_bm) _bm.remove();
root.appendChild(mmRuntime.box);
mmRuntime.canvas = mmRuntime.box.querySelector('canvas');
mmRuntime.ctx = mmRuntime.canvas.getContext('2d');
mmRuntime.glc = document.createElement('canvas');
mmRuntime.glc.className = 'mm-gl';
mmRuntime.box.insertBefore(mmRuntime.glc, mmRuntime.canvas);
mmRuntime.GLR.init(mmRuntime.glc);
mmRuntime.$ = (id) => mmRuntime.box.querySelector('#' + id);
mmRuntime.panel = mmRuntime.$('mm-panel');
mmRuntime.hintEl = mmRuntime.$('mm-hint');
mmRuntime.mouseHintEl = mmRuntime.$('mm-mousehint');
mmRuntime.tutEl = mmRuntime.$('mm-tut');
mmRuntime.goalEl = mmRuntime.$('mm-goal');
mmRuntime.gearEl = mmRuntime.$('mm-gear');
mmRuntime.toastEl = mmRuntime.$('mm-toast');
// ---------- إعدادات اللاعب (بتتحفظ لوحدها) ----------
mmRuntime.meta = { tutDone: false, tutSeen: false, sens: 1, sound: true, ach: {}, earned: 0, daily: {}, dailyBest: null };
mmRuntime.runMode = 'story';
// story | sandbox | daily
mmRuntime.unlockSnd = () => { sndSetOn(mmRuntime.meta.sound); sndInit(); };
mmRuntime.unlockEvents = ['pointerdown', 'touchstart', 'keydown', 'mousedown'];
mmRuntime.unlockEvents.forEach((ev) => window.addEventListener(ev, mmRuntime.unlockSnd, { capture: true, passive: true }));
mmRuntime.box.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button'); if (b && b.id !== 's-snd') snd('click'); }, true);
try {
    const mr = localStorage.getItem(mmRuntime.CONFIG.metaKey), mp = mr ? JSON.parse(mr) : null;
    if (mp && typeof mp === 'object' && !Array.isArray(mp)) Object.assign(mmRuntime.meta, mp);
  } catch (e) {}
mmRuntime.meta.tutDone = !!mmRuntime.meta.tutDone;
mmRuntime.meta.tutSeen = !!mmRuntime.meta.tutSeen;   // حقل إضافي: meta قديمة من غيره = لسه ما شافش بطاقة التعليم
mmRuntime.meta.sound = mmRuntime.meta.sound !== false;
mmRuntime.meta.sens = Number.isFinite(+mmRuntime.meta.sens) ? mmRuntime.clamp(+mmRuntime.meta.sens, 0.4, 2) : 1;
mmRuntime.meta.earned = Number.isFinite(+mmRuntime.meta.earned) ? Math.max(0, +mmRuntime.meta.earned) : 0;
if (!mmRuntime.meta.ach || typeof mmRuntime.meta.ach !== 'object' || Array.isArray(mmRuntime.meta.ach)) mmRuntime.meta.ach = {};
if (!mmRuntime.meta.daily || typeof mmRuntime.meta.daily !== 'object' || Array.isArray(mmRuntime.meta.daily)) mmRuntime.meta.daily = {};
Object.keys(mmRuntime.meta.daily).forEach((k) => { if (!Number.isFinite(+mmRuntime.meta.daily[k])) delete mmRuntime.meta.daily[k]; else mmRuntime.meta.daily[k] = +mmRuntime.meta.daily[k]; });
mmRuntime.meta.dailyBest = Number.isFinite(+mmRuntime.meta.dailyBest) && mmRuntime.meta.dailyBest != null ? +mmRuntime.meta.dailyBest : null;
if (!mmRuntime.meta.gfx || typeof mmRuntime.meta.gfx !== 'object' || !['auto','low','medium','high','ultra'].includes(mmRuntime.meta.gfx.preset)) mmRuntime.meta.gfx = { preset: 'auto' };
mmRuntime.paused = false;
mmRuntime.toastT = 0;
    },
  };
}
