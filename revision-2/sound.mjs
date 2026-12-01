// Saltwake's sea, buoy and hull sounds are synthesized locally.
export function createSound() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  let enabled = false,
    parked = false,
    generation = 0;
  let ctx, master, foam, buoy, bed;
  const voices = new Set();
  const audible = () => enabled && !parked && !document.hidden;

  function noise() {
    const buffer = ctx.createBuffer(1, 32768, 22050);
    const wave = buffer.getChannelData(0);
    let seed = 74;
    for (let i = 0; i < wave.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      wave[i] = seed / 2147483648 - 1;
    }
    return buffer;
  }

  function distantBuoy() {
    const rate = 12000,
      buffer = ctx.createBuffer(1, rate * 17, rate);
    const wave = buffer.getChannelData(0);
    for (const [start, pitch, level] of [
      [3.3, 337, 0.032],
      [4.04, 337, 0.014],
      [13.8, 285, 0.021]
    ]) {
      for (let i = 0; i < rate * 1.9; i++) {
        const t = i / rate,
          phase = t * pitch * 2 * Math.PI;
        const ring = Math.sin(phase) + 0.26 * Math.sin(2.64 * phase) * Math.exp(-3 * t);
        wave[Math.round(start * rate) + i] += level * Math.min(1, t / 0.012) * Math.exp(-3.8 * t) * ring;
      }
    }
    return buffer;
  }

  function startSea() {
    if (bed) return;
    foam ||= noise();
    buoy ||= distantBuoy();
    const water = ctx.createBufferSource(),
      bell = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter(),
      swell = ctx.createGain();
    const tide = ctx.createOscillator(),
      depth = ctx.createGain();
    water.buffer = foam;
    water.loop = true;
    bell.buffer = buoy;
    bell.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 750;
    filter.Q.value = 0.5;
    swell.gain.value = 0.12;
    tide.frequency.value = 0.115;
    depth.gain.value = 0.075;
    water.connect(filter).connect(swell).connect(master);
    tide.connect(depth).connect(swell.gain);
    bell.connect(master);
    water.start();
    bell.start();
    tide.start();
    bed = () => {
      for (const source of [water, bell, tide]) source.stop();
      for (const node of [water, bell, tide, filter, swell, depth]) node.disconnect();
    };
  }

  // Resume is requested inside the gesture. A stale promise from a muted
  // or hidden page must never restart a sound when it resolves.
  function wake(effect) {
    if (!audible() || !Context || navigator.userActivation?.hasBeenActive === false) return;
    const ticket = generation;
    try {
      if (!ctx) {
        ctx = new Context();
        master = ctx.createGain();
        master.gain.value = 0.66;
        master.connect(ctx.destination);
      }
      function ready() {
        if (ticket !== generation || !audible() || ctx?.state !== 'running') return;
        startSea();
        if (effect) effect();
      }
      if (ctx.state === 'running') ready();
      else
        Promise.resolve(ctx.resume())
          .then(ready)
          .catch(() => {});
    } catch {
      // Audio can be unavailable in a restricted WebView. The game stays interactive.
    }
  }

  function quiet() {
    generation++;
    if (bed) {
      bed();
      bed = null;
    }
    for (const stop of voices) stop();
    if (ctx && ctx.state !== 'closed') ctx.suspend().catch(() => {});
  }

  function envelope(source, tail, at, duration, level, intermediate) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + Math.min(0.016, duration / 8));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    tail.connect(gain).connect(master);
    source.start(at);
    source.stop(at + duration + 0.015);
    function disconnect() {
      source.disconnect();
      intermediate?.disconnect();
      gain.disconnect();
      voices.delete(stop);
    }
    function stop() {
      source.onended = null;
      source.stop();
      disconnect();
    }
    voices.add(stop);
    source.onended = disconnect;
  }

  function note(shape, pitch, end, at, duration, level) {
    const source = ctx.createOscillator();
    source.type = shape;
    source.frequency.setValueAtTime(pitch, at);
    source.frequency.exponentialRampToValueAtTime(end, at + duration);
    envelope(source, source, at, duration, level);
  }

  function splash(at, frequency, duration, level) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = foam;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 0.72;
    source.connect(filter);
    envelope(source, filter, at, duration, level, filter);
  }

  function play(event) {
    if (!event) return;
    wake(() => {
      const t = ctx.currentTime + 0.012;
      if (event.status === 'lost') {
        splash(t, 490, 0.62, 0.48);
        note('triangle', 151, 49, t, 0.78, 0.23);
      } else if (event.status === 'won') {
        for (const [i, f] of [246.94, 369.99, 493.88].entries()) note('sine', f, f, t + 0.17 * i, 0.85, 0.15);
      } else if (event.type === 'hazard') {
        const guarded = event.hullDelta === 0;
        splash(t, guarded ? 1540 : 680, guarded ? 0.14 : 0.32, guarded ? 0.24 : 0.42);
        note('triangle', guarded ? 265 : 132, guarded ? 170 : 61, t, guarded ? 0.15 : 0.32, 0.26);
      } else if (event.type === 'gear') {
        note('triangle', 194, 113, t, 0.11, 0.22);
        note('sine', 232, 161, t + 0.08, 0.21, 0.16);
      } else if (event.type === 'supply') {
        note('sine', 310, 386, t, 0.19, 0.17);
        note('sine', 425, 501, t + 0.095, 0.23, 0.13);
      } else if (event.type === 'relic') {
        note('sine', 392, 389, t, 0.67, 0.19);
        note('sine', 1035, 1017, t, 0.29, 0.058);
      }
      if (event.advanced) note('sine', 330, 329, t + 0.24, 0.52, 0.09);
    });
  }

  const gesture = () => wake();
  const visibility = () => (document.hidden ? quiet() : wake());
  const hide = () => {
    parked = true;
    quiet();
  };
  const show = () => {
    parked = false;
    wake();
  };
  function setEnabled(value) {
    const next = Boolean(value && Context);
    if (next === enabled) {
      if (enabled) wake();
      return;
    }
    enabled = next;
    const method = enabled ? 'addEventListener' : 'removeEventListener';
    for (const type of ['pointerdown', 'click', 'keydown']) document[method](type, gesture, true);
    document[method]('visibilitychange', visibility);
    window[method]('pagehide', hide);
    window[method]('pageshow', show);
    if (enabled) {
      parked = false;
      wake();
    } else {
      quiet();
      if (ctx) {
        master.disconnect();
        ctx.close().catch(() => {});
        ctx = master = foam = buoy = null;
      }
    }
  }
  return {
    setEnabled,
    play,
    get enabled() {
      return enabled;
    }
  };
}
