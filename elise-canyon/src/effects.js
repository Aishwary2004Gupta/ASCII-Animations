import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {pts,tan,N} from './track.js';
// radial speed blur + film grade, the car (lower centre) stays sharp
export const grade=()=>new ShaderPass({uniforms:{tDiffuse:{value:null},speed:{value:0}},
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float speed;varying vec2 u;void main(){vec2 d=u-vec2(.5,.45);float m=smoothstep(.18,.65,length(d*vec2(1.,1.3)));vec3 c=vec3(0.);
 for(int i=0;i<12;i++)c+=texture2D(tDiffuse,u-d*float(i)*.008*speed*m).rgb;c/=12.;float l=dot(c,vec3(.299,.587,.114));
 c=mix(vec3(l),c,.9);c=(c-.5)*1.14+.49;c*=mix(vec3(.9,1.,1.08),vec3(1.08,1.01,.92),smoothstep(.15,.8,l));c*=1.-.55*smoothstep(.35,.95,length(u-.5));gl_FragColor=vec4(c,1.);}`});
export const paints=[0x9c0b08,0xe0a800,0x0a3d8f,0xd8d8d8,0x050505];
export function paint(root,color){root.traverse(o=>{if(o.isMesh&&o.material.name=='CAR.carros'){if(!o.userData.own){o.material=o.material.clone();o.userData={own:true}}Object.assign(o.material,{map:null,metalness:.65,roughness:.24,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.5});o.material.color.set(color);o.material.needsUpdate=true}})}
export function rivals(scene,car){const list=[1,3,2].map((c,n)=>{const m=clone(car.root);m.traverse(o=>{if(o.isMesh)o.userData={}});paint(m,paints[c]);scene.add(m);return{m,n,prog:0,v:0}});
 const place=r=>{const f=((r.prog%N)+N)%N,i=f|0,j=(i+1)%N,k=f-i,lane=r.n==1?3:-3,t=tan[i];r.m.position.lerpVectors(pts[i],pts[j],k);r.m.position.x+=t.z*lane;r.m.position.z-=t.x*lane;r.m.rotation.y=Math.atan2(t.x,t.z)};
 return{list,reset(){list.forEach(r=>{r.prog=-4-r.n*5;r.v=0;place(r)})},
 update(dt,go,s){for(const r of list){const i=(((r.prog|0)%N)+N)%N,bend=1-tan[i].dot(tan[(i+16)%N]),target=go?Math.max(22,46-bend*70)*(1-r.n*.04):0;
   r.v+=Math.max(-18*dt,Math.min((7-r.n*.5)*dt,target-r.v));r.prog+=r.v*dt/1.72;place(r);
   const dx=s.x-r.m.position.x,dz=s.z-r.m.position.z,d=Math.hypot(dx,dz);if(d<2.4&&d>.01){s.x+=dx/d*(2.4-d);s.z+=dz/d*(2.4-d);s.v*=1-dt*2}}}}}
export const skies=[{name:'Sunny',over:0,night:0,sun:3.6,hemi:.7,fog:0xa9b8c2,far:1100,exp:.9,rough:.66,metal:0},
 {name:'Overcast',over:1,night:0,sun:1.6,hemi:1.7,fog:0x93a2aa,far:700,exp:1.15,rough:.55,metal:.25},
 {name:'Rain',over:1,night:0,sun:.4,hemi:.9,fog:0x66727a,far:330,exp:.8,rough:.1,metal:.55},
 {name:'Night',over:0,night:1,sun:.25,hemi:.18,fog:0x070a12,far:500,exp:1,rough:.3,metal:.3}];
export function rain(scene){const n=2500,a=new Float32Array(n*6);for(let i=0;i<n;i++){const x=Math.random()*50-25,y=Math.random()*18,z=Math.random()*50-25;a.set([x,y,z,x+.03,y+.55,z],i*6)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:0xbfd0dd,transparent:true,opacity:.35}));l.frustumCulled=false;l.visible=false;scene.add(l);
 return{mesh:l,update(dt,cam){if(!l.visible)return;for(let i=0;i<n;i++){let y=a[i*6+1]-22*dt;if(y<0)y+=18;a[i*6+1]=y;a[i*6+4]=y+.55}g.attributes.position.needsUpdate=true;l.position.set(cam.position.x,cam.position.y-6,cam.position.z)}}}