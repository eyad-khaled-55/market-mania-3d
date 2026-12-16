// الإنجازات.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_progression(mmRuntime) {
  mmRuntime.achCount = achCount;
  mmRuntime.unlockAch = unlockAch;
  mmRuntime.earnAdd = earnAdd;
  mmRuntime.achTick = achTick;
  mmRuntime.showAch = showAch;

// ---------- الإنجازات ----------
  function achCount() { return mmRuntime.CONFIG.achievements.filter((a) => mmRuntime.meta.ach && mmRuntime.meta.ach[a.id]).length; }

function unlockAch(id) {
    const { saveMeta, toast, snd } = mmRuntime;
    if (mmRuntime.runMode === 'sandbox' || !mmRuntime.meta.ach || mmRuntime.meta.ach[id]) return;
    const a = mmRuntime.CONFIG.achievements.find((x) => x.id === id); if (!a) return;
    mmRuntime.meta.ach[id] = Date.now(); saveMeta();
    toast('🏆 إنجاز جديد: ' + a.emoji + ' ' + a.name, 3800); snd('goal');
  }

function earnAdd(total) {
    const { saveMeta } = mmRuntime;
    if (mmRuntime.runMode === 'sandbox') return;
    mmRuntime.meta.earned = (mmRuntime.meta.earned || 0) + total;
    if (mmRuntime.meta.earned >= 100) unlockAch('coins100');
    saveMeta();
  }

function achTick() {
    if (mmRuntime.runMode === 'sandbox') return;
    if (mmRuntime.g.served >= 50) unlockAch('serve50');
    if (mmRuntime.g.coins >= 1000) unlockAch('rich');
  }

function showAch(back) {
    const { setPanel } = mmRuntime;
    const list = mmRuntime.CONFIG.achievements;
    setPanel('<h2>🏆 الإنجازات · ' + achCount() + '/' + list.length + '</h2><div class="mm-achg">' +
      list.map((a) => { const on = !!mmRuntime.meta.ach[a.id]; return '<div class="mm-ac' + (on ? '' : ' lock') + '"><span class="e">' + (on ? a.emoji : '🔒') + '</span><b>' + a.name + '</b><small>' + a.desc + '</small></div>'; }).join('') +
      '</div><button class="mm-btn" id="ac-back" style="font-size:15px;padding:8px 24px">رجوع</button>');
    mmRuntime.panel.classList.add('menu');
    mmRuntime.box.querySelector('#ac-back').onclick = back;
  }

  return {
    init() {

    },
  };
}
