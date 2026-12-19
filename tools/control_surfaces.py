"""APK hurt materials and the detached 128x128 ETC2 surface streams."""
from struct import pack, unpack_from
from export import source, texture, sources, UnityPy


def export_control_surfaces():
    # Material -> texture records are exact references. The detached .resS
    # streams are selected visually from the 8192-byte ETC2 candidates.
    for name, effect, material, record, stream in [
        ('stone', 'Shihua', '0b747a47f91a52a9', '52e1730a0051e156', '5063ded002d7824a'),
        ('ice', 'BingDong', '8c1bd8cb5e11b3a4', '2cc34858be3eea8c', 'caa7cefcd834cdba'),
    ]:
        prefix = 'control-' + name
        mat = source(prefix + '/Material', material)
        tex = source(prefix + '/Texture2D', record)
        assert ('Hero_Hurt_' + effect).encode() in mat
        assert ('hero_' + effect.lower()).encode() in tex.lower()
        assert pack('<III', 128, 128, 8192) in tex
        assert pack('<i', 45) in tex[176:208]
        ref = next(o.path_id for o in UnityPy.load(tex).objects if o.type.name == 'Texture2D')
        assert pack('<q', ref) in mat
        if name == 'stone':
            pos = (mat.index(b'_EffectFactor') + len('_EffectFactor') + 3) & ~3
            assert round(unpack_from('<f', mat, pos)[0], 2) == .85
        texture(prefix + '.png', stream, 128, 128)
        sources[prefix + '.png']['match'] = 'visual'


def export_control_particles():
    from export import out, json
    prefab = source('stun/prefab', '2985a5abdb1edfc1')
    mat = source('stun/Material', '9f4d781b6d04e8a9')
    tex = source('stun/Texture2D', '4955d854bb9447cb')
    material = next(o for o in UnityPy.load(mat).objects if o.type.name == 'Material')
    image = next(o for o in UnityPy.load(tex).objects if o.type.name == 'Texture2D')
    assert pack('<q', material.path_id) in prefab and pack('<q', image.path_id) in mat
    assert image.read().m_Name == 'FX_add_04'
    p = next(o.read() for o in UnityPy.load(prefab).objects if o.type.name == 'ParticleSystem')
    assert p.RotationModule.enabled and not p.InitialModule.startSpeed.scalar
    tint = p.InitialModule.startColor.maxColor
    # The custom UV component selects from a 3x3 atlas. The extracted
    # ETC2 sheet and the two cells are matched visually.
    texture('control-particles.png', 'bccd4d87ae1cfae1', 256, 256)
    sources['control-particles.png']['match'] = 'visual'
    data = dict(size=p.InitialModule.startSize.scalar, speed=p.RotationModule.curve.scalar,
                tint=[round(x*255) for x in (tint.r,tint.g,tint.b)],
                stun=[86, 1, 83, 83], silence=[1, 1, 83, 83])
    (out/'control-particles.json').write_text(json.dumps(data)+'\n')
