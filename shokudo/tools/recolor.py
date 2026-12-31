"""キャラの色違いテクスチャを作る。使い方: recolor.py 素材フォルダ 出力フォルダ"""
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1:3]
def load(n): return Image.open(f'{src}/{n}_texture.png').convert('RGB').resize((512, 512), Image.LANCZOS)
def shift(im, rules):
    a = np.array(im.convert('HSV')).astype(int); r = a.copy()
    h = a[..., 0] * 360 / 255
    for lo, hi, smin, to, sm, vm in rules:
        m = (h >= lo) & (h <= hi) & (a[..., 1] >= smin)
        r[..., 0][m] = int(to * 255 / 360); r[..., 1][m] = np.clip(a[..., 1][m] * sm, 0, 255); r[..., 2][m] = np.clip(a[..., 2][m] * vm, 0, 255)
    return Image.fromarray(r.astype('uint8'), 'HSV').convert('RGB')
for n in ['knight', 'mage', 'rogue', 'barbarian']: load(n).save(f'{out}/{n}.png', optimize=True)
green, purple, blue = (90, 190), (225, 300), (190, 224)
shift(load('rogue'), [(*green, 60, 345, .85, 1.05)]).save(f'{out}/rogue_plum.png', optimize=True)
shift(load('rogue'), [(*green, 60, 42, 1.0, 1.35)]).save(f'{out}/rogue_mustard.png', optimize=True)
shift(load('mage'), [(*purple, 40, 175, 1.2, 1.15)]).save(f'{out}/mage_teal.png', optimize=True)
shift(load('barbarian'), [(*blue, 40, 15, 1.3, 1.25)]).save(f'{out}/barbarian_red.png', optimize=True)
shift(load('rogue'), [(*green, 60, 210, .75, 1.15)]).save(f'{out}/rogue_blue.png', optimize=True)
shift(load('barbarian'), [(*blue, 40, 95, 1.1, 1.05)]).save(f'{out}/barbarian_green.png', optimize=True)
