import sys, json
from PIL import Image, ImageFilter
import numpy as np
raw, out = sys.argv[1], sys.argv[2]
meta = {}

def key_green(im):
    a = np.array(im.convert('RGBA')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = g - np.maximum(r, b)
    alpha = np.clip(1 - (green - 40) / 70, 0, 1)
    # despill: pull green down to the larger of red/blue wherever it dominates
    g2 = np.where(green > 0, np.maximum(r, b), g)
    a[..., 1] = g2
    a[..., 3] = a[..., 3] * alpha
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

def cutout(name, keyed=None, maxside=1400):
    im = Image.open(f'{raw}/{name}.png')
    has_alpha = im.mode == 'RGBA' and np.array(im)[..., 3].min() < 10
    if not has_alpha:
        im = key_green(im) if keyed != 'white' else im
    im = im.convert('RGBA')
    alpha = np.array(im)[..., 3]
    ys, xs = np.where(alpha > 20)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    im = im.crop(box)
    im.save(f'{out}/{name}.webp', quality=92, method=6)
    meta[name] = {'w': im.width, 'h': im.height, 'alpha_from': 'file' if has_alpha else 'key'}
    return im

for n in ['street-a', 'street-b']:
    im = Image.open(f'{raw}/{n}.png').convert('RGB')
    im = im.resize((round(im.width * 1920 / im.height), 1920), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    im.save(f'{out}/{n}.jpg', quality=86)
    meta[n] = {'w': im.width, 'h': im.height}

for n in ['mehendi', 'haldi', 'sangeet', 'wedding']:
    im = Image.open(f'{raw}/{n}.png').convert('RGB')
    w = round(im.height * 9 / 16); x = (im.width - w) // 2
    im = im.crop((x, 0, x + w, im.height)).resize((1080, 1920), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.5, percent=40, threshold=2))
    im.save(f'{out}/scene-{n}.jpg', quality=88)

for n in ['elephant', 'man', 'woman', 'musicians', 'wreath', 'frame']:
    cutout(n)

# Scroll: keep the whole banner, plus the tassel strip separately so it can
# ride the bottom edge while the banner unrolls.
s = cutout('scroll')
a = np.array(s).astype(int)
cream = (a[..., 0] > 225) & (a[..., 1] > 205) & (a[..., 2] > 160) & (a[..., 2] < 235) & (a[..., 3] > 200)
ys, xs = np.where(cream)
inner = [int(np.percentile(xs, 1)), int(np.percentile(ys, 1)), int(np.percentile(xs, 99)), int(np.percentile(ys, 99))]
meta['scroll']['inner'] = inner
# Frame opening: transparent region bounded by the frame, measured through the centre.
f = np.array(Image.open(f'{out}/frame.webp'))[..., 3]
cy, cx = f.shape[0] // 2, f.shape[1] // 2
row = np.where(f[cy] < 20)[0]; col = np.where(f[:, cx] < 20)[0]
def span(idx, c):
    lo = hi = c
    s_ = set(idx.tolist())
    while lo - 1 in s_: lo -= 1
    while hi + 1 in s_: hi += 1
    return lo, hi
x0, x1 = span(row, cx); y0, y1 = span(col, cy)
meta['frame']['opening'] = [int(x0), int(y0), int(x1), int(y1)]
json.dump(meta, open(f'{out}/meta.json', 'w'), indent=1)
print(json.dumps(meta))


def split_elephant(out, cut=770, lift=90):
    """Cut the elephant into a body and four legs so the legs can swing.

    Each leg piece starts `lift` px above the cut line; that extra strip sits
    behind the body and hides the joint while the leg rotates.
    """
    im = Image.open(f'{out}/elephant.webp').convert('RGBA')
    a = np.array(im)
    # Leg column ranges, measured on this artwork (tail tip and trunk excluded).
    legs = [(60, 255), (330, 485), (590, 770), (850, 1052)]
    body = a.copy()
    pieces = []
    for i, (x0, x1) in enumerate(legs):
        piece = a[cut - lift:, x0:x1].copy()
        Image.fromarray(piece, 'RGBA').save(f'{out}/elephant-leg{i}.webp', quality=92, method=6)
        body[cut:, x0:x1, 3] = 0
        pieces.append({'x': int(x0), 'y': cut - lift, 'w': int(x1 - x0), 'h': int(im.height - cut + lift)})
    Image.fromarray(body, 'RGBA').save(f'{out}/elephant-body.webp', quality=92, method=6)
    return {'w': im.width, 'h': im.height, 'cut': cut, 'lift': lift, 'legs': pieces}


if __name__ == '__main__' and len(sys.argv) > 3 and sys.argv[3] == 'elephant':
    print(json.dumps(split_elephant(out)))
