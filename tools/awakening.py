"""Extract the Tempest Dragon strike and its two secondary bursts."""
from hashlib import sha256
from apk_fields import components
from export import Image, UnityPy, export_args, json, out, package_records, texture2ddecoder
from level_up import gradient_keys, size_keys
from unpack import values

# Both mobile prefabs share Spark's six-cell material. The separate
# nine-cell ETC2A8 impact stream is a visual match for shandian_bo_0017a.
keys = dict(schema='7e9a5d098c1ae3fa', high='5076c39d02a7bf3d', eco='a65d413d34209950',
            bolt='455ab97777f336af', sheet='d796fac7e57c413d', fork='bbddfe20098ba58d',
            atlas='715cb37e834d566d', pixels='908c2b64424ebccb')


def export_awakening(apk=None, check=False):
    raw = package_records({'0': set(keys.values())}, apk)
    data = {name: raw[key] for name, key in keys.items()}
    schema = {name: bytes(blob) for name, blob in values(data['schema'])}

    def layer(parts, kind, sheet, name):
        transform = parts['Transform'][1]
        scale = transform['m_LocalScale']['x']
        p = parts['ParticleSystem'][0].read()
        renderer = parts['ParticleSystemRenderer'][1]
        material, = UnityPy.load(data[kind]).objects
        texture, = UnityPy.load(data[sheet]).objects
        assert renderer['m_Materials'][0]['m_PathID'] == material.path_id
        assert renderer['m_RenderMode'] == 1
        props = material.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == texture.path_id
        tex = texture.read()
        assert (tex.m_Name, tex.m_Width, tex.m_Height, tex.m_TextureFormat) == (name, 256, 256, 47)
        assert len(data['pixels']) == tex.m_CompleteImageSize == 65536
        i, uv, emission = p.InitialModule, p.UVModule, p.EmissionModule
        assert p.simulationSpeed == 1 and not p.startDelay.scalar and not p.moveWithTransform
        assert uv.enabled and not uv.startFrame.minMaxState and uv.cycles == 1 and not uv.animationType
        assert not emission.rateOverTime.minMaxState and all(b.countCurve.scalar == 1 for b in emission.m_Bursts)
        assert p.SizeModule.enabled and not p.SizeModule.separateAxes
        def limits(curve):
            assert curve.minMaxState in (0, 3)
            return [curve.minScalar if curve.minMaxState else curve.scalar, curve.scalar]
        assert p.lengthInSec == 1 and emission.enabled
        result = dict(rate=emission.rateOverTime.scalar, y=transform['m_LocalPosition']['y'], stretch=renderer['m_LengthScale'],
                      delays=[round(b.time, 4) for b in emission.m_Bursts], speed=i.startSpeed.scalar,
                      size=limits(i.startSize), life=[round(t, 4) for t in limits(i.startLifetime)],
                      start=uv.startFrame.scalar, frames=size_keys(uv.frameOverTime, 1),
                      columns=uv.tilesX, rows=uv.tilesY, width=size_keys(p.SizeModule.curve, scale),
                      **gradient_keys(p, separate_start=True))
        if kind == 'fork':
            assert p.ShapeModule.enabled and p.scalingMode == 0
            result.update(angle=limits(i.startRotation), spread=p.ShapeModule.angle,
                          tint=[[getattr(c, k) for k in 'rgba'] for c in (i.startColor.minColor, i.startColor.maxColor)])
        else:
            assert not p.ShapeModule.enabled and scale == 1
        return result

    def prefab(key):
        groups = {}
        for path, obj, fields in components(UnityPy.load(data[key]).objects, schema):
            groups.setdefault(path.split('/')[-1], {})[obj.type.name] = obj, fields
        return dict(bolt=layer(groups['Particle System (1)'], 'bolt', 'sheet', 'shandian_bo_0016'),
                    fork=layer(groups['line (1)'], 'fork', 'atlas', 'shandian_bo_0017a'))

    art = prefab('high')
    assert art == prefab('eco')
    sources = {key: sha256(raw[key]).hexdigest() for key in keys.values()}
    body = '// Extracted by tools/awakening.py from 12.1.1.10.\n'
    for name, value in [('awakeningArt', art), ('awakeningSources', sources)]:
        body += 'export const '+name+'='+json.dumps(value, separators=(',', ':'))+'\n'
    module = out/'awakening.js'
    file = out/'awakening-fork.png'
    rgba = texture2ddecoder.decode_etc2a8(data['pixels'], 256, 256)
    image = Image.frombytes('RGBA', (256, 256), rgba, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    if check:
        assert module.read_text() == body, str(module)
        with Image.open(file) as saved:
            assert saved.size == image.size and saved.tobytes() == image.tobytes(), str(file)
    else:
        module.write_text(body)
        image.save(file)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_awakening(args.apk, args.check)
