// Sound: every note is synthesised with WebAudio — no audio files, no
// network. A soft pad under play, a chime for a find, a warm chord when a
// beacon relights, a thud when the hull takes heat.

let ctx = null;
let muted = false;
let padNodes = null;

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  if (padNodes) {
    padNodes.gain.gain.value = muted ? 0 : 0.035;
  }
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  const c = ensureCtx();
  if (!c || muted) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function startPad() {
  const c = ensureCtx();
  if (!c || padNodes) return;
  const gain = c.createGain();
  gain.gain.value = muted ? 0 : 0.035;
  gain.connect(c.destination);
  const oscs = [110, 164.81, 220].map((f) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    o.connect(gain);
    o.start();
    return o;
  });
  padNodes = { gain, oscs };
}

export function playChime() {
  tone(880, 0.5, 'sine', 0.12);
  tone(1318.5, 0.7, 'sine', 0.09, 0.08);
}

export function playBeacon() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 1.4, 'triangle', 0.10, i * 0.12));
}

export function playThud() {
  tone(90, 0.25, 'square', 0.10, 0, 55);
}

export function playClick() {
  tone(660, 0.08, 'square', 0.05);
}

export function playWarp() {
  tone(220, 1.1, 'sine', 0.12, 0, 880);
  tone(330, 1.1, 'sine', 0.07, 0.1, 1320);
}

export function playScan() {
  tone(1200, 0.35, 'sine', 0.07, 0, 600);
}
