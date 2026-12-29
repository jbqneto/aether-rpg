"""Importa props, piso, Tomas, Iren e o retrato de Iren da arte v2, sem o magenta do recorte. Uso: props_v2.py <pasta v2/assets>"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

NAMES = {'rock-small': 'rock-small', 'rock-medium': 'rock-medium', 'fallen-log': 'fallen-log',
         'fern-1': 'fern-1', 'fern-2': 'fern-2', 'maela-shelf': 'shelf', 'maela-rug': 'rug-maela',
         'inn-counter': 'counter', 'inn-barrel': 'barrel', 'clearing-marker-2': 'clearing-marker',
         'maela-workbench': 'workbench', 'maela-cauldron': 'cauldron', 'bed-inn': 'bed'}
DIRECTIONS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE']
BREATH = [0, 1, 2, 1]


def clean(im):
    # Só perto da transparência: flores e frascos roxos do interior ficam como estão.
    edge = im.getchannel('A').point(lambda a: 255 if a < 200 else 0).filter(ImageFilter.MaxFilter(5))
    r, g, b, a = im.split()
    spill = ImageChops.subtract(ImageChops.darker(r, b), g).point(lambda v: 255 if v > 8 else 0)
    ink = Image.merge('RGBA', (g, g, g, a))
    return Image.composite(ink, im, ImageChops.darker(edge, spill))



def idle(sheet, name):
    """A folha traz uma pose por direção; a respiração estica o tronco e mantém as pernas no lugar."""
    out = Image.new('RGBA', (112 * len(BREATH), 144 * 8))
    for row in range(8):
        pose = sheet.crop((row * 192 + 40, 20, row * 192 + 152, 164))
        body, legs = pose.crop((0, 4, 112, 92)), pose.crop((0, 92, 112, 144))
        for col, rise in enumerate(BREATH):
            out.paste(body.resize((112, 88 + rise), Image.BICUBIC), (col * 112, row * 144 + 4 - rise))
            out.paste(legs, (col * 112, row * 144 + 92))
    folder = Path('public/assets/npcs') / name
    out.save(folder / 'idle.png', optimize=True)
    meta = dict(schemaVersion=2, id=name, frameWidth=112, frameHeight=144, pivot=dict(x=56, y=136),
                directions=DIRECTIONS, actions=dict(idle=dict(file='idle.png', frameCount=4, fps=4, loop=True)), scale=0.52)
    (folder / 'meta.json').write_text(json.dumps(meta, indent=2) + '\n')


if __name__ == '__main__':
    art = Path(sys.argv[1])
    for source, name in NAMES.items():
        im = clean(Image.open(art / f'props/{source}.png').convert('RGBA'))
        im.save(f'public/assets/props/{name}.png', optimize=True)
    iren = clean(Image.open(art / 'ui/iren-retrato.png').convert('RGBA'))
    iren.crop((70, 8, 446, 384)).resize((192, 192), Image.LANCZOS).save('public/assets/ui/iren.png', optimize=True)
    for name in ('tomas', 'iren'):
        idle(clean(Image.open(art / f'npcs/{name}/turnaround.png').convert('RGBA')), name)
    # Tábuas de 20 px no mapa, na proporção do herói, e mais escuras que os móveis.
    wood = Image.open(art / 'tilesets/wood.png').convert('RGB').point(lambda v: v * 0.72)
    wood.resize((160, 160), Image.LANCZOS).save('public/assets/tilesets/wood.png', optimize=True)
