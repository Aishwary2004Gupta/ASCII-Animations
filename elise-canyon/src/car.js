import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const id = n => T.PropertyBinding.sanitizeNodeName('LOTUS-def.3:' + n);
export async function loadCar(progress) {
    const g = await new GLTFLoader().loadAsync('./car.glb', e => e.total && progress(e.loaded / e.total)), m = g.scene;
    const mixer = new T.AnimationMixer(m); mixer.clipAction(g.animations[0]).play(); mixer.setTime(0);
    const get = n => m.getObjectByName(n);
    ['SOL01', id('Layer3'), 'Light_(1)', 'Light_(2)', 'Camera'].forEach(n => get(T.PropertyBinding.sanitizeNodeName(n))?.removeFromParent());
    m.updateMatrixWorld(true);
    const all = new T.Box3(), front = new T.Box3(), rear = new T.Box3(), lamps = { head: [], tail: [], turn: [] };
    m.traverse(o => {
        if (!o.isMesh) return; o.castShadow = true; if (o.isSkinnedMesh) { o.frustumCulled = false; return }
        const b = new T.Box3().setFromObject(o); all.union(b); const n = o.material.name;
        const type = n.includes('avant') ? 'head' : n.includes('orange') ? 'turn' : n.includes('lamp-arr') ? 'tail' : null;
        if (type) { (type == 'head' ? front : rear).union(b); o.material = o.material.clone(); o.material.emissive.set({ head: 0xfff2cc, tail: 0xff1000, turn: 0xff8800 }[type]); lamps[type].push(o.material) }
    });
    const dim = all.getSize(new T.Vector3()), c = all.getCenter(new T.Vector3()), f = front.getCenter(new T.Vector3()).sub(rear.getCenter(new T.Vector3()));
    const k = 3.8 / Math.max(dim.x, dim.z), root = new T.Group(), body = new T.Group(), align = new T.Group(), norm = new T.Group();
    norm.scale.setScalar(k); norm.position.set(-c.x * k, -all.min.y * k, -c.z * k); norm.add(m); align.add(norm); align.rotation.y = -Math.atan2(f.x, f.z); body.add(align); root.add(body); root.updateMatrixWorld(true);
    // pivot at each part's centre, so it turns in place whatever its own origin is
    const pivot = n => {
        const o = get(id(n)), p = new T.Group(); o.parent.add(p); p.position.copy(o.parent.worldToLocal(new T.Box3().setFromObject(o).getCenter(new T.Vector3()))); p.updateMatrixWorld(true);
        const inv = o.parent.getWorldQuaternion(new T.Quaternion()).invert(), axis = v => v.applyQuaternion(inv).normalize(), w = p.getWorldPosition(new T.Vector3()); p.attach(o);
        return { p, front: w.z > 0, x: axis(new T.Vector3(1, 0, 0)), y: axis(new T.Vector3(0, 1, 0)), z: axis(new T.Vector3(0, 0, 1)) }
    };
    const wheels = ['Layer2', 'Layer16', 'Layer17', 'Layer18'].map(pivot), wheel = pivot('Layer12'), q = new T.Quaternion(); let spin = 0;
    return {
        root, body, lamps, update(s, dt) {
            spin += s.v * dt / .3;
            for (const w of wheels) w.p.quaternion.setFromAxisAngle(w.y, w.front ? s.st : 0).multiply(q.setFromAxisAngle(w.x, spin));
            wheel.p.quaternion.setFromAxisAngle(wheel.z, -s.st * 3);
            root.position.set(s.x, 0, s.z); root.rotation.y = s.h; body.rotation.set(s.pitch, 0, s.roll)
        }
    }
}
