// WASD وPointer Lock واللمس والتصوير.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_input(mmRuntime) {
  mmRuntime.freeRoam = freeRoam;
  mmRuntime.pointerLocked = pointerLocked;
  mmRuntime.releasePointerLock = releasePointerLock;
  mmRuntime.capturePointer = capturePointer;
  mmRuntime.togglePhoto = togglePhoto;
  mmRuntime.localPt = localPt;
  mmRuntime.inputVec = inputVec;

function freeRoam() { return !!(mmRuntime.g && mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open && !mmRuntime.tillMode && !mmRuntime.paused && !mmRuntime.panel.classList.contains('on')); }

function pointerLocked() { return document.pointerLockElement === mmRuntime.canvas; }

function releasePointerLock() { if (pointerLocked()) { try { document.exitPointerLock(); } catch (e) {} } }

function capturePointer() {
    if (!freeRoam() || pointerLocked() || !mmRuntime.canvas.requestPointerLock) return false;
    try { const p = mmRuntime.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); return true; } catch (e) { return false; }
  }

function togglePhoto(force) {
    const { toast } = mmRuntime;
    const on = force == null ? !mmRuntime.photoMode : !!force;
    if (on && (!mmRuntime.g || mmRuntime.g.phase !== 'playing' || mmRuntime.ui.open || mmRuntime.tillMode)) return;
    mmRuntime.photoMode = on; mmRuntime.box.classList.toggle('mm-photo', mmRuntime.photoMode);
    if (mmRuntime.photoMode) toast('📸 وضع التصوير · امشي وبص براحتك، وP أو الزرار للخروج', 1800);
  }

// سرعة المشي الحالية
  function localPt(e) {
    const r = mmRuntime.canvas.getBoundingClientRect();
    if (!mmRuntime.rotated) return [e.clientX - r.left, e.clientY - r.top];
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return [mmRuntime.W / 2 + (e.clientY - cy), mmRuntime.H / 2 - (e.clientX - cx)];   // عكس rotate(90deg) بالظبط
  }

function inputVec() {
    let x = 0, z = 0;
    if (mmRuntime.stick) {
      const dx = mmRuntime.stick.x - mmRuntime.stick.ox, dy = mmRuntime.stick.y - mmRuntime.stick.oy, len = Math.hypot(dx, dy);
      if (len > 7) { const k = Math.min(1, len / 40); x = dx / len * k; z = dy / len * k; }
    }
    if (mmRuntime.keys['a']) x -= 1;
    if (mmRuntime.keys['d']) x += 1;
    if (mmRuntime.keys['arrowup'] || mmRuntime.keys['w']) z -= 1;
    if (mmRuntime.keys['arrowdown'] || mmRuntime.keys['s']) z += 1;
    const l = Math.hypot(x, z);
    if (l > 1) { x /= l; z /= l; }
    return [x, z];
  }

  return {
    init() {
    const { exitTill, doAction, rotateShelf, openShop, closeShop, tillHit, tillClick } = mmRuntime;
// ---------- تحكم ----------
mmRuntime.keys = {};
mmRuntime.stick = null;
mmRuntime.lookP = null;
mmRuntime.photoMode = false;
mmRuntime.pend = { x: 0, y: 0 };
// حركة النظر المتراكمة (بتتوزع بنعومة)
  // السبب القديم: اتجاهات WASD نفسها كانت صحيحة ونسبية للكاميرا، لكن المفاتيح
  // كانت بتتقرا بـ e.key فبتختفي مع لغة كيبورد عربية؛ والماوس كان سحبًا بس
  // (أي زر مضغوط، بلا Pointer Lock). دلوقتي أماكن المفاتيح الفيزيائية e.code
  // الأول، وPointer Lock حقيقي في التجول الحر بس.
mmRuntime.mouseSeen = false;
document.addEventListener('pointerlockchange', () => { mmRuntime.lookP = null; mmRuntime.pend.x = 0; mmRuntime.pend.y = 0; });
document.addEventListener('pointerlockerror', () => {});
mmRuntime.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
mmRuntime.$('mm-photo').onclick = () => togglePhoto(false);
mmRuntime.KEY_CODES = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyE: 'e', KeyF: 'f', KeyR: 'r', KeyQ: 'q', KeyP: 'p', ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright', Escape: 'escape', Enter: 'enter', NumpadEnter: 'enter' };
mmRuntime.keyOf = (e) => mmRuntime.KEY_CODES[e.code] || (e.key || '').toLowerCase();
mmRuntime.onKeyDown = (e) => {
    if (e.target && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') || e.target.isContentEditable)) return;
    const k = mmRuntime.keyOf(e); mmRuntime.keys[k] = true;
    if (k.startsWith('arrow') && mmRuntime.g && mmRuntime.g.phase === 'playing') e.preventDefault();
    if (!e.repeat && k === 'p' && mmRuntime.g && mmRuntime.g.phase === 'playing' && !mmRuntime.ui.open && !mmRuntime.paused) togglePhoto();
    if (!e.repeat && mmRuntime.g && mmRuntime.g.phase === 'playing' && !mmRuntime.paused && !(mmRuntime.tillMode && !['escape', 'f'].includes(k))) {
      if (mmRuntime.tillMode && (k === 'escape' || k === 'f')) exitTill();
      else if ((k === 'e' || k === 'enter') && !mmRuntime.ui.open) doAction();
      else if (k === 'r' && !mmRuntime.ui.open) rotateShelf(1);
      else if (k === 'q' && !mmRuntime.ui.open) rotateShelf(-1);
      else if (k === 'f' && !mmRuntime.ui.open && (mmRuntime.nearPOS || mmRuntime.nearMgmt)) openShop('day', mmRuntime.nearPOS ? 'pos' : 'home', mmRuntime.nearPOS ? 'pos' : 'mgmt');
      else if (k === 'escape' && mmRuntime.ui.open && mmRuntime.ui.mode === 'day') closeShop();
    }
    if (k === 'escape' && mmRuntime.photoMode) togglePhoto(false);
  };
mmRuntime.onKeyUp = (e) => { mmRuntime.keys[mmRuntime.keyOf(e)] = false; };
mmRuntime.clearInput = () => { Object.keys(mmRuntime.keys).forEach((k) => { mmRuntime.keys[k] = false; }); mmRuntime.stick = null; mmRuntime.lookP = null; mmRuntime.pend.x = 0; mmRuntime.pend.y = 0; };
mmRuntime.onVisibilityInput = () => { if (document.hidden) mmRuntime.clearInput(); };
window.addEventListener('keydown', mmRuntime.onKeyDown);
window.addEventListener('keyup', mmRuntime.onKeyUp);
window.addEventListener('blur', mmRuntime.clearInput);
document.addEventListener('visibilitychange', mmRuntime.onVisibilityInput);
mmRuntime.vel = { x: 0, z: 0 };
mmRuntime.tillPtr = null;
mmRuntime.canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') mmRuntime.mouseSeen = true;
    if (pointerLocked()) return;   // الماوس ممسوك للنظر؛ النقرات ما تعملش تفاعل مفاجئ
    const [px, py] = localPt(e);
    if (mmRuntime.tillMode) { mmRuntime.tillPtr = { id: e.pointerId, x: px, y: py, t: performance.now() }; }
    else if (e.pointerType === 'mouse') {
      // نقرة شمال واحدة في التجول الحر تمسك الماوس وبس. لو المتصفح بلا
      // Pointer Lock أصلًا، السحب القديم يفضل احتياطي بدل ما النظر يموت.
      if (freeRoam() && e.button === 0 && !capturePointer() && !mmRuntime.canvas.requestPointerLock && !mmRuntime.lookP) mmRuntime.lookP = { id: e.pointerId, lx: px, ly: py };
      return;
    }
    else if (px < mmRuntime.W * 0.5) { if (!mmRuntime.stick) mmRuntime.stick = { id: e.pointerId, ox: px, oy: py, x: px, y: py }; }
    else if (!mmRuntime.lookP) mmRuntime.lookP = { id: e.pointerId, lx: px, ly: py };
    try { mmRuntime.canvas.setPointerCapture(e.pointerId); } catch (er) {}
  });
mmRuntime.canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') mmRuntime.mouseSeen = true;
    if (pointerLocked()) {
      if (!freeRoam()) { releasePointerLock(); return; }
      mmRuntime.pend.x += mmRuntime.clamp(e.movementX || 0, -140, 140);
      mmRuntime.pend.y += mmRuntime.clamp(e.movementY || 0, -140, 140);
      return;
    }
    const [px, py] = localPt(e);
    if (mmRuntime.tillMode) { const _h = tillHit(px, py); mmRuntime.canvas.style.cursor = _h && _h.type !== 'screen' ? 'pointer' : 'default'; return; }
    if (mmRuntime.stick && mmRuntime.stick.id === e.pointerId) { mmRuntime.stick.x = px; mmRuntime.stick.y = py; }
    if (mmRuntime.lookP && mmRuntime.lookP.id === e.pointerId) {
      const dx = px - mmRuntime.lookP.lx, dy = py - mmRuntime.lookP.ly;
      mmRuntime.lookP.lx = px; mmRuntime.lookP.ly = py;
      if (freeRoam()) { mmRuntime.pend.x += dx; mmRuntime.pend.y += dy; }
    }
  });
mmRuntime.endStick = (e) => {
    if (mmRuntime.tillPtr && mmRuntime.tillPtr.id === e.pointerId) {
      const [px, py] = localPt(e);
      if (e.type === 'pointerup' && Math.hypot(px - mmRuntime.tillPtr.x, py - mmRuntime.tillPtr.y) < 14 && performance.now() - mmRuntime.tillPtr.t < 800) tillClick(px, py);
      mmRuntime.tillPtr = null;
    }
    if (mmRuntime.stick && mmRuntime.stick.id === e.pointerId) mmRuntime.stick = null;
    if (mmRuntime.lookP && mmRuntime.lookP.id === e.pointerId) mmRuntime.lookP = null;
  };
mmRuntime.canvas.addEventListener('pointerup', mmRuntime.endStick);
mmRuntime.canvas.addEventListener('pointercancel', mmRuntime.endStick);
    },
  };
}
