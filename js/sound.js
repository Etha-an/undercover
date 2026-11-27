// Petits sons synthétisés (Web Audio) + vibration quand le navigateur la propose.
// Note : Safari sur iPhone ne propose pas la vibration, seuls les sons fonctionnent.

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = !!on;
}

/** À appeler lors d'un geste utilisateur : iOS n'autorise l'audio qu'après une interaction. */
export function unlockAudio() {
  if (!enabled) return;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq, start, duration, { type = 'sine', gain = 0.18, slideTo = null } = {}) {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

function vibrate(pattern) {
  if (enabled && navigator.vibrate) {
    try { navigator.vibrate(pattern); } catch { /* ignoré */ }
  }
}

function play(fn) {
  if (!enabled) return;
  unlockAudio();
  if (!ctx) return;
  try { fn(); } catch { /* ignoré */ }
}

export const sfx = {
  tap() {
    play(() => tone(660, 0, 0.07, { type: 'triangle', gain: 0.08 }));
  },
  flip() {
    play(() => tone(440, 0, 0.12, { type: 'triangle', slideTo: 880, gain: 0.12 }));
    vibrate(20);
  },
  start() {
    play(() => { tone(523, 0, 0.15); tone(659, 0.12, 0.15); tone(784, 0.24, 0.25); });
    vibrate([30, 40, 30]);
  },
  drumroll() {
    play(() => { for (let i = 0; i < 10; i++) tone(180 + i * 12, i * 0.06, 0.05, { type: 'square', gain: 0.05 }); });
  },
  civil() {
    play(() => { tone(392, 0, 0.25, { type: 'triangle' }); tone(330, 0.2, 0.35, { type: 'triangle' }); });
    vibrate(60);
  },
  undercover() {
    play(() => { tone(523, 0, 0.12, { type: 'square', gain: 0.1 }); tone(784, 0.12, 0.12, { type: 'square', gain: 0.1 }); tone(1046, 0.24, 0.3, { type: 'square', gain: 0.1 }); });
    vibrate([80, 50, 80]);
  },
  mrwhite() {
    play(() => { tone(880, 0, 0.5, { slideTo: 220, gain: 0.15 }); });
    vibrate([40, 30, 40, 30, 120]);
  },
  success() {
    play(() => { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.1, 0.25, { type: 'triangle' })); });
    vibrate([50, 40, 50]);
  },
  fail() {
    play(() => { tone(300, 0, 0.3, { type: 'sawtooth', gain: 0.08, slideTo: 150 }); });
    vibrate(200);
  },
  victory() {
    play(() => {
      [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.2, { type: 'triangle' }));
      [523, 659, 784, 1046].forEach((f) => tone(f, 0.4, 0.7, { type: 'triangle', gain: 0.08 }));
    });
    vibrate([60, 50, 60, 50, 200]);
  },
};
