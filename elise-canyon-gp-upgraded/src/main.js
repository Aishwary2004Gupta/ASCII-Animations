import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildTrack, addRacingLine, pts, tan, N, zones, mapId, mapName, mapOptions } from './track.js';
import { s, step, reset, setVehicle, vehicleOptions } from './physics.js';
import { grade, paint, paints, skies, rain } from './effects.js';
import { addNature } from './nature.js';
import { loadCar } from './car.js';
import * as audio from './audio.js';
import { $, keys, bind, fmt, minimap } from './ui.js';

const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(60, 1, 0.1, 2200);
scene.fog = new T.Fog(0xb9c7cc, 150, 950);
const sunDir = new T.Vector3().setFromSphericalCoords(1, T.MathUtils.degToRad(73), 2.22);
const sky = new T.Mesh(new T.SphereGeometry(1200, 48, 24), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false,
  uniforms: { sun: { value: sunDir }, over: { value: 0 }, night: { value: 0 } },
  vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: [
    'varying vec3 p;uniform vec3 sun;uniform float over,night;',
    'float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fb(vec2 x){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(x);x*=2.1;a*=.5;}return s;}',
    'void main(){vec3 d=normalize(p);float y=max(d.y,0.),g=max(dot(d,sun),0.);vec3 c=mix(vec3(.58,.66,.71),vec3(.12,.28,.48),pow(y,.58));',
    'vec2 q=d.xz/(y+.16)*1.6;float k=fb(q),m=smoothstep(.48,.78,k);vec3 cloud=mix(vec3(.60,.63,.67),vec3(1.08,.95,.80),clamp((k-fb(q+sun.xz*.18))*4.+.55,0.,1.));',
    'c=mix(c,cloud,m*smoothstep(0.,.12,y));c+=vec3(1.,.69,.39)*(pow(g,8.)*.32+pow(g,900.)*5.);',
    'c=mix(c,mix(vec3(.29,.33,.37),vec3(.68,.71,.74),fb(q*.8))*(.76+.24*y),over);',
    'c=mix(c,vec3(.008,.014,.03)+step(.9975,h(floor(d.xz/(y+.2)*240.)))*.8,night);gl_FragColor=vec4(c,1.);}'
  ].join('\n')
}));
const env = new T.Scene(); env.add(sky);
const pmrem = new T.PMREMGenerator(renderer);
let envRT = pmrem.fromScene(env, 0, 0.1, 2000);
scene.environment = envRT.texture; scene.environmentIntensity = 1.05; scene.add(sky);
const hemi = new T.HemisphereLight(0xb7d5ed, 0x3b3428, 0.66); scene.add(hemi);
const sun = new T.DirectionalLight(0xffc88a, 3.8);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -78, right: 78, top: 78, bottom: -78, far: 240 });
sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
scene.add(sun, sun.target);

const track = buildTrack(scene);
const racingLine = addRacingLine(scene);
racingLine.visible = false;
const nature = addNature(scene);
$('mapTitle').textContent = mapName;
const maxMarks = 900, markDummy = new T.Object3D();
const skidMarks = new T.InstancedMesh(
  new T.PlaneGeometry(0.2, 0.86).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: 0x08090a, transparent: true, opacity: 0.58, depthWrite: false }), maxMarks
);
skidMarks.count = 0; skidMarks.frustumCulled = false; scene.add(skidMarks);
const puffTexture = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#ffffff'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
})();
const puffs = Array.from({ length: 76 }, () => {
  const m = new T.Sprite(new T.SpriteMaterial({ map: puffTexture, color: 0xcfcac4, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(m); return m;
});
let puffIndex = 0, markIndex = 0;
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new T.Vector2(512, 512), 0.18, 0.24, 1.35));
composer.addPass(new OutputPass());
const gradePass = grade(); composer.addPass(gradePass);
const resize = () => {
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
};
addEventListener('resize', resize); resize();
const orbit = new OrbitControls(camera, renderer.domElement); orbit.enabled = false; orbit.enableDamping = true;

let view = 0, paused = false, headlights = true, countdown = 5.5, lap = 0, time = 0, lastLap = 0;
let quarter = 0, previousIndex = N - 8, currentLine = [], best = null, sectorStart = 0;
let sectorDeltas = [null, null, null], weatherIndex = 0;
let car, headLights = [], eye = new T.Vector3(0, 1.5, -0.5), carKit = null;
let carIndex = 0;
try { carIndex = Math.max(0, vehicleOptions.findIndex(v => v.id === localStorage.getItem('eliseCar'))); } catch { }
let bestKey = 'eliseCanyonGP2026-' + mapId + '-' + vehicleOptions[carIndex].id;
try { best = JSON.parse(localStorage.getItem(bestKey)); } catch { }
const sectorIds = ['s1', 's2', 's3'];
const setSplit = (i, value) => {
  sectorDeltas[i] = value;
  const el = $(sectorIds[i]);
  if (value == null || !Number.isFinite(value)) { el.textContent = '--'; el.style.color = '#eaf0f2'; return; }
  el.textContent = (value > 0 ? '+' : '') + value.toFixed(2);
  el.style.color = value <= 0 ? '#75e3b0' : '#ff6964';
};
function resetRace() {
  reset(); countdown = 5.5; lap = 0; time = 0; lastLap = 0; quarter = 0;
  previousIndex = N - 8; currentLine = []; sectorStart = 0; sectorDeltas = [null, null, null];
  sectorIds.forEach((_, i) => setSplit(i, null));
  $('lap').querySelector('.kicker').textContent = 'Lap 01 · ' + mapName;
}
function weather() {
  const w = skies[weatherIndex];
  sky.material.uniforms.over.value = w.over; sky.material.uniforms.night.value = w.night;
  env.add(sky);
  const old = envRT; envRT = pmrem.fromScene(env, 0, 0.1, 2000); scene.environment = envRT.texture; old.dispose(); scene.add(sky);
  hemi.intensity = w.hemi; sun.intensity = w.sun; scene.fog.color.set(w.fog); scene.fog.far = w.far;
  renderer.toneMappingExposure = w.exp; scene.environmentIntensity = w.name === 'Rain' ? 0.78 : 1.05;
  rainFx.mesh.visible = w.name === 'Rain';
  if (car) {
    scene.traverse(o => { if (o.isMesh && o.material && o.material.bumpMap) { o.material.roughness = w.rough; o.material.metalness = w.metal; } });
    car.lamps.head.forEach(m => m.emissiveIntensity = headlights && (w.night || w.name === 'Rain') ? 250 : 0);
  }
  headLights.forEach(l => { l.intensity = headlights && (w.night || w.name === 'Rain') ? 170 : 0; });
  nature.tint(w); $('wx').textContent = w.name;
}
const rainFx = rain(scene);
weatherIndex = 0;
resetRace();
function updateCarChoice() {
  const profile = vehicleOptions[carIndex];
  setVehicle(profile.id);
  if (!car) return;
  if (carKit) { car.root.remove(carKit); carKit = null; }
  const paintColors = [paints[0], 0x243540, 0xd6d4ce];
  paint(car.root, paintColors[carIndex]);
  if (carIndex > 0) {
    carKit = new T.Group();
    const carbon = new T.MeshPhysicalMaterial({ color: 0x15191c, metalness: 0.72, roughness: 0.28, clearcoat: 0.65, clearcoatRoughness: 0.08 });
    const span = carIndex === 1 ? 1.42 : 1.72, rearZ = -1.35, wingY = carIndex === 1 ? 1.0 : 1.13;
    const blade = new T.Mesh(new T.BoxGeometry(span, 0.09, 0.34), carbon); blade.position.set(0, wingY, rearZ); carKit.add(blade);
    for (const x of [-span * 0.3, span * 0.3]) { const strut = new T.Mesh(new T.BoxGeometry(0.075, 0.42, 0.1), carbon); strut.position.set(x, wingY - 0.24, rearZ); carKit.add(strut); }
    if (carIndex === 2) { const splitter = new T.Mesh(new T.BoxGeometry(1.75, 0.08, 0.36), carbon); splitter.position.set(0, 0.18, 1.55); carKit.add(splitter); }
    car.root.add(carKit);
  }
  $('carName').textContent = profile.name;
  bestKey = 'eliseCanyonGP2026-' + mapId + '-' + profile.id;
  try { best = JSON.parse(localStorage.getItem(bestKey)); } catch { best = null; }
  resetRace();
}
bind(action => {
  audio.start();
  if (action === 'c') view = (view + 1) % 6;
  if (action === 'g') { racingLine.visible = !racingLine.visible; $('lineButton').textContent = racingLine.visible ? 'LINE G' : 'LINE OFF'; }
  if (action === 'n') {
    const next = mapOptions[(mapOptions.findIndex(m => m.id === mapId) + 1) % mapOptions.length];
    try { localStorage.setItem('eliseMap', next.id); } catch { }
    location.search = '?map=' + encodeURIComponent(next.id);
  }
  if (action === 'v') { carIndex = (carIndex + 1) % vehicleOptions.length; try { localStorage.setItem('eliseCar', vehicleOptions[carIndex].id); } catch { } updateCarChoice(); }
  if (action === 't' && car) { weatherIndex = (weatherIndex + 1) % skies.length; weather(); }
  if (action === 'm') audio.mute();
  if (action === 'r') resetRace();
  if (action === 'l' && car) { headlights = !headlights; weather(); }
  if (action === 'p') {
    paused = !paused; orbit.enabled = paused; audio.pause(paused);
    if (paused) orbit.target.set(s.x, s.y + 0.7, s.z);
  }
});
$('tools').querySelector('[data-a="g"]').id = 'lineButton';
$('lineButton').textContent = 'LINE OFF';
addEventListener('pointerdown', audio.start);
addEventListener('keydown', audio.start);
try {
  car = await loadCar(progress => $('big').textContent = 'Loading ' + Math.floor(progress * 100) + '%');
} catch (error) { $('big').textContent = 'The car failed to load'; throw error; }
scene.add(car.root); updateCarChoice();
const pivotMesh = car.root.getObjectByName('LOTUS-def3Layer12');
if (pivotMesh) {
  car.root.updateMatrixWorld(true);
  eye = car.root.worldToLocal(new T.Box3().setFromObject(pivotMesh).getCenter(new T.Vector3())).add(new T.Vector3(0, 0.3, -0.45));
}
for (const x of [-0.55, 0.55]) {
  const light = new T.SpotLight(0xfff0d8, 0, 78, 0.48, 0.6, 1.6);
  light.position.set(x, 0.65, 1.8); light.target.position.set(x, 0, 20); car.root.add(light, light.target); headLights.push(light);
}
weather();
nature.ground(car.root);

const clock = new T.Clock(), wanted = new T.Vector3(), look = new T.Vector3();
let nextMapDraw = 0;
camera.position.set(s.x, s.y + 4, s.z - 9);
function bestAt(i) {
  if (!best?.line?.length) return null;
  if (best.line[i] != null) return best.line[i];
  for (let r = 1; r < 14; r++) {
    const a = (i - r + N) % N, b = (i + r) % N;
    if (best.line[a] != null) return best.line[a];
    if (best.line[b] != null) return best.line[b];
  }
  return null;
}
function updateAdvice() {
  let nearest = null, distance = Infinity;
  for (const z of zones) {
    const d = (z.i - s.i + N) % N;
    if (d < distance) { distance = d; nearest = z; }
  }
  const el = $('advice');
  if (nearest && distance > 3 && distance < 56 && Math.abs(s.v) > 20) {
    el.textContent = 'BRAKE ZONE · ' + nearest.name;
    el.classList.add('on');
  } else el.classList.remove('on');
}
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.033);
  if (!paused) {
    if (countdown > -0.65) countdown -= dt;
    const go = countdown <= 0.1;
    step(dt, go ? keys : {});
    if (go) time += dt;
    const lit = countdown > 0.1 ? Math.min(5, Math.max(0, 5 - Math.ceil(countdown - 0.5))) : 0;
    const lightEls = $('startlights').children;
    $('startlights').classList.toggle('out', countdown <= 0.1);
    for (let i = 0; i < lightEls.length; i++) lightEls[i].classList.toggle('on', i < lit);
    if (track.startLights) track.startLights.forEach((m, i) => { m.emissiveIntensity = i < lit * 2 ? 5.2 : 0.015; });
    $('big').textContent = countdown > 0.1 ? String(Math.max(1, Math.ceil(countdown - 0.5))) : countdown > -0.48 ? 'GO' : '';
    if (s.shifted) audio.pop(145);
    if (s.hit && Math.random() < 0.17) audio.pop(72);

    const q = Math.floor(s.i / (N / 4));
    if (go && lap && q > quarter) {
      const idx = Math.min(2, quarter), endIndex = Math.floor((idx + 1) * N / 4);
      const startIndex = Math.floor(idx * N / 4), endBest = bestAt(endIndex), startBest = bestAt(startIndex);
      if (endBest != null && startBest != null) setSplit(idx, (time - sectorStart) - (endBest - startBest));
      sectorStart = time; quarter = q;
    }
    if (go && previousIndex > N * 0.9 && s.i < N * 0.1) {
      if (!lap) {
        lap = 1; time = 0; currentLine = Array(N).fill(null); currentLine[0] = 0;
        sectorStart = 0; quarter = 0; sectorDeltas = [null, null, null]; sectorIds.forEach((_, i) => setSplit(i, null));
      } else if (quarter === 3) {
        lastLap = time;
        if (!best || time < best.t) {
          best = { t: time, line: currentLine.slice() };
          try { localStorage.setItem('eliseCanyonGP2026', JSON.stringify(best)); } catch { }
        }
        lap++; time = 0; currentLine = Array(N).fill(null); currentLine[0] = 0;
        sectorStart = 0; quarter = 0; sectorDeltas = [null, null, null]; sectorIds.forEach((_, i) => setSplit(i, null));
      }
    }
    if (go && lap) {
      currentLine[s.i] = time;
      const idx = Math.min(2, Math.floor(s.i / (N / 4)));
      const startIndex = Math.floor(idx * N / 4), currentBest = bestAt(s.i), startBest = bestAt(startIndex);
      if (currentBest != null && startBest != null) setSplit(idx, (time - sectorStart) - (currentBest - startBest));
    }
    previousIndex = s.i;

    car.update(s, dt);
    const braking = keys.b && s.v > 0;
    const darkRun = skies[weatherIndex].night || skies[weatherIndex].name === 'Rain';
    car.lamps.head.forEach(m => m.emissiveIntensity = headlights ? (darkRun ? 250 : 3) : 0);
    car.lamps.tail.forEach(m => m.emissiveIntensity = braking ? 5 : headlights ? 0.7 : 0);
    car.lamps.turn.forEach(m => m.emissiveIntensity = (keys.l || keys.r) && clock.elapsedTime % 0.8 < 0.4 ? 3 : 0);

    if ((s.slip > 0.13 || keys.h && Math.abs(s.v) > 7) && Math.random() < 0.55) {
      for (const x of [-0.72, 0.72]) {
        markDummy.position.set(s.x - Math.sin(s.h) * 1.25 + Math.cos(s.h) * x, s.y + 0.13, s.z - Math.cos(s.h) * 1.25 - Math.sin(s.h) * x);
        markDummy.rotation.set(0, s.h, 0);
        markDummy.scale.set(1, 1, 1); markDummy.updateMatrix();
        skidMarks.setMatrixAt(markIndex, markDummy.matrix); markIndex = (markIndex + 1) % maxMarks;
        skidMarks.count = Math.min(maxMarks, skidMarks.count + 1);
      }
      skidMarks.instanceMatrix.needsUpdate = true;
    }
    audio.update(s.rpm, keys.f ? 1 : 0, s.slip > 0.1 ? s.slip : 0, Math.abs(s.v));
    const headingDiff = Math.atan2(Math.sin(s.dir - camera.rotation.y), Math.cos(s.dir - camera.rotation.y));
    const smoothHeading = s.dir - Math.max(-0.25, Math.min(0.25, headingDiff)) * 0.08;
    const forwardX = Math.sin(smoothHeading), forwardZ = Math.cos(smoothHeading);
    const speed = Math.min(1, Math.abs(s.v) / 78);
    const shake = (Math.random() - 0.5) * (0.012 * speed * speed + (s.onCurb ? 0.085 : 0));
    const local = (x, y, z) => new T.Vector3(s.x + Math.cos(smoothHeading) * x + Math.sin(smoothHeading) * z, s.y + y, s.z - Math.sin(smoothHeading) * x + Math.cos(smoothHeading) * z);
    car.root.traverse(o => { if (o.isSkinnedMesh) o.visible = view !== 3; });
    if (view < 2) {
      const back = (view ? 3.7 : 5.6) + speed * 0.8;
      wanted.set(s.x - forwardX * back, s.y + (view ? 1.5 : 2.05), s.z - forwardZ * back);
      camera.position.lerp(wanted, 1 - Math.exp(-10 * dt));
      look.set(s.x + forwardX * 4, s.y + 0.9, s.z + forwardZ * 4);
    } else if (view === 2) {
      camera.position.copy(local(0, 1.18, 0.76)); look.copy(local(0, 0.9, 13));
    } else if (view === 3) {
      camera.position.copy(local(eye.x, eye.y, eye.z)); look.copy(local(eye.x, eye.y - 0.14, eye.z + 5));
    } else if (view === 4) {
      const i = (Math.floor(s.i / 40) * 40 + 38) % N;
      camera.position.set(pts[i].x + tan[i].z * 8, pts[i].y + 2.4, pts[i].z - tan[i].x * 8);
      look.set(s.x, s.y + 0.6, s.z);
    } else {
      camera.position.set(s.x, s.y + 74, s.z - 0.1); look.set(s.x, s.y, s.z);
    }
    if (s.slip > 0.13 || keys.h && Math.abs(s.v) > 7) {
      const p = puffs[puffIndex = (puffIndex + 1) % puffs.length], x = puffIndex % 2 ? 0.76 : -0.76;
      p.position.set(s.x - forwardX * 1.3 + Math.cos(smoothHeading) * x, s.y + 0.22, s.z - forwardZ * 1.3 - Math.sin(smoothHeading) * x);
      p.userData.age = 0;
    }
    for (const p of puffs) {
      if (p.userData.age == null) continue;
      p.userData.age += dt; p.position.y += dt * 0.48; p.scale.setScalar(0.55 + p.userData.age * 2.5);
      p.material.opacity = Math.max(0, 0.32 * (1 - p.userData.age / 1.55));
    }
    camera.position.y += shake; camera.lookAt(look);
    camera.fov = (view === 3 ? 72 : view === 4 ? 38 : 58) + (view < 4 ? 19 * speed + (s.boosting ? 7 : 0) : 0);
    camera.updateProjectionMatrix();
    sun.target.position.set(s.x, s.y, s.z); sun.position.copy(sunDir).multiplyScalar(92).add(sun.target.position);

    $('spd').textContent = String(Math.abs(s.v * 3.6) | 0);
    $('gear').textContent = s.v < -0.2 ? 'R' : s.v < 0.2 ? 'N' : String(s.gear + 1);
    $('tach').setAttribute('stroke-dasharray', String(Math.min(74, s.rpm / 10000 * 78)) + ' 100');
    $('tach').style.stroke = s.rpm > 7600 && clock.elapsedTime % 0.12 < 0.06 ? '#f22' : '#f3f5f4';
    const shiftLeds = $('shift').children, rpmFill = Math.floor(s.rpm / 9000 * shiftLeds.length);
    for (let i = 0; i < shiftLeds.length; i++) { shiftLeds[i].classList.toggle('on', i < rpmFill && i < 6); shiftLeds[i].classList.toggle('red', i >= 6 && i < rpmFill); }
    $('lap').querySelector('.kicker').textContent = 'Lap ' + String(lap || 1).padStart(2, '0') + ' · ' + mapName;
    $('lap').querySelector('.time').textContent = fmt(lap ? time : 0);
    $('last').textContent = fmt(lastLap); $('best').textContent = fmt(best?.t);
    $('boost').style.width = s.boost * 100 + '%';
    if (clock.elapsedTime >= nextMapDraw) { minimap(pts, s); nextMapDraw = clock.elapsedTime + 0.12; }
    updateAdvice();
  } else {
    $('big').textContent = 'PAUSED'; orbit.update();
  }
  gradePass.uniforms.speed.value = view < 4 && !paused ? (s.v / 78) ** 2 + (s.boosting ? 0.3 : 0) : 0;
  rainFx.update(dt, camera); nature.update(clock.elapsedTime); composer.render();
});
