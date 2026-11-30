"""dim.py <full picture> <out.webp> [saturation] [knee] [slope] — the quieter copy of the backdrop that lies behind
the framed pages (home keeps the full picture): colour pulled toward grey, and every light above the knee compressed,
so the stars and their glow stay as texture instead of standing out behind the text."""
import sys

import numpy as np
from PIL import Image

SAT = float(sys.argv[3]) if len(sys.argv) > 3 else .6    # 1 keeps the colour, 0 is grey
KNEE = float(sys.argv[4]) if len(sys.argv) > 4 else .16  # luminance (0..1) where the compression starts
SLOPE = float(sys.argv[5]) if len(sys.argv) > 5 else .3   # how much of the light above the knee is kept

img = np.asarray(Image.open(sys.argv[1]).convert("RGB"), float) / 255
lum = img @ np.array([.2126, .7152, .0722])
grey = lum[..., None]
img = grey + (img - grey) * SAT
squeezed = np.where(lum > KNEE, KNEE + (lum - KNEE) * SLOPE, lum)
img = img * (squeezed / np.maximum(lum, 1e-6))[..., None]
Image.fromarray(np.clip(img * 255, 0, 255).astype("uint8")).save(sys.argv[2], quality=86, method=6)
