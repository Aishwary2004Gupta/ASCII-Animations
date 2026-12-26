import * as T from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildTrack, pts, N } from './track.js';
import { s, step, reset } from './physics.js';
import { loadCar } from './car.js';
import * as audio from './audio.js';
import { $, keys, bind, fmt, minimap } from './ui.js';
const R = new T.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .75; R.outputColorSpace = T.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; document.body.prepend(R.domElement);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 2000); scene.fog = new T.Fog(0xb7b2ae, 120, 900);
const sunDir = new T.Vector3().setFromSphericalCoords(1, T.MathUtils.degToRad(70), 2.2);
const sky = new Sky(); sky.scale.setScalar(1000); Object.entries({ turbidity: 8, rayleigh: 2.5, mieCoefficient: .006, mieDirectionalG: .8 }).forEach(([k, v]) => sky.material.uniforms[k].value = v); sky.material.uniforms.sunPosition.value.copy(sunDir);
const env = new T.Scene(); env.add(sky); const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(env, 0, .1, 2000).texture; pm.dispose(); scene.add(sky); scene.environmentIntensity = .6;
scene.add(new T.HemisphereLight(0x8fa8ff, 0x50382a, .8));
const sun = new T.DirectionalLight(0xffb070, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 100 }); sun.shadow.bias = -.0005; scene.add(sun, sun.target);
buildTrack(scene);
// skid marks
const MAX = 800, marks = new T.InstancedMesh(new T.PlaneGeometry(.22, .8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x08080a, transparent: true, opacity: .55, depthWrite: false }), MAX), d = new T.Object3D(); let mi = 0; marks.count = 0; marks.frustumCulled = false; scene.add(marks);
const comp = new EffectComposer(R); comp.addPass(new RenderPass(scene, cam)); comp.addPass(new UnrealBloomPass(new T.Vector2(512, 512), .2, .3, 1.2)); comp.addPass(new OutputPass());
const resize = () => { R.setSize(innerWidth, innerHeight); comp.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }; addEventListener('resize', resize); resize();
const orbit = new OrbitControls(cam, R.domElement); orbit.enabled = false; orbit.enableDamping = true;
let view = 0, paused = false, lights = true, count = 3.5, lap = 0, time = 0, last = 0, delta = '', quarter = 0, prev = 590, line = [], best = null;
try { best = JSON.parse(localStorage.getItem('eliseCanyon')) } catch { }
function restart() { reset(); count = 3.5; lap = 0; time = 0; delta = ''; quarter = 0; prev = 590; line = [] }
let car; restart();
bind(a => {
    audio.start(); if (a == 'c') view = (view + 1) % 2; if (a == 'm') audio.mute(); if (a == 'r') restart();
    if (a == 'h') { lights = !lights }
    if (a == 'p') { paused = !paused; orbit.enabled = paused; audio.pause(paused); if (paused) orbit.target.set(s.x, .7, s.z) }
});
addEventListener('pointerdown', audio.start); addEventListener('keydown', audio.start);
try { car = await loadCar(p => $('big').textContent = `Loading ${p * 100 | 0}%`) } catch (e) { $('big').textContent = 'The car failed to load'; throw e }
scene.add(car.root);
const clock = new T.Clock(), want = new T.Vector3(), look = new T.Vector3(); cam.position.set(s.x, 4, s.z - 8);
R.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), .033);
    if (!paused) {
        count -= dt; const go = count <= .5; $('big').textContent = count > .5 ? Math.ceil(count - .5) : count > -.3 ? 'GO' : '';
        step(dt, go ? keys : {}); if (go) time += dt;
        if (s.shifted) audio.pop(); if (s.hit && Math.random() < .2) audio.pop(60);
        // lap: all quarters in order, then cross the line forwards
        const q = Math.floor(s.i / (N / 4)); if (q == quarter + 1) quarter = q;
        if (prev > N * .9 && s.i < N * .1) { if (!lap) { lap = 1; time = 0; line = [] } else if (quarter == 3) { last = time; if (!best || time < best.t) { best = { t: time, line }; try { localStorage.setItem('eliseCanyon', JSON.stringify(best)) } catch { } } lap++; time = 0; line = []; delta = '' } quarter = 0 }
        if (lap && s.i != prev && line[s.i] == null) { line[s.i] = +time.toFixed(2); const b = best?.line[s.i]; if (b != null) { const e = time - b; delta = (e > 0 ? '+' : '') + e.toFixed(2) + 's' } }
        prev = s.i; car.update(s, dt);
        const braking = keys.b && s.v > 0; car.lamps.head.forEach(m => m.emissiveIntensity = lights ? 3 : 0); car.lamps.tail.forEach(m => m.emissiveIntensity = braking ? 5 : lights ? .6 : 0);
        car.lamps.turn.forEach(m => m.emissiveIntensity = (keys.l || keys.r) && clock.elapsedTime % .8 < .4 ? 3 : 0);
        if ((s.slip > .12 || keys.h && Math.abs(s.v) > 6)) for (const x of [-.7, .7]) { d.position.set(s.x - Math.sin(s.h) * 1.2 + Math.cos(s.h) * x, .015, s.z - Math.cos(s.h) * 1.2 - Math.sin(s.h) * x); d.rotation.y = s.dir; d.updateMatrix(); marks.setMatrixAt(mi, d.matrix); mi = (mi + 1) % MAX; marks.count = Math.min(MAX, marks.count + 1); marks.instanceMatrix.needsUpdate = true }
        audio.update(s.rpm, keys.f ? 1 : 0, s.slip > .1 ? s.slip : 0, Math.abs(s.v));
        const sh = Math.sin(s.h), ch = Math.cos(s.h), shake = s.rpm > 7000 ? (Math.random() - .5) * .015 : 0;
        if (view == 0) { want.set(s.x - sh * 6.5, 2.3, s.z - ch * 6.5); cam.position.lerp(want, 1 - Math.exp(-6 * dt)); look.set(s.x + sh * 2, .8, s.z + ch * 2) }
        else { cam.position.set(s.x + sh * .5, 1.15, s.z + ch * .5); look.set(s.x + sh * 10, .8, s.z + ch * 10) }
        cam.position.y += shake; cam.lookAt(look); cam.fov = 60 + 18 * Math.min(1, Math.abs(s.v) / 52); cam.updateProjectionMatrix();
        sun.target.position.set(s.x, 0, s.z); sun.position.copy(sunDir).multiplyScalar(40).add(sun.target.position);
        $('spd').textContent = Math.abs(s.v * 3.6) | 0; $('gear').textContent = s.v < -.2 ? 'R' : s.v < .2 ? 'N' : s.gear + 1;
        $('tach').setAttribute('stroke-dasharray', `${s.rpm / 80} 100`); $('tach').style.stroke = s.rpm > 7200 && clock.elapsedTime % .12 < .06 ? '#f22' : '#ffb020';
        $('lap').innerHTML = `Lap ${lap || 1}<br><b style="font-size:24px">${fmt(lap ? time : 0)}</b><br>Last ${fmt(last)}<br>Best ${fmt(best?.t)}<br>${delta}`;
        minimap(pts, s);
    } else { $('big').textContent = 'Paused'; orbit.update() }
    comp.render();
});