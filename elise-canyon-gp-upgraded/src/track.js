import * as T from 'three';

export const N = 960;
const R = Math.random;
const V = (x, y, z) => new T.Vector3(x, y, z);
const alpine = [
  [-160, 0, -110], [-105, 1, -110], [-45, 2, -110], [20, 4, -110], [85, 5, -110], [140, 6, -110], [168, 8, -98], [183, 10, -75], [180, 12, -51], [164, 14, -32], [139, 16, -23], [113, 17, -29], [88, 18, -16], [67, 19, 10], [53, 20, 38], [32, 20, 62], [5, 19, 75], [-22, 17, 74], [-47, 15, 60], [-64, 14, 37], [-80, 14, 14], [-105, 13, 7], [-130, 11, -6], [-151, 9, -25], [-169, 7, -48], [-181, 4, -72], [-198, 2, -92], [-208, 1, -105], [-184, 0, -110]
];
const gp = [
  [-170, 0, -120], [-110, 1, -120], [-45, 2, -120], [20, 4, -120], [85, 5, -120], [145, 6, -120], [170, 8, -108], [188, 10, -85], [190, 12, -57], [176, 14, -32], [151, 15, -19], [123, 16, -18], [99, 17, -7], [79, 18, 13], [62, 19, 39], [40, 19, 61], [12, 18, 72], [-18, 16, 70], [-42, 14, 56], [-60, 12, 33], [-76, 10, 7], [-94, 8, -17], [-117, 7, -35], [-143, 8, -38], [-166, 10, -24], [-176, 12, -3], [-171, 13, 20], [-153, 14, 39], [-128, 15, 45], [-103, 14, 37], [-86, 12, 16], [-79, 10, -9], [-92, 8, -33], [-116, 6, -55], [-144, 4, -74], [-171, 2, -91], [-188, 1, -108], [-186, 0, -119], [-174, 0, -120]
];
const rally = [
  [0, 0, -170], [0, 2, -118], [0, 4, -62], [0, 7, -6], [0, 9, 48], [4, 11, 92], [20, 13, 122], [45, 14, 135], [69, 12, 122], [80, 10, 98], [72, 8, 72], [51, 7, 53], [26, 8, 49], [4, 10, 61], [-20, 12, 77], [-47, 13, 78], [-69, 12, 63], [-81, 10, 40], [-84, 8, 16], [-99, 6, -4], [-123, 5, -16], [-146, 6, -4], [-158, 8, 20], [-150, 10, 43], [-130, 11, 54], [-110, 9, 43], [-105, 7, 20], [-118, 4, -2], [-133, 2, -26], [-132, 0, -51], [-115, -1, -75], [-87, 0, -91], [-59, 1, -90], [-37, 2, -102], [-22, 2, -126], [-7, 1, -151], [12, 0, -174], [20, 0, -193], [8, 0, -205], [-5, 0, -201]
];
const mapDefs = [
  { id: 'alpine', name: 'Alpine Pass', mode: 'road', points: alpine, zones: [[178, -74, 'T1 HAIRPIN'], [-102, 43, 'RIDGE SWEEP'], [-169, -48, 'T3 LEFT'], [-200, -95, 'SOUTH BEND']] },
  { id: 'gp', name: 'Canyon GP', mode: 'gp', points: gp, zones: [[188, -61, 'T1 HAIRPIN'], [48, 49, 'T2 CHICANE'], [-157, 10, 'T3 HAIRPIN'], [-187, -102, 'FINAL TURN']] },
  { id: 'rally', name: 'Pine Ridge Rally', mode: 'rally', points: rally, zones: [[80, 98, 'T1 HAIRPIN'], [-84, 16, 'T2 LEFT'], [-158, 20, 'T3 HAIRPIN'], [-132, -51, 'FOREST BEND']] }
];
const requestedMap = (() => { try { return new URLSearchParams(location.search).get('map') || localStorage.getItem('eliseMap') || 'alpine'; } catch { return 'alpine'; } })();
const selectedMap = mapDefs.find(m => m.id === requestedMap) || mapDefs[0];
export const mapId = selectedMap.id;
export const mapName = selectedMap.name;
export const mapMode = selectedMap.mode;
export const mapOptions = mapDefs.map(({ id, name }) => ({ id, name }));
export const HALF = mapMode === 'rally' ? 4.6 : mapMode === 'road' ? 5.4 : 7.8;
const route = selectedMap.points.map(([x, y, z]) => V(x, y, z));
const curve = new T.CatmullRomCurve3(route, true, 'centripetal', 0.42);
export const pts = curve.getSpacedPoints(N).slice(0, N);
export const tan = pts.map((_, i) => curve.getTangentAt(i / N).normalize());
export const length = curve.getLength();
const side = i => {
  const t = tan[(i + N) % N];
  return V(t.z, 0, -t.x).normalize();
};
const wrap = i => (i % N + N) % N;
const hash = (x, y) => {
  const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return q - Math.floor(q);
};
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, j), hash(i + 1, j), u), T.MathUtils.lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export function fbm(x, y) {
  let out = 0, amp = 0.5;
  for (let i = 0; i < 5; i++) { out += amp * noise(x, y); x *= 2.03; y *= 2.03; amp *= 0.5; }
  return out;
}
export function tex(w, h, draw, rx = 1, ry = rx, colorSpace = T.SRGBColorSpace) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new T.CanvasTexture(c); t.colorSpace = colorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const material = p => new T.MeshStandardMaterial({ roughness: 0.92, ...p });
const roadSurface = i => pts[wrap(i)];
const worldAt = (i, lateral = 0, forward = 0, y = 0) => {
  const j = wrap(i), p = pts[j], s = side(j), t = tan[j];
  return V(p.x + s.x * lateral + t.x * forward, p.y + y, p.z + s.z * lateral + t.z * forward);
};
const headingAt = i => Math.atan2(tan[wrap(i)].x, tan[wrap(i)].z);

function ribbon(a, b, ya, yb, mat, color = null, start = 0, end = N) {
  const p = [], uv = [], c = [], col = new T.Color();
  const count = end - start;
  for (let k = 0; k < count; k++) {
    const i = wrap(start + k), j = wrap(i + 1), d = k * 1.6;
    const make = (idx, offset, dy, uvx, uvy) => {
      const q = pts[idx], n = side(idx);
      p.push(q.x + n.x * offset, q.y + dy, q.z + n.z * offset);
      uv.push(uvx, uvy);
      if (color) { col.set(typeof color === 'function' ? color(idx) : color); c.push(col.r, col.g, col.b); }
    };
    make(i, a, ya, 0, d); make(j, a, ya, 0, d + 1.6); make(i, b, yb, 1, d);
    make(i, b, yb, 1, d); make(j, a, ya, 0, d + 1.6); make(j, b, yb, 1, d + 1.6);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (color) g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  mat.side = T.DoubleSide;
  if (color) mat.vertexColors = true;
  const m = new T.Mesh(g, mat); m.receiveShadow = true; return m;
}
function instance(scene, geo, mat, entries, setColor = false) {
  const m = new T.InstancedMesh(geo, mat, entries.length), d = new T.Object3D(), c = new T.Color();
  entries.forEach((e, i) => {
    d.position.copy(e.p); d.rotation.set(0, e.a || 0, 0); d.scale.copy(e.s || V(1, 1, 1)); d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
    if (setColor && e.c) m.setColorAt(i, c.set(e.c));
  });
  m.instanceMatrix.needsUpdate = true; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}
const asphaltTexture = tex(512, 512, g => {
  g.fillStyle = '#343638'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 62000; i++) {
    const v = 26 + Math.random() * 60;
    g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 2) + ',' + (0.08 + Math.random() * 0.2) + ')';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2.5, 1 + Math.random() * 2.5);
  }
  g.strokeStyle = 'rgba(10,12,14,.18)'; g.lineWidth = 1;
  for (let i = 0; i < 42; i++) {
    let x = Math.random() * 512, y = Math.random() * 512; g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 8; j++) { x += Math.random() * 28 - 14; y += Math.random() * 24 - 12; g.lineTo(x, y); }
    g.stroke();
  }
});
const asphaltBump = tex(512, 512, g => {
  g.fillStyle = '#777'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 50000; i++) { const v = 70 + Math.random() * 115; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1 + Math.random() * 2); }
}, 1, 1, T.NoColorSpace);
const asphaltMat = material({ color: 0xffffff, map: asphaltTexture, bumpMap: asphaltBump, bumpScale: 0.065, roughness: 0.78 });
const gravelTex = tex(256, 256, g => {
  g.fillStyle = '#7e7568'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8000; i++) { g.fillStyle = ['#4d493f', '#aaa08c', '#61594d', '#8a8274'][i % 4]; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 1 + Math.random() * 2, Math.random() * 3, 0, 7); g.fill(); }
});
const gravelMat = material({ map: gravelTex, bumpMap: gravelTex, bumpScale: 0.12, roughness: 1 });
const runTex = tex(128, 128, g => {
  g.fillStyle = '#4e5559'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#d9dddc'; g.lineWidth = 22;
  for (let x = -100; x < 180; x += 52) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 100, 0); g.stroke(); }
}, 1, 1);
const runoffMat = material({ map: runTex, bumpMap: asphaltBump, bumpScale: 0.035, roughness: 0.88 });
const whiteMat = material({ color: 0xf2f3ee, roughness: 0.58 });
const yellowMat = material({ color: 0xe6b930, roughness: 0.62 });
const steelMat = material({ color: 0x566068, metalness: 0.78, roughness: 0.38 });
const redMat = material({ color: 0xe8342a, roughness: 0.6 });
const blackRubber = new T.MeshBasicMaterial({ color: 0x101113, transparent: true, opacity: 0.32, depthWrite: false });

function curvature(i) {
  const before = tan[wrap(i - 3)], after = tan[wrap(i + 3)];
  return before.x * after.z - before.z * after.x;
}
function closest(x, z) {
  let bi = 0, bd = Infinity;
  for (let i = 0; i < N; i++) { const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  return bi;
}
export const zones = selectedMap.zones.map(([x, z, name]) => ({ i: closest(x, z), name }));
export const nearest = p => {
  const hint = Number.isInteger(p.i);
  const origin = hint ? wrap(p.i) : 0;
  let best = origin, dist = Infinity;
  const scan = 64;
  for (let k = hint ? -scan : 0; k < (hint ? scan : N); k++) {
    const i = hint ? wrap(origin + k) : k, q = pts[i], d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
    if (d < dist) { dist = d; best = i; }
  }
  if (hint && dist > 36 * 36) {
    for (let i = 0; i < N; i++) { const q = pts[i], d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < dist) { dist = d; best = i; } }
  }
  const n = side(best), q = pts[best], j = wrap(best + 1), f = 0;
  return { i: best, side: n, off: (p.x - q.x) * n.x + (p.z - q.z) * n.z, y: T.MathUtils.lerp(q.y, pts[j].y, f) };
};
export function trackY(i) { const j = wrap(i), k = wrap(j + 1); return (pts[j].y + pts[k].y) * 0.5; }
export const clear = (x, z, r) => {
  const rr = r * r;
  for (let i = 0; i < N; i += 3) { const p = pts[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < rr) return false; }
  return true;
};

function makeChecker() {
  return tex(256, 64, g => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) {
      g.fillStyle = (x + y) % 2 ? '#f4f4ed' : '#17191c'; g.fillRect(x * 16, y * 16, 16, 16);
    }
  });
}
function panelTexture(text, color) {
  return tex(256, 128, g => {
    g.fillStyle = '#f3f4f1'; g.fillRect(0, 0, 256, 128);
    g.fillStyle = color || '#18222a'; g.fillRect(0, 0, 256, 25);
    g.fillStyle = '#15191d'; g.font = 'bold 60px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 82);
  });
}
function orientAt(i, lateral = 0) {
  const p = worldAt(i, lateral, 0, 0.15);
  return { p, a: headingAt(i) };
}
function addBoard(scene, i, label, sideSign = -1) {
  const p = worldAt(i, sideSign * 11.2, 0, 0.04), g = new T.Group();
  const post = new T.Mesh(new T.BoxGeometry(0.12, 1.65, 0.12), steelMat); post.position.set(0, 0.82, 0);
  const face = new T.Mesh(new T.PlaneGeometry(2.1, 1.05), material({ map: panelTexture(label, label === 'DRS' ? '#1e7c55' : '#d72b24'), roughness: 0.75 }));
  face.position.set(0, 1.75, 0.04);
  g.add(post, face); g.position.copy(p); g.rotation.y = headingAt(i); scene.add(g);
}
function addStand(scene, index, lateral) {
  const root = new T.Group(); root.position.copy(worldAt(index, lateral, 0, 0)); root.rotation.y = headingAt(index); scene.add(root);
  const concrete = material({ color: 0x7e8589, roughness: 0.92 });
  const dark = material({ color: 0x26313a, metalness: 0.38, roughness: 0.68 });
  const base = new T.Mesh(new T.BoxGeometry(16, 1, 64), concrete); base.position.set(0, 1.8, 0); base.castShadow = true; root.add(base);
  const seats = [], people = [], palette = [0xe8e5dc, 0x1a4e7a, 0xd33228, 0xf0bd42, 0x2b343d, 0x718c73];
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 27; col++) {
      const z = -30 + col * 2.3, x = -7 + row * 1.4, y = 1.2 + row * 0.55;
      seats.push({ p: V(x, y, z), a: 0, s: V(1.3, 0.28, 2.1) });
      if ((row + col) % 2 === 0) people.push({ p: V(x, y + 0.55, z), a: 0, s: V(1, 1, 1), c: palette[Math.floor(R() * palette.length)] });
    }
  }
  instance(root, new T.BoxGeometry(1, 1, 1), dark, seats);
  const crowd = instance(root, new T.SphereGeometry(0.18, 6, 5), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), people, true);
  crowd.castShadow = false;
  for (const z of [-31, 31]) {
    const p = new T.Mesh(new T.BoxGeometry(0.45, 10, 0.45), steelMat); p.position.set(8, 5, z); root.add(p);
  }
  const roof = new T.Mesh(new T.BoxGeometry(18, 0.45, 68), dark); roof.position.set(0, 8.7, 0); root.add(roof);
  const fascia = new T.Mesh(new T.BoxGeometry(0.5, 2.1, 68), material({ color: 0x203647 })); fascia.position.set(8.9, 7.1, 0); root.add(fascia);
}
function addPits(scene, straightEnd) {
  // Pit lane runs parallel to the start/finish straight with a defined painted split.
  scene.add(ribbon(-20.5, -10.1, 0.03, 0.03, asphaltMat, null, 0, straightEnd));
  scene.add(ribbon(-10.2, -9.9, 0.05, 0.05, yellowMat, null, 0, straightEnd));
  scene.add(ribbon(-20.2, -19.9, 0.05, 0.05, whiteMat, null, 0, straightEnd));
  const glass = new T.MeshPhysicalMaterial({ color: 0x8cb5c3, roughness: 0.2, metalness: 0.15, transmission: 0.18, transparent: true, opacity: 0.72 });
  const concrete = material({ color: 0xb8b6ad, roughness: 0.88 });
  const roof = material({ color: 0x333b43, metalness: 0.35, roughness: 0.58 });
  for (let bay = 0; bay < 9; bay++) {
    const i = Math.max(0, Math.round(straightEnd * (bay + 0.55) / 9.5)), g = new T.Group();
    g.position.copy(worldAt(i, -31.5, 0, 0)); g.rotation.y = headingAt(i);
    const block = new T.Mesh(new T.BoxGeometry(13, 5.2, 19), concrete); block.position.y = 2.6; g.add(block);
    const opening = new T.Mesh(new T.BoxGeometry(0.12, 3.1, 13.5), glass); opening.position.set(6.57, 2.0, 0); g.add(opening);
    const cap = new T.Mesh(new T.BoxGeometry(14, 0.65, 20), roof); cap.position.set(0, 5.5, 0); g.add(cap);
    const sign = new T.Mesh(new T.BoxGeometry(0.3, 1.0, 16), material({ color: bay % 2 ? 0xd4d1c6 : 0x20272c })); sign.position.set(6.72, 4.5, 0); g.add(sign);
    scene.add(g);
  }
  const wallEntries = [];
  for (let i = 0; i < straightEnd; i += 5) wallEntries.push({ p: worldAt(i, -21.5, 0, 1.1), a: headingAt(i), s: V(0.22, 1.25, 4.1) });
  instance(scene, new T.BoxGeometry(1, 1, 1), material({ color: 0xadb4b3, metalness: 0.52, roughness: 0.45 }), wallEntries);
}
export function addRacingLine(scene) {
  const p = [], colors = [], col = new T.Color();
  for (let i = 0; i < N; i++) {
    const j = wrap(i + 1), c = Math.abs(curvature(i + 2));
    col.set(c > 0.11 ? 0xff4638 : c > 0.055 ? 0xffd043 : 0x67e2b2);
    const a = worldAt(i, 0, 0, 0.09), b = worldAt(j, 0, 0, 0.09);
    p.push(a.x, a.y, a.z, b.x, b.y, b.z); for (let k = 0; k < 2; k++) colors.push(col.r, col.g, col.b);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const m = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
  m.frustumCulled = false; scene.add(m); return m;
}
export function buildTrack(scene) {
  const grassTex = tex(256, 256, g => {
    g.fillStyle = '#526044'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 18000; i++) { g.fillStyle = ['#283e2a', '#75834b', '#9a8b54', '#364b31'][i % 4]; g.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 4); }
  }, 38, 38);
  const ground = new T.Mesh(new T.PlaneGeometry(580, 580, 180, 180).rotateX(-Math.PI / 2), material({ map: grassTex, roughness: 1 }));
  ground.position.y = -0.2; ground.receiveShadow = true; scene.add(ground);
  const hills = new T.RingGeometry(245, 820, 360, 110).rotateX(-Math.PI / 2);
  const hp = hills.attributes.position, hc = [], hcolor = new T.Color();
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), z = hp.getZ(i), y = peak(x, z);
    hp.setY(i, y - 0.15);
    hcolor.set(y > 160 ? 0xd4d9dc : y > 95 ? 0x4d554f : y > 24 ? 0x29392d : 0x48513a).multiplyScalar(0.72 + fbm(x / 8, z / 8) * 0.62);
    hc.push(hcolor.r, hcolor.g, hcolor.b);
  }
  hills.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); hills.computeVertexNormals();
  const ridge = new T.Mesh(hills, material({ vertexColors: true, roughness: 1, side: T.DoubleSide }));
  ridge.receiveShadow = true; scene.add(ridge);

  const surface = mapMode === 'rally' ? gravelMat : asphaltMat;
  scene.add(ribbon(-HALF, HALF, 0.02, 0.02, surface));
  if (mapMode === 'road') {
    scene.add(ribbon(-HALF, -HALF + 0.17, 0.05, 0.05, whiteMat));
    scene.add(ribbon(HALF - 0.17, HALF, 0.05, 0.05, whiteMat));
    scene.add(ribbon(-0.2, -0.08, 0.055, 0.055, yellowMat));
    scene.add(ribbon(0.08, 0.2, 0.055, 0.055, yellowMat));
    scene.add(ribbon(-11.5, -HALF - 0.4, 0.01, 0.01, gravelMat));
    scene.add(ribbon(HALF + 0.4, 11.5, 0.01, 0.01, gravelMat));
  } else if (mapMode === 'rally') {
    scene.add(ribbon(-HALF, -HALF + 0.12, 0.05, 0.05, yellowMat));
    scene.add(ribbon(HALF - 0.12, HALF, 0.05, 0.05, yellowMat));
  } else {
    scene.add(ribbon(-HALF - 0.5, -HALF + 0.01, 0.04, 0.04, whiteMat));
    scene.add(ribbon(HALF - 0.01, HALF + 0.5, 0.04, 0.04, whiteMat));
    scene.add(ribbon(-13.8, -HALF - 0.55, 0.005, 0.005, runoffMat));
    scene.add(ribbon(HALF + 0.55, 13.8, 0.005, 0.005, runoffMat));
  }
  scene.add(ribbon(-3.15, -1.45, 0.055, 0.055, blackRubber));
  scene.add(ribbon(1.2, 3.0, 0.055, 0.055, blackRubber));

  // Braking rubber trails fade into the hairpins and chicane.
  const streaks = [];
  for (const z of zones) for (let n = 0; n < 26; n++) {
    const i = wrap(z.i - 68 + Math.floor(R() * 42)), off = (R() - 0.5) * 8.8;
    streaks.push({ p: worldAt(i, off, (R() - 0.5) * 1.7, 0.075), a: headingAt(i), s: V(0.035 + R() * 0.045, 1, 1.8 + R() * 4) });
  }
  const marks = instance(scene, new T.BoxGeometry(1, 0.006, 1), new T.MeshBasicMaterial({ color: 0x191a1b, transparent: true, opacity: 0.55, depthWrite: false }), streaks);
  marks.castShadow = false;

  if (mapMode === 'gp') {
    const curbRed = [], curbWhite = [], stripes = [], gravelRanges = [];
    for (const z of zones) {
      const turnInside = curvature(z.i) < 0 ? 1 : -1;
      gravelRanges.push([wrap(z.i - 48), wrap(z.i + 56), -turnInside]);
      for (let n = 0; n < 32; n++) {
        const i = wrap(z.i - 62 + n * 4), c = curvature(i), inside = c < 0 ? 1 : -1;
        const entry = { p: worldAt(i, inside * (HALF + 0.35), 0, 0.12), a: headingAt(i), s: V(1, 1, 1) };
        (Math.floor((i + z.i) / 4) % 2 ? curbRed : curbWhite).push(entry);
        const outer = -inside;
        for (let j = 0; j < 2; j++) stripes.push({ p: worldAt(i, outer * (HALF + 2.2 + j * 1.5), 0, 0.10), a: headingAt(i), s: V(1, 1, 1), c: j ? 0xeff1ee : 0x4b9d80 });
      }
    }
    instance(scene, new T.BoxGeometry(0.98, 0.25, 2.8), redMat, curbRed);
    instance(scene, new T.BoxGeometry(0.98, 0.25, 2.8), whiteMat, curbWhite);
    instance(scene, new T.BoxGeometry(0.72, 0.055, 2.8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }), stripes, true);
    const tecpro = [], tires = [];
    for (const z of zones) {
      const outside = curvature(z.i) < 0 ? -1 : 1;
      for (let n = 0; n < 42; n++) {
        const i = wrap(z.i - 42 + n * 2);
        tecpro.push({ p: worldAt(i, outside * (HALF + 4.45), 0, 0.42), a: headingAt(i), s: V(1.4, 0.8, 0.68), c: n % 3 === 0 ? 0xd63b31 : 0xd8d9d5 });
        for (let row = 0; row < 2; row++) tires.push({ p: worldAt(i, outside * (HALF + 6.35), 0, 0.48 + row * 0.72), a: headingAt(i), s: V(1, 1, 1) });
      }
    }
    instance(scene, new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }), tecpro, true);
    instance(scene, new T.TorusGeometry(0.45, 0.18, 7, 12).rotateY(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x17191b, roughness: 0.95 }), tires);
    for (const [start, end, sign] of gravelRanges) {
      const a = sign < 0 ? -18 : 13.9, b = sign < 0 ? -13.9 : 18;
      if (end > start) scene.add(ribbon(a, b, 0.01, 0.01, gravelMat, null, start, end));
      else { scene.add(ribbon(a, b, 0.01, 0.01, gravelMat, null, start, N)); scene.add(ribbon(a, b, 0.01, 0.01, gravelMat, null, 0, end)); }
    }
  }

  let startLights = [];
  if (mapMode === 'gp') {
    const check = new T.Mesh(new T.PlaneGeometry(HALF * 2, 1.7), material({ map: makeChecker(), roughness: 0.8 }));
    check.rotation.x = -Math.PI / 2; check.rotation.y = headingAt(0); check.position.copy(worldAt(0, 0, 0, 0.08)); scene.add(check);
    const grid = [];
    for (let i = 22; i < 182; i += 20) for (const lane of [-3.7, 3.7]) grid.push({ p: worldAt(i, lane, 0, 0.09), a: headingAt(i), s: V(1.6, 0.035, 4.4) });
    instance(scene, new T.BoxGeometry(1, 1, 1), yellowMat, grid);
    for (let i = 28; i < 170; i += 40) {
      const sign = new T.Mesh(new T.PlaneGeometry(1.2, 0.52), material({ map: panelTexture(String(1 + Math.floor((i - 28) / 40)), '#243442') }));
      sign.rotation.x = -Math.PI / 2; sign.rotation.y = headingAt(i); sign.position.copy(worldAt(i, 0, 0, 0.11)); scene.add(sign);
    }
    const straightEnd = closest(0, -120);
    addPits(scene, straightEnd);
    addStand(scene, closest(-85, -120), 28);
    addStand(scene, closest(55, -120), 28);
  } else {
    const guardrails = [], supports = [];
    const offset = mapMode === 'road' ? HALF + 3.1 : HALF + 2.2;
    for (let i = 0; i < N; i += 3) for (const sideSign of [-1, 1]) {
      guardrails.push({ p: worldAt(i, sideSign * offset, 0.82, 0), a: headingAt(i), s: V(0.2, 0.35, 2.6) });
      if (i % 9 === 0) supports.push({ p: worldAt(i, sideSign * offset, 0.42, 0), a: headingAt(i), s: V(0.18, 0.84, 0.18) });
    }
    instance(scene, new T.BoxGeometry(1, 1, 1), steelMat, guardrails);
    instance(scene, new T.BoxGeometry(1, 1, 1), steelMat, supports);
  }

  // Armco, posts and catch fencing are instanced around the full course.
  const rails = [], posts = [], fence = [];
  if (mapMode === 'gp') for (let i = 0; i < N; i += 4) {
    for (const sign of [-1, 1]) {
      rails.push({ p: worldAt(i, sign * 15.2, 1.0, 0), a: headingAt(i), s: V(0.24, 0.32, 3.5) });
      if (i % 12 === 0) posts.push({ p: worldAt(i, sign * 15.2, 0.52, 0), a: headingAt(i), s: V(0.22, 1.05, 0.22) });
      if ((i > 880 || i < 145) && sign > 0 || (i > 620 && i < 780 && sign < 0)) {
        fence.push({ p: worldAt(i, sign * 16.5, 3.2, 0), a: headingAt(i), s: V(0.12, 4.6, 0.12) });
      }
    }
  }
  instance(scene, new T.BoxGeometry(1, 1, 1), steelMat, rails);
  instance(scene, new T.BoxGeometry(1, 1, 1), material({ color: 0x596166, metalness: 0.75, roughness: 0.5 }), posts);
  instance(scene, new T.BoxGeometry(1, 1, 1), steelMat, fence);

  // Distance boards: 150/100/50 m before the major braking points, plus DRS.
  if (mapMode === 'gp') {
    for (const zone of zones) {
      for (const d of [150, 100, 50]) {
        const idx = wrap(zone.i - Math.round(d / length * N));
        addBoard(scene, idx, String(d) + 'm', -1);
      }
    }
    addBoard(scene, wrap(zones[0].i + 90), 'DRS', 1);
  }

  // Start/finish gantry and five paired red start lights.
  if (mapMode === 'gp') {
    const gantry = new T.Group(), frame = material({ color: 0x252d34, metalness: 0.65, roughness: 0.34 });
    for (const x of [-10.5, 10.5]) {
      const post = new T.Mesh(new T.BoxGeometry(0.52, 7.1, 0.52), frame); post.position.set(x, 3.55, 0); gantry.add(post);
    }
    const beam = new T.Mesh(new T.BoxGeometry(22, 0.8, 0.72), frame); beam.position.y = 7.1; gantry.add(beam);
    const banner = new T.Mesh(new T.BoxGeometry(13.5, 1.1, 0.18), material({ color: 0x1e252b }));
    banner.position.set(0, 6.1, 0.42); gantry.add(banner);
    startLights = [];
    for (let i = 0; i < 5; i++) {
      const pod = new T.Mesh(new T.BoxGeometry(1.65, 0.85, 0.7), material({ color: 0x15191d, metalness: 0.45, roughness: 0.32 }));
      pod.position.set((i - 2) * 2.25, 7.15, 0.56); gantry.add(pod);
      for (const yy of [-0.18, 0.18]) {
        const m = new T.Mesh(new T.SphereGeometry(0.19, 12, 10), new T.MeshStandardMaterial({ color: 0x260307, emissive: 0x9f0012, emissiveIntensity: 0.02, roughness: 0.28 }));
        m.position.set((i - 2) * 2.25, 7.15 + yy, 0.98); gantry.add(m); startLights.push(m.material);
      }
    }
    gantry.position.copy(pts[0]); gantry.position.y += 0.2; gantry.rotation.y = headingAt(0); scene.add(gantry);
  }

  return { startLights };
}

export function hill(x, z) {
  let d = Infinity;
  for (let i = 0; i < N; i += 3) d = Math.min(d, (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2);
  return T.MathUtils.smoothstep(Math.sqrt(d), 18, 58) * (1 - T.MathUtils.smoothstep(Math.hypot(x, z), 190, 250)) * Math.max(0, fbm(x / 55 + 9, z / 55) * 32 - 9);
}
export function peak(x, z) {
  const r = Math.hypot(x, z), rise = T.MathUtils.smoothstep(r, 240, 370) * (1 - T.MathUtils.smoothstep(r, 600, 700));
  const ridge = 1 - Math.abs(fbm(x / 100, z / 100) * 2 - 1);
  return rise * (ridge ** 2 * 165 + fbm(x / 22, z / 22) * 26 - 10) + 230 * Math.exp(-((x - 500) ** 2 + (z + 110) ** 2) / 15000) * (0.55 + ridge * 0.6);
}
