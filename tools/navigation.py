"""Approximate walkable ground from uncovered pixels in the shipped terrain texture."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_dilation, binary_opening

root = Path('web/assets/terrain')
image = Image.open(root/'ground.webp').resize((200,200))
holes = np.asarray(image).max(axis=2)<27
blocked = binary_dilation(binary_closing(binary_opening(holes)))
blocked[:4,:] = blocked[-4:,:] = True
blocked[:,:4] = blocked[:,-4:] = True
rows = [''.join('#' if cell else '.' for cell in row) for row in blocked]
(root/'walk.js').write_text("export const rows=\u0060"+'\n'.join(rows)+"\u0060.split('\\n')\n")
