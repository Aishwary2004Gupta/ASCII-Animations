export const $ = id => document.getElementById(id);
export const keys = {};
const keyMap = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'h', ShiftLeft: 'x', ShiftRight: 'x' };
export function bind(act) {
  addEventListener('keydown', e => {
    if (keyMap[e.code]) { keys[keyMap[e.code]] = 1; e.preventDefault(); }
    else if (!e.repeat && /^Key[CLPMTKGR]$/.test(e.code)) act(e.code.slice(3).toLowerCase());
  });
  addEventListener('keyup', e => { if (keyMap[e.code]) keys[keyMap[e.code]] = 0; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  document.querySelectorAll('[data-k]').forEach(b => {
    b.onpointerdown = () => keys[b.dataset.k] = 1;
    b.onpointerup = b.onpointercancel = b.onpointerleave = () => keys[b.dataset.k] = 0;
  });
  document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { act(b.dataset.a); b.blur(); });
}
export const fmt = t => {
  if (!t || !Number.isFinite(t)) return '--:--.--';
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + (t % 60).toFixed(2).padStart(5, '0');
};
export function minimap(pts, p, rivals = []) {
  const canvas = $('map'), g = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  const scale = Math.min(w / 370, h / 370) * 0.92, map = q => [w * 0.5 + q.x * scale, h * 0.5 - q.z * scale];
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#ffffff12'; g.lineWidth = 1;
  for (let r = 24; r <= 72; r += 24) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = '#071014'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath();
  pts.forEach((q, i) => { const [x, y] = map(q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.stroke();
  g.strokeStyle = '#d6dedc'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = '#91a2a5'; g.lineWidth = 1; g.setLineDash([2, 3]); g.stroke(); g.setLineDash([]);
  const [sx, sy] = map(pts[0]); g.fillStyle = '#f0b84a'; g.fillRect(sx - 3, sy - 3, 6, 6);
  for (const r of rivals) {
    if (!r.m || !r.m.position) continue;
    const [x, y] = map(r.m.position); g.fillStyle = '#f4f5f2'; g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
  }
  const [x, y] = map(p); g.save(); g.translate(x, y); g.rotate(-p.dir);
  g.fillStyle = '#ff4b43'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath();
  g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(0, 3); g.lineTo(-5, 5); g.closePath(); g.fill(); g.stroke(); g.restore();
}
