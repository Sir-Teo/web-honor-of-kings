"""Read 12.1.1.10 ice slow snowflakes, freeze effects and Winter Is Here impacts."""
from argparse import ArgumentParser
from hashlib import sha256
from struct import pack, unpack_from
from export import Image, UnityPy, json, out, package_records, texture2ddecoder
from level_up import gradient_keys, particle_layer, size_keys

# Prefab tier, particle owner, Material, Texture2D, detached ETC2 stream, side.
emitters = {
    'flakes': ('snow', 'Lizi02', '7358f55441772d4c', 'a4a298077640eb3f', '77958618c5cb56af', 128),
    'ripple': ('standard', 'quan', '5b6f8291e9af8d8a', '2a5d45d8f838c9fc', 'db1c46ec29dc36ea', 128),
    'spark': ('standard', 'baodian', '45518c4037087f1e', 'ef4289a15d8f5efb', 'e0cff391f20a0964', 128),
    'spark-low': ('low', 'baodian', '88641e725a1d85f3', 'cfe6f15d3d9db723', '00fa9aa85224096e', 256),
    'freeze': ('prison', 'dimian', '9ee07c210c7c5c25', '3575ff73c7fdab7a', '0802c86d5aa97a1e', 128),
    'glint': ('prison', 'guang', '1a86bb20480c961e', 'e1110dc71389d702', '4d9e61887fd2c2db', 64),
}
prefabs = {'snow': '4f483dc57d5b2012', 'standard': '31190e4e43250fc7', 'low': 'c7bd257035967034',
           'prison': '9d5efdf5ef4e5f02', 'prison-low': '46ad51ec943abf83'}


def properties(objects):
    parts = {}
    names = {o.path_id: o.read().m_Name for o in objects if o.type.name == 'GameObject'}
    for o in objects:
        if o.type.name in ('ParticleSystem', 'ParticleSystemRenderer', 'Transform'):
            owner, = unpack_from('<q', o.get_raw_data(), 4)
            parts[names[owner], o.type.name] = o
    return parts


def snow_layer(p, material):
    def bounds(curve):
        assert curve.minMaxState == 3
        return sorted([round(curve.minScalar, 6), round(curve.scalar, 6)])
    i, e, uv = p.InitialModule, p.EmissionModule, p.UVModule
    limit, noise = p.ClampVelocityModule, p.NoiseModule
    assert p.looping and p.moveWithTransform == 1 and not p.startDelay.scalar and p.simulationSpeed == 1
    assert not e.m_Bursts and not e.rateOverTime.minMaxState and not e.rateOverDistance.scalar
    assert uv.enabled and (uv.tilesX, uv.tilesY, uv.mode, uv.animationType) == (2, 2, 0, 0)
    assert limit.enabled and not limit.separateAxis and noise.enabled and noise.octaves == 1
    assert p.ShapeModule.type == 4 and not p.ShapeModule.angle and p.ShapeModule.radius.value < .001
    tint = dict(material.m_Colors)['_TintColor']
    assert tint.r == tint.g == tint.b
    return dict(rate=e.rateOverTime.scalar, limit=i.maxNumParticles, life=bounds(i.startLifetime),
                speed=bounds(i.startSpeed), size=bounds(i.startSize), rotation=bounds(i.startRotation),
                speedLimit=bounds(limit.magnitude), dampen=limit.dampen, frequency=noise.frequency,
                strength=noise.strength.scalar, width=size_keys(p.SizeModule.curve, 1),
                tile=uv.startFrame.scalar, frame=bounds(uv.frameOverTime), cycles=uv.cycles,
                gain=tint.r*dict(material.m_Floats)['_TintColorMultiplier'], **gradient_keys(p))


def freeze_layer(parts, owner, material, props):
    renderer = parts[owner, 'ParticleSystemRenderer']
    assert pack('<q', material.path_id) in renderer.get_raw_data()
    mode = renderer.read(check_read=False).m_RenderMode
    assert mode in (2, 3)  # Horizontal or vertical billboard.
    p = parts[owner, 'ParticleSystem'].read()
    assert not p.looping and not p.startDelay.scalar and p.simulationSpeed == 1
    assert not p.UVModule.enabled and p.InitialModule.maxNumParticles == 1
    burst, = p.EmissionModule.m_Bursts
    assert (burst.time, burst.countCurve.scalar, burst.cycleCount, burst.probability) == (0, 1, 1, 1)
    tint = dict(props.m_Colors)['_TintColor']
    assert tint.r == tint.g == tint.b
    tr = parts[owner, 'Transform'].read()
    # The standard floor inherits the glint's -90 degree X rotation.
    if mode == 2:
        parent = parts['guang', 'Transform'].read()
        assert tr.m_Father.path_id == parts['guang', 'Transform'].path_id
        assert abs(parent.m_LocalRotation.x + 2**-.5) < 1e-6
        lift = parent.m_LocalPosition.y + tr.m_LocalPosition.z
    else:
        lift = tr.m_LocalPosition.y
    return dict(lift=round(lift, 5), speed=p.InitialModule.startSpeed.scalar,
                gain=tint.r, vertical=mode == 3, **particle_layer(p))


def export_winter_particles(sources, apk=None, check=False):
    keys = {'winter/hits/'+name: key for name, key in prefabs.items()}
    for name, (_, _, mat, tex, stream, _) in emitters.items():
        keys['winter/hits/'+name+'/material'] = mat
        keys['winter/hits/'+name+'/texture'] = tex
        keys['winter-'+name+'.png'] = stream
    keys['winter/hits/mesh'] = '6b4a572659fd2ffa'
    records = package_records({'0': set(keys.values())}, apk)
    manifest = {name: dict(key=key, sha256=sha256(records[key]).hexdigest()) for name, key in keys.items()}
    objects = {tier: properties(UnityPy.load(records[k]).objects) for tier, k in prefabs.items()}
    mesh, = UnityPy.load(records[keys['winter/hits/mesh']]).objects
    assert mesh.read().m_Name == 'baodian_CPxs_kx_001'
    layers = {}
    for name, (tier, owner, mat, tex, stream, side) in emitters.items():
        parts = objects[tier]
        material, = UnityPy.load(records[mat]).objects
        image, = UnityPy.load(records[tex]).objects
        renderer = parts[owner, 'ParticleSystemRenderer'].get_raw_data()
        assert pack('<q', material.path_id) in renderer
        props = material.read(check_read=False).m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == image.path_id
        p = parts[owner, 'ParticleSystem'].read()
        if tier == 'prison':
            layer = freeze_layer(parts, owner, material, props)
            if name == 'freeze':
                low = freeze_layer(objects['prison-low'], owner, material, props)
                assert low['width'] == layer['width'] and low['lift'] == layer['lift']
                layers['freeze-low'] = low
        elif tier == 'snow':
            layer = snow_layer(p, props)
        else:
            if owner == 'baodian':
                assert pack('<q', mesh.path_id) in renderer
            burst, = p.EmissionModule.m_Bursts
            assert not p.looping and not p.InitialModule.startSpeed.scalar and p.simulationSpeed == 1
            assert (burst.time, burst.countCurve.scalar, burst.cycleCount, burst.probability) == (0, 1, 1, 1)
            layer = dict(delay=round(p.startDelay.scalar, 5), **particle_layer(p))
            assert layer['delay'] == .28
        if tier != 'prison':
            layer['lift'] = round(parts[owner, 'Transform'].read().m_LocalPosition.y, 5)
        layers[name] = layer
        desc = image.read()
        assert (desc.m_Width, desc.m_Height, desc.m_TextureFormat) == (side, side, 47 if tier == 'snow' else 45)
        assert len(records[stream]) == desc.m_CompleteImageSize
        decode = texture2ddecoder.decode_etc2a8 if tier == 'snow' else texture2ddecoder.decode_etc2
        raw = decode(records[stream], side, side)
        mask = Image.frombytes('RGBA', (side, side), raw, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        if tier != 'snow':
            mask = mask.convert('RGB')
        path = out/('winter-'+name+'.png')
        manifest[path.name]['match'] = 'visual'
        if check:
            with Image.open(path) as saved:
                assert saved.size == mask.size and saved.tobytes() == mask.tobytes(), name
        else:
            mask.save(path, optimize=True)
    body = '// Generated by tools/winter_particles.py\nexport const winterParticles='+json.dumps(
        layers, separators=(',', ':'), allow_nan=False)+'\n'
    path = out/'winter-particles.js'
    if check:
        assert path.read_text() == body
        for name, value in manifest.items():
            assert sources[name] == value, name
    else:
        path.write_text(body)
        sources.update(manifest)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_winter_particles(sources, args.apk, args.check)
    if not args.check:
        path.write_text(json.dumps(sources, indent=2)+'\n')
