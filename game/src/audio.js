// Every sound is synthesised in code with WebAudio — no audio files, no network.
// The context is created on the first user gesture, so browsers allow it; every call
// is guarded so a game with sound off (or no AudioContext) still plays silently.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let lastStep = 0;

  function ensure() {
    if (ctx !== null) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  /** A short oscillator note with a pitch glide and a gain envelope. */
  function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    const c = ensure();
    if (c === null || muted) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqFrom), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  /** A burst of filtered noise (a thud, a pop, a footstep). */
  function noise(seconds, filterFreq, volume, delay = 0) {
    const c = ensure();
    if (c === null || muted) return;
    const t0 = c.currentTime + delay;
    const length = Math.max(1, Math.floor(c.sampleRate * seconds));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = c.createBufferSource();
    source.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** The turkey's gobble: two quick descending honks. */
    gobble() {
      tone(520, 300, 0.09, 'sawtooth', 0.22);
      tone(480, 260, 0.11, 'sawtooth', 0.22, 0.1);
      tone(620, 380, 0.07, 'square', 0.1, 0.02);
    },
    /** A footstep tick, throttled so it cannot fire faster than every 140 ms. */
    step(now) {
      if (now - lastStep < 0.14) return;
      lastStep = now;
      noise(0.05, 900, 0.12);
    },
    /** The farmer spots the turkey: a two-tone alarm sting. */
    alarm() {
      tone(880, 880, 0.09, 'square', 0.16);
      tone(660, 660, 0.12, 'square', 0.16, 0.1);
    },
    /** A hit: a low thud and a noise burst. */
    hit() {
      tone(160, 60, 0.22, 'sine', 0.5);
      noise(0.18, 700, 0.3);
    },
    /** A corn cob collected: a rising two-note blip. */
    pickup() {
      tone(660, 660, 0.06, 'sine', 0.2);
      tone(990, 990, 0.09, 'sine', 0.2, 0.06);
    },
    /** A golden feather: a bright little arpeggio. */
    feather() {
      tone(784, 784, 0.08, 'triangle', 0.22);
      tone(988, 988, 0.08, 'triangle', 0.22, 0.08);
      tone(1175, 1175, 0.14, 'triangle', 0.22, 0.16);
    },
    /** The escape jingle: a short major arpeggio up. */
    win() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => tone(freq, freq, 0.16, 'triangle', 0.24, i * 0.11));
    },
    /** The caught sting: a falling minor phrase. */
    caught() {
      tone(392, 392, 0.18, 'sawtooth', 0.2);
      tone(311, 311, 0.18, 'sawtooth', 0.2, 0.18);
      tone(233, 180, 0.4, 'sawtooth', 0.22, 0.36);
    },
    /** A menu click. */
    click() {
      tone(700, 900, 0.05, 'sine', 0.18);
    },
    /** The oven's flame whoosh, as the turkey jumps over it. */
    whoosh() {
      noise(0.25, 2400, 0.16);
    },
  };
}
