"""Extract both Tyrant claw passes and the higher-tier ground flash."""
from hashlib import sha256
from struct import pack, unpack_from
from export import Image, UnityPy, decode, export_args, json, out, package_records, rig, shader_program, texture2ddecoder
from effect_mesh import effect_pose, effect_geometry
from level_up import particle_layer
from skill_actions import Action, EFFECT, integer, text

# Action, material animation and the two mobile prefab tiers.
swings = [('38c5c758ea1cf8b3', '242f908a36e4f8de', 'f24a0440a0d4a91b', '0548ec06371c424d'),
          ('eea2c4f53cdd9008', '5cbbb2dbce047a13', 'babc0291283fdb86', '35b307e5c700dc21')]
mesh = 'f9d719480bf5cac3'
materials = {'edge': '4feb5c047da838c9', 'trail': '60c8c6c532ab6600', 'shade': 'a833e6613a67d430'}
shaders = {'edge': '4f2755603d895ebc', 'trail': '2fce6fcf9d120efb'}
halo = 'e592f73017e5b337'
# Texture references are explicit. Detached ETC2A8 streams are visual matches.
sheets = {'edge': ('d2dcc60d00856746', '0e6e1c761c400c00', 'LLW_07_RM'),
          'mask': ('64d17293b6ab98c5', 'ab360cac99297e89', 'LLW_mask_RM'),
          'trail': ('6f1e1f56dd29e8e6', '5ccfac210ea865e0', 'LLW_07_RM_a')}
bones = {'edge': 'xiaolong_zhuazi_03', 'trail': 'xiaolong_zhuazi_01', 'shade': 'p_Drak'}


def extract(apk=None, check=False):
    keys = {mesh, halo, *materials.values(), *shaders.values()}
    for group in swings:
        keys.update(group)
    for tex, pixels, _ in sheets.values():
        keys.update((tex, pixels))
    raw = package_records({'0': keys}, apk)

    def asset(key, kind):
        obj, = UnityPy.load(raw[key]).objects
        assert obj.type.name == kind
        return obj

    shape = asset(mesh, 'Mesh')
    geometry, _ = effect_geometry(shape.read(), vertex_alpha=True)
    assert geometry['name'] == 'xiaolong_zhuazi_01' and len(geometry['index']) == 240
    art = dict(mesh=geometry, swings=[])
    mats = {name: asset(key, 'Material') for name, key in materials.items()}
    for name, key in shaders.items():
        shader, program = shader_program(raw[key])
        assert mats[name].read().m_Shader.path_id == shader
        assert b'texture(_MainTex,' in program
        assert (b'texture(_ColorMaskTex,' in program) == (name == 'edge')
    edge = mats['edge'].read().m_SavedProperties
    art['gain'] = dict(edge.m_Floats)['_Level']
    art['offset'] = round(dict(edge.m_TexEnvs)['_MainTex'].m_Offset.x, 5)
    trail = dict(mats['trail'].read().m_SavedProperties.m_Floats)
    art['cutoff'] = trail['_CutOff']
    art['trailGain'] = trail['_TintColorMultiplier']
    shade = mats['shade'].read().m_SavedProperties
    assert dict(shade.m_TexEnvs)['_MainTex'].m_Texture.path_id == asset(halo, 'Texture2D').path_id
    tint = dict(shade.m_Colors)['_TintColor']
    art['shadeTint'] = [tint.r, tint.g, tint.b, tint.a]
    art['shadeGain'] = dict(shade.m_Floats)['_TintColorMultiplier']

    def prefab(key, number, tier, anim):
        data = raw[key]
        nodes, _ = rig(data)
        table = {n['name']: n for n in nodes.values()}
        assert f'PVPMonster_Darkoppressor_attack_0{number}_LOD{tier}' in table
        objects = list(UnityPy.load(data).objects)
        names = {o.path_id: o.read().m_Name for o in objects if o.type.name == 'GameObject'}

        def component(name, kind):
            obj, = (o for o in objects if o.type.name == kind and
                    names[unpack_from('<q', o.get_raw_data(), 4)[0]] == name)
            return obj

        assert pack('<q', anim.path_id) in component('ani', 'Animation').get_raw_data()
        result = {}
        for label, name in bones.items():
            if tier == 4 and label != 'edge':
                assert name not in table
                continue
            node = table[name]
            pos, rot = effect_pose(nodes, node)
            part = dict(pos=pos.round(6).tolist(), rotation=rot.as_quat().round(6).tolist())
            if label == 'shade':
                renderer = component(name, 'ParticleSystemRenderer')
                ps = component(name, 'ParticleSystem').read()
                assert not ps.looping and ps.simulationSpeed == 1 and ps.scalingMode == 2
                assert ps.InitialModule.startSpeed.scalar == 0
                part.update(particle_layer(ps), delay=round(ps.startDelay.scalar, 5))
            else:
                renderer = component(name, 'MeshRenderer')
                assert pack('<q', shape.path_id) in component(name, 'MeshFilter').get_raw_data()
                assert nodes[node['parent']]['scale'] == [1, 1, 1]
                part['scale'] = [round(v, 6) for v in node['scale']]
            assert pack('<q', mats[label].path_id) in renderer.get_raw_data()
            result[label] = part
        return result

    for number, (action, animation, high, low) in enumerate(swings, 1):
        a = Action(action, raw[action])
        (at, _, effect), = a.events(EFFECT)
        assert at == 0 and text(effect[6]).endswith(f'/PVPMonster_Darkoppressor_attack_0{number}.prefab')
        (start, _, spawn), = a.events(0xb0bf3fe9, {33: 'targetdir'})
        assert start == at and all(a.slots[integer(i, 0)] == 'bullet' for i in (effect[0], effect[1], spawn[0]))
        x, y, forward = unpack_from('<iii', spawn[26])
        dx, dy, dz = unpack_from('<fff', effect[12])
        assert x == y == dx == dy == 0
        anim = asset(animation, 'AnimationClip')
        entry = prefab(high, number, 3, anim)
        assert prefab(low, number, 4, anim) == {'edge': entry['edge']}
        entry['forward'] = round(forward/1000 + dz, 5)
        clip = decode(raw[animation], {}, ui=True)
        assert clip['rate'] == 30 and len(clip['rows']) == (15 if number == 1 else 21)
        # Atk2 also animates two absent objects. Only sample renderers in the prefab.
        for label, uv in [('edge', '_ColorMaskTex_ST'), ('trail', '_MainTex_ST')]:
            columns = [clip['tracks'].index([(bones[label], 'material.'+prop), 'scalar'])
                       for prop in [uv+'.z', *['_TintColor.'+c for c in 'rgba']]]
            entry[label]['rate'] = int(clip['rate'])
            entry[label]['frames'] = [[row[i] for i in columns] for row in clip['rows']]
        art['swings'].append(entry)

    for role, (tex, pixels, name) in sheets.items():
        record = asset(tex, 'Texture2D')
        material = mats['trail' if role == 'trail' else 'edge'].read().m_SavedProperties
        slot = '_ColorMaskTex' if role == 'mask' else '_MainTex'
        assert dict(material.m_TexEnvs)[slot].m_Texture.path_id == record.path_id
        t = record.read()
        assert (t.m_Name, t.m_Width, t.m_Height, t.m_TextureFormat) == (name, 128, 128, 47)
        assert t.m_TextureSettings.m_WrapU == (0 if role == 'edge' else 1)
        assert t.m_StreamData.size == len(raw[pixels]) == 16384
        rgba = texture2ddecoder.decode_etc2a8(raw[pixels], 128, 128)
        image = Image.frombytes('RGBA', (128, 128), rgba, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        file = out/f'tyrant-claw-{role}.png'
        if check:
            with Image.open(file) as saved:
                assert saved.size == image.size and saved.tobytes() == image.tobytes(), str(file)
        else:
            image.save(file)
    sources = {key: sha256(raw[key]).hexdigest() for key in sorted(keys)}
    body = '// Extracted by tools/tyrant_swipes.py from 12.1.1.10.\n'
    for name, value in [('tyrantClaws', art), ('tyrantClawSources', sources)]:
        body += 'export const '+name+'='+json.dumps(value, separators=(',', ':'), allow_nan=False)+'\n'
    file = out/'tyrant-claws.js'
    if check:
        assert file.read_text() == body, str(file)
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    extract(args.apk, args.check)
