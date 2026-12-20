// Web Audio والمؤثرات والأجواء.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime.
export function install_audio(mmRuntime) {
  mmRuntime.sndInit = sndInit;
  mmRuntime.sndSetOn = sndSetOn;
  mmRuntime._tone = _tone;
  mmRuntime._noise = _noise;
  mmRuntime.snd = snd;
  mmRuntime.sndAmbient = sndAmbient;

function sndInit() {
  if (mmRuntime.SND.ctx) { if (mmRuntime.SND.ctx.state === 'suspended') { try { mmRuntime.SND.ctx.resume(); } catch (e) {} } return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = new AC(); mmRuntime.SND.ctx = c;
    const comp = c.createDynamicsCompressor();
    mmRuntime.SND.master = c.createGain(); mmRuntime.SND.master.gain.value = mmRuntime.SND.on ? 0.9 : 0;
    mmRuntime.SND.master.connect(comp); comp.connect(c.destination);
    mmRuntime.SND.an = c.createAnalyser(); mmRuntime.SND.an.fftSize = 1024; mmRuntime.SND.master.connect(mmRuntime.SND.an);
    const nb = c.createBuffer(1, Math.floor(c.sampleRate * 1.5), c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    mmRuntime.SND.noise = nb;
    if (c.state === 'suspended') c.resume();
    sndAmbient();
  } catch (e) {}
}

function sndSetOn(v) {
  mmRuntime.SND.on = !!v;
  if (mmRuntime.SND.master && mmRuntime.SND.ctx) { const g2 = mmRuntime.SND.master.gain; g2.cancelScheduledValues(mmRuntime.SND.ctx.currentTime); g2.setTargetAtTime(mmRuntime.SND.on ? 0.9 : 0, mmRuntime.SND.ctx.currentTime, 0.05); }
}

function _tone(f, dur, o) {
  o = o || {}; const c = mmRuntime.SND.ctx, t0 = c.currentTime + (o.at || 0);
  const osc = c.createOscillator(), gn = c.createGain();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  const v = o.vol === undefined ? 0.2 : o.vol, a = o.att || 0.006;
  gn.gain.setValueAtTime(0.0001, t0); gn.gain.linearRampToValueAtTime(v, t0 + a); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gn); gn.connect(o.dest || mmRuntime.SND.master); osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function _noise(dur, o) {
  o = o || {}; const c = mmRuntime.SND.ctx, t0 = c.currentTime + (o.at || 0);
  const src = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain();
  src.buffer = mmRuntime.SND.noise; src.loop = true;
  fl.type = o.type || 'lowpass'; fl.frequency.setValueAtTime(o.f || 400, t0); fl.Q.value = o.q || 0.8;
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  const v = o.vol === undefined ? 0.2 : o.vol;
  gn.gain.setValueAtTime(0.0001, t0); gn.gain.linearRampToValueAtTime(v, t0 + (o.att || 0.004)); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(fl); fl.connect(gn); gn.connect(mmRuntime.SND.master); src.start(t0, Math.random() * 0.8); src.stop(t0 + dur + 0.05);
}

function snd(name, vol) {
  const now = performance.now(), gap = (name === 'step' || name === 'stepc') ? 70 : (name === 'shelf' ? 60 : 30);
  if (mmRuntime.SND.last[name] && now - mmRuntime.SND.last[name] < gap) return;
  mmRuntime.SND.last[name] = now;
  const ok = !!(mmRuntime.SND.on && mmRuntime.SND.ctx && mmRuntime.SND.ctx.state === 'running' && mmRuntime.SNDS[name]);
  mmRuntime.SND.log.push({ n: name, ok: ok, t: Math.round(now) }); if (mmRuntime.SND.log.length > 400) mmRuntime.SND.log.shift();
  if (!ok) return;
  try { mmRuntime.SNDS[name](vol === undefined ? 1 : vol); } catch (e) {}
}

function sndAmbient() {
  const c = mmRuntime.SND.ctx; if (!c || mmRuntime.SND.amb) return;
  const bus = c.createGain(); bus.gain.value = 0.5; bus.connect(mmRuntime.SND.master);
  // دندنة تلاجات + هوا خفيف
  const hum = c.createOscillator(), hg = c.createGain(); hum.type = 'sine'; hum.frequency.value = 55; hg.gain.value = 0.02; hum.connect(hg); hg.connect(bus); hum.start();
  const hum2 = c.createOscillator(), h2 = c.createGain(); hum2.type = 'triangle'; hum2.frequency.value = 110.6; h2.gain.value = 0.006; hum2.connect(h2); h2.connect(bus); hum2.start();
  const ns = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); ns.buffer = mmRuntime.SND.noise; ns.loop = true; nf.type = 'lowpass'; nf.frequency.value = 520; ng.gain.value = 0.02;
  ns.connect(nf); nf.connect(ng); ng.connect(bus); ns.start();
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 160; lfo.connect(lg); lg.connect(nf.frequency); lfo.start();
  // مزيكا هادية جداً: مصفوفة كوردات بتتبدل كل ٨ ثواني
  const chords = [[220, 277.2, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 311.1]];
  let ci = 0;
  const pad = () => {
    if (!mmRuntime.SND.ctx || document.hidden) return;   // ما تتراكمش وسائد أثناء الإخفاء
    const ch = chords[ci++ % chords.length], t0 = c.currentTime;
    ch.forEach((f, k) => {
      const o = c.createOscillator(), gg = c.createGain(), fl = c.createBiquadFilter();
      o.type = 'sine'; o.frequency.value = f * (k === 2 ? 1.003 : 1); fl.type = 'lowpass'; fl.frequency.value = 900;
      gg.gain.setValueAtTime(0.0001, t0); gg.gain.linearRampToValueAtTime(0.018, t0 + 2.5); gg.gain.linearRampToValueAtTime(0.0001, t0 + 8.2);
      o.connect(fl); fl.connect(gg); gg.connect(bus); o.start(t0); o.stop(t0 + 8.4);
    });
  };
  pad(); mmRuntime.SND.amb = setInterval(pad, 8000);
}

  return {
    init() {
// ---------- الصوت: كله متولّد بالكود (WebAudio) ----------
mmRuntime.SND = { ctx: null, master: null, on: true, log: [], last: {}, noise: null, an: null, amb: null };
mmRuntime.SNDS = {
  step: (v) => { _noise(0.09, { f: 260 + Math.random() * 80, to: 110, vol: 0.2 * v }); _tone(68 + Math.random() * 10, 0.09, { vol: 0.16 * v }); },
  stepc: (v) => { _noise(0.07, { f: 300 + Math.random() * 90, to: 130, vol: 0.14 * v }); },
  beep: (v) => { _tone(1850, 0.08, { type: 'square', vol: 0.07 * v }); _tone(2780, 0.05, { type: 'sine', vol: 0.05 * v }); },
  click: (v) => { _tone(820, 0.035, { type: 'triangle', vol: 0.09 * v }); },
  coin: (v) => { _tone(1568, 0.28, { type: 'triangle', vol: 0.12 * v }); _tone(2093, 0.4, { type: 'triangle', vol: 0.11 * v, at: 0.07 }); _tone(3136, 0.3, { vol: 0.05 * v, at: 0.14 }); _noise(0.2, { f: 6000, type: 'highpass', vol: 0.03 * v, at: 0.05 }); },
  cash: (v) => { _noise(0.12, { f: 500, to: 160, vol: 0.25 * v }); _tone(110, 0.14, { vol: 0.2 * v }); _tone(1760, 0.18, { type: 'triangle', vol: 0.09 * v, at: 0.12 }); _tone(2349, 0.3, { type: 'triangle', vol: 0.09 * v, at: 0.2 }); _tone(2960, 0.3, { vol: 0.04 * v, at: 0.26 }); },
  card: (v) => { _tone(1320, 0.1, { type: 'square', vol: 0.06 * v }); _tone(1760, 0.16, { type: 'square', vol: 0.06 * v, at: 0.11 }); _tone(2637, 0.3, { vol: 0.05 * v, at: 0.2 }); },
  wallet: (v) => { _tone(784, 0.35, { type: 'triangle', vol: 0.1 * v }); _tone(1175, 0.45, { type: 'triangle', vol: 0.1 * v, at: 0.1 }); _tone(1568, 0.5, { vol: 0.06 * v, at: 0.2 }); },
  door: (v) => { _tone(1175, 0.7, { vol: 0.1 * v }); _tone(2350, 0.4, { vol: 0.03 * v }); _tone(880, 0.9, { vol: 0.1 * v, at: 0.18 }); _tone(1760, 0.5, { vol: 0.03 * v, at: 0.18 }); _noise(0.25, { f: 900, to: 300, type: 'bandpass', vol: 0.05 * v }); },
  pick: (v) => { _noise(0.2, { f: 750, type: 'bandpass', q: 0.9, vol: 0.18 * v }); _tone(120, 0.16, { vol: 0.2 * v }); },
  putbox: (v) => { _tone(90, 0.2, { vol: 0.3 * v }); _noise(0.16, { f: 420, to: 150, vol: 0.2 * v }); },
  shelf: (v) => { _noise(0.06, { f: 1900, type: 'bandpass', q: 1.2, vol: 0.14 * v }); _tone(500 + Math.random() * 160, 0.07, { type: 'triangle', vol: 0.09 * v }); _tone(130, 0.08, { vol: 0.1 * v }); },
  crate: (v) => { _tone(62, 0.3, { vol: 0.34 * v }); _noise(0.22, { f: 380, to: 120, vol: 0.28 * v }); _tone(54, 0.3, { vol: 0.3 * v, at: 0.22 }); _noise(0.2, { f: 360, to: 120, vol: 0.22 * v, at: 0.22 }); },
  order: (v) => { _tone(1046, 0.1, { type: 'triangle', vol: 0.1 * v }); _tone(1568, 0.18, { type: 'triangle', vol: 0.1 * v, at: 0.09 }); },
  angry: (v) => { _tone(240, 0.38, { type: 'sawtooth', to: 130, vol: 0.07 * v }); _tone(180, 0.4, { type: 'square', to: 100, vol: 0.04 * v, at: 0.04 }); },
  ding: (v) => { _tone(1047, 0.5, { type: 'triangle', vol: 0.12 * v }); _tone(1568, 0.6, { vol: 0.07 * v, at: 0.1 }); },
  goal: (v) => { [523, 659, 784, 1047].forEach((f, i) => { _tone(f, 0.35, { type: 'triangle', vol: 0.11 * v, at: i * 0.1 }); _tone(f * 2, 0.3, { vol: 0.03 * v, at: i * 0.1 }); }); },
  dayend: (v) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { _tone(f, 1.6, { vol: 0.14 * v, at: i * 0.2, att: 0.01 }); _tone(f * 2.01, 1.0, { vol: 0.04 * v, at: i * 0.2 }); _tone(f * 3, 0.5, { vol: 0.02 * v, at: i * 0.2 }); }); _tone(261.6, 2.4, { vol: 0.08 * v, at: 0.6 }); },
  lose: (v) => { [392, 349, 294, 220].forEach((f, i) => _tone(f, 0.6, { type: 'triangle', vol: 0.12 * v, at: i * 0.28 })); },
  tada: (v) => { _tone(660, 0.12, { type: 'triangle', vol: 0.1 * v }); _tone(880, 0.25, { type: 'triangle', vol: 0.1 * v, at: 0.1 }); },
};
document.addEventListener('visibilitychange', () => { if (!mmRuntime.SND.ctx) return; try { if (document.hidden) mmRuntime.SND.ctx.suspend(); else mmRuntime.SND.ctx.resume(); } catch (e) {} });
    },
  };
}
