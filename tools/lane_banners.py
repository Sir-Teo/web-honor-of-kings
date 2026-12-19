"""The three 264 x 72 Branch strips for each role in 12.1.1.10."""
from export import Image, out, source, sources, texture2ddecoder

# Detached ETC2_RGBA8 payloads, visually matched by the same five emblems
# as the ChooseBranch map. Order is blue, gold on red, then violet.
banners = {
    'clash': ('e629c6abb4af7755', '12a6332d8056b605', '5a280177c835e453'),
    'jungle': ('e29738beb04b9379', '416d40a3f38d3b67', '19d693c7abe616e6'),
    'mid': ('4a85fc7b58924968', '13d29010e1dd217b', '23a1756511c69b37'),
    'roam': ('43416ac931350682', 'c3db08f4b1e50667', 'c2cdb39450b1cc5c'),
    'farm': ('f357c518c1cf63a6', '8d885ed83f332337', 'b774471785627af1'),
}

def export_lane_banners():
    for lane, keys in banners.items():
        for state, key in enumerate(keys):
            file = f'lane-{lane}-{state}.png'
            data = source(file, key)
            assert len(data) == 264*72
            pixels = texture2ddecoder.decode_etc2a8(data, 264, 72)
            img = Image.frombytes('RGBA', (264,72), pixels, 'raw', 'BGRA')
            img.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
            sources[file]['match'] = 'visual'
