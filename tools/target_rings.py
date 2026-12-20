"""Read the APK normal and precision targeting prefabs."""
from struct import pack, unpack_from
from export import source, sources, out, rig, json, texture2ddecoder, Image
from effect_mesh import effect_mesh

# Each pair is the normal then precise prefab, material and texture record.
pairs = {
    'Character': ('45aee0e2b7825c24 87c7d99b3569effb 29438f62db9d4934',
                  '1b3ceb526935de66 b74a3fba05534b8e d9dcff8e2b8b9f28'),
    'Minion': ('f7b0ca8c4546ef83 5455626346b12087 e15b414f9398338a',
               '9118175ba304cb0a e3fe3914d1c43723 da182cb148a69afc'),
    'Orchin': ('cb09a5aeb9578bbc 09e7ee707b590aee e15b414f9398338a',
               'f693a433e41b6f1e 819c0fda33f59a57 da182cb148a69afc'),
    'Buff': ('86c2904dd4cf824c 2c472b2bfe2d6e66 27d9231c95e9df96',
             'b9f3350d4bdf3820 52ca1cc980157221 23bf23ac916a57f9'),
    'Boss': ('02d9d01850704f04 dd15e46aaf51301c 92fa8592409e1698',
             'c01ef146d2f9d160 93d23611e1f37c9b b7dfe9c885a8c25a'),
    'Tower': ('6e858b68bc087f79 1229e93a804bbbfc 2418866cb65ac0b5',
              '8f0bb2fd3d1c9137 f558506c8732f052 feb98e9dacd84ee0'),
    'ShuiJing': ('33e84b99814eba10 4630c0191486ab77 b53db96ac7c61964',
                 'fe719ddcacafe4ac 15cf30e467db027c 0d4de00f3f0d2d5b')
}


def export_target_rings():
    styles = {}
    for name, variants in pairs.items():
        styles[name] = {}
        for mode, prefix, keys in zip(('normal','precise'),('PuTong','JingZhun'),variants):
            prefab, material, image = keys.split()
            path = 'target/'+name+'/'+mode
            mesh = effect_mesh(path,prefab,'eccaed183e1f4795',material,image)
            nodes,_ = rig(source(path+'/prefab',prefab))
            assert any(n['name']==f'5V5_VFX_{prefix}SuoDi_{name}_01_low' for n in nodes.values())
            scale = next(n['scale'] for n in nodes.values() if n['name']=='glow')
            mat = source(path+'/Material',material)
            def read(prop,fmt):
                start = mat.index(pack('<I',len(prop))+prop)+4+len(prop)
                return unpack_from(fmt,mat,(start+3)&~3)
            styles[name][mode] = dict(scale=scale,tint=read(b'_TintColor','<4f'),
                                      multiplier=read(b'_TintColorMultiplier','<f')[0])
    (out/'target-rings.json').write_text(json.dumps(dict(mesh=mesh,styles=styles),indent=2)+'\n')
    # Two visually matched 256x256 ETC2 masks shared across target sizes.
    for mode,key in [('normal','87ccaf3e75cda771'),('precise','deed19514c90a7d8')]:
        file='target-'+mode+'.png'
        pixels=texture2ddecoder.decode_etc2a8(source(file,key),256,256)
        Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='visual'


def indicator_material(material, texture):
    """Verify both the GLES expression and the serialized RGB blend factors."""
    from export import hero_program
    shader, code = hero_program('range-indicator/shader', '3fe33e470d7dea20')
    raw = source('range-indicator/shader', '3fe33e470d7dea20')
    # SerializedShaderRTBlendState for target 0, One / OneMinusSrcAlpha.
    assert unpack_from('<f', raw, 2320)[0] == 1 and unpack_from('<f', raw, 2340)[0] == 10
    for statement in (b'_TintColor * vec4(_TintColorMul)', b'vs_COLOR0 = u_xlat16_0 * in_COLOR0',
                      b'SV_Target0.xyz = u_xlat16_0.www * u_xlat16_0.xyz',
                      b'_Blend * (-u_xlat16_0.w) + u_xlat16_0.w',
                      b'SV_Target0.w = u_xlat16_2 * _FadeFactor'):
        assert statement in code
    m = material.read()
    assert m.m_Shader.path_id == shader
    props = m.m_SavedProperties
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == texture.path_id
    t = texture.read()
    sampler = t.m_TextureSettings
    assert t.m_MipCount == 1 and sampler.m_FilterMode == 1
    assert sampler.m_WrapU == sampler.m_WrapV == 0
    values = dict(props.m_Floats)
    assert values['_FadeFactor'] == 1 and values['_IsCullPart'] == values['_CullOff'] == 0
    tint = dict(props.m_Colors)['_TintColor']
    gain = values['_TintColorMul']
    assert (tint.r, tint.g, tint.b) in ((.5, .5, .5), (1, 0, 0))
    return dict(tint=[v*gain for v in (tint.r,tint.g,tint.b)], alpha=tint.a*gain,
                blend=values['_Blend'])


def export_attack_range():
    """Read each Auto_attack emitter and compare the two mobile prefabs."""
    from export import UnityPy
    from effect_mesh import effect_geometry
    result = {}
    for level, key in [(3, 'c1cf81f5739a61c3'), (4, '94179c134611ea1a')]:
        data = source(f'attack-range/LOD{level}', key)
        objects = list(UnityPy.load(data).objects)
        names = {o.path_id:o.read().m_Name for o in objects if o.type.name == 'GameObject'}
        assert f'Auto_attack_01A_LOD{level}' in names.values()

        def components(kind):
            return {names[unpack_from('<q', o.get_raw_data(), 4)[0]]:o
                    for o in objects if o.type.name == kind}

        systems = components('ParticleSystem')
        renderers = components('ParticleSystemRenderer')
        for name, owner, mesh, mat, tex, width, stream in [
            ('full', 'warning_r_01', 'df4705b52d9ca1be', 'e7db06b05566b902',
             '8611d3f6d46136f4', 128, '2ac2eb6778343896'),
            ('front', 'warning_r_01 (1)', '5e835c230c91386b', '38ef251d2a2bd458',
             'dad3411888a4314a', 32, '8026310ed2a703a5')
        ]:
            def read_object(kind, ref):
                raw = source(f'attack-range/{name}/{kind}', ref)
                return next(o for o in UnityPy.load(raw).objects if o.type.name == kind)

            geometry = read_object('Mesh', mesh)
            material = read_object('Material', mat)
            image = read_object('Texture2D', tex)
            renderer = renderers[owner].get_raw_data()
            assert all(pack('<q', o.path_id) in renderer for o in (geometry, material))
            mix = indicator_material(material, image)
            p = systems[owner].read()
            init = p.InitialModule
            assert init.maxNumParticles == 1 and init.startSpeed.scalar == 0
            assert not p.ColorModule.enabled and not p.SizeModule.enabled
            assert init.startLifetime.scalar >= 10000 and init.startRotation.scalar == 0
            color = init.startColor.maxColor
            part, _ = effect_geometry(geometry.read())
            assert color.a == 1
            layer = dict(mesh=part, size=init.startSize.scalar,
                         color=[color.r, color.g, color.b], material=mix)
            if level == 4:
                assert layer == result[name]
                continue
            result[name] = layer
            texture = image.read()
            assert (texture.m_Width, texture.m_Height, texture.m_TextureFormat) == (width, width, 47)
            # Visual matches. The 128px strip has an identical red counterpart.
            file = 'attack-range-' + name + '.png'
            raw = source(file, stream)
            assert len(raw) == texture.m_StreamData.size == width*width
            pixels = texture2ddecoder.decode_etc2a8(raw, width, width)
            img = Image.frombytes('RGBA', (width, width), pixels, 'raw', 'BGRA')
            img.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
            sources[file].update(match='visual', texture=texture.m_Name)
    (out/'attack-range.json').write_text(json.dumps(result, separators=(',', ':'))+'\n')

