import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const noise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), u), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v);
};
const routeX = z => Math.sin(z * 0.00135) * 48 + Math.sin(z * 0.00049 + 1.4) * 30 + Math.sin(z * 0.0031) * 7;
const craterCenterZ = 165, craterCenterX = routeX(craterCenterZ) - 185;
const terrainY = (x, z) => {
  const offset = x - routeX(z);
  const slope = 148 - Math.max(0, z) * 0.044;
  const shoulders = Math.pow(Math.abs(offset) / 170, 1.65) * 15;
  const crags = (noise(x * 0.018, z * 0.011) - 0.5) * 6 + Math.sin(x * 0.047 + z * 0.019) * 1.6;
  const craterEdge = Math.hypot((x - craterCenterX) / 205, (z - craterCenterZ) / 300);
  const craterBowl = 28 * (1 - smooth(0.68, 1.16, craterEdge));
  return slope + shoulders + crags - craterBowl;
};
const sections = [
  [320, 'Crater rim'], [890, 'Black slope'], [1470, 'Lava river'], [2150, 'Dead forest'],
  [2770, 'Turquoise lava tube'], [3390, 'Ashen village'], [3600, 'Sea cliff']
];
const sectionAt = distance => sections.find(([end]) => distance < end)?.[1] || 'Rescue ship';

const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const scene = new T.Scene();
scene.fog = new T.FogExp2(0x7a7c79, 0.00027);
const camera = new T.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 5200);
camera.position.set(0, 166, -42);

const sky = new T.Mesh(new T.SphereGeometry(2600, 40, 24), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false,
  uniforms: { sun: { value: new T.Vector3(-0.36, 0.34, 0.86).normalize() } },
  vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: [
    'varying vec3 p;uniform vec3 sun;',
    'void main(){vec3 d=normalize(p);float h=max(d.y,0.);float g=max(dot(d,sun),0.);',
    'vec3 c=mix(vec3(.35,.38,.40),vec3(.14,.24,.32),pow(h,.65));',
    'c=mix(c,vec3(.80,.69,.54),pow(1.-h,5.)*.34);',
    'c+=vec3(1.,.47,.23)*(pow(g,9.)*.48+pow(g,420.)*4.);gl_FragColor=vec4(c,1.);}'
  ].join('\n')
}));
sky.visible = false; scene.add(sky);
const pmrem = new T.PMREMGenerator(renderer);
const envScene = new T.Scene(); envScene.add(sky.clone());
const envMap = pmrem.fromScene(envScene, 0, 0.1, 5200);
scene.environment = envMap.texture;
scene.environmentIntensity = 0.85;
pmrem.dispose();

const hemi = new T.HemisphereLight(0xb7d7e8, 0x241a16, 1.15); scene.add(hemi);
const sun = new T.DirectionalLight(0xffb878, 3.35);
sun.position.set(-38, 210, 120); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 480 });
sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const lavaBounce = new T.PointLight(0xff5524, 240, 260, 2); scene.add(lavaBounce);
const caveBounce = new T.PointLight(0x35d7cb, 65, 90, 2); scene.add(caveBounce);
const draco = new DRACOLoader();
const dracoPath = new URL('./draco/', document.baseURI).href;
draco.setDecoderPath(dracoPath);
draco.setDecoderConfig({ type: typeof WebAssembly === 'undefined' ? 'js' : 'wasm' });
draco.setWorkerLimit(2);
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(draco);

function ashTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = '#47423d'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46000; i++) {
    const v = 35 + Math.random() * 75;
    g.fillStyle = `rgba(${v},${v * .95},${v * .9},${.12 + Math.random() * .38})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2.5, 1 + Math.random() * 2.5);
  }
  for (let i = 0; i < 210; i++) {
    g.strokeStyle = `rgba(14,12,12,${.13 + Math.random() * .16})`; g.lineWidth = 1 + Math.random() * 2;
    let x = Math.random() * 512, y = Math.random() * 512; g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 5; j++) { x += Math.random() * 34 - 17; y += Math.random() * 22 - 11; g.lineTo(x, y); }
    g.stroke();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 38); t.anisotropy = 6; return t;
}
const ashMap = ashTexture();
const ashMat = new T.MeshStandardMaterial({ map: ashMap, bumpMap: ashMap, bumpScale: 0.22, color: 0xd0c9be, roughness: 0.98, vertexColors: true });

function makeSlope() {
  const cols = 127, rows = 372, z0 = -140, z1 = 3490, width = 680;
  const positions = new Float32Array(cols * rows * 3), colors = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2);
  const idx = new Uint32Array((cols - 1) * (rows - 1) * 6); let ptr = 0;
  const base = new T.Color(), ash = new T.Color(0x797574), warm = new T.Color(0x89573c);
  for (let row = 0; row < rows; row++) {
    const z = z0 + (z1 - z0) * row / (rows - 1), cx = routeX(z);
    for (let col = 0; col < cols; col++) {
      const lateral = -width / 2 + width * col / (cols - 1), x = cx + lateral, y = terrainY(x, z), i = row * cols + col;
      positions[i * 3] = x; positions[i * 3 + 1] = y; positions[i * 3 + 2] = z;
      const variation = 0.58 + noise(x * 0.06, z * 0.045) * 0.58;
      base.copy(ash).lerp(warm, Math.max(0, 1 - Math.abs(lateral) / 105) * smooth(760, 1250, z) * (1 - smooth(1420, 1500, z)) * 0.4);
      colors[i * 3] = base.r * variation; colors[i * 3 + 1] = base.g * variation; colors[i * 3 + 2] = base.b * variation;
      uv[i * 2] = col / (cols - 1); uv[i * 2 + 1] = row / (rows - 1);
      if (row < rows - 1 && col < cols - 1) {
        const a = i, b = i + cols, c = i + 1, d = i + cols + 1;
        idx[ptr++] = a; idx[ptr++] = b; idx[ptr++] = c; idx[ptr++] = c; idx[ptr++] = b; idx[ptr++] = d;
      }
    }
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(positions, 3)); geo.setAttribute('color', new T.BufferAttribute(colors, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(new T.BufferAttribute(idx, 1)); geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, ashMat); mesh.receiveShadow = true; mesh.castShadow = false; scene.add(mesh);
}
const USE_REFERENCE_VIDEO = true;
if (!USE_REFERENCE_VIDEO) makeSlope();

const rockMat = new T.MeshStandardMaterial({ color: 0x343537, roughness: 0.88, flatShading: true, metalness: 0.05 });
const darkRockMat = new T.MeshStandardMaterial({ color: 0x252a2d, roughness: 0.92, flatShading: true });
const lavaMat = new T.MeshStandardMaterial({ color: 0xff612c, emissive: 0xff3308, emissiveIntensity: 2.2, roughness: 0.32, metalness: 0.05 });
const lavaCrustMat = new T.MeshStandardMaterial({ color: 0x1c2021, roughness: 0.78, flatShading: true });
const cyanMat = new T.MeshStandardMaterial({ color: 0x94fff3, emissive: 0x13bcb0, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2 });
const instanceDummy = new T.Object3D();

function addMountains() {
  const geo = new T.ConeGeometry(1, 1, 7, 3);
  const mesh = new T.InstancedMesh(geo, darkRockMat, 32);
  for (let i = 0; i < 32; i++) {
    const angle = i / 32 * Math.PI * 2, radius = 380 + (i % 5) * 105;
    const z = -65 + Math.sin(angle) * radius, x = Math.cos(angle) * radius;
    const h = 100 + (i % 7) * 23, w = 90 + (i % 5) * 18;
    instanceDummy.position.set(x, terrainY(x, z) + h * 0.5 - 16, z);
    instanceDummy.rotation.set((i % 3 - 1) * 0.04, angle, (i % 2 ? 1 : -1) * 0.03);
    instanceDummy.scale.set(w, h, w * 0.84); instanceDummy.updateMatrix(); mesh.setMatrixAt(i, instanceDummy.matrix);
    mesh.setColorAt(i, new T.Color().setHSL(0.53 + (i % 5) * 0.012, 0.08, 0.10 + (i % 4) * 0.016));
  }
  mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
}
if (!USE_REFERENCE_VIDEO) addMountains();

function lavaLake() {
  const z = craterCenterZ, x = craterCenterX, y = terrainY(x, z) + 1.2;
  const lake = new T.Mesh(new T.CircleGeometry(1, 80), lavaMat); lake.scale.set(154, 247, 1); lake.rotation.x = -Math.PI / 2; lake.position.set(x, y, z); scene.add(lake);
  const rimGeo = new T.DodecahedronGeometry(1, 0), rim = new T.InstancedMesh(rimGeo, rockMat, 68);
  for (let i = 0; i < 68; i++) {
    const a = i / 68 * Math.PI * 2, rx = 162 + (i % 4) * 4, rz = 250 + (i % 3) * 6;
    const px = x + Math.cos(a) * rx, pz = z + Math.sin(a) * rz, py = terrainY(px, pz) + 1.6;
    instanceDummy.position.set(px, py, pz); instanceDummy.rotation.set(a * 0.7, a, a * 0.3);
    instanceDummy.scale.set(10 + (i % 6) * 1.5, 5 + (i % 4), 12 + (i % 5) * 2); instanceDummy.updateMatrix(); rim.setMatrixAt(i, instanceDummy.matrix);
  }
  rim.castShadow = true; scene.add(rim);
  lavaBounce.position.set(x + 24, y + 16, z + 14);
}
if (!USE_REFERENCE_VIDEO) lavaLake();

function addLavaRiver() {
  const crackMat = new T.MeshStandardMaterial({ color: 0xff7139, emissive: 0xff3d16, emissiveIntensity: 2.3, roughness: 0.38 });
  const crackCount = 17;
  for (let c = 0; c < crackCount; c++) {
    const points = [];
    const zStart = 895 + c * 26;
    for (let j = 0; j < 14; j++) {
      const z = zStart + j * 8, lane = (c % 2 ? 1 : -1) * (36 + 9 * Math.sin(c * 4 + j * 0.7));
      const x = routeX(z) + lane + Math.sin(j * 1.4 + c) * 10;
      points.push(new T.Vector3(x, terrainY(x, z) + 0.35, z));
    }
    const curve = new T.CatmullRomCurve3(points); const mesh = new T.Mesh(new T.TubeGeometry(curve, 36, 0.32 + (c % 3) * 0.1, 5, false), crackMat); scene.add(mesh);
  }
  const slabGeo = new T.DodecahedronGeometry(1, 0), count = 126, slabs = new T.InstancedMesh(slabGeo, lavaCrustMat, count);
  for (let i = 0; i < count; i++) {
    const z = 875 + (i % 42) * 13.5, sign = i % 2 ? 1 : -1;
    const offset = sign * (29 + (Math.sin(i * 12.7) * 0.5 + 0.5) * 42), x = routeX(z) + offset, y = terrainY(x, z) + 1.7;
    instanceDummy.position.set(x, y, z); instanceDummy.rotation.set(i * 0.24, i * 0.83, i * 0.13);
    instanceDummy.scale.set(8 + (i % 6) * 2, 2.6 + (i % 4), 9 + (i % 5) * 2); instanceDummy.updateMatrix(); slabs.setMatrixAt(i, instanceDummy.matrix);
  }
  slabs.castShadow = true; slabs.receiveShadow = true; scene.add(slabs);
}
if (!USE_REFERENCE_VIDEO) addLavaRiver();

function addMeteoriteSlope() {
  const geo = new T.DodecahedronGeometry(1, 0), n = 260, mesh = new T.InstancedMesh(geo, rockMat, n);
  for (let i = 0; i < n; i++) {
    const z = 330 + (i * 47.13) % 570, offset = Math.sin(i * 19.1) * (44 + (i % 5) * 17), x = routeX(z) + offset;
    const size = 3.2 + (i % 7) * 1.05;
    instanceDummy.position.set(x, terrainY(x, z) + size * 0.44, z); instanceDummy.rotation.set(i * 0.12, i * 0.8, i * 0.37); instanceDummy.scale.set(size * 1.15, size * 0.77, size); instanceDummy.updateMatrix(); mesh.setMatrixAt(i, instanceDummy.matrix);
  }
  mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
}
if (!USE_REFERENCE_VIDEO) addMeteoriteSlope();

function deadForest() {
  const count = 168, trunkGeo = new T.CylinderGeometry(0.10, 0.28, 1, 6), branchGeo = new T.CylinderGeometry(0.025, 0.12, 1, 5);
  const bark = new T.MeshStandardMaterial({ color: 0x756d63, roughness: 0.95 });
  const trunks = new T.InstancedMesh(trunkGeo, bark, count), branches = new T.InstancedMesh(branchGeo, bark, count * 6), up = new T.Vector3(0, 1, 0); let b = 0;
  for (let i = 0; i < count; i++) {
    const z = 1490 + (i * 31.7) % 645, side = i % 2 ? 1 : -1, offset = side * (72 + (i % 9) * 9), x = routeX(z) + offset;
    const h = 9 + (i % 8) * 0.9;
    instanceDummy.position.set(x, terrainY(x, z) + h * 0.5, z); instanceDummy.rotation.set(0, i * 1.8, 0); instanceDummy.scale.set(1, h, 1); instanceDummy.updateMatrix(); trunks.setMatrixAt(i, instanceDummy.matrix);
    for (let j = 0; j < 6; j++) {
      const level = 0.39 + (j % 3) * 0.15, direction = new T.Vector3(Math.cos(j * 2.39 + i), 0.6 + (j % 2) * 0.35, Math.sin(j * 2.39 + i)).normalize(), length = 2.8 + (j % 3) * 0.8;
      instanceDummy.position.set(x + direction.x * length * 0.24, terrainY(x, z) + h * level, z + direction.z * length * 0.24);
      instanceDummy.quaternion.setFromUnitVectors(up, direction); instanceDummy.scale.set(0.82, length, 0.82); instanceDummy.updateMatrix(); branches.setMatrixAt(b++, instanceDummy.matrix);
    }
  }
  trunks.castShadow = branches.castShadow = true; scene.add(trunks, branches);
}
if (!USE_REFERENCE_VIDEO) deadForest();

function lavaTube() {
  const ribMat = new T.MeshStandardMaterial({ color: 0x263434, emissive: 0x073c39, emissiveIntensity: 0.8, roughness: 0.65, metalness: 0.1, flatShading: true });
  for (let z = 2180; z <= 2730; z += 68) {
    const cx = routeX(z), floor = terrainY(cx, z) - 4, radius = 70;
    const points = [];
    for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; points.push(new T.Vector3(cx + Math.cos(a) * radius, floor + Math.sin(a) * radius * 0.92, z)); }
    const curve = new T.CatmullRomCurve3(points); const rib = new T.Mesh(new T.TubeGeometry(curve, 36, 4.5, 7, false), ribMat); rib.castShadow = true; scene.add(rib);
    if (z % 136 === 0) { const gl = new T.PointLight(0x25e4d5, 36, 90, 2); gl.position.set(cx, floor + 18, z); scene.add(gl); }
  }
  caveBounce.position.set(routeX(2460), terrainY(routeX(2460), 2460) + 26, 2460);
}
if (!USE_REFERENCE_VIDEO) lavaTube();

function addHouse(x, z, size, tint = 0x867c6a) {
  const root = new T.Group(); const y = terrainY(x, z); root.position.set(x, y, z); root.rotation.y = Math.sin(z * 0.07) * 0.12;
  const walls = new T.MeshStandardMaterial({ color: tint, roughness: 0.96 });
  const roofMat = new T.MeshStandardMaterial({ color: 0x302d2b, roughness: 0.9, flatShading: true });
  const body = new T.Mesh(new T.BoxGeometry(size, size * 0.72, size * 0.85), walls); body.position.y = size * 0.36; body.castShadow = true; body.receiveShadow = true; root.add(body);
  const roof = new T.Mesh(new T.ConeGeometry(size * 0.72, size * 0.58, 4), roofMat); roof.rotation.y = Math.PI / 4; roof.position.y = size * 0.98; roof.castShadow = true; root.add(roof);
  const windowMat = new T.MeshStandardMaterial({ color: 0xffc78c, emissive: 0xf07130, emissiveIntensity: 1.3 });
  for (const side of [-1, 1]) { const w = new T.Mesh(new T.BoxGeometry(size * 0.18, size * 0.22, 0.08), windowMat); w.position.set(side * size * 0.23, size * 0.47, size * 0.43); root.add(w); }
  scene.add(root);
}
function village() {
  const center = routeX(3110);
  [[-102,2960,15,0x77746e],[-70,3045,19,0x827c70],[98,2985,18,0x65645f],[132,3115,15,0x8a7762],[-130,3200,16,0x756e63],[70,3250,20,0x766f65]].forEach(([dx,z,size,color]) => addHouse(routeX(z) + dx, z, size, color));
  const bus = new T.Group(), z = 3130, x = center - 45, y = terrainY(x, z);
  const shell = new T.Mesh(new T.BoxGeometry(7, 4.3, 17), new T.MeshStandardMaterial({ color: 0x697569, roughness: 0.68, metalness: 0.24 })); shell.position.y = 3.4; shell.castShadow = true; bus.add(shell);
  const glass = new T.Mesh(new T.BoxGeometry(6.5, 1.55, 0.2), new T.MeshStandardMaterial({ color: 0x23434a, metalness: 0.34, roughness: 0.2 })); glass.position.set(0, 4.3, 8.6); bus.add(glass);
  const wheelGeo = new T.CylinderGeometry(0.8, 0.8, 0.55, 10); wheelGeo.rotateZ(Math.PI / 2); const wheelMat = new T.MeshStandardMaterial({ color: 0x16191b, roughness: 0.86 });
  for (const px of [-3.45, 3.45]) for (const pz of [-5, 5]) { const w = new T.Mesh(wheelGeo, wheelMat); w.position.set(px, 0.9, pz); bus.add(w); }
  bus.position.set(x, y, z); bus.rotation.y = 0.18; scene.add(bus);
  const tower = new T.Mesh(new T.BoxGeometry(11, 27, 11), new T.MeshStandardMaterial({ color: 0x4b4741, roughness: 0.94 })); tower.position.set(routeX(3265) + 155, terrainY(routeX(3265) + 155, 3265) + 13.5, 3265); tower.castShadow = true; scene.add(tower);
  const bell = new T.Mesh(new T.SphereGeometry(2.5, 12, 8), new T.MeshStandardMaterial({ color: 0xb69b68, metalness: 0.75, roughness: 0.24 })); bell.position.set(tower.position.x, tower.position.y + 12, 3265); scene.add(bell);
}
if (!USE_REFERENCE_VIDEO) village();

function rescueShip() {
  const z = 3635, x = routeX(3580), y = -25;
  const ship = new T.Group(); ship.position.set(x, y, z); ship.rotation.y = Math.PI;
  const hullMat = new T.MeshStandardMaterial({ color: 0xb8c2bf, metalness: 0.62, roughness: 0.32 });
  const dark = new T.MeshStandardMaterial({ color: 0x17272c, metalness: 0.45, roughness: 0.28 });
  const hull = new T.Mesh(new T.BoxGeometry(22, 4.8, 76), hullMat); hull.position.y = 4; hull.castShadow = true; ship.add(hull);
  const bow = new T.Mesh(new T.ConeGeometry(15.7, 22, 4), hullMat); bow.rotation.x = Math.PI / 2; bow.position.set(0, 4, 48); bow.castShadow = true; ship.add(bow);
  const deck = new T.Mesh(new T.BoxGeometry(32, 1.3, 52), dark); deck.position.set(0, 7.2, -2); ship.add(deck);
  const cabin = new T.Mesh(new T.BoxGeometry(12, 7, 15), new T.MeshStandardMaterial({ color: 0xd0d1ca, metalness: 0.22, roughness: 0.4 })); cabin.position.set(0, 11.2, -19); cabin.castShadow = true; ship.add(cabin);
  const windows = new T.Mesh(new T.BoxGeometry(12.2, 2.2, 0.3), new T.MeshStandardMaterial({ color: 0x3d7880, metalness: 0.35, roughness: 0.16, emissive: 0x0b242a })); windows.position.set(0, 12, -11.3); ship.add(windows);
  const beacon = new T.Mesh(new T.SphereGeometry(1.2, 10, 8), new T.MeshStandardMaterial({ color: 0xff7048, emissive: 0xff2f0b, emissiveIntensity: 3 })); beacon.position.set(0, 16, -20); ship.add(beacon);
  scene.add(ship);
  const deckLight = new T.PointLight(0xbafaf0, 150, 100, 2); deckLight.position.set(x, y + 16, z - 14); scene.add(deckLight);
}
if (!USE_REFERENCE_VIDEO) rescueShip();

const ocean = new T.Mesh(new T.PlaneGeometry(2800, 1600), new T.MeshStandardMaterial({ color: 0x193943, roughness: 0.28, metalness: 0.28, emissive: 0x06191f, emissiveIntensity: 0.22 }));
ocean.rotation.x = -Math.PI / 2; ocean.position.set(0, -30, 3930);
if (!USE_REFERENCE_VIDEO) scene.add(ocean);

const puffCanvas = document.createElement('canvas'); puffCanvas.width = puffCanvas.height = 64;
const pg = puffCanvas.getContext('2d'), radial = pg.createRadialGradient(32, 32, 3, 32, 32, 31);
radial.addColorStop(0, 'rgba(54,49,47,.64)'); radial.addColorStop(0.55, 'rgba(58,53,50,.34)'); radial.addColorStop(1, 'rgba(58,53,50,0)'); pg.fillStyle = radial; pg.fillRect(0, 0, 64, 64);
const puffMap = new T.CanvasTexture(puffCanvas);
const smoke = Array.from({ length: 38 }, (_, i) => {
  const sp = new T.Sprite(new T.SpriteMaterial({ map: puffMap, transparent: true, opacity: 0.34, depthWrite: false, fog: true }));
  sp.scale.set(28 + i % 6 * 5, 15 + i % 4 * 5, 1); scene.add(sp); return sp;
});
const riderShroud = Array.from({ length: 6 }, (_, i) => {
  const sp = new T.Sprite(new T.SpriteMaterial({ map: puffMap, transparent: true, opacity: 0.16, depthWrite: false, fog: true }));
  sp.scale.set(10 + i % 3 * 2, 6 + i % 2 * 2, 1); scene.add(sp); return sp;
});

const state = { x: routeX(0), z: 0, y: terrainY(routeX(0), 0) + 2.1, vx: 0, vz: 12, vy: 0, grounded: true, boost: 1, boosting: false, distance: 0, crashed: false, launchTriggered: false, score: 0 };
const vehicle = new T.Group(); scene.add(vehicle);
const exhausts = [];
for (const x of [-1.75, 1.75]) {
  const flame = new T.Mesh(new T.ConeGeometry(0.43, 2.4, 9), new T.MeshBasicMaterial({ color: 0x68e6ff, transparent: true, opacity: 0.72, blending: T.AdditiveBlending, depthWrite: false }));
  flame.rotation.x = -Math.PI / 2; flame.position.set(x, 0.45, -5.4); vehicle.add(flame); exhausts.push(flame);
}
const exhaustGlow = new T.PointLight(0x6be2ff, 0, 48, 2); exhaustGlow.position.set(0, 1.1, -5); vehicle.add(exhaustGlow);
let rocketLoaded = false, bestDistance = 0, running = false, paused = false, countdown = 0, lastZone = '', elapsed = 0, jumpWasDown = false, audioCtx = null, engineOsc = null, engineGain = null, audioMuted = false;
try { bestDistance = Number(localStorage.getItem('volcanoDescentBest')) || 0; } catch {}
const bestEl = $('bestRun'); bestEl.textContent = bestDistance ? `${Math.floor(bestDistance)} m` : '—';

function loadRocket() {
  const modelUrl = new URL('../rocket-mobile.glb', import.meta.url).href;
  const decoderFiles = ['draco_wasm_wrapper.js', 'draco_decoder.wasm', 'draco_decoder.js'];
  const decoderCheck = Promise.all(decoderFiles.map(async file => {
    const url = new URL(file, dracoPath).href;
    const response = await fetch(url, { cache: 'force-cache' });
    if (!response.ok) throw new Error(`Draco decoder GET ${url} returned ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (file.endsWith('.wasm')) {
      if (bytes[0] !== 0 || bytes[1] !== 0x61 || bytes[2] !== 0x73 || bytes[3] !== 0x6d) throw new Error(`Draco decoder URL served non-WASM content: ${url}`);
    } else if (new TextDecoder().decode(bytes.subarray(0, 48)).trimStart().startsWith('<')) {
      throw new Error(`Draco decoder URL served HTML instead of JavaScript: ${url}`);
    }
  }));
  return decoderCheck.then(() => fetch(modelUrl, { cache: 'force-cache' })).then(response => {
    if (!response.ok) throw new Error(`GET ${modelUrl} returned ${response.status}`);
    return response.arrayBuffer();
  }).then(buffer => gltfLoader.parseAsync(buffer, new URL('.', modelUrl).href)).then(gltf => {
    const model = gltf.scene; model.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(model), size = bounds.getSize(new T.Vector3()), center = bounds.getCenter(new T.Vector3());
    const scale = 14 / Math.max(size.x, size.z); model.scale.setScalar(scale); model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      const refine = source => {
        if (!source?.isMaterial) return source;
        const material = new T.MeshPhysicalMaterial(); material.copy(source);
        material.roughness = Math.min(0.78, Math.max(0.2, source.roughness ?? 0.55));
        material.metalness = Math.min(0.72, source.metalness ?? 0.14);
        material.clearcoat = 0.38; material.clearcoatRoughness = 0.24;
        return material;
      };
      o.material = Array.isArray(o.material) ? o.material.map(refine) : refine(o.material);
    });
    vehicle.add(model); rocketLoaded = true; $('startButton').disabled = false; $('startButton').textContent = 'Start descent'; $('loadError').style.display = 'none';
    resetRun();
  });
}

function resetRun() {
  state.x = routeX(0); state.z = 0; state.y = terrainY(state.x, 0) + 2.1;
  state.vx = 0; state.vz = 12; state.vy = 0; state.grounded = true; state.boost = 1; state.boosting = false; state.distance = 0; state.crashed = false; state.launchTriggered = false; state.score = 0;
  jumpWasDown = false; lastZone = ''; paused = false; $('centerMessage').classList.remove('on'); $('hint').classList.remove('on');
  vehicle.position.set(state.x, state.y, state.z); vehicle.rotation.set(0, 0, 0);
  $('progressFill').style.width = '0%'; $('distance').textContent = '0'; $('section').textContent = 'Crater rim'; $('speed').innerHTML = '0<small>KM/H</small>';
  $('boostFill').style.width = '100%'; $('boostPct').textContent = '100%';
}

function initAudio() {
  if (audioCtx) { audioCtx.resume(); return; }
  try {
    audioCtx = new AudioContext();
    const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 800; filter.Q.value = 1.4;
    engineGain = audioCtx.createGain(); engineGain.gain.value = 0.025; engineOsc = audioCtx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 65;
    engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(audioCtx.destination); engineOsc.start();
  } catch {}
}
function updateAudio() {
  if (!audioCtx || !engineOsc || !engineGain) return;
  const now = audioCtx.currentTime;
  engineOsc.frequency.setTargetAtTime(62 + state.vz * 2.15 + (state.boosting ? 110 : 0), now, 0.055);
  engineGain.gain.setTargetAtTime(audioMuted ? 0 : 0.022 + Math.min(0.055, state.vz * 0.0004), now, 0.09);
}

const keys = Object.create(null);
const mapKeys = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'thrust', KeyW: 'thrust', ArrowDown: 'brake', KeyS: 'brake', Space: 'jump', ShiftLeft: 'boost', ShiftRight: 'boost' };
function readInput() {
  const out = { left: !!keys.left, right: !!keys.right, thrust: !!keys.thrust, brake: !!keys.brake, jump: !!keys.jump, boost: !!keys.boost };
  const pads = navigator.getGamepads?.() || [];
  const pad = Array.from(pads).find(Boolean);
  if (pad) {
    const x = pad.axes[0] || 0;
    out.left ||= x < -0.16 || !!pad.buttons[14]?.pressed; out.right ||= x > 0.16 || !!pad.buttons[15]?.pressed;
    out.thrust ||= !!pad.buttons[7]?.pressed || !!pad.buttons[0]?.pressed;
    out.brake ||= !!pad.buttons[6]?.pressed || !!pad.buttons[1]?.pressed;
    out.jump ||= !!pad.buttons[0]?.pressed; out.boost ||= !!pad.buttons[1]?.pressed;
  }
  return out;
}
addEventListener('keydown', e => {
  if (mapKeys[e.code]) { keys[mapKeys[e.code]] = true; e.preventDefault(); }
  if (!e.repeat && e.code === 'KeyR') startRun();
  if (!e.repeat && e.code === 'KeyP' && running) {
    paused = !paused; $('centerMessage').textContent = paused ? 'Paused' : ''; $('centerMessage').classList.toggle('on', paused);
    if (paused) $('sceneVideo').pause(); else $('sceneVideo').play().catch(() => {});
  }
  if (!e.repeat && e.code === 'KeyM') { audioMuted = !audioMuted; }
});
addEventListener('keyup', e => { if (mapKeys[e.code]) keys[mapKeys[e.code]] = false; });
addEventListener('blur', () => { Object.keys(keys).forEach(k => keys[k] = false); });
document.querySelectorAll('[data-input]').forEach(button => {
  const name = button.dataset.input;
  const down = e => { e.preventDefault(); keys[name] = true; button.classList.add('active'); button.setPointerCapture?.(e.pointerId); };
  const up = e => { e.preventDefault(); keys[name] = false; button.classList.remove('active'); };
  button.addEventListener('pointerdown', down); button.addEventListener('pointerup', up); button.addEventListener('pointercancel', up); button.addEventListener('lostpointercapture', up);
});

function startRun() {
  if (!rocketLoaded) return;
  resetRun(); running = true; countdown = 2.8; $('menu').classList.add('hidden'); initAudio();
  const video = $('sceneVideo'); video.currentTime = 0; video.playbackRate = 1; video.play().catch(() => {});
}
$('startButton').addEventListener('click', startRun);
addEventListener('pointerdown', () => { if (running) initAudio(); }, { passive: true });

let hintTimer = 0;
function announce(text) { $('hint').textContent = text; $('hint').classList.add('on'); hintTimer = 2.7; }
function step(dt) {
  const input = readInput();
  if (countdown > 0) {
    countdown -= dt; const label = countdown > 1.9 ? '3' : countdown > 1 ? '2' : countdown > 0.15 ? '1' : 'GO';
    $('centerMessage').textContent = label; $('centerMessage').classList.add('on');
    if (countdown <= 0) { countdown = 0; setTimeout(() => { if (!paused && running) $('centerMessage').classList.remove('on'); }, 350); }
    return;
  }
  if (paused || !running) return;
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const oldZ = state.z;
  const boostActive = input.boost && state.boost > 0;
  state.boosting = boostActive;
  state.boost = clamp(state.boost + dt * (boostActive ? -0.34 : 0.105), 0, 1);
  let longitudinal = 5.1 + (input.thrust ? 10.3 : 0) - (input.brake ? 24 : 0) - 0.00055 * state.vz * state.vz;
  if (boostActive) longitudinal += 23;
  state.vz = clamp(state.vz + longitudinal * dt, 0, 102);
  state.vx += steer * (18 + Math.min(state.vz, 90) * 0.13) * dt;
  state.vx *= Math.exp(-1.08 * dt);
  state.vx = clamp(state.vx, -32, 32);
  state.x += state.vx * dt;
  state.z += state.vz * dt;
  state.distance = Math.max(0, state.z);

  const lateral = state.x - routeX(state.z);
  if (Math.abs(lateral) > 160) {
    state.vz *= Math.max(0.86, 1 - dt * (0.55 + Math.abs(lateral - Math.sign(lateral) * 160) * 0.012));
    state.vx -= Math.sign(lateral) * Math.min(7, Math.abs(lateral) * 0.055) * dt;
  }
  const floor = terrainY(state.x, state.z) + 2.05;
  const jumpDown = input.jump;
  if (jumpDown && !jumpWasDown && state.grounded && state.z < 3340) {
    state.grounded = false; state.vy = 15.5 + Math.min(4.5, state.vz * 0.055); state.score += Math.floor(state.vz * 0.9);
  }
  jumpWasDown = jumpDown;
  if (state.z > 3340 && !state.launchTriggered) {
    state.launchTriggered = true; state.grounded = false; state.vy = Math.max(22, state.vy + 22); announce('Final jump · aim for the rescue deck');
  }
  if (!state.grounded) {
    if (jumpDown && state.vy > 0) state.vy += 12 * dt;
    state.vy -= 19.5 * dt; state.y += state.vy * dt;
    if (state.y <= floor && state.z < 3485) { state.y = floor; state.vy = 0; state.grounded = true; }
    if (state.z > 3505 && state.y < -64) { state.y = -64; state.vy = Math.max(0, state.vy); }
  } else state.y = floor;
  if (state.z > 3470 && state.y < -64) { state.y = -64; state.vy = Math.max(0, state.vy); }

  if (Math.floor(oldZ / 220) !== Math.floor(state.z / 220)) {
    const zone = sectionAt(state.distance); if (zone !== lastZone) { lastZone = zone; if (zone === 'Lava river' || zone === 'Sea cliff') announce(zone === 'Sea cliff' ? 'The rescue ship is ahead' : 'Lava crossing · keep your line'); }
  }
  const ashGap = 142 - smooth(0, 3450, state.distance) * 78;
  for (let i = 0; i < smoke.length; i++) {
    const z = state.z - ashGap - (i % 10) * 8, side = (Math.floor(i / 10) - 1.5) * 22 + Math.sin(elapsed * 0.42 + i) * 7, x = routeX(z) + side;
    smoke[i].position.set(x, terrainY(x, z) + 9 + (i % 4) * 5, z);
    smoke[i].material.opacity = 0.15 + 0.19 * (0.5 + 0.5 * Math.sin(elapsed * 0.7 + i * 0.8));
  }
  for (let i = 0; i < riderShroud.length; i++) {
    const side = (i - (riderShroud.length - 1) * 0.5) * 2.2;
    riderShroud[i].position.set(state.x + side + Math.sin(elapsed * 0.65 + i) * 0.6, state.y + 0.7 + (i % 3) * 0.65, state.z + 3.2 + (i % 2) * 1.8);
    riderShroud[i].material.opacity = state.boosting ? 0.09 : 0.13 + 0.06 * Math.sin(elapsed * 1.2 + i);
  }
  if (state.distance > bestDistance) {
    bestDistance = state.distance;
    try { localStorage.setItem('volcanoDescentBest', String(Math.floor(bestDistance))); } catch {}
    bestEl.textContent = `${Math.floor(bestDistance)} m`;
  }
  if (state.distance >= 3600) finishRun();
}

function finishRun() {
  running = false; paused = false; $('menu').classList.remove('hidden');
  $('sceneVideo').pause();
  $('eyebrow').textContent = 'Rescue ship reached'; $('menuCard h1').innerHTML = 'Descent<br>complete';
  $('introCopy').textContent = `You crossed the volcanic island and covered ${Math.floor(state.distance)} metres. Best distance: ${Math.floor(bestDistance)} metres.`;
  $('startButton').textContent = 'Run again'; $('centerMessage').classList.remove('on');
}

const wanted = new T.Vector3(), look = new T.Vector3();
function updateFrame(dt) {
  elapsed += dt;
  if (running && !paused) {
    if (hintTimer > 0) { hintTimer -= dt; if (hintTimer <= 0) $('hint').classList.remove('on'); }
    const tilt = clamp(state.vx * 0.009 + ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 0.055, -0.35, 0.35);
    vehicle.position.set(state.x, state.y + Math.sin(elapsed * 6) * 0.035, state.z);
    vehicle.rotation.set(state.grounded ? clamp(-state.vy * 0.008, -0.18, 0.12) : -0.2, Math.atan2(state.vx, Math.max(9, state.vz)), -tilt);
    for (const flame of exhausts) { flame.visible = state.boosting; flame.scale.setScalar(state.boosting ? 0.78 + Math.random() * 0.5 : 0.01); }
    exhaustGlow.intensity = state.boosting ? 42 : 0;
    lavaBounce.intensity = 185 + Math.sin(elapsed * 2.8) * 18;
    caveBounce.intensity = state.distance > 2150 && state.distance < 2760 ? 68 : 0;
    lavaBounce.position.set(state.x - 3, state.y + 3, state.z + 4);
    caveBounce.position.set(state.x + 4, state.y + 2, state.z - 5);
    $('sceneVideo').playbackRate = clamp(state.vz / 70, 0.5, 1.4);
    const speedRatio = Math.min(1, state.vz / 102);
    wanted.set(state.x - state.vx * 0.17, state.y + 5.3 + speedRatio * 1.7, state.z - 20 - speedRatio * 4);
    camera.position.lerp(wanted, 1 - Math.exp(-5.8 * dt));
    look.set(state.x + state.vx * 0.17, state.y + 2.2, state.z + 28 + speedRatio * 24);
    camera.lookAt(look); camera.rotateZ(-tilt * 0.34); camera.fov = 68 + speedRatio * 11 + (state.boosting ? 4 : 0); camera.updateProjectionMatrix();
    sun.target.position.set(state.x, state.y, state.z + 45); sun.position.set(state.x - 115, state.y + 205, state.z - 36);
    $('distance').textContent = String(Math.floor(state.distance)); $('section').textContent = sectionAt(state.distance);
    $('speed').innerHTML = `${Math.floor(state.vz * 3.6)}<small>KM/H</small>`;
    $('progressFill').style.width = `${Math.min(100, state.distance / 3600 * 100)}%`;
    $('boostFill').style.width = `${state.boost * 100}%`; $('boostPct').textContent = `${Math.floor(state.boost * 100)}%`;
    updateAudio();
  } else if (!running) {
    camera.position.set(Math.sin(elapsed * 0.08) * 18, terrainY(routeX(0), 0) + 23, -52 + Math.sin(elapsed * 0.05) * 4);
    camera.lookAt(0, 147, 35);
  }
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
}

let prev = performance.now(), accumulator = 0;
function animate(now) {
  const frame = Math.min(0.08, Math.max(0, (now - prev) / 1000)); prev = now; accumulator += frame;
  const fixed = 1 / 60; let iterations = 0;
  while (accumulator >= fixed && iterations < 5) { if (running && !paused) step(fixed); accumulator -= fixed; iterations++; }
  if (iterations === 5) accumulator = 0;
  updateFrame(frame);
  requestAnimationFrame(animate);
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
$('startButton').disabled = true; $('startButton').textContent = 'Loading rocket';
loadRocket().then(() => { $('centerMessage').classList.remove('on'); }).catch(error => {
  const detail = String(error?.message || error || 'unknown error').slice(0, 190);
  console.error('Rocket mobile failed to load:', error); $('loadError').textContent = `Rocket model failed to load: ${detail}`; $('loadError').style.display = 'block'; $('startButton').textContent = 'Model unavailable';
});
requestAnimationFrame(animate);
