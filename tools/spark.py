"""Extract Spark's animated link and the shared impact glow in both mobile tiers."""
from hashlib import sha256
from apk_fields import components
from export import Image, UnityPy, export_args, json, out, package_records, texture2ddecoder
from level_up import particle_layer, size_keys
from UnityPy.export.Texture2DConverter import astc
from unpack import values

# The detached ETC2A8 stream is a visual match for the six-frame sheet.
keys = dict(schema='7e9a5d098c1ae3fa', line3='78c7eb34aa541a69', line4='583fdd004af1743c',
            hit3='369bb4b4a4bcf1ed', hit4='141fd50f06d26465', material='455ab97777f336af',
            texture='d796fac7e57c413d', pixels='e978839d9b6b3bf5',
            burst='4a44fa9f587902c6', sheet='41a958f2334ef117', arcs='e515fabf97aa96aa')


def line_art(line, material):
    renderer = line['LineRenderer'][1]
    anim = line['MonoBehaviour'][1]
    assert renderer['m_Materials'][0]['m_PathID'] == material.path_id
    assert not anim['m_bLoop'] and not anim['m_nStartFrame']
    params = renderer['m_Parameters']
    assert not params['alignment'] and not params['textureMode']
    gradient = params['colorGradient']
    assert all(gradient['key'+str(i)]['a'] == 1 for i in range(gradient['m_NumAlphaKeys']))
    colors = [[gradient['ctime'+str(i)]/65535, *(gradient['key'+str(i)][c] for c in 'rgb')]
              for i in range(gradient['m_NumColorKeys'])]
    width = [[k['time'], *(params['widthMultiplier']*k[c] for c in ('value','inSlope','outSlope'))]
             for k in params['widthCurve']['m_Curve']]
    art = dict(delay=anim['m_fDelayTime'], fps=anim['m_fFps'], frames=anim['m_nFrameCount'],
               columns=anim['m_nTilingX'], rows=anim['m_nTilingY'], color=colors, width=width)
    assert art['frames'] == art['columns']*art['rows']
    return art


def export_spark(apk=None, check=False):
    raw = package_records({'0': set(keys.values())}, apk)
    data = {name: raw[key] for name, key in keys.items()}
    schema = {name: bytes(blob) for name, blob in values(data['schema'])}
    material, = UnityPy.load(data['material']).objects
    texture, = UnityPy.load(data['texture']).objects
    props = material.read().m_SavedProperties
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == texture.path_id
    tex = texture.read()
    assert (tex.m_Name, tex.m_Width, tex.m_Height, tex.m_TextureFormat) == ('shandian_bo_0016', 256, 256, 47)
    assert len(data['pixels']) == tex.m_CompleteImageSize == 65536
    result = {}
    def parts(key, suffix):
        objects = UnityPy.load(data[key]).objects
        return {obj.type.name: (obj, fields) for path, obj, fields in components(objects, schema)
                if path.endswith(suffix)}

    for tier in ('3', '4'):
        line = parts('line'+tier, '/lianjie3')
        hit = parts('hit'+tier, '/glow_01 (2)')['ParticleSystem'][0].read()
        art = dict(**line_art(line, material), glow=particle_layer(hit))
        assert result.setdefault('sparkArt', art) == art
    # Only LOD3 has the two small circular discharges. Its detached
    # ASTC stream is a visual match for the 3 by 3 lightning sequence.
    burst, = UnityPy.load(data['burst']).objects
    sheet, = UnityPy.load(data['sheet']).objects
    assert dict(burst.read().m_SavedProperties.m_TexEnvs)['_MainTex'].m_Texture.path_id == sheet.path_id
    ref = sheet.read()
    assert (ref.m_Name, ref.m_Width, ref.m_Height, ref.m_TextureFormat) == ('shandian_CPxs_zxs_004', 128, 128, 50)
    assert len(data['arcs']) == ref.m_CompleteImageSize == 7744
    assert not parts('hit4', '/line (2)')
    layer = parts('hit3', '/line (2)')
    assert layer['ParticleSystemRenderer'][1]['m_Materials'][0]['m_PathID'] == burst.path_id
    scale = layer['Transform'][1]['m_LocalScale']['x']
    p = layer['ParticleSystem'][0].read()
    init, uv, emission = p.InitialModule, p.UVModule, p.EmissionModule
    assert p.simulationSpeed == 1 and p.scalingMode == 0 and not p.startDelay.scalar
    assert uv.enabled and not uv.startFrame.minMaxState and uv.cycles == 1 and not uv.animationType
    assert not emission.rateOverTime.scalar and all(b.countCurve.scalar == 1 for b in emission.m_Bursts)
    assert init.startSize.minScalar == init.startSize.scalar
    result['sparkArt']['burst'] = dict(
        size=scale*init.startSize.scalar, radius=scale*p.ShapeModule.radius.value,
        delays=[b.time for b in emission.m_Bursts], life=[init.startLifetime.minScalar, init.startLifetime.scalar],
        angle=[init.startRotation.minScalar, init.startRotation.scalar],
        tint=[[getattr(c, k) for k in 'rgba'] for c in (init.startColor.minColor, init.startColor.maxColor)],
        start=uv.startFrame.scalar, frames=size_keys(uv.frameOverTime, 1), columns=uv.tilesX, rows=uv.tilesY)
    result['sparkSources'] = {key: sha256(raw[key]).hexdigest() for key in keys.values()}
    body = '// Extracted by tools/spark.py from 12.1.1.10.\n'
    for name, value in result.items():
        body += 'export const '+name+'='+json.dumps(value, separators=(',', ':'))+'\n'
    module = out/'spark.js'
    rgba = texture2ddecoder.decode_etc2a8(data['pixels'], 256, 256)
    image = Image.frombytes('RGBA', (256, 256), rgba, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    arcs = astc(data['arcs'], 128, 128, (6, 6)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    if check:
        assert module.read_text() == body, str(module)
    else:
        module.write_text(body)
    for file, pixels in [(out/'spark-line.png', image), (out/'spark-impact.png', arcs)]:
        if check:
            with Image.open(file) as saved:
                assert saved.size == pixels.size and saved.tobytes() == pixels.tobytes(), str(file)
        else:
            pixels.save(file)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_spark(args.apk, args.check)
