"""Extract Angela's contact emitters and the full Burning mark from 12.1.1.10."""
from hashlib import sha256
from struct import unpack_from
from export import Image, UnityPy, export_args, json, out, package_records, shader_program
from bow_impacts import extent, particle_image
from level_up import gradient_keys, size_keys
from skill_actions import Action, EFFECT, text
from winter_particles import properties

# The renderer links identify materials and textures. Match the detached
# pixel streams by dimensions, compression, tile layout and appearance.
materials = {
    'star': ('439a089db13ec30a','77940f9ec552fc40','373ad59805556438','bow-hit-star'),
    'fire': ('b1ddc626c35fbd4b','98e862fc0a060d4d','a1f53b96d3b2511c','flame-hit'),
    'low': ('689626bb7ad34ad0','6032208372c9d8e5','6acd355338e593cd','fire-pulse'),
    'rim': ('aa8f602db8395d47','8d92086eff3f2a27','a6b0bbdef4fde5cd','burning-rim')
}
prefabs = {
    'MeiLin_fly_hurt': ('ad02c14c5f9f9889','08f18fe4da837afa'),
    'MeiLin_hurt01': ('3ec14ed9ac258699','b658bddfa40cbe2e'),
    'MeiLin_hurt_spell03': ('5e3cdcdecc9c5019','6370c4e6518d1987'),
    'Anqila_buff_10': ('af64a0ad1dec3fc9','0dc029553f665c89')
}
contacts = [
    ('ff8991604dcd7e31','Attack_Hit','meilin_hurt01'),
    ('820bcbe4705acd79','Skill_A_Hit','meilin_fly_hurt'),
    ('ad0fa568df9fe29e','Skill_B_Hit_2','meilin_hurt01'),
    ('0aa8a68178911b10','Skill_C_Hit','meilin_hurt_spell03')
]
mask, shader = '948cb6540627db34','4f2755603d895ebc'


def export_hits(apk=None, check=False):
    keys = {k for row in materials.values() for k in row[:3]} | {k for row in prefabs.values() for k in row}
    keys.update(k for k, _, _ in contacts)
    keys.update([mask, shader])
    data = package_records({'0':keys}, apk)
    lifts, maps, pictures = [], {}, {}
    for k, cue, prefab in contacts:
        action = Action(k, data[k])
        hits = [p for t, _, p in action.events(EFFECT, selectors=True)
                if t == 0 and text(p[6]) == 'prefab_skill_effects/hero_skill_effects/142_caiwenji/'+prefab]
        hit, = hits
        assert any(t == 0 and text(p[1]) == 'Play_MeiLin_'+cue for t, _, p in action.events(0x6f3713b9, selectors=True))
        assert int.from_bytes(hit[1], 'little') == 1
        lifts.append(unpack_from('<f', hit[12], 4)[0])
        if cue.startswith('Skill'):
            assert action.duration == 3000

    def one(key):
        obj, = UnityPy.load(data[key]).objects
        return obj

    for name, (mat, tex, pixels, file) in materials.items():
        obj, image = one(mat), one(tex)
        m, record = obj.read(), image.read()
        props = m.m_SavedProperties
        env = dict(props.m_TexEnvs)
        assert env['_MainTex'].m_Texture.path_id == image.path_id
        pictures[file] = particle_image(record, data[pixels])
        tint = dict(props.m_Colors)['_TintColor']
        if name == 'rim':
            sid, code = shader_program(data[shader])
            assert m.m_Shader.path_id == sid and b'texture(_ColorMaskTex' in code and b'vec4(_Level)' in code
            assert env['_ColorMaskTex'].m_Texture.path_id == one(mask).path_id
            gain = dict(props.m_Floats)['_Level']
        else:
            gain = dict(props.m_Floats)['_TintColorMultiplier']
        maps[obj.path_id] = (name, [getattr(tint, c)*gain for c in 'rgba'])

    def layer(parts, owner):
        raw = parts[owner,'ParticleSystemRenderer'].get_raw_data()
        name, tint = maps[unpack_from('<q',raw,124)[0]]
        p = parts[owner,'ParticleSystem'].read()
        i, uv = p.InitialModule, p.UVModule
        assert not p.startDelay.scalar and not i.gravityModifier.scalar and not i.startColor.minMaxState
        assert not p.EmissionModule.rateOverTime.scalar
        burst, = p.EmissionModule.m_Bursts
        assert burst.time == 0 and burst.cycleCount == burst.probability == 1
        color = [getattr(i.startColor.maxColor, c)*tint[n] for n,c in enumerate('rgba')]
        if name == 'rim':
            pos = parts[owner,'Transform'].read().m_LocalPosition
            assert (round(pos.x,2),round(pos.y,2)) == (.8,2.2)
            assert not p.RotationModule.enabled and not i.startRotation.scalar and not i.startSpeed.scalar
            return dict(size=round(i.startSize.scalar,4), alpha=round(color[3],4), rgb=color[:3])
        result = dict(map=name, count=extent(burst.countCurve), size=extent(i.startSize), rotation=extent(i.startRotation),
                      life=[round(x/p.simulationSpeed,5) for x in extent(i.startLifetime)],
                      width=size_keys(p.SizeModule.curve,1))
        if name == 'star':
            assert not p.ColorModule.enabled and not i.startSpeed.scalar
            return dict(**result, color=[[0,*color[:3]]], opacity=[[0,color[3]]])
        c, shape = p.ClampVelocityModule, p.ShapeModule
        assert shape.enabled and shape.type == 4 and shape.angle == 90
        assert c.enabled and not c.separateAxis and not c.magnitude.minMaxState
        assert uv.enabled and uv.cycles == 1 and not uv.startFrame.scalar
        assert tint == [1]*4 and p.simulationSpeed == 1
        return dict(**result, **gradient_keys(p), cols=uv.tilesX, rows=uv.tilesY,
                    tiles=size_keys(uv.frameOverTime,1), speed=extent(i.startSpeed),
                    radius=shape.radius.value, limit=c.magnitude.scalar, damp=c.dampen)

    def tier(level):
        sets = []
        for name, pair in prefabs.items():
            parts = properties(list(UnityPy.load(data[pair[level]]).objects))
            assert (name+'_LOD'+str(3+level),'Transform') in parts
            sets.append(parts)
        fly, basic, beam, mark = sets
        fire = layer(basic,'fire_01')
        other = layer(beam,'fire_01')
        assert dict(other, color=fire['color']) == fire
        result = dict(fire=fire, star=layer(fly,'xing_01'), rim=layer(mark,'huan'))
        if level:
            result['beamColor'] = other['color']
        else:
            assert other == fire
        if ('fire_01','ParticleSystem') in fly:
            result['burst'] = layer(fly,'fire_01')
        return result

    high, low = tier(0), tier(1)
    assert high['rim'] == low['rim'] and high['star'] == low['star'] and 'burst' not in high
    art = dict(height=lifts, star=high['star'], rim=high['rim'], fire=high['fire'], low=low['fire'],
               beamColor=low['beamColor'], burst=low['burst'])
    body = '// Extracted by tools/flame_hits.py from 12.1.1.10.\n'
    for name, obj in [('flameHits',art), ('flameHitSources',{k:sha256(data[k]).hexdigest() for k in sorted(keys)})]:
        body += 'export const '+name+'='+json.dumps(obj, separators=(',',':'), allow_nan=False)+'\n'
    module = out/'flame-hits.js'
    if check:
        assert module.read_text() == body, str(module)
    else:
        module.write_text(body)
    for file, image in pictures.items():
        path = out/(file+'.png')
        if check or file in ('bow-hit-star','fire-pulse'):
            with Image.open(path) as saved:
                assert saved.size == image.size and saved.convert('RGBA').tobytes() == image.convert('RGBA').tobytes(), file
        else:
            image.save(path)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_hits(args.apk, args.check)
