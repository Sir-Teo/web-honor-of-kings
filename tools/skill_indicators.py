"""Read the 12.1.1.10 self-cast, radial and target-range indicators."""
from struct import pack, unpack_from

from effect_mesh import effect_geometry
from export import Image, UnityPy, json, out, source, sources, texture2ddecoder
from level_up import gradient_keys, particle_layer


def export_skill_indicators():
    def obj(kind, key):
        data = source('skill-indicator/' + key, key)
        return next(o for o in UnityPy.load(data).objects if o.type.name == kind)

    filled = obj('Mesh', '87954a4ab54b925e')
    ring = obj('Mesh', 'df4705b52d9ca1be')
    blue = obj('Material', '6215e7d5b0132228')
    red = obj('Material', '911f71a3a366ae30')
    texture = obj('Texture2D', '8611d3f6d46136f4')
    error = obj('Texture2D', '8dfb5156bfc5de44')
    assert filled.read().m_Name == 'xuanzeyuanhuan_van_01m'
    assert ring.read().m_Name == 'xuanzeyuanhuan_van_01'

    def material(m, tex):
        props = m.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == tex.path_id
        color = dict(props.m_Colors)['_TintColor']
        return [color.r, color.g, color.b, color.a]

    def prefab(name, key, geometry, mat):
        data = source('skill-indicator/' + name, key)
        objects = list(UnityPy.load(data).objects)
        names = {o.path_id:o.read().m_Name for o in objects if o.type.name == 'GameObject'}
        assert name in names.values()

        def components(kind):
            return {names[unpack_from('<q', o.get_raw_data(), 4)[0]]:o
                    for o in objects if o.type.name == kind}

        renderers = components('ParticleSystemRenderer')
        systems = {}
        for owner, o in components('ParticleSystem').items():
            renderer = renderers[owner].get_raw_data()
            assert all(pack('<q', ref.path_id) in renderer for ref in (geometry, mat))
            p = o.read()
            assert p.InitialModule.maxNumParticles == 1 and p.InitialModule.startSpeed.scalar == 0
            assert p.startDelay.scalar == 0 and p.simulationSpeed == 1
            burst, = p.EmissionModule.m_Bursts
            assert burst.time == 0 and burst.countCurve.scalar == 1
            systems[owner] = p
        return systems

    def steady(p):
        init = p.InitialModule
        assert not p.SizeModule.enabled and init.startLifetime.scalar == 100000
        if p.ColorModule.enabled:
            keys = gradient_keys(p)
            color, alpha = keys['color'][0][1:], keys['opacity'][0][1]
        else:
            rgb = init.startColor.maxColor
            color, alpha = [rgb.r, rgb.g, rgb.b], rgb.a
        return dict(size=init.startSize.scalar, color=color, alpha=alpha)

    pair = prefab('Auto_self_01A', '5d5fbadf6f4d6dbf', filled, blue)
    base = steady(pair['Particle System'])
    pulse = pair['Particle System (1)']
    assert pulse.looping
    layers = dict(filled=base, pulse=particle_layer(pulse))
    for lod, other, normal in [(3, '23d3685a911629b8', '5d2fc3bf2f01dc45'),
                               (4, 'db22ecc1e92cb3b2', 'e640ffb034d21f1f')]:
        effect, = prefab(f'Auto_other01A_LOD{lod}', other, filled, blue).values()
        assert steady(effect) == base
        primary, = prefab(f'Auto_01A_LOD{lod}', normal, ring, blue).values()
        normal_layer = layers.setdefault('range', steady(primary))
        assert normal_layer == steady(primary)
    warning, = prefab('Auto_01Ared_LOD3', 'a48eb826f68c2a08', ring, red).values()
    layers['error'] = steady(warning)
    geometry, _ = effect_geometry(filled.read(), vertex_alpha=True)
    result = dict(mesh=geometry, layers=layers, blue=material(blue, texture), red=material(red, error))
    (out/'skill-indicators.json').write_text(json.dumps(result, separators=(',', ':'))+'\n')

    # This strip's alpha matches every pixel of the attack-range blue strip.
    t = error.read()
    assert (t.m_Width,t.m_Height,t.m_TextureFormat,t.m_StreamData.size) == (128,128,47,16384)
    file = 'skill-range-red.png'
    pixels = texture2ddecoder.decode_etc2a8(source(file, '72729fcfa008d2b5'), 128, 128)
    img = Image.frombytes('RGBA', (128,128), pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    with Image.open(out/'attack-range-full.png') as blue_mask:
        assert img.getchannel('A').tobytes() == blue_mask.getchannel('A').tobytes()
    img.save(out/file)
    sources[file].update(match='visual', texture=t.m_Name)

