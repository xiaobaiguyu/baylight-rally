// Baylight Rally — every sound synthesised, no audio files.
// Engine note follows throttle, wind follows speed, rings chime in key.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windSource = null;
  let windGain = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    windSource = ctx.createBufferSource();
    windSource.buffer = noise;
    windSource.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSource.connect(windFilter).connect(windGain).connect(ctx.destination);
    windSource.start();
    return true;
  }

  function tone(freq, seconds, type = 'sine', volume = 0.16, when = 0) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted && engineGain) engineGain.gain.value = 0;
      if (muted && windGain) windGain.gain.value = 0;
      return muted;
    },
    update(flight, flying) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engineOsc.frequency.setTargetAtTime(52 + flight.throttle * 88, t, 0.08);
      engineGain.gain.setTargetAtTime(flying ? 0.028 + flight.throttle * 0.05 : 0, t, 0.12);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.09, flight.speedKnots / 2400) : 0, t, 0.15);
    },
    ring(combo, centre) {
      const base = centre ? 880 : 660;
      tone(base * Math.pow(1.059, Math.min(combo, 8)), 0.34, 'sine', 0.18);
      tone(base * 1.5 * Math.pow(1.059, Math.min(combo, 8)), 0.42, 'sine', 0.12, 0.07);
    },
    miss() { tone(196, 0.3, 'triangle', 0.14); tone(147, 0.4, 'triangle', 0.12, 0.1); },
    thud() { tone(58, 0.5, 'sine', 0.3); tone(92, 0.32, 'triangle', 0.18, 0.03); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, i * 0.13));
    },
    stallHorn(on) { if (on) tone(740, 0.16, 'square', 0.045); },
  };
}
