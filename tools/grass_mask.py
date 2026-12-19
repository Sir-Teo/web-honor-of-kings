"""Recover the two monochrome RGB24 streams used by interactive grass."""
from export import UnityPy, out, source, sources


def pixels(name, meta, key, width, sampling):
    data = source('grass-mask/' + name + '/metadata', meta)
    texture, = [o.read() for o in UnityPy.load(data).objects if o.type.value == 28]
    assert texture.m_Name == name
    assert texture.m_Width == texture.m_Height == width
    assert texture.m_TextureFormat == 3 and texture.m_MipCount == 1
    settings = texture.m_TextureSettings
    assert settings.m_FilterMode == settings.m_WrapU == settings.m_WrapV == sampling
    # The .resS paths differ from the package keys. Match the detached
    # streams by byte length, channel equality and spatial pattern.
    label = 'grass-mask/' + name
    raw = source(label, key)
    sources[label]['match'] = 'visual'
    assert texture.m_StreamData.offset == 0
    assert len(raw) == texture.m_StreamData.size == width * width * 3
    assert raw[::3] == raw[1::3] == raw[2::3]
    return raw[::3]


def export_grass_mask():
    for label, key in [('hd', 'fe89f8b6ecc3b31e'), ('low', '5a41565108b1f7c8')]:
        shader = source('grass-mask/' + label, key)
        for field in (b'_Global_HiddenGrassMaskTex', b'_Global_HiddenGrassMapSize',
                      b'_Global_Dither8x8Tex'):
            assert field in shader
    assert b'PositionInfos' in source('grass-mask/positions', '16b6fd4d44ebc560')
    mask = pixels('HiddenGrassMask', '6b3eb38359bdc3e8', '52e977dcc089f61a', 16, 1)
    dither = pixels('BayerDither8x8', '1c768d434e0d131e', '656f0f4317c9f49a', 8, 0)
    assert mask == mask[::-1] and min(mask) == mask[119] < mask[0] == 255
    assert all(mask[i:i+16] == mask[i:i+16][::-1] for i in range(0, 256, 16))
    assert len(set(dither)) == 64
    dest = out / 'terrain' / 'grass-mask.js'
    with dest.open('w') as stream:
        for name, data, width in [('maskPixels', mask, 16), ('ditherPixels', dither, 8)]:
            print('export const ' + name + '=new Uint8Array([', file=stream)
            for i in range(0, len(data), width):
                print('  ' + ','.join(map(str, data[i:i+width])) + ',', file=stream)
            print('])', file=stream)
