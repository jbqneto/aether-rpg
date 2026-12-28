"""Anima o aventureiro v3 a partir das 8 poses paradas (sources/adventurer-v3.png).

O tronco vem da pose aprovada; pernas, braço da espada e escudo são articulados aqui.
Uso: python3 scripts/assets/hero_v3.py [pasta de saída]
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parents[1] / 'public/assets/characters/adventurer'
CELL, PX, PY, K = 160, 80, 138, 4  # célula final, pivô e supersampling
R = math.sqrt(0.5)
FACING = [(0, 1), (-R, R), (-1, 0), (-R, -R), (0, -1), (R, -R), (1, 0), (R, R)]
# Bainha em cada pose (coordenadas da célula de 192 px): preservada ao retirar as pernas originais.
SHEATH = [((112, 104), (122, 136), 4), ((109, 116), (128, 134), 5), ((100, 109), (122, 135), 5),
          ((80, 104), (94, 139), 5.5), ((75, 106), (69, 141), 4), ((87, 115), (66, 134), 5),
          ((90, 116), (86, 123), 5), None]
LEGS = [(77, 111), (75, 107), (84, 110), (78, 113), (76, 115), (84, 115), (88, 112), (82, 115)]
LINE, CLOTH, CLOTH2 = (43, 24, 34), (58, 58, 62), (76, 76, 82)
BOOT, BOOT2, CUFF = (128, 72, 40), (160, 96, 54), (104, 56, 32)
SKIN, SLEEVE, GLOVE = (224, 152, 104), (32, 138, 158), (104, 60, 38)
STEEL, STEEL2, GOLD = (178, 200, 214), (238, 248, 252), (214, 164, 72)

sheet = Image.open(HERE / 'sources/adventurer-v3.png').convert('RGBA')
poses = [sheet.crop((i * 192, 0, i * 192 + 192, 192)) for i in range(8)]


def near(x, y, a, b, r):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) <= r


def torso(d):
    im = poses[d].copy()
    px = im.load()
    lo, hi = LEGS[d]
    for y in range(119, 192):
        for x in range(192):
            hand = y < 124 and not lo <= x <= hi
            if not hand and not (SHEATH[d] and near(x, y, *SHEATH[d])):
                px[x, y] = (0, 0, 0, 0)
    out = Image.new('RGBA', (CELL, CELL))
    out.alpha_composite(im.crop((96 - PX, 156 - PY, 96 - PX + CELL, 156 - PY + CELL)))
    return out


torsos = [torso(d) for d in range(8)]
s = poses[4].crop((74, 72, 118, 116))  # escudo de costas, visto de frente
mask = Image.new('L', (176, 176))
ImageDraw.Draw(mask).ellipse((5, 5, 170, 170), fill=255)
s.putalpha(mask.resize(s.size, Image.LANCZOS))
SHIELD = s


def layer():
    im = Image.new('RGBA', (CELL * K, CELL * K))
    return im, ImageDraw.Draw(im)


def limb(g, a, b, w, color, outline=True, fill=True):
    for width, c, on in ((w + 2.6, LINE, outline), (w, color, fill)):
        if not on:
            continue
        r = width * K / 2
        pa, pb = [(p[0] * K, p[1] * K) for p in (a, b)]
        g.line([pa, pb], fill=c, width=round(width * K))
        for p in (pa, pb):
            g.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=c)


def shape(g, limbs):
    """Contorno único em volta do conjunto, sem linhas entre as partes."""
    for part in limbs:
        limb(g, *part, fill=False)
    for part in limbs:
        limb(g, *part, outline=False)


def leg(g, d, side, swing, lift, bob):
    fx, fy = FACING[d]
    lx, ly = -fy * 8 * side, fx * 8 * side
    hip = (PX + lx * 0.9, PY - 37 + bob + ly * 0.15)
    foot = (PX + lx + fx * swing, PY - 6 + ly * 0.4 + fy * swing * 0.42 - lift)
    bend = 2 + lift * 0.75
    knee = ((hip[0] + foot[0]) / 2 + fx * bend, (hip[1] + foot[1]) / 2 + fy * bend * 0.3 - lift * 0.2)
    ankle = (foot[0], foot[1] - 2)
    top = (knee[0] * 0.45 + foot[0] * 0.55, knee[1] * 0.45 + foot[1] * 0.55 - 1)
    toe = (foot[0] + fx * 5, foot[1] + 1 + max(0, fy) * 1.5)
    shape(g, [(hip, knee, 11, CLOTH), (knee, top, 10, CLOTH), (top, ankle, 9.5, BOOT), (ankle, toe, 9, BOOT),
              ((top[0] - 3, top[1]), (top[0] + 3, top[1]), 4.5, CUFF)])
    limb(g, (hip[0] - 2.5, hip[1] + 5), (knee[0] - 2.5, knee[1]), 2, CLOTH2, outline=False)
    limb(g, (top[0] - 2, top[1] + 4.5), (ankle[0] - 2, ankle[1]), 2, BOOT2, outline=False)


def legs(d, phases, bob=0):
    im, g = layer()
    fx, fy = FACING[d]
    parts = [(side, *phases[side]) for side in (1, -1)]
    parts.sort(key=lambda p: fx * 8 * p[0] * 0.4 + fy * p[1] * 0.42)
    for side, swing, lift in parts:
        leg(g, d, side, swing, lift, bob)
    return im.resize((CELL, CELL), Image.LANCZOS)


def stand(d, spread=0):
    return legs(d, {1: (-spread, 0), -1: (spread, 0)})


def body(d, legs_im, dx=0, dy=0, front=None, back=None):
    im = Image.new('RGBA', (CELL, CELL))
    if back:
        im.alpha_composite(back)
    im.alpha_composite(legs_im)
    t = Image.new('RGBA', (CELL, CELL))
    t.paste(torsos[d], (round(dx), round(dy)))
    im.alpha_composite(t)
    if front:
        im.alpha_composite(front)
    return im


def walk(d, i):
    def phase(p):
        # metade do ciclo no chão, recuando em velocidade constante; metade no ar, avançando
        p %= 1
        if p < 0.5:
            return 13 - 52 * p, 0
        q = (p - 0.5) * 2
        return -13 * math.cos(math.pi * q), 8 * math.sin(math.pi * q)

    bob = -1.6 * math.sin(4 * math.pi * i / 8 + 0.4)
    return body(d, legs(d, {1: phase(i / 8), -1: phase(i / 8 + 0.5)}, bob), 0, bob)


def arm(d, angle, reach=1.0):
    """Braço direito com a espada; angle relativo à frente, em graus."""
    im, g = layer()
    fx, fy = FACING[d]
    a = math.atan2(fy, fx) + math.radians(angle)
    ux, uy = math.cos(a), math.sin(a) * 0.72
    sx, sy = PX - fy * (11 if fy > -0.5 else 16), PY - 62 + fx * 2
    hand = (sx + ux * 17 * reach, sy + 9 + uy * 17 * reach)
    elbow = ((sx + hand[0]) / 2, (sy + hand[1]) / 2 + 3)
    tip = (hand[0] + ux * 40, hand[1] + uy * 40)
    base = (hand[0] + ux * 5, hand[1] + uy * 5)
    limb(g, base, tip, 4.6, STEEL)
    g.line([(base[0] * K, (base[1] - 1) * K), (tip[0] * K, (tip[1] - 1) * K)], fill=STEEL2, width=K)
    n = math.hypot(ux, uy)
    limb(g, (base[0] - uy / n * 6, base[1] + ux / n * 6), (base[0] + uy / n * 6, base[1] - ux / n * 6), 2.6, GOLD)
    shape(g, [((sx, sy), elbow, 8.5, SLEEVE), (elbow, hand, 7, GLOVE), (hand, hand, 6.5, SKIN)])
    return im.resize((CELL, CELL), Image.LANCZOS), uy < -0.15


def attack(d, i):
    angle = (-105, -125, -70, 0, 70, 95)[i]
    push = (-1, -2, 2, 4, 3, 1)[i]
    fx, fy = FACING[d]
    a, behind = arm(d, angle, (0.8, 0.8, 1, 1.15, 1.05, 0.9)[i])
    return body(d, stand(d, 5 + push), fx * push, fy * push * 0.5, None if behind else a, a if behind else None)


def defend(d, i):
    fx, fy = FACING[d]
    im = Image.new('RGBA', (CELL, CELL))
    w = round(38 * (0.55 + 0.45 * abs(fy)))
    sh = SHIELD.resize((w, 40), Image.LANCZOS)
    im.alpha_composite(sh, (round(PX + fx * 17 + fy * 5 - w / 2), round(PY - 54 + fy * 5 - 20 + (0, 1, 1, 0)[i])))
    return body(d, stand(d, 6), 0, 1, None if fy < -0.1 else im, im if fy < -0.1 else None)


def idle(d, i):
    return body(d, stand(d, 0), 0, (0, 0, 1, 1)[i])


def hurt(d, i):
    fx, fy = FACING[d]
    return body(d, stand(d, 5), -fx * (5 - 2 * i), -fy * (3 - i) + 1)


def death(d, i):
    side = -1 if FACING[d][0] > 0 else 1
    im = body(d, stand(d, 2), 0, i)
    # O corpo tomba e recua para o centro da célula, sem sair dela.
    return im.rotate(side * (12, 40, 72, 88)[i], Image.BICUBIC, center=(PX, PY - 8),
                     translate=(side * (4, 22, 42, 48)[i], (0, 0, -2, -4)[i]))


ACTIONS = dict(idle=(idle, 4), walk=(walk, 8), attack=(attack, 6), defend=(defend, 4), hurt=(hurt, 2), death=(death, 4))
if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (fn, count) in ACTIONS.items():
        im = Image.new('RGBA', (CELL * count, CELL * 8))
        for d in range(8):
            for i in range(count):
                im.paste(fn(d, i), (i * CELL, d * CELL))
        im.save(OUT / (name + '.png'), optimize=True)
