import * as T from 'three';

export const N = 960;
const R = Math.random;
const V = (x, y, z) => new T.Vector3(x, y, z);
const alpine = [
  [-160,0,-110],[-105,1,-110],[-45,2,-110],[20,4,-110],[85,5,-110],[140,6,-110],[168,8,-98],[183,10,-75],[180,12,-51],[164,14,-32],[139,16,-23],[113,17,-29],[88,18,-16],[67,19,10],[53,20,38],[32,20,62],[5,19,75],[-22,17,74],[-47,15,60],[-64,14,37],[-80,14,14],[-105,13,7],[-130,11,-6],[-151,9,-25],[-169,7,-48],[-181,4,-72],[-198,2,-92],[-208,1,-105],[-184,0,-110]
];
const gp = [
  [-170,0,-120],[-110,1,-120],[-45,2,-120],[20,4,-120],[85,5,-120],[145,6,-120],[170,8,-108],[188,10,-85],[190,12,-57],[176,14,-32],[151,15,-19],[123,16,-18],[99,17,-7],[79,18,13],[62,19,39],[40,19,61],[12,18,72],[-18,16,70],[-42,14,56],[-60,12,33],[-76,10,7],[-94,8,-17],[-117,7,-35],[-143,8,-38],[-166,10,-24],[-176,12,-3],[-171,13,20],[-153,14,39],[-128,15,45],[-103,14,37],[-86,12,16],[-79,10,-9],[-92,8,-33],[-116,6,-55],[-144,4,-74],[-171,2,-91],[-188,1,-108],[-186,0,-119],[-174,0,-120]
];
const rally = [
  [0,0,-170],[0,2,-118],[0,4,-62],[0,7,-6],[0,9,48],[4,11,92],[20,13,122],[45,14,135],[69,12,122],[80,10,98],[72,8,72],[51,7,53],[26,8,49],[4,10,61],[-20,12,77],[-47,13,78],[-69,12,63],[-81,10,40],[-84,8,16],[-99,6,-4],[-123,5,-16],[-146,6,-4],[-158,8,20],[-150,10,43],[-130,11,54],[-110,9,43],[-105,7,20],[-118,4,-2],[-133,2,-26],[-132,0,-51],[-115,-1,-75],[-87,0,-91],[-59,1,-90],[-37,2,-102],[-22,2,-126],[-7,1,-151],[12,0,-174],[20,0,-193],[8,0,-205],[-5,0,-201]
];
const mapDefs = [
  { id: 'alpine', name: 'Alpine Pass', mode: 'road', points: alpine, zones: [[178,-74,'T1 HAIRPIN'],[-102,43,'RIDGE SWEEP'],[-169,-48,'T3 LEFT'],[-200,-95,'SOUTH BEND']] },
  { id: 'gp', name: 'Canyon GP', mode: 'gp', points: gp, zones: [[188,-61,'T1 HAIRPIN'],[48,49,'T2 CHICANE'],[-157,10,'T3 HAIRPIN'],[-187,-102,'FINAL TURN']] },
  { id: 'rally', name: 'Pine Ridge Rally', mode: 'rally', points: rally, zones: [[80,98,'T1 HAIRPIN'],[-84,16,'T2 LEFT'],[-158,20,'T3 HAIRPIN'],[-132,-51,'FOREST BEND']] }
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