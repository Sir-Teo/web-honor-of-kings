"""APK hurt materials and the detached 128x128 ETC2 surface streams."""
from struct import pack
import re
from export import source, texture, sources, UnityPy, hero_program, out, json


def export_control_surfaces():
    # Hero_Hurt materials reference the maps as dissolve textures. All three
    # battle body programs have the same _EffectTex sampling sequence.
    for label,key in [('hero-outline/shader','6da128789fa09866'),('hero-light/shader','81a872d233f8a584'),
                      ('hero-light/wing-shader','c80007369abf3adf')]:
        _,program=hero_program(label,key)
        assert b'.zw = in_TEXCOORD0.xy;' in program
        uv=re.search(rb'(\w+\.xy) = vs_TEXCOORD0.zw \+ vs_TEXCOORD0.zw;',program)
        sample=re.search(rb'(\w+\.xyz) = texture\(_EffectTex, '+re.escape(uv[1])+rb'\).xyz;',program[uv.start():])
        assert program.count(b' * '+sample[1]+b';',uv.start(),uv.start()+250)==2
        assert b'_EffectTexScale' in program and b'_EffectFactor' in program
        if b'_LightTex' in program:
            # Reflections and emission contribute to the skin before
            # blending the mineral lit only by the incident light.
            assert program.index(b'textureLod(_HeroMatCup,') < uv.start()
            assert b'u_xlat16_5.xyz * '+sample[1]+b';' in program[uv.start():uv.start()+250]
            assert b'vec3(_EffectFactor)' in program[uv.start():uv.start()+550]
    style=dict(tiles=2)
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
        record, = UnityPy.load(tex).objects
        ref = record.path_id
        assert pack('<q', ref) in mat
        image=record.read()
        settings=image.m_TextureSettings
        assert (settings.m_WrapU,settings.m_WrapV,settings.m_FilterMode,image.m_MipCount)==(0,0,1,1)
        obj,=UnityPy.load(mat).objects
        props=obj.read(check_read=False).m_SavedProperties
        assert dict(props.m_TexEnvs)['_DissolveTex'].m_Texture.path_id==ref
        if name == 'stone':
            floats=dict(props.m_Floats)
            assert floats['_EffectTexScale']==1
            style['stone']=round(floats['_EffectFactor'],5)
        texture(prefix + '.png', stream, 128, 128)
        sources[prefix + '.png']['match'] = 'visual'
    (out/'control-style.js').write_text('export const controlStyle='+json.dumps(style,separators=(',',':'))+'\n')


def export_control_particles():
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
