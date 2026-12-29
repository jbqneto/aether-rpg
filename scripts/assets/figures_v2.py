"""Corta Maela da folha do Flow em células de 160 px. Uso: figures_v2.py <pasta v2/flow>"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

CELL, PX, PY, SCALE = 160, 80, 138, 0.5
DIRECTIONS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE']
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
    x = round(x)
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


if __name__ == '__main__':
    source = Path(sys.argv[1])
    maela(source)
