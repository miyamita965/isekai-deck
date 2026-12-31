"""色違いのテクスチャを作る。使い方: recolor.py 元のpngフォルダ(knight.png など) 出力フォルダ"""
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1:3]
def shift(n, rules): # (色相の下, 上, 彩度の下, 新しい色相, 彩度の倍率, 明るさの倍率)
    a = np.array(Image.open(f'{src}/{n}.png').convert('RGB').convert('HSV')).astype(int); r = a.copy(); h = a[..., 0] * 360 / 255
    for lo, hi, smin, to, sm, vm in rules:
        m = (h >= lo) & (h <= hi) & (a[..., 1] >= smin)
        if to is not None: r[..., 0][m] = int(to * 255 / 360)
        r[..., 1][m] = np.clip(a[..., 1][m] * sm, 0, 255); r[..., 2][m] = np.clip(a[..., 2][m] * vm, 0, 255)
    return Image.fromarray(r.astype('uint8'), 'HSV').convert('RGB')
def gray(n, smax, hue, sat, vm, more=()): # 灰色の金属などを染める
    im = shift(n, more); a = np.array(im.convert('HSV')).astype(int); m = a[..., 1] < smax; a[..., 0][m] = int(hue * 255 / 360); a[..., 1][m] = sat; a[..., 2][m] = np.clip(a[..., 2][m] * vm, 0, 255); return Image.fromarray(a.astype('uint8'), 'HSV').convert('RGB')
def hair(n, hue, sm, vm): # 髪とひげのます目だけ染める(頭の部品にだけ使う)
    im = Image.open(f'{src}/{n}.png').convert('RGB'); a = np.array(im.convert('HSV')).astype(int); c = a[0:128, 64:128]; c[..., 0] = int(hue * 255 / 360); c[..., 1] = np.clip(c[..., 1] * sm, 0, 255); c[..., 2] = np.clip(c[..., 2] * vm, 0, 255); return Image.fromarray(a.astype('uint8'), 'HSV').convert('RGB')
green, purple, blue = (90, 190), (225, 300), (190, 224)
V = {
  'rogue_plum': shift('rogue', [(*green, 60, 345, .85, 1.05)]), 'rogue_mustard': shift('rogue', [(*green, 60, 42, 1, 1.35)]), 'rogue_blue': shift('rogue', [(*green, 60, 210, .8, 1.15)]),
  'mage_teal': shift('mage', [(*purple, 40, 165, 1.1, 1.25)]), 'mage_ice': shift('mage', [(*purple, 40, 200, .75, 1.8)]),
  'rogue_blond': hair('rogue', 44, .6, 1.5), 'rogue_silver': hair('rogue', 215, .16, 1.42), 'barbarian_ink': hair('barbarian', 260, 1.2, .42), 'barbarian_orange': hair('barbarian', 24, 5, 1.25),
  'knight_black': gray('knight', 60, 250, 40, .42, [(340, 360, 90, 285, .9, .8), (0, 12, 90, 285, .9, .8)]), 'knight_gold': gray('knight', 60, 44, 105, 1.22, [(340, 360, 90, 212, .85, 1), (0, 12, 90, 212, .85, 1)]),
  'skeleton_green': gray('skeleton', 0, 0, 0, 1, [(330, 360, 80, 165, .9, 1.1), (0, 25, 100, 165, .9, 1.1)]),
}
for k, im in V.items(): im.save(f'{out}/{k}.png', optimize=True); print(k)
