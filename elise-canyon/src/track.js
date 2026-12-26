import * as T from 'three';
export const HALF = 6, N = 600;
const curve = new T.CatmullRomCurve3([[0, -100], [70, -105], [120, -60], [95, -5], [130, 55], [85, 110], [20, 75], [-45, 115], [-120, 80], [-95, 10], [-130, -55], [-70, -105]].map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal');
export const pts = curve.getSpacedPoints(N).slice(0, N);
export const tan = pts.map((_, i) => curve.getTangentAt(i / N));
const side = i => new T.Vector3(tan[i].z, 0, -tan[i].x);
function ribbon(a, b, y, color, opt = {}, ya = y) {
    const p = [], c = [], uv = [], ix = [], col = new T.Color();
    for (let i = 0; i <= N; i++) { const k = i % N, s = side(k);[[a, ya], [b, y]].forEach(([o, h], j) => { p.push(pts[k].x + s.x * o, h, pts[k].z + s.z * o); col.set(typeof color == 'function' ? color(k) : color); c.push(col.r, col.g, col.b); uv.push(j * 3, i / 3) }); if (i < N) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .85, ...opt })); m.receiveShadow = true; return m
}
export function buildTrack(scene) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); for (let i = 0; i < 16384; i++) { const v = 150 + Math.random() * 105 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i % 128, i / 128 | 0, 1, 1) }
    const grain = new T.CanvasTexture(cv); grain.wrapS = grain.wrapT = T.RepeatWrapping;
    scene.add(ribbon(-HALF, HALF, 0, 0x55545a, { map: grain, roughnessMap: grain, bumpMap: grain, bumpScale: .6 }));
    for (const s of [-1, 1]) { scene.add(ribbon(s * 5.3, s * 5.5, .01, 0xeeeeee), ribbon(s * HALF, s * (HALF + 1), .02, k => (k >> 2) % 2 ? 0xc01818 : 0xeeeeee), ribbon(s * (HALF + 1.2), s * (HALF + 1.2), 1, 0xb8bcc4, { metalness: .8, roughness: .35 }, .55)) }
    const ground = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshStandardMaterial({ color: 0x5a5a32, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; ground.receiveShadow = true; scene.add(ground);
    const inst = (geo, color, n, place) => { const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color, flatShading: true }), n), d = new T.Object3D(); for (let i = 0; i < n; i++) { place(d, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix) } scene.add(m) };
    inst(new T.ConeGeometry(2, 7, 7), 0x23402a, 500, d => { let x, z; do { x = Math.random() * 380 - 190; z = Math.random() * 380 - 190 } while (pts.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 150)); const s = .6 + Math.random(); d.scale.setScalar(s); d.position.set(x, 3.5 * s, z) });
    inst(new T.ConeGeometry(70, 60, 6), 0x6b4a42, 26, (d, i) => { const a = i / 26 * 6.283; d.position.set(Math.cos(a) * 300, 20, Math.sin(a) * 300); d.scale.setScalar(.7 + Math.random()) });
    const gantry = new T.Group(), mat = new T.MeshStandardMaterial({ color: 0x222228, metalness: .6 });
    for (const [w, h, d, px, py] of [[.4, 6, .4, -7.6, 3], [.4, 6, .4, 7.6, 3], [15.6, 1, .4, 0, 6]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(px, py, 0); m.castShadow = true; gantry.add(m) }
    gantry.position.copy(pts[0]); gantry.rotation.y = Math.atan2(tan[0].x, tan[0].z); scene.add(gantry)
}
export function nearest(p) { let best = 0, d = 1e9; pts.forEach((q, i) => { const e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < d) { d = e; best = i } }); const s = side(best); return { i: best, side: s, off: (p.x - pts[best].x) * s.x + (p.z - pts[best].z) * s.z } }
