"""Losslessly recompress the exported PNGs. Run after any texture export."""
from argparse import ArgumentParser
from io import BytesIO
from multiprocessing import Pool
from pathlib import Path

import oxipng
from PIL import Image


def decoded(data):
    with Image.open(BytesIO(data)) as image:
        return image.mode, image.size, image.info, image.tobytes()


def optimize(path):
    data = path.read_bytes()
    # The exporters' --check modes compare decoded bytes, so keep the
    # color type and the color of fully transparent pixels as well.
    small = oxipng.optimize_from_memory(data, level=4, bit_depth_reduction=False,
        color_type_reduction=False, palette_reduction=False, grayscale_reduction=False)
    # Skip tiny gains. Each rewrite stays in the Git history.
    if len(small) >= len(data)*.98:
        return len(data), len(data)
    assert decoded(small) == decoded(data), path
    path.write_bytes(small)
    return len(data), len(small)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('files', nargs='*', type=Path, help='default: every PNG in web/')
    files = parser.parse_args().files or sorted(Path('web').rglob('*.png'))
    with Pool() as pool:
        sizes = pool.map(optimize, files, 4)
    before, after = map(sum, zip(*sizes))
    print(f'{len(files)} PNGs, {before:,} to {after:,} bytes')
