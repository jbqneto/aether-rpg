"""Importa os props v2: tira o magenta do recorte nas bordas. Uso: props_v2.py <pasta v2/assets/props>"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

NAMES = {'rock-small': 'rock-small', 'rock-medium': 'rock-medium', 'fallen-log': 'fallen-log',
         'fern-1': 'fern-1', 'fern-2': 'fern-2', 'maela-shelf': 'shelf', 'maela-rug': 'rug-maela',
         'inn-counter': 'counter', 'inn-barrel': 'barrel'}


def clean(im):
    # Só perto da transparência: flores e frascos roxos do interior ficam como estão.
    edge = im.getchannel('A').point(lambda a: 255 if a < 200 else 0).filter(ImageFilter.MaxFilter(5))
    r, g, b, a = im.split()
    spill = ImageChops.subtract(ImageChops.darker(r, b), g).point(lambda v: 255 if v > 8 else 0)
    ink = Image.merge('RGBA', (g, g, g, a))
    return Image.composite(ink, im, ImageChops.darker(edge, spill))


if __name__ == '__main__':
    for source, name in NAMES.items():
        im = clean(Image.open(Path(sys.argv[1]) / f'{source}.png').convert('RGBA'))
        im.save(f'public/assets/props/{name}.png', optimize=True)
