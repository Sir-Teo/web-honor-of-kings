"""Export the fangyuta hit particles from both 12.1.1.10 mobile prefabs."""
from struct import unpack_from
from export import Image, UnityPy, json, out, source, sources, texture2ddecoder
from level_up import particle_layer, gradient_keys


def layer(name, renderer, particle):
    material, meta, pixels, width, fmt = {
        'glow': ('26fcf3fcf4f3c1c1', '5f3931db2d11eb77', '13cdbe66e15721f0', 128, 47),
        'lightning': ('ce63a768dcf7d551', '1bb1411fa968f2a0', 'd2849fcc4099eacd', 256, 45),
    }[name]
    key = 'tower-hit-' + name
    mat, = UnityPy.load(source(key+'/material', material)).objects
    tex, = UnityPy.load(source(key+'/texture', meta)).objects
    assert mat.path_id == unpack_from('<q', renderer, 124)[0]
    props = mat.read().m_SavedProperties
    assert tex.path_id == dict(props.m_TexEnvs)['_MainTex'].m_Texture.m_PathID
    tint = dict(props.m_Colors)['_TintColor']
    gain = dict(props.m_Floats)['_TintColorMultiplier']
    record = tex.read()
    assert (record.m_Width, record.m_Height, record.m_TextureFormat) == (width, width, fmt)
    file = key + '.png'
    raw = source(file, pixels)
    assert len(raw) == record.m_CompleteImageSize == record.m_StreamData.size
    sources[file]['match'] = 'visual'
    decode = texture2ddecoder.decode_etc2a8 if fmt == 47 else texture2ddecoder.decode_etc2
    image = Image.frombytes('RGBA', (width, width), decode(raw, width, width), 'raw', 'BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)

    p = particle
    burst, = p.EmissionModule.m_Bursts
    assert (burst.time, burst.countCurve.scalar, burst.cycleCount, burst.probability) == (0, 1, 1, 1)
    assert (p.startDelay.scalar, p.simulationSpeed, p.InitialModule.startSpeed.scalar) == (0, 1, 0)
    if name == 'glow':
        assert p.EmissionModule.rateOverTime.scalar == 0 and not p.UVModule.enabled
        data = particle_layer(p)
    else:
        uv, init = p.UVModule, p.InitialModule
        assert not p.SizeModule.enabled and uv.enabled and uv.startFrame.scalar == 0
        assert (uv.tilesX, uv.tilesY, uv.cycles, uv.animationType) == (4, 4, 1, 0)
        assert [(f.time, f.value, f.inSlope, f.outSlope) for f in uv.frameOverTime.maxCurve.m_Curve] == [
            (0, 0, 1, 1), (1, 1, 1, 1)]
        assert init.startLifetime.minMaxState == init.startSize.minMaxState == 3
        data = dict(gradient_keys(p), tiles=uv.tilesX,
                    duration=round(p.lengthInSec, 4), rate=p.EmissionModule.rateOverTime.scalar,
                    life=round(init.startLifetime.scalar, 4), minLife=round(init.startLifetime.minScalar, 4),
                    size=round(init.startSize.scalar, 4), minSize=round(init.startSize.minScalar, 4))
    data['tint'] = [round(getattr(tint, c)*gain, 6) for c in 'rgb'] + [round(tint.a, 6)]
    return data


def export_tower_hit():
    layers = {}
    for lod, key in [(3, '6ea055cfbc37425b'), (4, 'd1ecd4bf23de10a8')]:
        objects = list(UnityPy.load(source('tower-hit/lod'+str(lod), key)).objects)
        names = {o.path_id:o.read().m_Name for o in objects if o.type.name == 'GameObject'}
        assert f'fangyuta_hit_01_LOD{lod}' in names.values()
        def components(kind):
            return {names[unpack_from('<q', o.get_raw_data(), 4)[0]]:o
                    for o in objects if o.type.name == kind}
        renderers = components('ParticleSystemRenderer')
        emitters = components('ParticleSystem')
        assert set(emitters) == ({'andi1 (1)', 'lightning'} if lod == 3 else {'andi1 (1)'})
        for label, emitter in emitters.items():
            name = 'lightning' if label == 'lightning' else 'glow'
            data = layer(name, renderers[label].get_raw_data(), emitter.read())
            assert layers.setdefault(name, data) == data
    (out/'tower-hit.json').write_text(json.dumps(layers, separators=(',', ':'), allow_nan=False)+'\n')
