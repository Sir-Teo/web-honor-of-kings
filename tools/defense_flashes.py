"""Visually matched, detached ETC2 particle streams from the supplied APK."""
from export import source, sources, out, texture2ddecoder, Image


def export_defense_flashes():
    for effect, blue, red in (
        ('charge', '784f6d5e6a27a84f', 'c2fc70b750624d7e'),
        ('impact', '757063f787c96902', '299a166fdb1eba48'),
    ):
        for team, key in [('blue', blue), ('red', red)]:
            file = f'defense-{effect}-{team}.png'
            data = source(file, key)
            assert len(data) == 128 * 128
            pixels = texture2ddecoder.decode_etc2a8(data, 128, 128)
            image = Image.frombytes('RGBA', (128, 128), pixels, 'raw', 'BGRA')
            image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
            sources[file]['match'] = 'visual'
