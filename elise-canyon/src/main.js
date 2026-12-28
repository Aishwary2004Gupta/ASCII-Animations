import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildTrack,pts,tan,N} from './track.js';
import {s,step,reset} from './physics.js';
import {grade,paint,paints,rivals,skies,rain} from './effects.js';
import {addNature} from './nature.js';
import {loadCar} from './car.js';
import * as audio from './audio.js';
import {$,keys,bind,fmt,minimap} from './ui.js';
const R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.9;R.outputColorSpace=T.SRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;document.body.prepend(R.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,2000);scene.fog=new T.Fog(0xa9b8c2,90,1100);
const sunDir=new T.Vector3().setFromSphericalCoords(1,T.MathUtils.degToRad(68),2.3);
const sky=new T.Mesh(new T.SphereGeometry(1200,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{sun:{value:sunDir},over:{value:0},night:{value:0}},
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform vec3 sun;uniform float over,night;float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 x){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(x);x*=2.1;a*=.5;}return s;}
 void main(){vec3 d=normalize(p);float y=max(d.y,0.),g=max(dot(d,sun),0.);vec3 c=mix(vec3(.62,.7,.76),vec3(.13,.29,.58),pow(y,.55));
 vec2 q=d.xz/(y+.16)*1.6;float k=fb(q),m=smoothstep(.48,.78,k);c=mix(c,mix(vec3(.55,.57,.65),vec3(1.15,1.02,.86),clamp((k-fb(q+sun.xz*.18))*4.+.55,0.,1.)),m*smoothstep(0.,.12,y));
 c+=vec3(1.,.72,.42)*(pow(g,8.)*.3+pow(g,900.)*6.);c=mix(c,mix(vec3(.3,.34,.38),vec3(.72,.75,.78),fb(q*.8))*(.75+.25*y),over);c=mix(c,vec3(.008,.014,.035)+step(.9975,h(floor(d.xz/(y+.2)*240.)))*.8,night);gl_FragColor=vec4(c,1.);}`}));
const env=new T.Scene();env.add(sky);const pm=new T.PMREMGenerator(R);let envRT=pm.fromScene(env,0,1,2000);scene.environment=envRT.texture;scene.add(sky);scene.environmentIntensity=.7;
const hemi=new T.HemisphereLight(0xa9c4ff,0x4a3c28,.7);scene.add(hemi);
const sun=new T.DirectionalLight(0xffc88a,3.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:220});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
// tyre smoke
const puffTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#ffff');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const puffs=Array.from({length:70},()=>{const m=new T.Sprite(new T.SpriteMaterial({map:puffTex,color:0xcfcac4,transparent:true,opacity:0,depthWrite:false}));scene.add(m);return m});let pi=0,cy=null;
buildTrack(scene);const nature=addNature(scene);
// skid marks
const MAX=800,marks=new T.InstancedMesh(new T.PlaneGeometry(.22,.8).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x08080a,transparent:true,opacity:.55,depthWrite:false}),MAX),d=new T.Object3D();let mi=0;marks.count=0;marks.frustumCulled=false;scene.add(marks);
const comp=new EffectComposer(R);comp.addPass(new RenderPass(scene,cam));comp.addPass(new UnrealBloomPass(new T.Vector2(512,512),.2,.3,1.2));comp.addPass(new OutputPass());const fx=grade();comp.addPass(fx);
const resize=()=>{R.setSize(innerWidth,innerHeight);comp.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',resize);resize();
const orbit=new OrbitControls(cam,R.domElement);orbit.enabled=false;orbit.enableDamping=true;
let view=0,paused=false,lights=true,count=3.5,lap=0,time=0,last=0,delta='',quarter=0,prev=590,line=[],best=null;
try{best=JSON.parse(localStorage.getItem('eliseCanyon'))}catch{}
function restart(){reset();count=3.5;lap=0;time=0;delta='';quarter=0;prev=590;line=[]}
let car,riv,heads=[],eye,sky_=1,color=0;const drops=rain(scene);
function weather(){const w=skies[sky_];sky.material.uniforms.over.value=w.over;sky.material.uniforms.night.value=w.night;env.add(sky);const old=envRT;envRT=pm.fromScene(env,0,1,2000);scene.environment=envRT.texture;old.dispose();scene.add(sky);
 sun.intensity=w.sun;hemi.intensity=w.hemi;scene.fog.color.set(w.fog);scene.fog.far=w.far;R.toneMappingExposure=w.exp;drops.mesh.visible=w.name=='Rain';
 scene.traverse(o=>{if(o.isMesh&&o.material.bumpMap){o.material.roughness=w.rough;o.material.metalness=w.metal}});heads.forEach(h=>h.intensity=lights&&(w.night||w.name=='Rain')?250:0);nature.tint(w);$('wx').textContent=w.name}restart();
bind(a=>{audio.start();if(a=='c')view=(view+1)%6;if(a=='t'&&car){sky_=(sky_+1)%4;weather()}if(a=='k'&&car)paint(car.root,paints[color=(color+1)%5]);if(a=='m')audio.mute();if(a=='r'){restart();riv?.reset()}
 if(a=='l'){lights=!lights;if(car)weather()}
 if(a=='p'){paused=!paused;orbit.enabled=paused;audio.pause(paused);if(paused)orbit.target.set(s.x,.7,s.z)}});
addEventListener('pointerdown',audio.start);addEventListener('keydown',audio.start);
try{car=await loadCar(p=>$('big').textContent=`Loading ${p*100|0}%`)}catch(e){$('big').textContent='The car failed to load';throw e}
riv=rivals(scene,car);riv.reset();paint(car.root,paints[0]);scene.add(car.root);
{const p=car.root.getObjectByName('LOTUS-def3Layer12');car.root.updateMatrixWorld(true);eye=car.root.worldToLocal(new T.Box3().setFromObject(p).getCenter(new T.Vector3())).add(new T.Vector3(0,.3,-.45))}
for(const x of[-.55,.55]){const l=new T.SpotLight(0xfff0d8,0,70,.5,.6,1.6);l.position.set(x,.65,1.8);l.target.position.set(x,0,18);car.root.add(l,l.target);heads.push(l)}
weather();[car.root,...riv.list.map(r=>r.m)].forEach(nature.ground);
const clock=new T.Clock(),want=new T.Vector3(),look=new T.Vector3();cam.position.set(s.x,4,s.z-8);
R.setAnimationLoop(()=>{
 const dt=Math.min(clock.getDelta(),.033);
 if(!paused){
  count-=dt;const go=count<=.5;$('big').textContent=count>.5?Math.ceil(count-.5):count>-.3?'GO':'';
  step(dt,go?keys:{});if(go)time+=dt;
  if(s.shifted)audio.pop();if(s.hit&&Math.random()<.2)audio.pop(60);
  // lap: all quarters in order, then cross the line forwards
  const q=Math.floor(s.i/(N/4));if(q==quarter+1)quarter=q;
  if(prev>N*.9&&s.i<N*.1){if(!lap){lap=1;time=0;line=[]}else if(quarter==3){last=time;if(!best||time<best.t){best={t:time,line};try{localStorage.setItem('eliseCanyon',JSON.stringify(best))}catch{}}lap++;time=0;line=[];delta=''}quarter=0}
  if(lap&&s.i!=prev&&line[s.i]==null){line[s.i]=+time.toFixed(2);const b=best?.line[s.i];if(b!=null){const e=time-b;delta=(e>0?'+':'')+e.toFixed(2)+'s'}}
  prev=s.i;car.update(s,dt);
  riv.update(dt,go,s);const me=lap?(lap-1)*N+s.i:s.i-N;$('pos').textContent=1+riv.list.filter(r=>r.prog>me).length;
  const braking=keys.b&&s.v>0;car.lamps.head.forEach(m=>m.emissiveIntensity=lights?3:0);car.lamps.tail.forEach(m=>m.emissiveIntensity=braking?5:lights?.6:0);
  car.lamps.turn.forEach(m=>m.emissiveIntensity=(keys.l||keys.r)&&clock.elapsedTime%.8<.4?3:0);
  if((s.slip>.12||keys.h&&Math.abs(s.v)>6))for(const x of[-.7,.7]){d.position.set(s.x-Math.sin(s.h)*1.2+Math.cos(s.h)*x,.015,s.z-Math.cos(s.h)*1.2-Math.sin(s.h)*x);d.rotation.y=s.dir;d.updateMatrix();marks.setMatrixAt(mi,d.matrix);mi=(mi+1)%MAX;marks.count=Math.min(MAX,marks.count+1);marks.instanceMatrix.needsUpdate=true}
  audio.update(s.rpm,keys.f?1:0,s.slip>.1?s.slip:0,Math.abs(s.v));
  const turn=Math.atan2(Math.sin(s.dir-(cy??s.dir)),Math.cos(s.dir-(cy??s.dir)));cy=cy==null||Math.abs(turn)>2?s.dir:cy+turn*Math.min(1,4*dt);
  const sh=Math.sin(s.h),ch=Math.cos(s.h),cs=Math.sin(cy),cc=Math.cos(cy),sp=Math.min(1,Math.abs(s.v)/52),shake=(Math.random()-.5)*.018*sp*sp;
  const at=(x,y,z)=>new T.Vector3(s.x+ch*x+sh*z,y,s.z-sh*x+ch*z);car.root.traverse(o=>{if(o.isSkinnedMesh)o.visible=view!=3});
  if(view<2){const back=(view?3.9:5.4)+sp*.6;want.set(s.x-cs*back,view?1.3:1.75,s.z-cc*back);cam.position.lerp(want,1-Math.exp(-10*dt));look.set(s.x+cs*3,.75,s.z+cc*3)}
  else if(view==2){cam.position.copy(at(0,1,.75));look.copy(at(0,.8,12))}
  else if(view==3){cam.position.copy(at(eye.x,eye.y,eye.z));look.copy(at(eye.x,eye.y-.14,eye.z+5))}
  else if(view==4){const i=(Math.floor(s.i/40)*40+38)%N;cam.position.set(pts[i].x+tan[i].z*7.5,2.2,pts[i].z-tan[i].x*7.5);look.set(s.x,.6,s.z)}
  else{cam.position.set(s.x,70,s.z-.1);look.set(s.x,0,s.z)}
  if((s.slip>.12||keys.h&&Math.abs(s.v)>6)){const p=puffs[pi=(pi+1)%puffs.length],x=pi%2?.75:-.75;p.position.set(s.x-sh*1.3+ch*x,.25,s.z-ch*1.3-sh*x);p.userData.age=0}
  for(const p of puffs){const a=p.userData.age;if(a==null)continue;p.userData.age=a+dt;p.position.y+=dt*.5;p.scale.setScalar(.6+a*2.6);p.material.opacity=Math.max(0,.35*(1-a/1.6))}
  cam.position.y+=shake;cam.lookAt(look);cam.fov=(view==3?72:view==4?38:58)+(view<4?16*sp+(s.boosting?8:0):0);cam.updateProjectionMatrix();
  sun.target.position.set(s.x,0,s.z);sun.position.copy(sunDir).multiplyScalar(90).add(sun.target.position);
  $('spd').textContent=Math.abs(s.v*3.6)|0;$('gear').textContent=s.v<-.2?'R':s.v<.2?'N':s.gear+1;
  $('tach').setAttribute('stroke-dasharray',`${s.rpm/80*.75} 100`);$('tach').style.stroke=s.rpm>7200&&clock.elapsedTime%.12<.06?'#f22':'#ffb020';
  $('lap').innerHTML=`Lap ${lap||1}<br><b style="font-size:24px">${fmt(lap?time:0)}</b><br>Last ${fmt(last)}<br>Best ${fmt(best?.t)}<br>${delta}`;
  minimap(pts,s);
 }else{$('big').textContent='Paused';orbit.update()}
 fx.uniforms.speed.value=view<4&&!paused?(s.v/52)**2+(s.boosting?.4:0):0;drops.update(dt,cam);$('boost').style.width=s.boost*100+'%';
 nature.update(clock.elapsedTime);comp.render();
});