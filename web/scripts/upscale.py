"""Upscale an image 4x with Real-ESRGAN (open source), tile by tile on CPU."""
import sys, time, torch, numpy as np
from PIL import Image
from spandrel import ModelLoader

weights, src, dst = sys.argv[1:4]
model = ModelLoader().load_from_file(weights).eval()
torch.set_num_threads(4)
img = np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255
h, w, _ = img.shape
s, tile, pad = model.scale, 256, 16
out = np.zeros((h * s, w * s, 3), np.float32)
t0 = time.time()
with torch.inference_mode():
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            y0, x0 = max(0, y - pad), max(0, x - pad)
            y1, x1 = min(h, y + tile + pad), min(w, x + tile + pad)
            t = torch.from_numpy(img[y0:y1, x0:x1]).permute(2, 0, 1)[None]
            r = model(t)[0].permute(1, 2, 0).clamp(0, 1).numpy()
            cy, cx = (y - y0) * s, (x - x0) * s
            th, tw = (min(h, y + tile) - y) * s, (min(w, x + tile) - x) * s
            out[y * s:y * s + th, x * s:x * s + tw] = r[cy:cy + th, cx:cx + tw]
        print(f"row {y}/{h} {time.time() - t0:.0f}s", flush=True)
Image.fromarray((out * 255).round().astype(np.uint8)).save(dst)
