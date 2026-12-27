let A, o = [], lp, eg, skid, wind, out, muted = false;
export function start() {
    if (A) return A.resume(); A = new AudioContext(); out = A.createGain(); out.gain.value = muted ? 0 : .6; out.connect(A.destination);
    const buf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1;
    const gain = v => { const g = A.createGain(); g.gain.value = v; g.connect(out); return g }, filt = (type, f, to, q = 1) => { const b = A.createBiquadFilter(); Object.assign(b, { type }); b.frequency.value = f; b.Q.value = q; b.connect(to); return b }, noise = to => { const s = A.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start() };
    eg = gain(.1); lp = filt('lowpass', 700, eg, 3); o = [['sawtooth', 1], ['triangle', .5], ['sawtooth', 2.01]].map(([type, m]) => { const n = A.createOscillator(); n.type = type; n.connect(lp); n.start(); return { n, m } });
    skid = gain(0); wind = gain(0); noise(filt('bandpass', 950, skid, 8)); noise(filt('highpass', 900, wind))
}
export function update(rpm, load, slip, v) { if (!A) return; const t = A.currentTime; o.forEach(x => x.n.frequency.setTargetAtTime(rpm / 60 * 2 * x.m, t, .04)); lp.frequency.setTargetAtTime(300 + rpm * .18 + load * 900, t, .05); eg.gain.setTargetAtTime(.08 + load * .12, t, .08); skid.gain.setTargetAtTime(Math.min(.3, slip), t, .05); wind.gain.setTargetAtTime(v * v * .00005, t, .1) }
export function pop(f = 110) { if (!A) return; const n = A.createOscillator(), g = A.createGain(), t = A.currentTime; n.type = 'square'; n.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); n.connect(g); g.connect(out); n.start(); n.stop(t + .16) }
export function mute() { muted = !muted; if (out) out.gain.value = muted ? 0 : .6 }
export function pause(p) { if (A) p ? A.suspend() : A.resume() }
 