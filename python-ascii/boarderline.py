"""ASCII Studio - "borderline": a red room slowly filling with sand, in moving ASCII.
ASCII Studio - https://asciistudio.art/code. The picture only, no code panel.

What moves: the walls and ceiling are drawn with strokes that lean to the far corner,
once a bar a ring of warm light walks out from the window, clouds drift past the blue
panes, sand ripples pour out of the window and slide towards you, loose grains blow
into the room, and the light thumps on every beat (98 bpm). The loop is 8 bars long
and joins without a seam.

Needs: Python 3.9+, numpy, pillow (pip install numpy pillow) and ffmpeg in PATH.

The shapes (sand, window, door, ceiling) are traced for one picture: a red room with an
arched window on the left and a door in the middle, sand on the floor, 1080x1920.
Put your copy of that picture next to this file as cover.jpg, or pass --input.
Any other picture will still turn into moving ASCII, but the masks will not match it:
move the points in mask_of(...) to fit your picture.

python boarderline.py                            -> borderline_ascii.mp4 (1080x1920, 30 fps, 19.6 s)
python boarderline.py --input my.jpg             -> uses your picture
python boarderline.py --frame 4.0 still.png      -> one still frame
python boarderline.py --art-only                 -> just the 1080x1161 picture, no black frame
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def arg(name, default=None):
    if name not in sys.argv:
        return default
    index = sys.argv.index(name)
    return sys.argv[index + 1] if index + 1 < len(sys.argv) else default


W, H, ART_H = 1080, 1920, 1161
FPS, BPM = 30, 98
BEAT = 60 / BPM
LOOP = 32 * BEAT                       # eight bars, loops without a seam
TAU = 2 * np.pi

COVER = Path(arg("--input", Path(__file__).with_name("cover.jpg")))
CUT = 340                              # the part of the picture that is used
CW, CH = 8, 13                         # one character
COLS, ROWS = W // CW, ART_H // CH + 1
GRAINS = 420

if COVER.is_file():
    _pic = Image.open(COVER).convert("RGB")
else:
    print(f"cover not found: {COVER.name}; using a generated fallback")
    _pic = Image.new("RGB", (W, CUT + ART_H), (88, 18, 18))
    _draw = ImageDraw.Draw(_pic)
    _draw.rectangle((0, 500, W, CUT + ART_H), fill=(112, 38, 34))
    _draw.rectangle((280, 760, 460, 955), fill=(82, 137, 176))
    _draw.polygon([(734, 884), (757, 879), (780, 889), (780, 944), (734, 944)],
                  fill=(58, 96, 128))
    _draw.rectangle((589, 845, 812, 1020), fill=(58, 28, 28), outline=(185, 105, 76), width=12)
    _draw.rectangle((716, 848, 797, 958), fill=(124, 54, 44), outline=(205, 142, 98), width=6)
    _draw.polygon([(0, 1100), (280, 977), (373, 960), (507, 963), (715, 927),
                   (813, 958), (967, 1020), (1080, 1030), (1080, CUT + ART_H),
                   (0, CUT + ART_H)], fill=(190, 140, 82))
_pic = _pic.resize((W, round(_pic.height * W / _pic.width)), Image.LANCZOS)     # any size -> 1080 wide
if _pic.height < CUT + ART_H:
    _pad = Image.new("RGB", (W, CUT + ART_H)); _pad.paste(_pic, (0, 0)); _pic = _pad
PHOTO = np.asarray(_pic.crop((0, CUT, W, CUT + ART_H)), np.float32)


def smooth(a):
    a = np.clip(a, 0, 1)
    return a * a * (3 - 2 * a)


def kick_at(t):
    # the light thumps on every beat, harder on the first beat of the bar
    beat = t / BEAT % 1
    return np.exp(-beat * 4.5) * (1.35 if int(t / BEAT + 1e-6) % 4 == 0 else 1.0)


def mask_of(points):
    # a shape traced on the original picture
    im = Image.new("L", (W, ART_H), 0)
    ImageDraw.Draw(im).polygon([(x, y - CUT) for x, y in points], fill=255)
    return np.asarray(im) > 127


SAND = mask_of([(0, 1100), (100, 1063), (200, 1020), (280, 977), (320, 968), (373, 960), (460, 950),
                (507, 963), (590, 1003), (643, 1020), (693, 987), (715, 927), (735, 927), (780, 960),
                (813, 958), (867, 987), (967, 1020), (1080, 1030), (1080, 1920), (0, 1920)])
WINDOW = mask_of([(280, 760), (300, 742), (332, 732), (366, 730), (398, 736), (430, 750), (452, 768),
                  (460, 785), (460, 951), (373, 961), (320, 969), (280, 977)]) & ~SAND
FAR = mask_of([(734, 884), (757, 879), (780, 889), (780, 944), (734, 944)]) & ~SAND
CEILING = mask_of([(0, 0), (1080, 0), (1080, 605), (825, 650), (730, 668), (650, 690), (530, 650),
                   (380, 575), (230, 515), (0, 470)])
DOOR = mask_of([(589, 845), (697, 845), (697, 823), (812, 823), (813, 958), (780, 958), (715, 925),
                (697, 985), (645, 1020), (590, 1000)]) & ~SAND & ~FAR
DOOR &= ~mask_of([(716, 848), (797, 848), (797, 958), (716, 958)])
# the red bars of the windows are left as they are in the picture
FRAME = (WINDOW | FAR) & (PHOTO[..., 1] < 170) & (PHOTO[..., 0] > PHOTO[..., 2] + 35)

X, Y = np.meshgrid(np.arange(COLS) * CW + CW // 2, np.arange(ROWS) * CH + CH // 2)
_cx, _cy = np.clip(X, 0, W - 1), np.clip(Y, 0, ART_H - 1)
CELL = np.asarray(Image.fromarray(PHOTO.astype(np.uint8)).resize((COLS, ROWS), Image.BOX,
                  box=(0, 0, COLS * CW, ART_H)), np.float32)
LUM = CELL @ np.array([0.30, 0.59, 0.11], np.float32) / 255
IN_SAND, IN_WINDOW = SAND[_cy, _cx], (WINDOW | FAR)[_cy, _cx]
IN_CEILING, IN_DOOR = CEILING[_cy, _cx], DOOR[_cy, _cx]
SKY = IN_WINDOW & (CELL[..., 2] > CELL[..., 0] + 8)

# where the light comes from: the foot of the big window
SUN = (372.0, 955.0 - CUT)


def font(size):
    for name in ("lucon.ttf", "consola.ttf", "DejaVuSansMono.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


CHARS = " .:-=+*#%@|/\\_~"
SPACE, DOT, COLON, DASH, UPRIGHT, SLASH, BACK, LOW, WAVE = [CHARS.index(c) for c in " .:-|/\\_~"]


def glyph(ch):
    g = Image.new("L", (CW, CH), 0)
    ImageDraw.Draw(g).text((CW / 2, CH / 2), ch, font=font(14), fill=255, anchor="mm")
    return np.asarray(g, np.float32) / 255


ATLAS = np.stack([glyph(c) for c in CHARS])
_NOISE = (np.sin(X * 12.9898 + Y * 78.233) * 43758.5453) % 1


def walls(t, pick, tone):
    # upright strokes on the walls, dots where the room is darkest
    pick[:] = np.where(LUM > 0.24, UPRIGHT, np.where(_NOISE > 0.45, COLON, DOT))
    # on the ceiling every stroke runs towards the far corner
    angle = np.degrees(np.arctan2(Y - (690 - CUT), X - 650.0)) % 180
    lean = np.select([angle < 22, angle < 68, angle < 112, angle < 158],
                     [DASH, BACK, UPRIGHT, SLASH], DASH)
    pick[IN_CEILING] = lean[IN_CEILING]
    pick[IN_CEILING & (LUM < 0.10)] = DOT
    # the door and its frame are built from heavier marks
    down, across = np.gradient(LUM)
    panel = np.where(np.abs(down) > 0.03, CHARS.index("="),
                     np.where(np.abs(across) > 0.03, UPRIGHT, CHARS.index("+")))
    pick[IN_DOOR] = panel[IN_DOOR]
    # once a bar a ring of warm light walks out across the room
    reach = np.hypot(X - SUN[0], Y - SUN[1])
    wave = (t / (4 * BEAT)) % 1
    ring = np.exp(-((reach - 1100 * wave) / 75) ** 2) * (1 - wave)
    tone *= (1 + 0.75 * ring)[..., None]


def window_light(t, pick, tone):
    # clouds drift past the blue panes, the white ones shimmer
    drift = X - 220 * np.sin(TAU * t / LOOP)
    cloud = np.sin(drift / 23 + np.sin(Y / 17)) + np.sin(drift / 11 - Y / 9)
    puff = smooth((cloud - 0.35) / 1.1) * SKY
    tone += puff[..., None] * (np.array([236, 232, 214], np.float32) - tone)
    bright = np.clip(0.25 + 0.55 * LUM + 0.40 * puff, 0, 0.999)
    ramp = (bright * 10).astype(int)
    pick[IN_WINDOW] = ramp[IN_WINDOW]
    kick = kick_at(t)
    tone[IN_WINDOW] *= 1 + 0.07 * kick
    spill = np.exp(-(((X - SUN[0] - 40) / 170) ** 2 + ((Y - SUN[1] - 45) / 90) ** 2))
    tone *= (1 + (0.12 + 0.38 * kick) * spill * ~IN_WINDOW)[..., None]


def sand(t, pick, tone):
    # ripples pour out of the window and slide slowly down towards us
    dx, dy = (X - SUN[0]) / 2.3, (Y - SUN[1]) + 40.0
    depth = np.hypot(dx, dy) + 13 * np.sin(X / 83 + Y / 61) + 7 * np.sin(X / 31 - Y / 47)
    phase = depth / (22 + 0.045 * np.maximum(Y - SUN[1], 0)) - t / (2 * BEAT)
    ripple = np.sin(TAU * phase)
    # each mark follows the crest it sits on
    gy, gx = np.gradient(depth, CH, CW)
    crest = np.degrees(np.arctan2(gx, -gy)) % 180
    along = np.select([crest < 20, crest < 70, crest < 110, crest < 160],
                      [DASH, BACK, UPRIGHT, SLASH], DASH)
    mark = np.where(ripple > 0.45, WAVE, np.where(ripple > -0.35, along, LOW))
    mark = np.where((LUM < 0.13) & (ripple < 0.2), DOT, mark)
    pick[IN_SAND] = mark[IN_SAND]
    tone[IN_SAND] *= (1.2 + 0.42 * ripple)[IN_SAND][:, None]


_rng = np.random.default_rng(7)
_SEED = _rng.random((GRAINS, 4))


def grains(t, img):
    # loose sand blown off the dune, from the window down into the room
    born, side, speed, size = _SEED.T
    life = (born + t / (8 * BEAT)) % 1
    x = 300 + 150 * side + life * (160 + 620 * speed) + 9 * np.sin(TAU * (life * 3 + side))
    y = SUN[1] - 14 + 60 * side * life + life ** 1.5 * (130 + 300 * speed) - 34 * np.sin(np.pi * life) * size
    fade = np.sin(np.pi * life) * (0.35 + 0.65 * size)
    for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1), (2, 1)):
        px, py = x.astype(int) + dx, y.astype(int) + dy
        ok = (px >= 0) & (px < W) & (py >= 0) & (py < ART_H)
        img[py[ok], px[ok]] += fade[ok][:, None] * (np.array([255, 214, 170]) - img[py[ok], px[ok]])


def ascii_art(t):
    """One frame of the picture at time t (seconds)."""
    pick = np.zeros((ROWS, COLS), int)
    tone = CELL * 1.0
    walls(t, pick, tone)
    window_light(t, pick, tone)
    sand(t, pick, tone)
    ink = np.clip(tone * np.where(IN_WINDOW, 1.08, 1.62)[..., None] + 16, 0, 255)
    alpha = ATLAS[pick].transpose(0, 2, 1, 3).reshape(ROWS * CH, COLS * CW)[:ART_H]
    ink = np.repeat(np.repeat(ink, CH, 0), CW, 1)[:ART_H]
    shade = np.repeat(np.repeat(tone / (CELL + 1.0), CH, 0), CW, 1)[:ART_H]
    # under the characters the photograph stays, turned well down
    img = PHOTO * np.clip(shade, 0.7, 1.6) * np.where(WINDOW | FAR, 0.62, 0.40)[..., None]
    img += (alpha * ~FRAME)[..., None] * (ink - img)
    img[FRAME] = PHOTO[FRAME]
    grains(t, img)
    return img.astype(np.float32)


def bloom(img, radius, gain):
    # a soft glow around the bright marks
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    soft = im.resize((W // 3, ART_H // 3)).filter(ImageFilter.GaussianBlur(radius / 3))
    soft = np.asarray(soft.resize((W, ART_H)), np.float32)
    return Image.fromarray(np.clip(img + gain * soft, 0, 255).astype(np.uint8))


ART_ONLY = "--art-only" in sys.argv
TOP = (H - ART_H) // 2                 # the picture sits in the middle of the vertical frame


def render(t):
    art = bloom(ascii_art(t), 14, 0.17)
    if ART_ONLY:
        return art
    im = Image.new("RGB", (W, H), (10, 3, 3))
    im.paste(art, (0, TOP))
    return im


def main():
    if "--frame" in sys.argv:
        frame_index = sys.argv.index("--frame")
        if frame_index + 2 >= len(sys.argv):
            sys.exit("usage: boarderline.py --frame SECONDS OUTPUT.png")
        try:
            frame_time = float(sys.argv[frame_index + 1])
        except ValueError:
            sys.exit("frame time must be a number")
        render(frame_time).save(sys.argv[frame_index + 2])
        return
    out = Path(__file__).with_name("borderline_ascii.mp4")
    w, h = (W, ART_H + 1) if ART_ONLY else (W, H)          # even height for the video codec
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{ART_H if ART_ONLY else H}", "-r", str(FPS), "-i", "-",
           "-vf", f"pad={w}:{h}", "-c:v", "libx264", "-preset", "slow", "-crf", "17",
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)]
    pipe = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    frames = round(LOOP * FPS)
    for n in range(frames):
        pipe.stdin.write(render(n * LOOP / frames).tobytes())
        if n % 60 == 0:
            print(f"frame {n}/{frames}", end="\r")
    pipe.stdin.close()
    if pipe.wait():
        sys.exit("ffmpeg failed")
    print("done:", out.name)


if __name__ == "__main__":
    main()
