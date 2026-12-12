// Nuomici Maze — sound, synthesized with Web Audio: no audio files, nothing
// downloaded. Every effect is a short oscillator blip. One job: the noises.
export function createSound() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioCtx = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    } catch {
      return null;
    }
    return ctx;
  }
  function tone(freq, dur, type, vol, delay = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }
  return {
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    step() {
      tone(520, 0.06, 'sine', 0.05);
    },
    bump() {
      tone(140, 0.09, 'square', 0.04, 0, 90);
    },
    star() {
      tone(880, 0.12, 'sine', 0.09);
      tone(1318, 0.18, 'sine', 0.08, 0.07);
    },
    exitOpen() {
      tone(523, 0.12, 'triangle', 0.09);
      tone(659, 0.12, 'triangle', 0.09, 0.09);
      tone(784, 0.22, 'triangle', 0.1, 0.18);
    },
    levelClear() {
      tone(523, 0.14, 'triangle', 0.1);
      tone(659, 0.14, 'triangle', 0.1, 0.11);
      tone(784, 0.14, 'triangle', 0.1, 0.22);
      tone(1046, 0.3, 'triangle', 0.11, 0.33);
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, i * 0.12));
    },
    click() {
      tone(700, 0.05, 'sine', 0.06);
    },
  };
}
