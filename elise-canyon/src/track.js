import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const HALF = 6, N = 600;
const curve = new T.CatmullRomCurve3([[0, -100], [70, -105], [120, -60], [95, -5], [130, 55], [85, 110], [20, 75], [-45, 115], [-120, 80], [-95, 10], [-130, -55], [-70, -105]].map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal');
export const pts = curve.getSpacedPoints(N).slice(0, N);
export const tan = pts.map((_, i) => curve.getTangentAt(i / N));
const R = Math.random, side = i => new T.Vector3(tan[i].z, 0, -tan[i].x);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, j), hash(i + 1, j), u), T.MathUtils.lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) }
const fbm = (x, y) => { let s = 0, a = .5; for (let o = 0; o < 5; o++) { s += a * noise(x, y); x *= 2.03; y *= 2.03; a *= .5 } return s };
function tex(w, h, draw, rx = 1, ry = rx) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t }
const speckle = (base, cols, n, size) => g => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(R() * 512, R() * 512, 1 + R() * size, 1 + R() * size) } };
function ribbon(a, b, ya, yb, mat, color) {
    const p = [], uv = [], c = [], col = new T.Color();
    for (let i = 0; i < N; i++) {
        col.set(color ? color(i) : 0xffffff); const v = (k, o, y, d) => { const j = k % N, s = side(j); p.push(pts[j].x + s.x * o, y, pts[j].z + s.z * o); uv.push(o / 4, d / 4); c.push(col.r, col.g, col.b) };
        const d = i * 1.7; v(i, a, ya, d); v(i + 1, a, ya, d + 1.7); v(i, b, yb, d); v(i, b, yb, d); v(i + 1, a, ya, d + 1.7); v(i + 1, b, yb, d + 1.7)
    }
    const g = new T.BufferGeometry();[['position', p, 3], ['uv', uv, 2], ['color', c, 3]].forEach(([n, d, s]) => g.setAttribute(n, new T.Float32BufferAttribute(d, s))); g.computeVertexNormals();
    mat.vertexColors = true; mat.side = T.DoubleSide; const m = new T.Mesh(g, mat); m.receiveShadow = true; return m
}
const std = o => new T.MeshStandardMaterial({ roughness: .95, ...o });
function inst(scene, geo, mat, n, place) { const m = new T.InstancedMesh(geo, mat, n), d = new T.Object3D(), col = new T.Color(); for (let i = 0; i < n; i++) { d.rotation.set(0, 0, 0); place(d, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.setScalar(.7 + R() * .45)) } scene.add(m); return m }
const clear = (x, z, r) => !pts.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);
function spot(d, min, max) { let x, z; do { x = R() * 440 - 220; z = R() * 440 - 220 } while (!clear(x, z, min) || (max && clear(x, z, max))); d.position.set(x, 0, z) }
function cards(w, h, n) { const list = []; for (let i = 0; i < n; i++)list.push(new T.PlaneGeometry(w, h).translate(0, h / 2, 0).rotateY(i * Math.PI / n)); const g = mergeGeometries(list), a = g.attributes.normal; for (let i = 0; i < a.count; i++)a.setXYZ(i, 0, 1, 0); return g }
const pine = g => {
    g.strokeStyle = '#3b2a1c'; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 30); g.stroke(); g.lineWidth = 1.6;
    for (let y = 20; y < 460; y += 9) { const w = 8 + (y / 460) * 112 * (.7 + R() * .3); for (const s of [-1, 1]) for (let k = 0; k < w; k += 2) { const x = 128 + s * k, yy = y + k * .3 + R() * 5; g.strokeStyle = `hsl(${95 + R() * 40},${25 + R() * 25}%,${10 + R() * 19}%)`; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s * R() * 9, yy + 4 + R() * 12); g.stroke() } }
};
const tuft = g => { for (let i = 0; i < 150; i++) { const x = 20 + R() * 216; g.strokeStyle = `hsl(${55 + R() * 45},35%,${18 + R() * 26}%)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + R() * 20 - 10, 80, x + R() * 50 - 25, 20 + R() * 80); g.stroke() } };
function land(scene) {
    const g = new T.RingGeometry(230, 700, 360, 70).rotateX(-Math.PI / 2), p = g.attributes.position, c = [], col = new T.Color();
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), rise = T.MathUtils.smoothstep(r, 240, 450) * (1 - T.MathUtils.smoothstep(r, 600, 700)), ridge = 1 - Math.abs(fbm(x / 110, z / 110) * 2 - 1), h = rise * (ridge ** 2.4 * 150 + fbm(x / 28, z / 28) * 18 - 8); p.setY(i, h - .1);
        const n = fbm(x / 9, z / 9); col.set(h > 100 + n * 30 ? 0xd9dde2 : h > 48 + n * 40 ? 0x6e655c : h > 3 ? 0x28351f : 0x4a5228).multiplyScalar(.7 + n * .6); c.push(col.r, col.g, col.b)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); scene.add(new T.Mesh(g, std({ vertexColors: true, roughness: 1 })))
}
export function buildTrack(scene) {
    const asphalt = tex(512, 512, speckle('#4a4a4d', ['#2c2c2e', '#6a6a6c', '#3a3a3c', '#7d7b78'], 26000, 2)), gravel = tex(512, 512, speckle('#7a6c58', ['#4d4336', '#a2957f', '#6a5d4a'], 9000, 6)), grass = tex(512, 512, speckle('#4c5a2a', ['#35441c', '#66723a', '#5b5a2e', '#7c7a48'], 24000, 3), 90);
    scene.add(ribbon(-HALF, HALF, 0, 0, std({ map: asphalt, bumpMap: asphalt, bumpScale: 1.2, roughness: .82 })));
    const rubber = std({ color: 0x000000, transparent: true, opacity: .2, depthWrite: false }); for (const o of [-2.1, .5]) scene.add(ribbon(o, o + 1.6, .004, .004, rubber));
    const paint = std({ color: 0xd8d8d0, roughness: .6 }), steel = std({ color: 0x9aa0a6, metalness: .85, roughness: .4 });
    const bend = i => 1 - tan[(i + N - 4) % N].dot(tan[(i + 4) % N]) > .012;
    for (const s of [-1, 1]) {
        scene.add(ribbon(s * 5.55, s * 5.75, .008, .008, paint), ribbon(s * HALF, s * 8, -.01, -.02, std({ map: gravel })),
            ribbon(s * 5.95, s * 7, .012, .07, std({ map: asphalt, roughness: .6 }), i => bend(i) ? (i % 4 < 2 ? 0xff2a20 : 0xffffff) : 0x888888));
        for (const [lo, hi] of [[.45, .6], [.68, .83]]) scene.add(ribbon(s * 8.2, s * 8.2, lo, hi, steel.clone()));
        inst(scene, new T.BoxGeometry(.12, .9, .12), steel, N / 2, (d, i) => { const k = i * 2, v = side(k); d.position.set(pts[k].x + v.x * s * 8.3, .45, pts[k].z + v.z * s * 8.3) })
    }
    const ground = new T.Mesh(new T.CircleGeometry(232, 96), std({ map: grass })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; ground.receiveShadow = true; scene.add(ground); land(scene);
    const leaf = draw => std({ map: tex(256, draw == pine ? 512 : 128, draw), alphaTest: .45, side: T.DoubleSide });
    for (let v = 0; v < 3; v++)inst(scene, cards(5, 11, 3), leaf(pine), 420, d => { spot(d, 13); const s = .55 + R() * .8; d.scale.set(s, s * (.85 + R() * .35), s); d.rotation.y = R() * 6.3 });
    inst(scene, cards(1.5, .6, 2), leaf(tuft), 2600, d => { spot(d, 8.9, 22); d.rotation.y = R() * 6.3; d.scale.setScalar(.6 + R()) });
    const rock = new T.IcosahedronGeometry(1, 2), p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const v = new T.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(.7 + fbm(v.x * 2 + v.y, v.z * 2) * .7); p.setXYZ(i, v.x, v.y, v.z) } rock.computeVertexNormals();
    inst(scene, rock, std({ color: 0x77706a, flatShading: true }), 160, d => { spot(d, 10); d.scale.set(.3 + R() * 1.4, .2 + R(), .3 + R() * 1.2); d.rotation.y = R() * 6.3 });
    const gantry = new T.Group(), mat = std({ color: 0x222228, metalness: .6, roughness: .4 }), flag = std({ map: tex(512, 64, g => { for (let i = 0; i < 64; i++)for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#eee'; g.fillRect(i * 8, j * 8, 8, 8) } }) });
    for (const [w, h, d, x, y, m] of [[.4, 6, .4, -8.8, 3, mat], [.4, 6, .4, 8.8, 3, mat], [18, 1.2, .4, 0, 6, flag]]) { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, 0); b.castShadow = true; gantry.add(b) }
    gantry.position.copy(pts[0]); gantry.rotation.y = Math.atan2(tan[0].x, tan[0].z); scene.add(gantry)
}
export function nearest(p) { let best = 0, d = 1e9; pts.forEach((q, i) => { const e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < d) { d = e; best = i } }); const s = side(best); return { i: best, side: s, off: (p.x - pts[best].x) * s.x + (p.z - pts[best].z) * s.z } }