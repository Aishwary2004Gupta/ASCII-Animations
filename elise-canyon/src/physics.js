import { nearest, HALF, pts, tan } from './track.js';
const TOP = [14, 22, 30, 38, 46, 56], PULL = [7.5, 6, 4.8, 3.8, 3, 2.4];
export const s = {};
export function reset(i = 590) { Object.assign(s, { x: pts[i].x, z: pts[i].z, h: Math.atan2(tan[i].x, tan[i].z), v: 0, st: 0, gear: 0, rpm: 1000, pitch: 0, roll: 0, slip: 0, shifted: false, hit: false, i }); s.dir = s.h }
export function step(dt, k) {
    const th = k.f ? 1 : 0, br = k.b ? 1 : 0, old = s.v, rev = s.v < .5 && br && !th;
    let a = 0; if (th) a = s.v < -.5 ? 14 : PULL[s.gear] * (.7 + .3 * Math.sin(Math.PI * s.rpm / 8500)); if (br) a = rev ? -4 : -16;
    a -= Math.sign(s.v) * (.25 + .0007 * s.v * s.v + (k.h ? 5 : 0)); s.v = Math.max(-8, s.v + a * dt); if (!th && !br && Math.abs(s.v) < .2) s.v = 0;
    s.shifted = false; const av = Math.abs(s.v);
    if (av > TOP[s.gear] * .93 && s.gear < 5) { s.gear++; s.shifted = true } else if (s.gear && av < TOP[s.gear - 1] * .7) s.gear--;
    s.rpm += (1000 + 7000 * Math.min(1, av / TOP[s.gear]) - s.rpm) * Math.min(1, dt * 12);
    const slip = Math.atan2(Math.sin(s.h - s.dir), Math.cos(s.h - s.dir));
    const want = ((k.l ? 1 : 0) - (k.r ? 1 : 0)) * .55 / (1 + av / 18) - (k.h ? 0 : slip * .6); s.st += (want - s.st) * Math.min(1, dt * 8);
    const lim = 13 / Math.max(av, 6), yaw = Math.max(-lim, Math.min(lim, s.v * Math.tan(s.st) / 2.3)) * (k.h ? 1.6 : 1);
    s.h += yaw * dt; s.dir += Math.atan2(Math.sin(s.h - s.dir), Math.cos(s.h - s.dir)) * Math.min(1, (k.h ? 1.4 : 8) * dt);
    s.x += Math.sin(s.dir) * s.v * dt; s.z += Math.cos(s.dir) * s.v * dt; s.slip = av > 6 ? Math.abs(slip) : 0;
    const n = nearest(s); s.i = n.i; s.hit = false;
    if (Math.abs(n.off) > HALF + .3) { const e = n.off - Math.sign(n.off) * (HALF + .3); s.x -= n.side.x * e; s.z -= n.side.z * e; s.hit = av > 8; s.v *= 1 - Math.min(1, dt * 3); const along = Math.atan2(tan[n.i].x, tan[n.i].z), f = Math.cos(s.dir - along) < 0 ? along + Math.PI : along; s.dir = f; s.h += Math.atan2(Math.sin(f - s.h), Math.cos(f - s.h)) * Math.min(1, dt * 5) }
    const t = Math.min(1, dt * 6); s.pitch += (-(s.v - old) / Math.max(dt, .001) * .003 - s.pitch) * t; s.roll += (yaw * s.v * .0035 - s.roll) * t
}
