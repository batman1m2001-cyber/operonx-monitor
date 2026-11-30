"""soft.py <full picture> <out.webp> — the copy of the backdrop that lies under panes where there is no GPU:
half the size, blurred once and saturated as the live glass would (blur 8px, saturate 165%: studio-dark.css --glass-*)."""
import sys

import numpy as np
from PIL import Image, ImageFilter

S = 1.65
M = np.array([[.213 + .787 * S, .715 - .715 * S, .072 - .072 * S], [.213 - .213 * S, .715 + .285 * S, .072 - .072 * S], [.213 - .213 * S, .715 - .715 * S, .072 + .928 * S]])
small = Image.open(sys.argv[1]).convert("RGB").resize((1280, 720), Image.LANCZOS).filter(ImageFilter.GaussianBlur(8))
Image.fromarray(np.clip(np.asarray(small, float) @ M.T, 0, 255).astype("uint8")).save(sys.argv[2], quality=80, method=6)
