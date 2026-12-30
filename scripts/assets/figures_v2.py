"""Corta Maela, a sentinela-broto e o cão-de-musgo das folhas do Flow em células de 160 px. Uso: figures_v2.py <pasta v2/flow>"""
import json
import math
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

CELL, PX, PY, SCALE = 160, 80, 138, 0.5
DIRECTIONS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE']
# A arte dos inimigos olha para a direita; SW, W e NW usam o espelho.
MIRRORED = (1, 2, 3)
BACK = (3, 4, 5)
BREATH = [1, 1.008, 1.016, 1.008]
# Para onde a passada vai em cada direção, já no lado sem espelho. Ao norte e ao sul ela sai um pouco de lado, como o corpo.
HEADING = [(0.45, 0.45), (0.7, 0.32), (1, 0), (0.6, -0.5), (0.3, -0.65), (0.6, -0.5), (1, 0), (0.7, 0.32)]
# Pernas do cão em pé, da mais distante à mais próxima, em px da folha: contorno, quadril, sola, centro e
# metade da passada, fase no ciclo e o membro pintado atrás do corpo, que a arte não mostra.
LEGS = [
    dict(outline=[(1142, 1020), (1170, 1032), (1217, 1030), (1217, 1080), (1169, 1080), (1150, 1047)],
         hip=975, sole=1073, rest=10, reach=62, phase=0, limb=[(1105, 965), (1185, 965), (1192, 1040), (1150, 1062)]),
    dict(outline=[(1267, 1020), (1315, 1060), (1385, 1037), (1472, 1055), (1472, 1122), (1342, 1122), (1342, 1085)],
         hip=990, sole=1115, rest=-30, reach=70, phase=0.5, limb=[(1265, 975), (1370, 975), (1405, 1050), (1352, 1086)]),
    dict(outline=[(830, 930), (1002, 930), (1001, 962), (965, 1011), (945, 1110), (830, 1110)],
         hip=930, sole=1096, rest=25, reach=80, phase=0.5, limb=[]),
    dict(outline=[(1012, 965), (1150, 965), (1138, 1005), (1150, 1047), (1168, 1080), (1215, 1110), (1215, 1165),
                  (1085, 1165), (1080, 1080), (1012, 1030)],
         hip=965, sole=1152, rest=-20, reach=80, phase=0, limb=[])]
# Barriga atrás das pernas próximas, que aparece quando elas se afastam.
BELLY = [[(1020, 945), (1150, 945), (1180, 1024), (1100, 1015), (1035, 985)],
         [(915, 920), (1010, 920), (1000, 965), (965, 980), (915, 975)]]
# O mesmo para o cão em pé de costas, em px da folha já espelhada; a frente próxima vem erguida na arte e desce até `ground`.
BACK_LEGS = [
    dict(outline=[(1190, 1204), (1296, 1200), (1300, 1255), (1360, 1270), (1360, 1365), (1190, 1365), (1160, 1290), (1160, 1258)],
         hip=1110, sole=1345, rest=0, reach=185, phase=0, limb=[(1180, 1100), (1290, 1100), (1292, 1225), (1172, 1225)]),
    dict(outline=[(480, 1190), (800, 1190), (795, 1215), (740, 1270), (670, 1320), (670, 1520), (460, 1520), (460, 1390), (480, 1290)],
         hip=1190, sole=1493, rest=50, reach=185, phase=0.5, limb=[]),
    dict(outline=[(1440, 1150), (1720, 1150), (1760, 1270), (1750, 1365), (1640, 1365), (1570, 1310), (1555, 1238), (1475, 1212)],
         hip=1150, sole=1343, ground=1395, rest=-50, reach=185, phase=0.5, limb=[]),
    dict(outline=[(885, 1190), (1192, 1190), (1165, 1270), (1130, 1310), (1085, 1345), (1085, 1430), (1210, 1430), (1210, 1575),
                  (980, 1575), (885, 1400)],
         hip=1190, sole=1550, rest=-40, reach=185, phase=0, limb=[])]
BACK_BELLY = [[(1420, 1100), (1640, 1100), (1640, 1180), (1560, 1200), (1450, 1175)],
              [(860, 1130), (1190, 1130), (1185, 1215), (1040, 1260), (900, 1230)]]


def cut(im, seed):
    """Isola a figura ligada ao ponto dado; as vizinhas chegam a dividir a mesma coluna."""
    mask = im.getchannel('A').point(lambda a: 255 if a > 40 else 0)
    ImageDraw.floodfill(mask, seed, 128)
    mask = mask.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(5))
    out = im.copy()
    out.putalpha(ImageChops.darker(im.getchannel('A'), mask))
    return out


def feet(im, ground):
    left, _, right, _ = im.crop((0, ground - 90, im.width, ground)).getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()
    return (left + right) / 2


def frame(im, x, ground, size, stretch=1.0, angle=0.0, hinge=0, alpha=1.0):
    """Põe o ponto (x, ground) da folha no pivô. O giro usa um pé, a `hinge` px do pivô, como eixo."""
    half, up, down = round(CELL / 2 / size), round(PY / size), round((CELL - PY) / size)
    x, ground = round(x), round(ground)
    cell = im.crop((x - half, ground - up, x + half, ground + down)).resize((CELL, CELL), Image.LANCZOS)
    if stretch != 1:
        cell = cell.transform(cell.size, Image.AFFINE, (1, 0, 0, 0, 1 / stretch, PY - PY / stretch), Image.BICUBIC)
    if angle:
        cell = cell.rotate(angle, Image.BICUBIC, center=(PX + hinge, PY))
    if alpha != 1:
        cell.putalpha(cell.getchannel('A').point(lambda a: a * alpha))
    # Restos quase invisíveis do recorte não contam como desenho.
    cell.putalpha(cell.getchannel('A').point(lambda a: a if a > 8 else 0))
    box = cell.getbbox()
    if min(box[0], box[1], CELL - box[2], CELL - box[3]) < 2:
        raise SystemExit(f'Quadro a menos de 2 px da borda: {box}')
    return cell


def breathe(im, floor, rise, count=8):
    """Sobe só o dorso, acima de `floor`; patas e focinho ficam parados."""
    top = im.getbbox()[1]
    out = []
    for i in range(count):
        s = 1 + rise * (1 - math.cos(2 * math.pi * i / count)) / 2 / (floor - top)
        back = im.transform((im.width, floor), Image.AFFINE, (1, 0, 0, 0, 1 / s, floor - floor / s), Image.BICUBIC)
        pose = im.copy()
        pose.paste(back, (0, 0))
        out.append(pose)
    return out


def trot(im, legs_of, belly_of, zoom, heading, count=8):
    """Trote: as patas em diagonal apoiam juntas. A pata apoiada recua no ritmo do corpo e a outra avança no ar.

    `zoom` é o tamanho da figura na folha em relação ao cão de lado."""
    body, legs = im.copy(), []
    for leg in legs_of:
        mask = Image.new('L', im.size)
        ImageDraw.Draw(mask).polygon(leg['outline'], fill=255)
        part = im.copy()
        part.putalpha(ImageChops.darker(im.getchannel('A'), mask))
        body.putalpha(ImageChops.subtract(body.getchannel('A'), mask))
        if leg['limb']:
            limb = Image.new('RGBA', im.size)
            ImageDraw.Draw(limb).polygon(leg['limb'], fill='#234a3b', outline='#10231d', width=round(5 * zoom))
            part = Image.alpha_composite(limb, part)
        legs.append(part)
    belly = Image.new('RGBA', im.size)
    for shape in belly_of:
        ImageDraw.Draw(belly).polygon(shape, fill='#34552a')
    body = Image.alpha_composite(belly, body)
    out = []
    for i in range(count):
        # O corpo baixa no contato e sobe na passagem, duas vezes por ciclo.
        bob = round(7 * zoom * math.cos(4 * math.pi * i / count))
        pose = Image.new('RGBA', im.size)
        for n, (leg, part) in enumerate(zip(legs_of, legs)):
            if n == 2:
                pose.alpha_composite(ImageChops.offset(body, 0, bob))
            q = (i / count + leg['phase']) % 1
            swing = (q - 0.5) * 2 * math.pi
            reach, lift = (1 - 4 * q, 0) if q < 0.5 else (-math.cos(swing), 34 * zoom * math.sin(swing))
            shift = leg['rest'] + reach * leg['reach'] * heading[0]
            sole, hip = leg.get('ground', leg['sole']) + reach * leg['reach'] * heading[1] - lift, leg['hip'] + bob
            moved = Image.new('RGBA', im.size)
            for y in range(hip, round(sole) + round(14 * zoom), 2):
                t = (y - hip) / (sole - hip)
                source = round(leg['hip'] + t * (leg['sole'] - leg['hip']) if t < 1 else leg['sole'] + y - sole)
                bend = min(1, t / 0.8)
                bend = (bend + bend * bend * (3 - 2 * bend)) / 2
                moved.paste(part.crop((0, source, im.width, source + 2)), (round(shift * bend), y))
            pose.alpha_composite(moved)
        out.append(pose)
    return out


def save(folder, name, action, rows):
    sheet = Image.new('RGBA', (CELL * len(rows[0]), CELL * len(rows)))
    for r, row in enumerate(rows):
        for c, cell in enumerate(row):
            sheet.paste(cell, (c * CELL, r * CELL))
    # 256 cores bastam nesta escala e deixam a folha com um terço do peso.
    sheet.quantize(256, Image.Quantize.FASTOCTREE).save(f'public/assets/{folder}/{name}/{action}.png', optimize=True)


def describe(folder, name, actions, **extra):
    meta = dict(schemaVersion=2, id=name, frameWidth=CELL, frameHeight=CELL, pivot=dict(x=PX, y=PY),
                directions=DIRECTIONS, actions=actions, scale=SCALE, **extra)
    Path(f'public/assets/{folder}/{name}/meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    return meta


def maela(flow):
    im = Image.open(flow / 'maela-8-direcoes-flow-2k.png').convert('RGBA')
    ground, rows = 1222, []
    for x in (165, 465, 750, 1020, 1315, 1605, 1860, 2100):
        pose = cut(im, (x, 780))
        middle = feet(pose, ground)
        rows.append([frame(pose, middle, ground, 128 / 700, stretch) for stretch in BREATH])
    save('npcs', 'maela', 'idle', rows)
    describe('npcs', 'maela', dict(idle=dict(file='idle.png', frameCount=4, fps=4, loop=True)))


def enemy(name, side, front, back, step, tilt, trots=False, **extra):
    """Repouso, preparo e golpe viram cinco ações; o passo balança a figura sobre um pé de cada vez.

    Com `trots`, o passo é o trote das quatro patas, e o repouso respira só pelo dorso.
    `front` (S) e `back` (NW, N, NE) trocam só as poses que têm vista própria; as outras vêm de `side`.
    """
    def animate(poses, heading):
        def draw(pose, *args, **kw):
            return frame(*poses[pose], *args, **kw)
        if trots:
            idle = [frame(im, *poses['rest'][1:4]) for im in breathe(poses['rest'][0], *poses['rest'][4])]
            walk = [frame(im, *poses['walk'][1:4]) for im in trot(poses['walk'][0], *poses['walk'][4], heading)]
        else:
            idle = [draw('rest', s) for s in BREATH]
            walk = [draw('walk', 1, foot * tilt * lift, foot * -step) for foot in (1, -1) for lift in (0, 1, 0.6)]
        return dict(
            idle=idle, walk=walk,
            attack=[draw('ready'), draw('ready', 0.95), draw('ready', 0.9), draw('strike'), draw('strike'), draw('ready')],
            hurt=[draw('hurt', 0.96, 8, -step), draw('hurt', 1, 4, -step)],
            death=[draw('fall', s, alpha=a) for s, a in ((1, 1), (0.82, 0.8), (0.62, 0.5), (0.42, 0.25))])
    views = [animate(side | (front if d == 0 else back if d in BACK else {}), HEADING[d]) for d in range(8)]
    actions = views[0]
    fps = dict(idle=6, walk=11, attack=12, hurt=12, death=8)
    for action in actions:
        save('enemies', name, action,
             [[ImageOps.mirror(c) if d in MIRRORED else c for c in view[action]] for d, view in enumerate(views)])
    meta = describe('enemies', name, {
        a: dict(file=f'{a}.png', frameCount=len(c), fps=fps[a], loop=a in ('idle', 'walk'),
                **(dict(contactFrameIndex=3) if a == 'attack' else {})) for a, c in actions.items()}, **extra)
    path = Path('public/assets/manifest.json')
    manifest = json.loads(path.read_text())
    manifest['enemies'][name] = dict(
        meta=f'enemies/{name}/meta.json', frameWidth=CELL, frameHeight=CELL, pivot=meta['pivot'], directions=DIRECTIONS,
        actions={a: f'enemies/{name}/{a}.png' for a in actions},
        frameCounts={a: len(c) for a, c in actions.items()}, attackContactFrameIndex=3,
        source='ai-generated-original (aether-art-t1c/v2/flow), animated locally by scripts/assets/figures_v2.py')
    path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')


def sprout(flow):
    im = Image.open(flow / 'sentinela-broto-3-poses-flow-2k.png').convert('RGBA')
    ground = 1392
    side = {}
    for pose, seed in dict(rest=(430, 1100), ready=(1110, 1100), strike=(1800, 1100)).items():
        figure = cut(im, seed)
        side[pose] = (figure, feet(figure, ground), ground, 104 / 1050)
    side |= dict(walk=side['rest'], hurt=side['ready'], fall=side['ready'])
    im = Image.open(flow / 'sentinela-frente-flow-2k.png').convert('RGBA')
    front = (im, feet(im, 1606), 1606, 104 / 1494)
    im = Image.open(flow / 'sentinela-costas-flow-2k.png').convert('RGBA')
    back = (im, feet(im, 1575), 1575, 104 / 1432)
    # De costas só há o repouso: o golpe é a figura esticada e lançada para a frente, 8 px acima do pivô.
    lunge = (im, back[1], 1575 + 8 * 1432 / 104, 104 / 1432, 1.08)
    enemy('sprout-sentinel', side, dict(rest=front, walk=front),
          dict(rest=back, walk=back, ready=back, hurt=back, fall=back, strike=lunge), 14, 6)


def hound(flow):
    im = Image.open(flow / 'cao-musgo-3-poses-flow-2k.png').convert('RGBA')
    # O recorte do fundo furou a boca do cão no preparo.
    hole = Image.new('RGBA', im.size)
    ImageDraw.Draw(hole).ellipse((1370, 975, 1412, 1020), fill='#5b2020')
    im = Image.alpha_composite(hole, im)
    # Colunas inteiras, porque as folhas soltas do bote não tocam o corpo.
    poses = {pose: (im.crop((left, 0, right, im.height)), (right - left) / 2, 1148, 116 / 645)
             for pose, (left, right) in dict(rest=(60, 790), ready=(820, 1480), strike=(1515, 2240)).items()}
    # O trote usa as coordenadas da folha inteira, então só apaga as outras figuras.
    alone = Image.new('RGBA', im.size)
    alone.paste(im.crop((820, 0, 1480, im.height)), (820, 0))
    poses |= dict(walk=(alone, 1150, 1148, 116 / 645, (LEGS, BELLY, 1)), hurt=poses['ready'], fall=poses['rest'])
    # De frente só há o cão deitado. De costas há também o cão em pé; o ataque ainda usa a vista de lado em todas as direções.
    # O último item do repouso é (altura a partir da qual o dorso respira, quanto sobe).
    im = Image.open(flow / 'cao-musgo-frente-flow-2k.png').convert('RGBA')
    front = (im, 1152, 1390, 127 / 1977)
    im = Image.open(flow / 'cao-musgo-costas-flow-2k.png').convert('RGBA')
    back = (im, 1183, 1450, 100 / 1424, (900, 32))
    # A arte em pé de costas olha para a esquerda, ao contrário das outras.
    im = ImageOps.mirror(Image.open(flow / 'cao-musgo-costas-em-pe-flow-2k.png').convert('RGBA'))
    # Ela também é mais clara; escurece para não mudar de tom ao virar.
    im = Image.merge('RGBA', [c.point(lambda v: v * 0.86) for c in im.split()[:3]] + [im.getchannel('A')])
    stand = (im, 1110, 1520, 101 / 1320)
    rest = poses['rest'] + ((900, 13),)
    # Meia passada de 80 px da folha, apoio em metade do ciclo: 29 px do mundo por ciclo sem a pata escorregar.
    stride = round(4 * 80 * 116 / 645 * SCALE)
    enemy('moss-hound', poses | dict(rest=rest), dict(rest=front + ((690, 34),), fall=front),
          dict(rest=back, fall=back[:4], walk=stand + ((BACK_LEGS, BACK_BELLY, 2.3),), hurt=stand), 40, 0,
          trots=True, stride=stride)


if __name__ == '__main__':
    source = Path(sys.argv[1])
    maela(source)
    sprout(source)
    hound(source)
