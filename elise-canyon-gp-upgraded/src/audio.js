let A, out, master, engine, low, high, skid, wind, popBus, voices = [], muted = false, noiseBuffer;
export function start() {
  if (A) return A.resume();
  A = new AudioContext();
  master = A.createDynamicsCompressor();
  master.threshold.value = -14; master.knee.value = 12; master.ratio.value = 4; master.attack.value = 0.004; master.release.value = 0.16;
  out = A.createGain(); out.gain.value = muted ? 0 : 0.55; out.connect(master); master.connect(A.destination);
  noiseBuffer = A.createBuffer(1, A.sampleRate * 2, A.sampleRate);
  const n = noiseBuffer.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  const noise = (target, type, f, q) => {
    const source = A.createBufferSource(), filter = A.createBiquadFilter();
    source.buffer = noiseBuffer; source.loop = true; filter.type = type; filter.frequency.value = f; filter.Q.value = q;
    source.connect(filter); filter.connect(target); source.start();
  };
  engine = A.createGain(); engine.gain.value = 0.12; engine.connect(out);
  low = A.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 1100; low.Q.value = 2.2; low.connect(engine);
  high = A.createBiquadFilter(); high.type = 'bandpass'; high.frequency.value = 220; high.Q.value = 0.7; high.connect(engine);
  voices = [['sawtooth', 1], ['triangle', 0.5], ['sawtooth', 2.01], ['square', 0.25]].map(([type, ratio], i) => {
    const o = A.createOscillator(), g = A.createGain();
    o.type = type; o.frequency.value = 80; g.gain.value = [0.45, 0.35, 0.1, 0.06][i];
    o.connect(g); g.connect(i % 2 ? high : low); o.start(); return { o, ratio };
  });
  skid = A.createGain(); skid.gain.value = 0; skid.connect(out); noise(skid, 'bandpass', 1150, 4.2);
  wind = A.createGain(); wind.gain.value = 0; wind.connect(out); noise(wind, 'highpass', 780, 0.6);
  popBus = out;
}
export function update(rpm, load, slip, speed) {
  if (!A) return;
  const now = A.currentTime, f = Math.max(45, rpm / 60);
  voices.forEach(v => v.o.frequency.setTargetAtTime(f * v.ratio, now, 0.035));
  low.frequency.setTargetAtTime(260 + rpm * 0.19 + load * 520, now, 0.055);
  high.frequency.setTargetAtTime(130 + rpm * 0.09, now, 0.08);
  skid.gain.setTargetAtTime(Math.min(0.34, slip * 0.8), now, 0.06);
  wind.gain.setTargetAtTime(Math.min(0.23, speed * speed * 0.000038), now, 0.12);
  engine.gain.setTargetAtTime(0.085 + load * 0.095, now, 0.09);
}
export function pop(freq = 110) {
  if (!A) return;
  const now = A.currentTime, osc = A.createOscillator(), gain = A.createGain(), filter = A.createBiquadFilter();
  osc.type = 'square'; osc.frequency.setValueAtTime(freq, now); osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.11);
  filter.type = 'lowpass'; filter.frequency.value = 950;
  gain.gain.setValueAtTime(0.16, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  osc.connect(filter); filter.connect(gain); gain.connect(popBus); osc.start(); osc.stop(now + 0.15);
}
export function mute() { muted = !muted; if (out) out.gain.setTargetAtTime(muted ? 0 : 0.55, A.currentTime, 0.03); }
export function pause(p) { if (A) p ? A.suspend() : A.resume(); }
