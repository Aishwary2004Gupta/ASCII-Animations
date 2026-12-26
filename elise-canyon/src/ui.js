export const $ = id => document.getElementById(id);
export const keys = {};
const map = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'h' };
export function bind(act) {
    addEventListener('keydown', e => { if (map[e.code]) { keys[map[e.code]] = 1; e.preventDefault() } else if (!e.repeat && /^Key[CHRPM]$/.test(e.code)) act(e.code[3].toLowerCase()) });
    addEventListener('keyup', e => { if (map[e.code]) keys[map[e.code]] = 0 });
    addEventListener('blur', () => { for (const k in keys) keys[k] = 0 });
    document.querySelectorAll('[data-k]').forEach(b => { b.onpointerdown = () => keys[b.dataset.k] = 1; b.onpointerup = b.onpointercancel = b.onpointerleave = () => keys[b.dataset.k] = 0 });
    document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { act(b.dataset.a); b.blur() });
}
export const fmt = t => t ? `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}` : '--';
export function minimap(pts, p) { const g = $('map').getContext('2d'), f = v => 70 + v * .42; g.clearRect(0, 0, 140, 140); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); pts.forEach(q => g.lineTo(f(q.x), f(q.z))); g.closePath(); g.stroke(); g.fillStyle = '#ffb020'; g.beginPath(); g.arc(f(p.x), f(p.z), 5, 0, 7); g.fill() }
