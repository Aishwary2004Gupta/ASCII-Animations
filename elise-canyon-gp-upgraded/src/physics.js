import { nearest, HALF, pts, tan, N, mapMode } from './track.js';

const SHIFT_SPEED = [16, 27, 39, 52, 65, 78];
const THROTTLE = [12.5, 9.4, 7.6, 6.1, 4.8, 3.7];
export const vehicleOptions = [
  { id: 'sport', name: 'Elise Sport', power: 1, speed: 1, grip: 1.16, steer: 1.08, drift: 1.05 },
  { id: 'gt', name: 'Elise GT', power: 1.18, speed: 1.13, grip: 1.06, steer: 0.98, drift: 1.16 },
  { id: 'cup', name: 'Elise Cup', power: 1.1, speed: 1.05, grip: 1.32, steer: 1.17, drift: 0.92 }
];
let setup = vehicleOptions[0];
export function setVehicle(id) { setup = vehicleOptions.find(v => v.id === id) || vehicleOptions[0]; return setup; }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const s = {};

export function reset(i = N - 8) {
  const q = pts[(i + N) % N], t = tan[(i + N) % N];
  Object.assign(s, {
    x: q.x, y: q.y, z: q.z, h: Math.atan2(t.x, t.z), dir: Math.atan2(t.x, t.z),
    v: 0, st: 0, gear: 0, rpm: 1000, pitch: 0, roll: 0, slip: 0,
    shifted: false, hit: false, onCurb: false, offTrack: 0, i: (i + N) % N, boost: 1, boosting: false
  });
}

export function step(dt, k) {
  const throttle = k.f ? 1 : 0, brake = k.b ? 1 : 0, oldV = s.v;
  let a = 0;
  if (throttle) a = (s.v < -0.5 ? 13 : THROTTLE[s.gear] * setup.power) * (0.82 + 0.18 * Math.sin(Math.PI * s.rpm / 9000));
  if (brake) a = s.v < 0 && !throttle ? 5.5 : -24;
  s.boosting = !!(k.x && throttle && s.boost > 0);
  s.boost = Math.max(0, Math.min(1, s.boost + dt * (s.boosting ? -0.28 : 0.09)));
  if (s.boosting) a += 7.5;
  const drag = 0.34 + 0.00092 * s.v * s.v + (k.h ? 6.5 : 0);
  a -= Math.sign(s.v) * drag;
  s.v = clamp(s.v + a * dt, -9, SHIFT_SPEED[5] * setup.speed + 4);
  if (!throttle && !brake && Math.abs(s.v) < 0.25) s.v = 0;

  s.shifted = false;
  const speed = Math.abs(s.v);
  if (speed > SHIFT_SPEED[s.gear] * setup.speed * 0.96 && s.gear < 5) { s.gear++; s.shifted = true; }
  else if (s.gear > 0 && speed < SHIFT_SPEED[s.gear - 1] * setup.speed * 0.69) s.gear--;
  const targetRpm = 1050 + 7350 * Math.min(1, speed / (SHIFT_SPEED[s.gear] * setup.speed));
  s.rpm += (targetRpm - s.rpm) * Math.min(1, dt * 12);

  // Fast steering response with a lateral grip cap. Handbrake raises yaw and lets
  // the rear rotate in a controlled, recoverable slide.
  const steerInput = (k.r ? 1 : 0) - (k.l ? 1 : 0);
  const maxSteer = 0.59 * setup.steer / (1 + speed / 42);
  const wanted = steerInput * maxSteer - (k.h ? 0 : angleDelta(s.h, s.dir) * 0.34);
  s.st += (wanted - s.st) * Math.min(1, dt * 11);
  let yaw = s.v * Math.tan(s.st) / 2.65;
  const surfaceGrip = mapMode === 'rally' ? 0.76 : mapMode === 'road' ? 1.12 : 1.18;
  const latLimit = (11.7 + Math.min(2.8, speed * 0.04)) * setup.grip * surfaceGrip / Math.max(speed, 4);
  yaw = clamp(yaw, -latLimit, latLimit);
  if (k.h) yaw *= 1.24 * setup.drift;
  s.h += yaw * dt;
  s.dir += angleDelta(s.h, s.dir) * Math.min(1, (k.h ? 3.4 : 10.2) * dt);

  s.x += Math.sin(s.dir) * s.v * dt;
  s.z += Math.cos(s.dir) * s.v * dt;
  const n = nearest(s); s.i = n.i; s.y = pts[n.i].y;
  const off = n.off, absOff = Math.abs(off), edge = HALF + (mapMode === 'road' ? 3.0 : mapMode === 'rally' ? 2.4 : 5.2);
  s.onCurb = absOff > HALF - 0.9 && absOff < HALF + 1.5;
  s.offTrack = Math.max(0, absOff - HALF - 0.15);
  s.slip = speed > 5 ? Math.abs(angleDelta(s.h, s.dir)) : 0;
  s.hit = false;
  if (absOff > edge) {
    const excess = absOff - edge;
    s.x -= n.side.x * Math.sign(off) * excess;
    s.z -= n.side.z * Math.sign(off) * excess;
    s.hit = speed > 8;
    s.v *= 1 - Math.min(1, dt * 2.7);
    const along = Math.atan2(tan[n.i].x, tan[n.i].z);
    const facing = Math.cos(s.dir - along) < 0 ? along + Math.PI : along;
    s.dir += angleDelta(facing, s.dir) * Math.min(1, dt * 4.2);
    s.h += angleDelta(s.dir, s.h) * Math.min(1, dt * 5.5);
  } else if (s.offTrack > 0.25) {
    s.v *= 1 - Math.min(0.08, dt * (0.42 + s.offTrack * 0.045));
  }

  const blend = Math.min(1, dt * 6);
  const longitudinal = (s.v - oldV) / Math.max(dt, 0.001);
  s.pitch += (-longitudinal * 0.0027 - s.pitch) * blend;
  s.roll += (yaw * s.v * 0.0028 - s.roll) * blend;
}
