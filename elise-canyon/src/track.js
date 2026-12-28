import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const HALF=6,N=600;
const curve=new T.CatmullRomCurve3([[0,-100],[70,-105],[120,-60],[95,-5],[130,55],[85,110],[20,75],[-45,115],[-120,80],[-95,10],[-130,-55],[-70,-105]].map(([x,z])=>new T.Vector3(x,0,z)),true,'centripetal');
export const pts=curve.getSpacedPoints(N).slice(0,N);
export const tan=pts.map((_,i)=>curve.getTangentAt(i/N));
const R=Math.random,side=i=>new T.Vector3(tan[i].z,0,-tan[i].x);
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return T.MathUtils.lerp(T.MathUtils.lerp(hash(i,j),hash(i+1,j),u),T.MathUtils.lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export const fbm=(x,y)=>{let s=0,a=.5;for(let o=0;o<5;o++){s+=a*noise(x,y);x*=2.03;y*=2.03;a*=.5}return s};
export function tex(w,h,draw,rx=1,ry=rx){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
const speckle=(base,cols,n,size)=>g=>{g.fillStyle=base;g.fillRect(0,0,512,512);for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];g.fillRect(R()*512,R()*512,1+R()*size,1+R()*size)}};
function ribbon(a,b,ya,yb,mat,color){const p=[],uv=[],c=[],col=new T.Color();
 for(let i=0;i<N;i++){col.set(color?color(i):0xffffff);const v=(k,o,y,d)=>{const j=k%N,s=side(j);p.push(pts[j].x+s.x*o,y,pts[j].z+s.z*o);uv.push(o/4,d/4);c.push(col.r,col.g,col.b)};
  const d=i*1.7;v(i,a,ya,d);v(i+1,a,ya,d+1.7);v(i,b,yb,d);v(i,b,yb,d);v(i+1,a,ya,d+1.7);v(i+1,b,yb,d+1.7)}
 const g=new T.BufferGeometry();[['position',p,3],['uv',uv,2],['color',c,3]].forEach(([n,d,s])=>g.setAttribute(n,new T.Float32BufferAttribute(d,s)));g.computeVertexNormals();
 mat.vertexColors=true;mat.side=T.DoubleSide;const m=new T.Mesh(g,mat);m.receiveShadow=true;return m}
const std=o=>new T.MeshStandardMaterial({roughness:.95,...o});
function inst(scene,geo,mat,n,place){const m=new T.InstancedMesh(geo,mat,n),d=new T.Object3D(),col=new T.Color();for(let i=0;i<n;i++){d.rotation.set(0,0,0);place(d,i);d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,col.setScalar(.7+R()*.45))}scene.add(m);return m}
export const clear=(x,z,r)=>!pts.some(p=>(p.x-x)**2+(p.z-z)**2<r*r);
function spot(d,min,max){let x,z;do{x=R()*440-220;z=R()*440-220}while(!clear(x,z,min)||(max&&clear(x,z,max)));d.position.set(x,0,z)}
function cards(w,h,n){const list=[];for(let i=0;i<n;i++)list.push(new T.PlaneGeometry(w,h).translate(0,h/2,0).rotateY(i*Math.PI/n));const g=mergeGeometries(list),a=g.attributes.normal;for(let i=0;i<a.count;i++)a.setXYZ(i,0,1,0);return g}
const pine=g=>{g.strokeStyle='#3b2a1c';g.lineWidth=9;g.beginPath();g.moveTo(128,512);g.lineTo(128,30);g.stroke();g.lineWidth=1.6;
 for(let y=20;y<460;y+=9){const w=8+(y/460)*112*(.7+R()*.3);for(const s of[-1,1])for(let k=0;k<w;k+=2){const x=128+s*k,yy=y+k*.3+R()*5;g.strokeStyle=`hsl(${95+R()*40},${25+R()*25}%,${10+R()*19}%)`;g.beginPath();g.moveTo(x,yy);g.lineTo(x+s*R()*9,yy+4+R()*12);g.stroke()}}};
const tuft=g=>{for(let i=0;i<150;i++){const x=20+R()*216;g.strokeStyle=`hsl(${55+R()*45},35%,${18+R()*26}%)`;g.lineWidth=2;g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+R()*20-10,80,x+R()*50-25,20+R()*80);g.stroke()}};
export function hill(x,z){let d=1e9;for(let i=0;i<N;i+=2){const q=pts[i];d=Math.min(d,(q.x-x)**2+(q.z-z)**2)}
 return T.MathUtils.smoothstep(Math.sqrt(d),12,45)*(1-T.MathUtils.smoothstep(Math.hypot(x,z),170,230))*Math.max(0,fbm(x/55+9,z/55)*34-10)}
export function peak(x,z){const r=Math.hypot(x,z),rise=T.MathUtils.smoothstep(r,232,370)*(1-T.MathUtils.smoothstep(r,600,700)),ridge=1-Math.abs(fbm(x/100,z/100)*2-1);
 return rise*(ridge**2*165+fbm(x/22,z/22)*26-10)+230*Math.exp(-((x-500)**2+(z+110)**2)/15000)*(.55+ridge*.6)}
const leaves=(h,trunk)=>g=>{if(trunk){g.strokeStyle='#4a3b2e';g.lineWidth=9;g.beginPath();g.moveTo(128,256);g.lineTo(128,90);for(const x of[60,190,95,165]){g.moveTo(128,170);g.lineTo(x,70+Math.random()*50)}g.stroke()}
 for(let c=0;c<55;c++){const a=R()*6.3,r=Math.sqrt(R()),cx=128+Math.cos(a)*r*90,cy=(trunk?100:140)+Math.sin(a)*r*80,l=16+R()*22+(128-cy+100)*.06;
  for(let i=0;i<55;i++){g.fillStyle=`hsl(${h+R()*18},${45+R()*30}%,${l+R()*12}%)`;g.beginPath();g.ellipse(cx+R()*40-20,cy+R()*34-17,4.5,2.6,R()*3,0,7);g.fill()}}};
function land(scene){const g=new T.RingGeometry(228,720,480,100).rotateX(-Math.PI/2),p=g.attributes.position,c=[],col=new T.Color();
 for(let i=0;i<p.count;i++)p.setY(i,peak(p.getX(i),p.getZ(i))-.1);g.computeVertexNormals();const nr=g.attributes.normal;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=p.getY(i),n=fbm(x/7,z/7),up=nr.getY(i);
  col.set(h>165+n*50&&up>.45?0xdfe4e8:h>125+n*40?0x5d605e:h>3?0x1d2b22:0x5a5c30).multiplyScalar(.55+n*.8+fbm(x/3,h/2)*.2);c.push(col.r,col.g,col.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));scene.add(new T.Mesh(g,std({vertexColors:true,roughness:1})));
}
export function buildTrack(scene){
 const rough=g=>{speckle('#3d3f42',['#2b2d30','#55575a','#46484b','#6a6a68'],45000,.8)(g);g.strokeStyle='#202124aa';for(let i=0;i<5;i++){let x=R()*512,y=R()*512;g.lineWidth=.7;g.beginPath();g.moveTo(x,y);for(let k=0;k<12;k++){x+=R()*24-12;y+=R()*30-6;g.lineTo(x,y)}g.stroke()}g.fillStyle='#232528';g.globalAlpha=.3;g.fillRect(300,60,110,190);g.globalAlpha=1};
 const damp=tex(256,256,g=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);for(let i=0;i<70;i++){g.fillStyle='rgba(60,60,60,.22)';g.beginPath();g.ellipse(R()*256,R()*256,5+R()*22,20+R()*60,0,0,7);g.fill()}},.13,.07);damp.colorSpace=T.NoColorSpace;
 const asphalt=tex(512,512,rough,1),gravel=tex(512,512,speckle('#7a6c58',['#4d4336','#a2957f','#6a5d4a'],9000,6)),grass=tex(512,512,speckle('#59602c',['#3b4a1f','#7d7a3e','#8a7436','#9a8f55'],30000,3),90);
 scene.add(ribbon(-HALF,HALF,0,0,std({map:asphalt,bumpMap:asphalt,bumpScale:.5,roughnessMap:damp,roughness:.66})));
 const rubber=std({color:0x000000,transparent:true,opacity:.16,depthWrite:false});for(const o of[-3.4,1.8])scene.add(ribbon(o,o+1.6,.004,.004,rubber));
 const wear=tex(128,128,speckle('#fff',['#999','#ccc','#555'],500,7));wear.colorSpace=T.NoColorSpace;
 const paint=std({color:0xc9c9c0,roughness:.45,alphaMap:wear,transparent:true}),yellow=std({color:0xc8900f,roughness:.45,alphaMap:wear,transparent:true}),steel=std({color:0x54423a,metalness:.7,roughness:.5});
 for(const o of[-.24,.1])scene.add(ribbon(o,o+.14,.009,.009,yellow));
 const bend=i=>1-tan[(i+N-4)%N].dot(tan[(i+4)%N])>.012;
 for(const s of[-1,1]){scene.add(ribbon(s*5.55,s*5.75,.008,.008,paint),ribbon(s*HALF,s*8,-.01,-.02,std({map:gravel})),
   ribbon(s*5.95,s*7,.012,.07,std({map:asphalt,roughness:.6}),i=>bend(i)?(i%4<2?0xff2a20:0xffffff):0x888888));
  for(const[lo,hi]of[[.45,.6],[.68,.83]])scene.add(ribbon(s*8.2,s*8.2,lo,hi,steel.clone()));
  inst(scene,new T.BoxGeometry(.12,.9,.12),steel,N/2,(d,i)=>{const k=i*2,v=side(k);d.position.set(pts[k].x+v.x*s*8.3,.45,pts[k].z+v.z*s*8.3)})}
 const ground=new T.PlaneGeometry(460,460,180,180).rotateX(-Math.PI/2),gp=ground.attributes.position;for(let i=0;i<gp.count;i++)gp.setY(i,hill(gp.getX(i),gp.getZ(i))-.05);ground.computeVertexNormals();
 const gm=new T.Mesh(ground,std({map:grass}));gm.receiveShadow=true;scene.add(gm);
 const leaf=(draw,h=256)=>std({map:tex(256,h,draw),alphaTest:.45,side:T.DoubleSide});
 const plant=(geo,mat,n,min,max,lo,hi,shadow)=>{const m=inst(scene,geo,mat,n,d=>{spot(d,min,max);d.position.y=hill(d.position.x,d.position.z)-.15;const s=lo+R()*(hi-lo);d.scale.set(s,s*(.85+R()*.35),s);d.rotation.y=R()*6.3});m.castShadow=!!shadow};
 for(const h of[75,95])plant(cards(2.2,1.6,3),Object.assign(leaf(leaves(h,false)),{color:new T.Color(0x56684f)}),420,9.3,30,.5,1.3);
 plant(cards(1.5,.7,2),leaf(tuft,128),3800,8.6,24,.6,1.6);
 inst(scene,new T.PlaneGeometry(.2,.13).rotateX(-Math.PI/2),std({color:0xb8661c,side:T.DoubleSide}),2500,d=>{const i=R()*N|0,v=side(i),o=(R()<.5?-1:1)*(5+R()*3.5);d.position.set(pts[i].x+v.x*o+R()*2-1,.015,pts[i].z+v.z*o+R()*2-1);d.rotation.y=R()*6.3});
 land(scene);
 const rock=new T.IcosahedronGeometry(1,4),p=rock.attributes.position;for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i);v.multiplyScalar(.55+fbm(v.x*2.2+v.y*1.3,v.z*2.2-v.y)*.9);p.setXYZ(i,v.x,v.y,v.z)}rock.computeVertexNormals();
 const stone=std({color:0x8b847c,flatShading:true,map:gravel});
 inst(scene,rock,stone,220,d=>{spot(d,10);d.position.y=hill(d.position.x,d.position.z);d.scale.set(.3+R()*1.5,.2+R(),.3+R()*1.2);d.rotation.y=R()*6.3});
 const chevron=std({side:T.DoubleSide,map:tex(128,128,g=>{g.fillStyle='#f2b90c';g.fillRect(0,0,128,128);g.strokeStyle='#111';g.lineWidth=22;g.beginPath();g.moveTo(84,18);g.lineTo(38,64);g.lineTo(84,110);g.stroke()})}),wood=std({color:0x4a3626});
 const box=(w,h,d,m,x,y,z,ry=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=true;scene.add(o)};
 for(let i=0;i<N;i+=9)if(bend(i)){const v=side(i),x=pts[i].x+v.x*9,z=pts[i].z+v.z*9,a=Math.atan2(tan[i].x,tan[i].z);box(.08,1.4,.08,steel,x,.7,z);box(.9,.9,.04,chevron,x,1.7,z,a)}
 const wire=[];for(let i=0;i<=N;i+=24){const k=i%N,v=side(k),x=pts[k].x-v.x*11,z=pts[k].z-v.z*11;box(.25,8,.25,wood,x,4,z);box(1.6,.12,.12,wood,x,7.6,z,Math.atan2(tan[k].x,tan[k].z));wire.push(new T.Vector3(x,7.7,z))}
 scene.add(new T.Line(new T.BufferGeometry().setFromPoints(new T.CatmullRomCurve3(wire).getPoints(300)),new T.LineBasicMaterial({color:0x151515})));
 const gantry=new T.Group(),mat=std({color:0x222228,metalness:.6,roughness:.4}),flag=std({map:tex(512,64,g=>{for(let i=0;i<64;i++)for(let j=0;j<8;j++){g.fillStyle=(i+j)%2?'#111':'#eee';g.fillRect(i*8,j*8,8,8)}})});
 for(const[w,h,d,x,y,m]of[[.4,6,.4,-8.8,3,mat],[.4,6,.4,8.8,3,mat],[18,1.2,.4,0,6,flag]]){const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,0);b.castShadow=true;gantry.add(b)}
 gantry.position.copy(pts[0]);gantry.rotation.y=Math.atan2(tan[0].x,tan[0].z);scene.add(gantry)}
export function nearest(p){let best=0,d=1e9;pts.forEach((q,i)=>{const e=(q.x-p.x)**2+(q.z-p.z)**2;if(e<d){d=e;best=i}});const s=side(best);return{i:best,side:s,off:(p.x-pts[best].x)*s.x+(p.z-pts[best].z)*s.z}}