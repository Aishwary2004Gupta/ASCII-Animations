import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pts, tan, N, hill, peak, tex, clear, fbm } from './track.js';
const R = Math.random, time = { value: 0 };
const branch = g => {
    g.strokeStyle = '#33261b'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 64); g.lineTo(240, 64); g.stroke(); g.lineWidth = 1.5;
    for (let i = 0; i < 1500; i++) { const x = R() * 245, w = 58 * (1 - x / 270), y = 64 + (R() * 2 - 1) * w * (.6 + .4 * Math.abs(Math.sin(x / 15))); g.strokeStyle = `hsl(${105 + R() * 45},${18 + R() * 20}%,${9 + R() * 19}%)`; g.beginPath(); g.moveTo(x, 64 + (y - 64) * .45); g.lineTo(x + 8 + R() * 10, y); g.stroke() }
};
const silhouette = g => { g.lineWidth = 2; for (let y = 8; y < 250; y += 4) { const w = 3 + y / 250 * 52 * (.6 + R() * .5); for (let k = -w; k < w; k += 2) { g.strokeStyle = `hsl(${120 + R() * 40},20%,${9 + R() * 13}%)`; g.beginPath(); g.moveTo(64 + k * .7, y - 3); g.lineTo(64 + k, y + 2 + R() * 7 + Math.abs(k) * .15); g.stroke() } } };
const puff = g => { for (let i = 0; i < 60; i++) { const x = 128 + (R() - .5) * 170, y = 64 + (R() - .5) * 50, r = 14 + R() * 34, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r) } };
function foliage() {
    const list = []; for (let t = 0; t < 19; t++) {
        const len = 3.3 * (1 - t / 21) + .3; for (let k = 0; k < 6; k++) {
            const a = t * 1.13 + k * 1.047 + R() * .5, l = len * (.75 + R() * .45), g = new T.PlaneGeometry(l, l * .62).rotateX(-Math.PI / 2 + (k % 2 ? .25 : -.25)).translate(l / 2, 0, 0).rotateZ(-.42 + t * .025).rotateY(a).translate(0, 1.8 + t * .56 + R() * .25, 0), n = g.attributes.normal;
            for (let i = 0; i < n.count; i++)n.setXYZ(i, Math.cos(a) * .6, .8, -Math.sin(a) * .6); list.push(g)
        }
    } return mergeGeometries(list)
}
function scatter(scene, geo, mat, n, place, shadow) { const m = new T.InstancedMesh(geo, mat, n), d = new T.Object3D(), c = new T.Color(); for (let i = 0; i < n; i++) { const s = place(d); d.scale.set(s, s * (.8 + R() * .5), s); d.rotation.set((R() - .5) * .06, R() * 6.3, (R() - .5) * .06); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.setHSL(.25 + R() * .12, .12, .55 + R() * .35)) } m.castShadow = m.receiveShadow = !!shadow; scene.add(m); return m }
const near = (d, min, max) => { let x, z; do { x = R() * 440 - 220; z = R() * 440 - 220 } while (!clear(x, z, min) || clear(x, z, max) || fbm(x / 25, z / 25) < .4); d.position.set(x, hill(x, z) - .3, z) };
export function addNature(scene) {
    const needles = new T.MeshStandardMaterial({ map: tex(256, 128, branch), alphaTest: .4, side: T.DoubleSide, roughness: .9 });
    needles.onBeforeCompile = s => { s.uniforms.time = time; s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(time*1.3+instanceMatrix[3].x+position.y*.4)*position.y*.006;') };
    const bark = new T.MeshStandardMaterial({ color: 0x2c211a, roughness: 1 }), trunk = new T.CylinderGeometry(.05, .34, 12, 7).translate(0, 6, 0);
    for (let v = 0; v < 2; v++) { const leaves = scatter(scene, foliage(), needles, 260, d => { near(d, 11.5, 48); return .55 + R() * .75 }, true), t = new T.InstancedMesh(trunk, bark, 260); t.instanceMatrix = leaves.instanceMatrix; t.castShadow = true; scene.add(t) }
    const card = mergeGeometries([0, 1].map(i => new T.PlaneGeometry(5.5, 12).translate(0, 6, 0).rotateY(i * 1.57))), nn = card.attributes.normal; for (let i = 0; i < nn.count; i++)nn.setXYZ(i, 0, 1, 0);
    const far = new T.MeshStandardMaterial({ map: tex(128, 256, silhouette), alphaTest: .4, side: T.DoubleSide, roughness: 1 });
    scatter(scene, card, far, 1100, d => { near(d, 45, 400); return .6 + R() * .7 });
    scatter(scene, card, far, 9000, d => { let x, z, h; do { const a = R() * 6.3, r = 228 + R() * R() * 270; x = Math.cos(a) * r; z = Math.sin(a) * r; h = peak(x, z) } while (h > 115 + fbm(x / 30, z / 30) * 50); d.position.set(x, h - 1.5, z); return .55 + R() * .6 });
    // dark craggy rock walls beside the road
    const rock = new T.MeshStandardMaterial({ color: 0x77756f, roughness: .75, flatShading: true, side: T.DoubleSide, map: tex(256, 256, g => { g.fillStyle = '#6d6a64'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { g.fillStyle = ['#3b3a37', '#8e8a80', '#4f5540', '#55524c'][i % 4]; g.fillRect(R() * 256, R() * 256, 1 + R() * 9, 1 + R() * 3) } }) });
    for (const [a, b, s] of [[95, 215, 1], [345, 455, -1], [240, 300, 1]]) {
        const p = [], uv = [], W = 11, at = (i, j) => { const t = tan[i], x0 = pts[i].x + t.z * s * 10, z0 = pts[i].z - t.x * s * 10, end = Math.min(1, (i - a) / 14, (b - i) / 14), o = 9.6 + j * .75 + (j ? fbm(i * .23, j * .8) * 6 - 2 : 0), x = pts[i].x + t.z * s * o, z = pts[i].z - t.x * s * o, y = clear(x0, z0, 9) ? j / (W - 1) * (5 + fbm(i * .09, 3) * 13) * end + (j ? fbm(i * .4, j) * 2.2 - 1 : 0) : -1; return [x, y, z, i * .2, j * .3] };
        for (let i = a; i < b; i++)for (let j = 0; j < W - 1; j++)for (const v of [at(i, j), at(i + 1, j), at(i, j + 1), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)]) { p.push(v[0], v[1], v[2]); uv.push(v[3], v[4]) }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const m = new T.Mesh(g, rock); m.castShadow = m.receiveShadow = true; scene.add(m)
    }
    // low cloud hanging in the valleys
    const map = tex(256, 128, puff), mist = new T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, opacity: .75 });
    for (let i = 0; i < 150; i++) { const m = new T.Sprite(mist), a = R() * 6.3, r = 205 + R() * 130, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 60 + R() * 90; m.position.set(x, peak(x, z) + 6 + R() * 14, z); m.scale.set(w, w * .3, 1); scene.add(m) }
    const blob = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(64, 128, g => { g.filter = 'blur(7px)'; g.fillStyle = '#000e'; g.fillRect(12, 14, 40, 100) }) });
    return {
        update(t) { time.value = t }, tint(w) { mist.color.set(w.night ? 0x1a2030 : w.over ? 0xb9c4cb : 0xe8edf2); mist.opacity = w.over ? .8 : .35 },
        ground(o) { const m = new T.Mesh(new T.PlaneGeometry(2.6, 4.8).rotateX(-Math.PI / 2), blob); m.position.y = .025; o.add(m) }
    }
}
