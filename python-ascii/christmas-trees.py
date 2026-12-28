"""
ASCII Christmas Tree - realistic 3D tree made of coloured text characters.

ONE FILE.  Install once:   pip install pygame-ce numpy
Run:                       python christmas_tree.py

The tree grows, the star lands, the gold ribbon wraps, the fairy lights switch
on, then the red and white balls and the gifts pop in.  The tree keeps turning.

Controls:  drag mouse = rotate   scroll = zoom   R = replay   Space = pause
           S = save picture      Esc = quit
Options:   --cols 200   (more = sharper but slower)   --shot 13 out.png
"""
import sys, math, time, os
import numpy as np

# ───────────────────────── settings ─────────────────────────
COLS = 200
for i, a in enumerate(sys.argv):
    if a == "--cols" and i + 1 < len(sys.argv):
        COLS = int(sys.argv[i + 1])
ROWS = int(round(COLS * 0.75))
CW, CH = 5, 8
W, H = COLS * CW, ROWS * CH
TH = 10.9
PITCH = 0.30
CAM_D = 34.0
CAM_F = 2640.0 * COLS / 260.0
CENTER_Y = 5.0
DENS = 0.50                      # foliage density (raise for fuller tree, lower for speed)
TAU = math.pi * 2

rng = np.random.default_rng(20261225)
def U(a, b, n=None): return rng.uniform(a, b, n)
def R(n=None): return rng.random(n)
def clip(v, a, b): return np.minimum(np.maximum(v, a), b)

# ───────────────────────── point cloud ─────────────────────────
_ch = {k: [] for k in "x y z nx ny nz r g b sp em rn gid".split()}
def add(x, y, z, nx, ny, nz, col, sp, gid, k=1.0, em=0.0):
    x = np.atleast_1d(np.asarray(x, np.float32)); n = len(x)
    B = lambda a: np.broadcast_to(np.asarray(a, np.float32), (n,))
    nx, ny, nz = B(nx), B(ny), B(nz)
    l = np.sqrt(nx*nx + ny*ny + nz*nz); l = np.where(l == 0, 1, l)
    col = np.broadcast_to(np.asarray(col, np.float32), (n, 3)) * B(k)[:, None]
    for key, v in (("x", x), ("y", B(y)), ("z", B(z)), ("nx", nx/l), ("ny", ny/l), ("nz", nz/l),
                   ("r", col[:, 0]), ("g", col[:, 1]), ("b", col[:, 2]), ("sp", B(sp)), ("em", B(em)),
                   ("rn", R(n).astype(np.float32)), ("gid", np.full(n, gid, np.int32))):
        _ch[key].append(np.array(v, np.float32) if key != "gid" else v)

G = {"d": [], "u": [], "ax": [], "ay": [], "az": [], "kind": [], "yaw": []}
def group(delay, dur, ax=0, ay=0, az=0, kind=0, yaw=0):
    for k, v in zip(("d", "u", "ax", "ay", "az", "kind", "yaw"), (delay, dur, ax, ay, az, kind, yaw)):
        G[k].append(v)
    return len(G["d"]) - 1

A = np.array
NEEDLE_DARK, NEEDLE_MID, NEEDLE_LIGHT = A([9, 40, 20.]), A([24, 74, 38.]), A([76, 124, 56.])
CRIMSON, RED, FROST = A([190, 18, 34.]), A([236, 34, 44.]), A([212, 214, 224.])
ORN = [RED, CRIMSON, RED, FROST, RED, CRIMSON, FROST, RED]     # red and white only

# ───────────────────────── tree ─────────────────────────
gTree = group(0.4, 3.7, kind=1)
envR = lambda y: max(0.3, 5.0 * max(0.0, 1 - (y - 0.25) / (TH - 0.45)) ** 0.92)
tips, lights = [], []

def build_trunk():
    n = 5000
    y = R(n) * 10.4; a = R(n) * TAU; r = 0.26 * (1 - y / 11) + 0.04
    add(np.cos(a)*r, y, np.sin(a)*r, np.cos(a), 0.1, np.sin(a), A([78, 50, 28.]), 0.05, gTree, 0.7 + 0.5*R(n))

def needle_color(depth, tip):
    n = len(depth)
    t = clip(R(n) * 0.75 + depth * 0.35, 0, 1)[:, None]
    c = NEEDLE_DARK + (NEEDLE_MID - NEEDLE_DARK) * t
    tip = np.broadcast_to(np.asarray(tip, np.float32), (n,))
    m = (tip > 0.55) & (R(n) < 0.55)
    t2 = clip((tip - 0.45) * 1.7 * R(n) + 0.2, 0, 1)[:, None]
    return np.where(m[:, None], c + (NEEDLE_LIGHT - c) * t2, c)

def add_branch(a, y0, L, env):
    ca, sa = math.cos(a), math.sin(a)
    axis = lambda s: (ca*L*s, y0 + L*(0.11*s - 0.31*s*s), sa*L*s)
    # main branch needles
    n = int(L * 86 * DENS)
    s = np.sqrt(R(n)); px, py, pz = axis(s); sp = 0.10 + 0.12*s
    lat = U(-1, 1, n) * sp * 1.3
    x, z, y = px - sa*lat, pz + ca*lat, py + U(-.6, .6, n)*0.08
    depth = clip(np.hypot(x, z) / max(env, 0.5), 0, 1.15)
    ao = 0.12 + 0.88 * clip(depth, 0, 1) ** 0.95
    add(x, y, z, ca*0.5 + U(-.5, .5, n), 0.7 + U(-.45, .45, n), sa*0.5 + U(-.5, .5, n),
        needle_color(depth, s), 0.08, gTree, ao * (0.9 + 0.2*R(n)))
    # side twigs
    nt = int(L * 3.4) + 3
    for k in range(nt):
        sk = 0.07 + 0.88 * (k + 0.5) / nt
        side = 1 if k % 2 else -1
        ang = a + side * U(0.75, 1.2)
        cx, cz = math.cos(ang), math.sin(ang)
        lt = (0.30 + 0.70*(1 - sk)) * L * 0.46 + 0.18
        b0, b1, b2 = axis(sk)
        m = int(lt * 92 * DENS)
        if m > 0:
            u = np.sqrt(R(m))
            hx, hz = b0 + cx*lt*u, b2 + cz*lt*u
            hy = b1 + lt*(0.07*u - 0.27*u*u) - 0.04
            spr = 0.07 + 0.10*u; lat = U(-1, 1, m) * spr
            x, z, y = hx - cz*lat, hz + cx*lat, hy + U(-.5, .5, m)*0.07
            depth = clip(np.hypot(x, z) / max(env, 0.5), 0, 1.15)
            ao = 0.12 + 0.88 * clip(depth, 0, 1) ** 0.95
            add(x, y, z, cx*0.45 + U(-.5, .5, m), 0.72 + U(-.45, .45, m), cz*0.45 + U(-.5, .5, m),
                needle_color(depth, u*0.6 + sk*0.5), 0.08, gTree, ao * (0.9 + 0.2*R(m)))
        if sk > 0.5:
            tips.append((b0 + cx*lt, b1 + lt*(0.07 - 0.27) - 0.04, b2 + cz*lt, cx, cz))
        nl = (R() < 0.9) + (R() < 0.55) + (R() < 0.25)
        for _ in range(int(nl)):
            u = U(0.55, 1.0)
            lights.append((b0 + cx*lt*u, b1 + lt*(0.07*u - 0.27*u*u) + 0.02, b2 + cz*lt*u))
    e = axis(1.0); tips.append((e[0], e[1], e[2], ca, sa))
    for _ in range(3):
        u = U(0.45, 1); p = axis(u); lights.append((p[0], p[1] + 0.04, p[2]))

def build_branches():
    level, y = 0, 1.7
    while y < 10.25:
        env = envR(y)
        nb = int(round(4 + 9.5 * (env / 5.0)))
        off = level * 2.399
        for b in range(nb):
            a = off + b*TAU/nb + U(-0.25, 0.25)
            Lb = env * (0.82 if y < 3 else 1) * (U(1.15, 1.35) if R() < 0.18 else U(0.72, 1.06))
            add_branch(a, y + U(-0.14, 0.14), Lb, env)
        y += 0.38; level += 1
    n = 1400
    y = U(9.6, 10.9, n); r = np.maximum(0.02, (10.95 - y) * 0.2) * R(n); a = R(n) * TAU
    add(np.cos(a)*r, y, np.sin(a)*r, np.cos(a), 0.8, np.sin(a), needle_color(np.full(n, 0.9), 0.8), 0.08, gTree, 0.9 + 0.3*R(n))

def build_lights():
    bands = 10
    gs = [group(4.7 + b*0.42, 0.5, kind=3) for b in range(bands)]
    for p in lights:
        if R() < 0.38: continue          # fewer lights (this version has fewer needles)
        b = int(clip(math.floor(p[1] / (TH / bands)), 0, bands - 1))
        warm = A([255, 224, 140.]) if R() < 0.8 else A([255, 246, 215.])
        add(p[0], p[1], p[2], 0, 1, 0, warm, 0, gs[b], 1, 1)
        if R() < 0.5:
            add(p[0] + U(-.05, .05), p[1] + U(-.04, .04), p[2] + U(-.05, .05), 0, 1, 0, warm, 0, gs[b], 0.8, 1)

gGround = None
def build_ground():
    global gGround
    gGround = group(1.6, 1.8, kind=1)
    n = 14000
    a = R(n) * TAU; r = 6.9 * np.sqrt(R(n)); x, z = np.cos(a)*r, np.sin(a)*r
    pi = np.floor((x + 9) / 0.85); fr = (x + 9) / 0.85 - pi
    f = np.fmod(np.sin(pi * 12.9898) * 43758.5453, 1.0)
    pk = 0.78 + 0.3 * (f + 1) * 0.5
    k = pk * (0.85 + 0.2*np.sin(z*7 + pi*3) + 0.1*R(n))
    k = np.where(fr < 0.045, k*0.35, k)
    fade = (1 - (r/6.9)**2.0 * 0.97) * 0.62
    add(x, -0.03, z, 0, 1, 0, A([112, 66, 30.]), 0.25, gGround, k*fade)

def build_star():
    g = group(4.2, 0.9, 0, TH + 0.1, 0, 0, 1)
    cy, Ro, Ri, hz = TH + 0.3, 1.05, 0.48, 0.14
    pts = [(math.cos(math.pi/2 + i*math.pi/5) * (Ri if i % 2 else Ro),
            math.sin(math.pi/2 + i*math.pi/5) * (Ri if i % 2 else Ro)) for i in range(10)]
    for i in range(10):
        Ap, Bp = pts[i], pts[(i + 1) % 10]
        mx, my = (Ap[0] + Bp[0]) / 2, (Ap[1] + Bp[1]) / 2; ml = math.hypot(mx, my) or 1
        for side in (1, -1):
            n = 1100
            u, v = R(n), R(n); f = u + v > 1; u, v = np.where(f, 1 - u, u), np.where(f, 1 - v, v)
            x, y = Ap[0]*u + Bp[0]*v, Ap[1]*u + Bp[1]*v
            rad = np.hypot(x, y); bev = 0.4 + 0.4*rad
            sparkle = np.where(R(n) < 0.18, 1.35, 0.85)
            add(x, cy + y, side * (hz + 0.02*rad), mx/ml*bev + U(-.15, .15, n), my/ml*bev + U(-.15, .15, n),
                side, A([228, 176, 62.]), 0.9, g, sparkle * (0.85 + 0.3*R(n)), 0.25)
        ex, ey = Bp[0] - Ap[0], Bp[1] - Ap[1]; el = math.hypot(ex, ey)
        n = 260; u = R(n)
        add(Ap[0] + ex*u, cy + Ap[1] + ey*u, U(-hz, hz, n), ey/el, -ex/el, 0, A([200, 145, 40.]), 0.5, g, 0.8, 0.15)

def build_ribbon():
    SEG, turns, y0, y1 = 40, 4.6, 1.4, 9.3
    for sg in range(SEG):
        sA, sB = sg / SEG, (sg + 1) / SEG; sm = (sA + sB) / 2
        ym = y0 + (y1 - y0)*sm; am = sm*turns*TAU; rm = envR(ym)*0.97 + 0.22
        g = group(5.0 + sg*0.08, 0.45, math.cos(am)*rm, ym, math.sin(am)*rm, 0)
        n = 170
        s = sA + (sB - sA)*R(n); w = R(n) - 0.5
        a = s*turns*TAU; wave = 0.24*np.sin(a*2.6 + 0.7) + 0.1*np.sin(a*6.1)
        y = y0 + (y1 - y0)*s + wave + w*0.34
        env = np.array([envR(v) for v in y])
        r = env*0.97 + 0.22 + 0.05*np.sin(a*4)
        tw = np.sin(a*2.3 + 1.0)
        k = (0.62 + 0.5*np.abs(tw)) * (0.8 + 0.3*(1 - np.abs(2*w))) * (0.9 + 0.2*np.sin(w*40))
        add(np.cos(a)*r, y, np.sin(a)*r, np.cos(a), tw*0.9 + 0.2, np.sin(a), A([222, 184, 88.]), 0.55, g, k)

def build_ornaments():
    placed = []; tries = 0
    cand = [t for t in tips if 2.0 < t[1] < 9.4]
    while len(placed) < 26 and tries < 20000:
        tries += 1
        t = cand[int(R() * len(cand))]
        rad = 0.24 + 0.09 * (1 - t[1] / TH)
        cx, cy, cz = t[0] + t[3]*0.42, t[1] - rad*0.7, t[2] + t[4]*0.42
        if any((q[0]-cx)**2 + (q[1]-cy)**2 + (q[2]-cz)**2 < (q[3] + rad + 0.9)**2 for q in placed): continue
        placed.append((cx, cy, cz, rad))
    order = list(rng.permutation(len(placed)))
    ga = math.pi * (3 - math.sqrt(5))
    for i, (ox, oy, oz, orad) in enumerate(placed):
        g = group(7.4 + order.index(i)*0.115, 0.55, ox, oy, oz, 0)
        ci = int(R() * len(ORN)); col = ORN[ci]
        glossy = R() < 0.6; frost = ci in (3, 6)
        n = int(400 + orad*1500); j = np.arange(n)
        u = 1 - 2*(j + 0.5)/n; q = np.sqrt(1 - u*u); ph = j*ga
        nx, nz = q*np.cos(ph), q*np.sin(ph)
        k = (0.82 + 0.3*R(n)) if frost else 0.95
        add(ox + nx*orad, oy + u*orad, oz + nz*orad, nx, u, nz, col, 1.0 if glossy else 0.3, g, k)
        ph = R(22)*TAU; hh = R(22)
        add(ox + np.cos(ph)*0.06, oy + orad + 0.02 + hh*0.1, oz + np.sin(ph)*0.06, np.cos(ph), 0.3, np.sin(ph),
            A([215, 185, 110.]), 0.8, g, 1)

def add_gift(px, pz, w, h, d, yaw, kind, delay, y0=0.0):
    g = group(delay, 0.65, px, y0, pz, 0)
    cs, sn = math.cos(yaw), math.sin(yaw)
    def place(lx, ly, lz, nx, ny, nz, c, sp, k):
        add(px + lx*cs + lz*sn, y0 + ly, pz - lx*sn + lz*cs, nx*cs + nz*sn, ny, -nx*sn + nz*cs, c, sp, g, k)
    paper = A([152, 160, 172.]) if kind == "grey" else A([198, 160, 108.]) if kind == "kraft2" else A([176, 138, 92.])
    RIB = A([186, 22, 34.])
    dim = [w, h, d]
    for ax, sg in [(0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)]:
        a1, a2 = (ax + 1) % 3, (ax + 2) % 3
        n = int(dim[a1] * dim[a2] * 700)
        u, v = R(n), R(n)
        p = [np.zeros(n), np.zeros(n), np.zeros(n)]; nn = [np.zeros(n), np.zeros(n), np.zeros(n)]
        p[ax] = np.full(n, sg * dim[ax] / 2); nn[ax] = np.full(n, float(sg))
        p[a1] = (u - .5) * dim[a1]; p[a2] = (v - .5) * dim[a2]; p[1] = p[1] + h/2
        rib = (np.abs(u - .5) < 0.085) | (np.abs(v - .5) < 0.085)
        edge = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) < 0.035
        k = np.full(n, (1.0 if (sg > 0 and ax == 1) else 0.88) * 0.82)
        col = np.tile(paper, (n, 1))
        if kind == "grey":
            dots = (((np.floor(u*dim[a1]*5) + np.floor(v*dim[a2]*5)) % 2) == 0) & (R(n) < 0.8)
            col[dots] = A([205, 208, 216.])
        else:
            k = k * (0.9 + 0.2*R(n)); k = np.where(R(n) < 0.05, k*0.7, k)
        k = np.where(edge, k*0.6, k)
        col[rib] = RIB
        k = np.where(rib, 1.0, k)
        place(p[0], p[1], p[2], nn[0], nn[1], nn[2], col, np.where(rib, 0.4, 0.15), k)
    bt, bs = h + 0.02, min(w, d) * 1.25
    def loop(ox, oz, rx, rz, ry, tilt):
        n = 190
        u = R(n)*2 - 1; ph = R(n)*TAU; q = np.sqrt(1 - u*u); ex, ez = q*np.cos(ph), q*np.sin(ph)
        place(ox + ex*rx, bt + 0.08 + np.abs(u)*ry + tilt*ex*rx*0.5, oz + ez*rz, ex, u, ez, RIB, 0.45, 0.8 + 0.4*np.abs(u))
    loop(-0.26*bs, 0, 0.27*bs, 0.11*bs, 0.13, 0.4); loop(0.26*bs, 0, 0.27*bs, 0.11*bs, 0.13, -0.4)
    loop(0, -0.2*bs, 0.11*bs, 0.22*bs, 0.11, 0);    loop(0, 0.2*bs, 0.11*bs, 0.22*bs, 0.11, 0)
    n = 80; u = R(n)*2 - 1; ph = R(n)*TAU; q = np.sqrt(1 - u*u)
    place(q*np.cos(ph)*0.1*bs, bt + 0.1 + u*0.08, q*np.sin(ph)*0.1*bs, q*np.cos(ph), u, q*np.sin(ph), RIB, 0.5, 0.75)
    for t in (-1, 1):
        n = 110; s = R(n); wv = U(-0.5, 0.5, n)
        place(t*(0.05 + 0.2*s)*bs + wv*0.05, h*(1 - 0.35*s) + 0.02, d/2 + 0.01 + 0.05*s, 0, 0.2, 1, RIB, 0.4, 0.8)

def build_gifts():
    for a in [(2.6, 5.2, 2.1, 2.2, 1.9, -0.18, "kraft", 5.2), (-1.9, 5.5, 1.8, 1.6, 1.8, 0.28, "grey", 5.7),
              (5.6, 2.6, 1.9, 1.6, 1.8, -0.50, "grey", 6.2), (-5.5, 3.0, 2.0, 1.8, 1.8, 0.45, "kraft2", 6.7),
              (6.0, -1.2, 1.8, 1.5, 1.7, 0.25, "kraft", 7.1), (-6.0, -1.0, 1.9, 2.0, 1.8, -0.30, "kraft", 7.5),
              (0.4, 6.4, 1.3, 1.1, 1.3, 0.55, "grey", 7.9), (2.7, 5.2, 1.2, 1.0, 1.2, 0.45, "grey", 8.3, 2.2),
              (-4.2, 5.2, 1.4, 1.2, 1.4, -0.40, "kraft2", 8.7), (4.2, 4.9, 1.4, 1.2, 1.4, 0.35, "grey", 9.1)]:
        add_gift(*a)

print("Decorating the tree...", flush=True)
_t0 = time.time()
build_trunk(); build_branches(); build_lights(); build_ground(); build_star()
build_ribbon(); build_ornaments(); build_gifts()

# ───────────────────────── pack (sorted by group) ─────────────────────────
cat = {k: np.concatenate(v) for k, v in _ch.items()}
order_ = np.argsort(cat["gid"], kind="stable")
cat = {k: v[order_] for k, v in cat.items()}
NP = len(cat["x"]); NG = len(G["d"])
PX, PY, PZ = (np.ascontiguousarray(cat[k], np.float32) for k in ("x", "y", "z"))
NX, NY, NZ = (cat[k].astype(np.float32) for k in ("nx", "ny", "nz"))
CR, CG, CB = (cat[k].astype(np.float32) for k in ("r", "g", "b"))
SP, EM, RN = (cat[k].astype(np.float32) for k in ("sp", "em", "rn"))
GID = cat["gid"].astype(np.int32)
counts = np.bincount(GID, minlength=NG)
gd, gu = np.array(G["d"], np.float32), np.array(G["u"], np.float32)
gax_, gay_, gaz_ = (np.array(G[k], np.float32) for k in ("ax", "ay", "az"))
gkind, gyaw = np.array(G["kind"]), np.array(G["yaw"])
AXp, AYp, AZp = gax_[GID], gay_[GID], gaz_[GID]          # anchor per point
ZOFF = np.where(EM >= 1, 0.35, 0.0).astype(np.float32)   # lights sit a bit in front
SOLID_G = np.ones(NG, bool); SOLID_G[gTree] = False; SOLID_G[gGround] = False
print(f"  {NP:,} points in {time.time()-_t0:.1f}s", flush=True)

# ───────────────────────── glyphs / backdrop ─────────────────────────
RAMP_N = 9
GLY = [[".....", "#####", ".....", ".....", "#####", "....."],
       ["..#..", "..#..", "#####", "..#..", "..#..", "....."],
       ["#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
       [".###.", "#...#", "#...#", "#...#", "#...#", ".###."],
       [".#.#.", "#####", ".#.#.", ".#.#.", "#####", ".#.#."],
       ["##..#", "##.#.", "..#..", "..#..", ".#.##", "#..##"],
       [".##..", "#..#.", ".##..", "#.#.#", "#..##", ".##.#"],
       [".###.", "#...#", ".###.", "#...#", "#...#", ".###."],
       [".###.", "#...#", "#.###", "#.#.#", "#.###", ".###."]]
GM = np.zeros((RAMP_N, CH, CW), bool)
for gi, rows in enumerate(GLY):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row): GM[gi, j + 1, i] = ch == "#"

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
dd = np.minimum(1, np.sqrt(((xx - W*0.5)/(W*0.55))**2 + ((yy - H*0.48)/(H*0.5))**2))
kk = (1 - dd) ** 2.2
BACKDROP = np.stack([8 + 46*kk, 7 + 22*kk, 6 + 4*kk], -1).astype(np.uint8)
del yy, xx, dd, kk

stars = np.stack([R(150)*W, R(150)*H, np.where(R(150) < 0.2, 2, 1), R(150)*TAU, U(.15, .55, 150)], 1)
fl_s = R(210)
flakes = np.stack([R(210)*W, R(210)*H, U(26, 80, 210), np.where(fl_s < 0.18, 3, np.where(fl_s < 0.5, 2, 1)),
                   R(210)*TAU, U(.4, .9, 210)], 1)

cp, sp_ = math.cos(PITCH), math.sin(PITCH)
def to_model(v, c, s):          # v: (3,) camera vector -> model space, per group arrays c,s
    y1 = v[1]*cp - v[2]*sp_; z1 = v[1]*sp_ + v[2]*cp
    return np.stack([v[0]*c - z1*s, np.full_like(c, y1), v[0]*s + z1*c], 1)
L0 = np.array([-0.5, 0.78, -0.62]); L0 /= np.linalg.norm(L0)
H0 = L0 + np.array([0, 0, -1.0]); H0 /= np.linalg.norm(H0)
ZERO_Z = np.array([0, 0, -1.0])

import pygame
state = {"userYaw": 0.0, "zoom": 1.0}

def easeBack(u): c1 = 1.70158; c3 = c1 + 1; return 1 + c3*(u - 1)**3 + c1*(u - 1)**2

def render(t):
    baseYaw = 0.6 + t*0.34 + state["userYaw"]
    u = (t - gd) / gu
    gs = np.where(u <= 0, 0, np.where(u >= 1, 1, np.where(gkind == 1, 1 - (1 - np.clip(u, 0, 1))**3,
                  np.where(gkind == 3, u, easeBack(np.clip(u, 0, 1))))))
    gs = gs.astype(np.float32)
    yaw = np.where(gyaw == 1, 0.3*math.sin(t*0.9) + 0.2, baseYaw)
    gc, gsn = np.cos(yaw).astype(np.float32), np.sin(yaw).astype(np.float32)
    GL = to_model(L0, gc, gsn); GH = to_model(H0, gc, gsn); GV = to_model(ZERO_Z, gc, gsn)

    s = np.repeat(gs, counts)
    act = np.flatnonzero(s > 0.002) if (s <= 0.002).any() else None
    sel = (lambda a: a[act]) if act is not None else (lambda a: a)
    s_ = sel(s); gid = sel(GID)
    x, y, z = sel(PX), sel(PY), sel(PZ)
    grow = (s_ != 1) & (gkind[gid] != 3)
    if grow.any():
        f = np.where(grow, s_, 1).astype(np.float32)
        ax, ay, az = sel(AXp), sel(AYp), sel(AZp)
        x = ax + (x - ax)*f; y = ay + (y - ay)*f; z = az + (z - az)*f
    c, sn = gc[gid], gsn[gid]
    x1 = x*c + z*sn; z1 = -x*sn + z*c; y1 = y - CENTER_Y
    y2 = y1*cp + z1*sp_; z2 = -y1*sp_ + z1*cp
    den = z2 + CAM_D
    k = (CAM_F * state["zoom"]) / np.maximum(den, 1e-3)
    cx = np.floor((W/2 + x1*k) / CW).astype(np.int32)
    cy = np.floor((H*0.53 - y2*k) / CH).astype(np.int32)
    ok = (den >= 2) & (cx >= 0) & (cx < COLS) & (cy >= 0) & (cy < ROWS)
    oki = np.flatnonzero(ok)
    ci = cy[oki]*COLS + cx[oki]
    zz = (z2 - sel(ZOFF))[oki]
    zb = np.full(COLS*ROWS, np.inf, np.float32)
    np.minimum.at(zb, ci, zz)
    win = np.flatnonzero(zz == zb[ci])
    owner = np.full(COLS*ROWS, -1, np.int64)
    pidx_all = oki if act is None else act[oki]          # index into the full point arrays
    owner[ci[win]] = pidx_all[win]
    cells = np.flatnonzero(owner >= 0)
    pi = owner[cells]; g = GID[pi]

    em = EM[pi]; sh_t = t
    nx, ny, nz = NX[pi], NY[pi], NZ[pi]
    d = np.maximum(0, nx*GL[g, 0] + ny*GL[g, 1] + nz*GL[g, 2])
    sh = 0.30 + 0.95*d
    r = CR[pi]*sh*1.04; gg = CG[pi]*sh*0.97; b = CB[pi]*sh*0.86
    spc = SP[pi]
    f = np.clip(nx*GV[g, 0] + ny*GV[g, 1] + nz*GV[g, 2], 0, 1)
    rim = np.where(spc > 0.6, 0.4 + 0.6*f**0.55, 1.0)
    r, gg, b = r*rim, gg*rim, b*rim
    h = np.maximum(0, nx*GH[g, 0] + ny*GH[g, 1] + nz*GH[g, 2])
    q = np.where(spc > 0, h**10 * spc * 255 * 0.95, 0)
    r, gg, b = r + q, gg + q*0.95, b + q*0.8
    emb = np.where((em > 0) & (em < 1), em*0.5, 0)
    r, gg, b = r + CR[pi]*emb, gg + CG[pi]*emb, b + CB[pi]*emb
    mx = np.maximum(np.maximum(r, gg), b); k2 = np.minimum(1.3, 255/np.maximum(mx, 1e-3)); k2 = np.where(k2 > 1, k2, 1)
    r, gg, b = r*k2, gg*k2, b*k2
    lit = em >= 1                                           # fairy lights: twinkle, own colour
    if lit.any():
        tw = 0.78 + 0.22*np.sin(sh_t*2.7 + RN[pi]*80)
        ss = gs[g]
        r = np.where(lit, CR[pi]*tw*ss*1.15, r); gg = np.where(lit, CG[pi]*tw*ss*1.15, gg); b = np.where(lit, CB[pi]*tw*ss*1.15, b)
    r, gg, b = np.minimum(r, 255), np.minimum(gg, 255), np.minimum(b, 255)
    lum = (0.3*r + 0.59*gg + 0.11*b) / 255
    gi = np.where(SOLID_G[g], np.floor(lum*8*0.95 + 3.2 + (RN[pi] - 0.5)*0.7), np.floor(lum*8*0.9 + 2.0 + (RN[pi] - 0.5)*2.4))
    gi = np.clip(gi, 2, RAMP_N - 1).astype(np.int32)
    col = np.stack([r, gg, b], 1)
    bgc = (col*0.16).astype(np.uint8); fgc = np.minimum(255, col*1.4).astype(np.uint8)

    img = BACKDROP.copy()
    img5 = img.reshape(ROWS, CH, COLS, CW, 3)
    cr_, cc_ = cells // COLS, cells % COLS
    mask = GM[gi][..., None]
    img5[cr_, :, cc_, :, :] = np.where(mask, fgc[:, None, None, :], bgc[:, None, None, :])

    surf = pygame.image.frombuffer(img.tobytes(), (W, H), "RGB")
    small = pygame.transform.smoothscale(surf, (W >> 3, H >> 3))
    big = pygame.transform.smoothscale(small, (W, H))
    big.fill((140, 140, 140), special_flags=pygame.BLEND_RGB_MULT)
    surf.blit(big, (0, 0), special_flags=pygame.BLEND_RGB_ADD)
    for sx, sy, ss_, p, a in stars:
        v = a*(0.55 + 0.45*math.sin(t*1.7 + p))
        surf.fill((int(255*v), int(240*v), int(220*v)), (int(sx), int(sy), int(ss_), int(ss_)), pygame.BLEND_RGB_ADD)
    for fx, fy, fv, fs, p, a in flakes:
        yv = (fy + fv*t) % H; xv = (fx + 16*math.sin(t*0.8 + p)) % W
        surf.fill((int(255*a), int(250*a), int(240*a)), (int(xv), int(yv), int(fs), int(fs)), pygame.BLEND_RGB_ADD)
    return surf

# ───────────────────────── run ─────────────────────────
def main():
    args = sys.argv
    if "--shot" in args:
        i = args.index("--shot"); t = float(args[i + 1]); out = args[i + 2]
        os.environ.setdefault("SDL_VIDEODRIVER", "dummy"); pygame.init(); pygame.display.set_mode((16, 16))
        t0 = time.time(); surf = render(t); print(f"frame: {(time.time()-t0)*1000:.0f} ms")
        pygame.image.save(surf, out); return
    if "--bench" in args:
        os.environ.setdefault("SDL_VIDEODRIVER", "dummy"); pygame.init(); pygame.display.set_mode((16, 16))
        render(13); t0 = time.time()
        for j in range(10): render(13 + j*0.1)
        print(f"{10/(time.time()-t0):.1f} fps at {COLS}x{ROWS}"); return
    pygame.init()
    info = pygame.display.Info()
    sc = min(0.92*info.current_h / H, 0.96*info.current_w / W)
    win = pygame.display.set_mode((int(W*sc), int(H*sc)), pygame.RESIZABLE)
    pygame.display.set_caption("ASCII Christmas Tree  -  drag to rotate, scroll to zoom, R replay")
    clock = pygame.time.Clock(); simT, paused, drag, lastx = 0.0, False, False, 0
    running = True
    while running:
        dt = min(0.1, clock.tick(60) / 1000)
        for e in pygame.event.get():
            if e.type == pygame.QUIT: running = False
            elif e.type == pygame.KEYDOWN:
                if e.key == pygame.K_ESCAPE: running = False
                elif e.key == pygame.K_r: simT = 0.0; paused = False
                elif e.key == pygame.K_SPACE: paused = not paused
                elif e.key == pygame.K_s: pygame.image.save(surf, "christmas_tree.png"); print("saved christmas_tree.png")
            elif e.type == pygame.MOUSEBUTTONDOWN and e.button == 1: drag, lastx = True, e.pos[0]
            elif e.type == pygame.MOUSEBUTTONUP and e.button == 1: drag = False
            elif e.type == pygame.MOUSEMOTION and drag:
                state["userYaw"] += (e.pos[0] - lastx) * 0.012 * (W / win.get_width()); lastx = e.pos[0]
            elif e.type == pygame.MOUSEWHEEL:
                state["zoom"] = min(2.2, max(0.6, state["zoom"] * (1.08 if e.y > 0 else 1/1.08)))
        if not paused: simT += dt
        surf = render(simT)
        win = pygame.display.get_surface()
        win.blit(pygame.transform.smoothscale(surf, win.get_size()) if win.get_size() != (W, H) else surf, (0, 0))
        pygame.display.flip()
    pygame.quit()

if __name__ == "__main__":
    main()