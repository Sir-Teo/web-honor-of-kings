"""Read the Legacy lightning link shared by basic attacks and bounces."""
from hashlib import sha256
from apk_fields import components
from export import Image, UnityPy, export_args, json, out, package_records, texture2ddecoder
from spark import line_art
from unpack import values


def export_link(apk=None, check=False):
    keys = ['176af306655c5a7f', '226d12aa70f2d103', '7e9a5d098c1ae3fa',
            'a505adb2d7f5722d', '21d849aed331f107', 'a4f868e4367ef6f3']
    raw = package_records({'0': set(keys)}, apk)
    high, eco, fields, mat, tex, pixels = [raw[k] for k in keys]
    schema = {name: bytes(blob) for name, blob in values(fields)}
    material, = UnityPy.load(mat).objects
    texture, = UnityPy.load(tex).objects
    props = material.read().m_SavedProperties
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == texture.path_id
    tint = dict(props.m_Colors)['_TintColor']
    assert (tint.r, tint.g, tint.b, tint.a, dict(props.m_Floats)['_TintColorMultiplier']) == (.5, .5, .5, 1, 2)
    assert dict(props.m_Floats)['_ZTestMode'] == 8
    ref = texture.read()
    assert ref.m_Name == 'HOK_EF_53701_tex_CPXY_WXL_021'
    assert (ref.m_Width, ref.m_Height, ref.m_TextureFormat) == (512, 512, 47)
    art = []
    for tier, prefab in [(3, high), (4, eco)]:
        path = f'DaSiKong_attack01C_02_LOD{tier}/lianjie3'
        parts = {o.type.name: (o, d) for node, o, d in components(UnityPy.load(prefab).objects, schema)
                 if node == path}
        art.append(line_art(parts, material))
    assert art[0] == art[1] and art[0]['columns'] == 1 and art[0]['frames'] == 8
    assert art[0]['color'][0][1:] == art[0]['color'][1][1:]
    sources = {key: sha256(raw[key]).hexdigest() for key in keys}
    body = '// Extracted by tools/devara_link.py from 12.1.1.10.\n'
    for name, data in [('legacyArt', art[0]), ('legacySources', sources)]:
        body += 'export const '+name+'='+json.dumps(data, separators=(',', ':'))+'\n'
    # Detached ETC2A8 data selected by the eight horizontal lightning
    # frames, their gold tint and the decay of coverage down the sheet.
    assert len(pixels) == ref.m_CompleteImageSize == 512*512
    rgba = texture2ddecoder.decode_etc2a8(pixels, 512, 512)
    image = Image.frombytes('RGBA', (512, 512), rgba, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    module, sheet = out/'devara-link.js', out/'devara-link.png'
    if check:
        assert module.read_text() == body, str(module)
        with Image.open(sheet) as saved:
            assert saved.size == image.size and saved.tobytes() == image.tobytes(), str(sheet)
    else:
        module.write_text(body)
        image.save(sheet)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_link(args.apk, args.check)
