"""The studio backdrop from the owner's picture (source.png, a brain in a plexus, blue on black).

    python make.py source.png out.webp

It is recoloured to the brand's lavender (the hue is moved, light and dark are kept, so the white
points stay white) and a little darker, scaled to 2560 wide and set in the middle of a 2560x1440
black field, its top and bottom edges faded out: the brain stays on the right at three quarters of
the width, the dark side is on the left for the page. Then soft.py / dim.py in ../sea make the copies.
"""
import sys

import numpy as np
from PIL import Image

HUE = 252 / 360          # --accent #a48ff7
W, H = 2560, 1440
FADE = 170             # px of the picture's top and bottom that fade to black
LIGHT = .7            # home shows the full picture; a little under the source's light

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
hsv = np.asarray(im.convert("HSV")).astype(np.float32) / 255
h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
h = HUE + (h - 210 / 360) * .35          # keep a little of the picture's own hue play
s = s * .78                              # lavender is paler than the blue
hsv = np.stack([h % 1, np.clip(s, 0, 1), v], -1)
rgb = np.asarray(Image.fromarray((hsv * 255).round().astype(np.uint8), "HSV").convert("RGB")).astype(np.float32)
n = rgb.shape[0]
edge = np.clip(np.minimum(np.arange(n), n - 1 - np.arange(n)) / FADE, 0, 1)
rgb *= (edge * edge * (3 - 2 * edge))[:, None, None] * LIGHT
full = np.zeros((H, W, 3), np.float32)
top = (H - n) // 2
full[top:top + n] = rgb
full += np.array([4, 4, 8], np.float32)          # the studio's near-black, not pure black
Image.fromarray(np.clip(full, 0, 255).astype(np.uint8)).save(out, "WEBP", quality=88, method=6)
