            import * as T from 'three';
  import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

  export const grade = () => new ShaderPass({
    uniforms: { tDiffuse: { value: null }, speed: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: [
      'uniform sampler2D tDiffuse;uniform float speed;varying vec2 u;',
      'void main(){vec2 d=u-vec2(.5,.48);float m=smoothstep(.12,.72,length(d*vec2(1.,1.25)));',
      'vec3 c=texture2D(tDiffuse,u).rgb;vec3 streak=vec3(0.);for(int i=1;i<9;i++)streak+=texture2D(tDiffuse,u-d*float(i)*.009*speed*m).rgb;',
      'c=mix(c,streak/8.,clamp(speed*m*.56,0.,.48));float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.97);',
      'vec3 c=texture2D(tDiffuse,u).rgb;if(speed>.42){vec3 streak=vec3(0.);for(int i=1;i<5;i++)streak+=texture2D(tDiffuse,u-d*float(i)*.011*speed*m).rgb;c=mix(c,streak/4.,clamp((speed-.35)*m*.62,0.,.42));}',
      'float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.97);',
      'c=(c-.5)*1.06+.5;c*=1.-.22*smoothstep(.42,.98,length(u-.5));gl_FragColor=vec4(c,1.);}'
    ].join('\n')
  });
  export const paints = [0xb51412, 0xe0ad23, 0x164a83, 0xd6d7d3, 0x20252a];
  export function paint(root, color) {
    root.traverse(o => {
      if (!o.isMesh) return;
      const tune = src => {
        const name = (src.name || '').toLowerCase();
        const body = src.name === 'CAR.carros';
        const glass = /glass|vitro|windshield|window/.test(name);
        const chrome = /chrome|crom|rim|wheel|alloy/.test(name);
        const glass = /glass|verre|vitro|windshield|window/.test(name);
        const chrome = /chrome|crom|rim|wheel|alloy|mirroir|mirror/.test(name);
        if (!body && !glass && !chrome) return src;
        const key = body ? 'body' : glass ? 'glass' : 'chrome';
        if (!o.userData.physicalMaterials) o.userData.physicalMaterials = {};
        if (!o.userData.physicalMaterials[key]) {
          const m = new T.MeshPhysicalMaterial(); m.copy(src);
          if (body) Object.assign(m, { metalness: 0.22, roughness: 0.22, clearcoat: 0.96, clearcoatRoughness: 0.06, envMapIntensity: 1.45 });
          if (glass) Object.assign(m, { metalness: 0.04, roughness: 0.12, clearcoat: 0.82, clearcoatRoughness: 0.035, envMapIntensity: 1.35 });
          if (chrome) Object.assign(m, { metalness: 0.84, roughness: 0.19, clearcoat: 0.38, clearcoatRoughness: 0.08, envMapIntensity: 1.9 });
          if (body) Object.assign(m, { metalness: 0.2, roughness: 0.19, clearcoat: 0.98, clearcoatRoughness: 0.045, envMapIntensity: 1.65 });
          if (glass) Object.assign(m, { metalness: 0.025, roughness: 0.11, clearcoat: 0.92, clearcoatRoughness: 0.025, transmission: 0.08, thickness: 0.06, transparent: true, opacity: Math.min(src.opacity ?? 1, 0.82), envMapIntensity: 1.5 });
          if (chrome) Object.assign(m, { metalness: 0.88, roughness: 0.14, clearcoat: 0.34, clearcoatRoughness: 0.055, envMapIntensity: 2.0 });
          o.userData.physicalMaterials[key] = m;
        }
          const m = new T.MeshPhysicalMaterial(); m.copy(src);
          if (body) Object.assign(m, { metalness: 0.22, roughness: 0.22, clearcoat: 0.96, clearcoatRoughness: 0.06, envMapIntensity: 1.45 });
          if (glass) Object.assign(m, { metalness: 0.04, roughness: 0.12, clearcoat: 0.82, clearcoatRoughness: 0.035, envMapIntensity: 1.35 });
          if (chrome) Object.assign(m, { metalness: 0.84, roughness: 0.19, clearcoat: 0.38, clearcoatRoughness: 0.08, envMapIntensity: 1.9 });
          if (body) Object.assign(m, { metalness: 0.2, roughness: 0.19, clearcoat: 0.98, clearcoatRoughness: 0.045, envMapIntensity: 1.65 });
          if (glass) Object.assign(m, { metalness: 0.025, roughness: 0.11, clearcoat: 0.92, clearcoatRoughness: 0.025, transmission: 0.08, thickness: 0.06, transparent: true, opacity: Math.min(src.opacity ?? 1, 0.82), envMapIntensity: 1.5 });
          if (chrome) Object.assign(m, { metalness: 0.88, roughness: 0.14, clearcoat: 0.34, clearcoatRoughness: 0.055, envMapIntensity: 2.0 });
          o.userData.physicalMaterials[key] = m;
        }
        const m = o.userData.physicalMaterials[key];
        if (body) { m.color.set(color); m.needsUpdate = true; }
        return m;
      };
      if (Array.isArray(o.material)) o.material = o.material.map(tune);
      else o.material = tune(o.material);
    });
  }
  export const skies = [
    { name: 'Golden Hour', over: 0, night: 0, sun: 3.8, hemi: 0.66, fog: 0xb9c7cc, far: 950, exp: 0.98, rough: 0.76, metal: 0.08 },
    { name: 'Overcast', over: 1, night: 0, sun: 1.7, hemi: 1.55, fog: 0x9caab0, far: 720, exp: 1.05, rough: 0.62, metal: 0.2 },
    { name: 'Rain', over: 1, night: 0, sun: 0.55, hemi: 0.9, fog: 0x707c82, far: 400, exp: 0.9, rough: 0.16, metal: 0.45 },
    { name: 'Night', over: 0, night: 1, sun: 0.28, hemi: 0.22, fog: 0x080c14, far: 530, exp: 1.0, rough: 0.34, metal: 0.28 }
  ];
  export function rain(scene) {
    const n = 2500, a = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = Math.random() * 50 - 25, y = Math.random() * 18, z = Math.random() * 50 - 25; a.set([x, y, z, x + 0.03, y + 0.55, z], i * 6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3));
    const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xc5d7e4, transparent: true, opacity: 0.34 }));
    l.frustumCulled = false; l.visible = false; scene.add(l);
    return {
      mesh: l,
      update(dt, cam) {
        if (!l.visible) return;
        for (let i = 0; i < n; i++) { let y = a[i * 6 + 1] - 24 * dt; if (y < 0) y += 18; a[i * 6 + 1] = y; a[i * 6 + 4] = y + 0.55; }
        g.attributes.position.needsUpdate = true; l.position.set(cam.position.x, cam.position.y - 6, cam.position.z);
      }
    };
  }
