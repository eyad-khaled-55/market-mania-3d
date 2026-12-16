// ملء الشاشة والحجم والجودة والاتجاه.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_display(mmRuntime) {
  mmRuntime.goFullscreen = goFullscreen;
  mmRuntime.resize = resize;

// ---------- ملء الشاشة ----------
  function goFullscreen() {
    const lock = function () { try { if (window.screen && screen.orientation && screen.orientation.lock) { const q = screen.orientation.lock('landscape'); if (q && q.catch) q.catch(function () {}); } } catch (e) {} };
    const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!rq) { lock(); return; }
    try {
      const p = rq.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(lock).catch(function () { lock(); }); else document.addEventListener('fullscreenchange', lock, { once: true });
    } catch (e) { lock(); }
  }

function resize() {
    const { root, fitCam, makeVignette, draw } = mmRuntime;
    const vw = Math.max(200, window.innerWidth || root.clientWidth || 340);
    let vh = Math.max(200, window.innerHeight || root.clientHeight || 200);
    if (mmRuntime.framed && vh > vw) vh = Math.max(200, vh - 46);
    mmRuntime.rotated = vh > vw * 1.02;   // رأسي: اللعبة كلها بتتلعب أفقية مُدارة، من غير أي رسالة
    mmRuntime.W = Math.round(mmRuntime.rotated ? vh : vw); mmRuntime.H = Math.round(mmRuntime.rotated ? vw : vh);
    const key = mmRuntime.W + 'x' + mmRuntime.H + '|' + mmRuntime.rotated + '|' + mmRuntime.qLevel;
    if (key === mmRuntime._resizeKey) return; mmRuntime._resizeKey = key;
    mmRuntime.dpr = Math.min(Math.min(2, window.devicePixelRatio || 1), mmRuntime.qLevels[mmRuntime.qLevel]);
    mmRuntime.canvas.width = Math.round(mmRuntime.W * mmRuntime.dpr); mmRuntime.canvas.height = Math.round(mmRuntime.H * mmRuntime.dpr);
    mmRuntime.canvas.style.width = mmRuntime.W + 'px'; mmRuntime.canvas.style.height = mmRuntime.H + 'px';
    if (mmRuntime.GLR.on) { mmRuntime.GLR.resize(mmRuntime.canvas.width, mmRuntime.canvas.height); mmRuntime.glc.style.width = mmRuntime.W + 'px'; mmRuntime.glc.style.height = mmRuntime.H + 'px'; }
    mmRuntime.box.style.position = 'absolute'; mmRuntime.box.style.left = '50%'; mmRuntime.box.style.top = '50%';
    mmRuntime.box.style.width = mmRuntime.W + 'px'; mmRuntime.box.style.height = mmRuntime.H + 'px';
    mmRuntime.box.style.transform = 'translate(-50%,-50%)' + (mmRuntime.rotated ? ' rotate(90deg)' : '');
    mmRuntime.box.classList.toggle('mm-framed', mmRuntime.framed);
    mmRuntime.narrow = false;
    fitCam();
    mmRuntime.bgGrad = mmRuntime.ctx.createLinearGradient(0, 0, 0, mmRuntime.H);
    mmRuntime.bgGrad.addColorStop(0, '#241a13'); mmRuntime.bgGrad.addColorStop(0.55, '#2d2118'); mmRuntime.bgGrad.addColorStop(1, '#1a120d');
    makeVignette();
    if (mmRuntime.g) { try { draw(); } catch (e) {} }
  }

  return {
    init() {
try { mmRuntime.framed = window.top !== window.self; } catch (e) { mmRuntime.framed = true; }
// ---------- مقاس ----------
mmRuntime.qAvg = 0.0167;
mmRuntime.qTime = 0;
mmRuntime.qLevel = 0;
mmRuntime.qBase = Math.min(2, window.devicePixelRatio || 1);
mmRuntime.qLevels = [...new Set([mmRuntime.qBase, mmRuntime.qBase * 0.78, mmRuntime.qBase * 0.60, mmRuntime.qBase * 0.45].map((v) => Math.round(Math.max(0.7, v) * 100) / 100))].sort((a, b) => b - a);
mmRuntime._resizeKey = '';
mmRuntime.resizeObserver = window.ResizeObserver ? new ResizeObserver(resize) : null;
if (mmRuntime.resizeObserver) mmRuntime.resizeObserver.observe(mmRuntime.box);
mmRuntime.onOrientation = () => setTimeout(resize, 250);
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', mmRuntime.onOrientation);
resize();
    },
  };
}
