"""Corta Maela, a sentinela-broto e o cão-de-musgo das folhas do Flow em células de 160 px. Uso: figures_v2.py <pasta v2/flow>"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

CELL, PX, PY, SCALE = 160, 80, 138, 0.5
DIRECTIONS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE']
# A arte dos inimigos olha para a direita; SW, W e NW usam o espelho.
MIRRORED = (1, 2, 3)
BACK = (3, 4, 5)
BREATH = [1, 1.008, 1.016, 1.008]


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


def save(folder, name, action, rows):
    sheet = Image.new('RGBA', (CELL * len(rows[0]), CELL * len(rows)))
    for r, row in enumerate(rows):
        for c, cell in enumerate(row):
            sheet.paste(cell, (c * CELL, r * CELL))
    # 256 cores bastam nesta escala e deixam a folha com um terço do peso.
    sheet.quantize(256, Image.Quantize.FASTOCTREE).save(f'public/assets/{folder}/{name}/{action}.png', optimize=True)


def describe(folder, name, actions):
    meta = dict(schemaVersion=2, id=name, frameWidth=CELL, frameHeight=CELL, pivot=dict(x=PX, y=PY),
                directions=DIRECTIONS, actions=actions, scale=SCALE)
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


def enemy(name, side, front, back, step, tilt):
    """Repouso, preparo e golpe viram cinco ações; o passo balança a figura sobre um pé de cada vez.

    `front` (S) e `back` (NW, N, NE) trocam só as poses que têm vista própria; as outras vêm de `side`.
    """
    def animate(poses):
        def draw(pose, *args, **kw):
            return frame(*poses[pose], *args, **kw)
        return dict(
            idle=[draw('rest', s) for s in BREATH],
            walk=[draw('walk', 1, foot * tilt * lift, foot * -step) for foot in (1, -1) for lift in (0, 1, 0.6)],
            attack=[draw('ready'), draw('ready', 0.95), draw('ready', 0.9), draw('strike'), draw('strike'), draw('ready')],
            hurt=[draw('hurt', 0.96, 8, -step), draw('hurt', 1, 4, -step)],
            death=[draw('fall', s, alpha=a) for s, a in ((1, 1), (0.82, 0.8), (0.62, 0.5), (0.42, 0.25))])
    views = [animate(side | (front if d == 0 else back if d in BACK else {})) for d in range(8)]
    actions = views[0]
    fps = dict(idle=6, walk=11, attack=12, hurt=12, death=8)
    for action in actions:
        save('enemies', name, action,
             [[ImageOps.mirror(c) if d in MIRRORED else c for c in view[action]] for d, view in enumerate(views)])
    meta = describe('enemies', name, {
        a: dict(file=f'{a}.png', frameCount=len(c), fps=fps[a], loop=a in ('idle', 'walk'),
                **(dict(contactFrameIndex=3) if a == 'attack' else {})) for a, c in actions.items()})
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
    poses |= dict(walk=poses['ready'], hurt=poses['ready'], fall=poses['rest'])
    # As vistas novas são do cão deitado; de pé e no bote, todas as direções usam a de lado.
    im = Image.open(flow / 'cao-musgo-frente-flow-2k.png').convert('RGBA')
    front = (im, 1152, 1390, 127 / 1977)
    im = Image.open(flow / 'cao-musgo-costas-flow-2k.png').convert('RGBA')
    back = (im, 1183, 1450, 100 / 1424)
    enemy('moss-hound', poses, dict(rest=front, fall=front), dict(rest=back), 40, 3.5)


if __name__ == '__main__':
    source = Path(sys.argv[1])
    maela(source)
    sprout(source)
    hound(source)
