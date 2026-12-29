// Synthesised train rumble, rail clacks and door chime. Starts only when the visitor asks.
export function createSound() {
  let ctx, out, rumble, filter, on = false, clack = 0;
  function start() {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) d[i] = (last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02) * 3.5;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    rumble = ctx.createGain();
    rumble.gain.value = 0.05;
    src.connect(filter).connect(rumble).connect(out);
    src.start();
  }
  function note(freq, when, len, vol, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + len);
    o.connect(g).connect(out);
    o.start(ctx.currentTime + when);
    o.stop(ctx.currentTime + when + len);
  }
  return {
    toggle() {
      if (!ctx) start();
      ctx.resume();
      on = !on;
      out.gain.setTargetAtTime(on ? 0.7 : 0, ctx.currentTime, 0.1);
      return on;
    },
    chime() { if (on) [659, 523, 784].forEach((f, i) => note(f, i * 0.2, 0.9, 0.12)); },
    coin() { if (on) [988, 1319].forEach((f, i) => note(f, i * 0.08, 0.4, 0.08, 'triangle')); },
    ride(speed, dt) {
      if (!on) return;
      filter.frequency.setTargetAtTime(160 + speed * 900, ctx.currentTime, 0.1);
      rumble.gain.setTargetAtTime(0.05 + speed * 0.55, ctx.currentTime, 0.1);
      clack += speed * dt * 7;
      if (clack > 1) {
        clack = 0;
        note(95, 0, 0.07, 0.2, 'square');
        note(80, 0.09, 0.07, 0.15, 'square');
      }
    },
  };
}
