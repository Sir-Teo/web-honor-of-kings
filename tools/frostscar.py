"""Check Frostscar contact and charge tracks and export the hostile ground mark."""
from hashlib import sha256
from struct import pack, unpack_from

from battle_spirit import interval
from effect_mesh import effect_geometry
from export import UnityPy, decode, export_args, json, out, package_records
from level_up import gradient_keys, size_keys
from skill_actions import Action, ATTACH, CONTACT, EFFECT, SHAPE, integer, text
from winter_particles import properties

keys = dict(charge='a7c8730c95455be8', alternate='664264d0348579c3',
            strike='248fc47fb6c7ed4c', variant='e52ee87e17842e95', wave='c061533dd2dcf347',
            green='3e4eefec2c0e1e30', greenLow='ce29a841dc354c13',
            red='82720bf4d0283730', redLow='a0cd18463248ba64',
            mesh='df4705b52d9ca1be', rim='cbfb24b8b93d337b', band='1b7bf9ffa97904e4',
            snow='425f5239d0aa2d04', tiles='96faf4d844885bac')


def actions(data):
    spec = {}
    for name in ('charge', 'alternate'):
        action = Action(keys[name], data[name])
        (start, duration, state), = action.events(0xf671a164)
        assert start == 0 and integer(state[0], 0) == 33
        bones = []
        for at, span, p in action.events(ATTACH):
            assert at == 0 and span == duration and integer(p[0], 0) == 0
            assert text(p[8]).endswith('/BingHenZhiWo_buff_01')
            bones.append(text(p[15]))
        assert bones == ['Bip001 R Hand', 'Bip001 L Hand']
        assert spec.setdefault('hands', bones) == bones
        assert spec.setdefault('glow', duration) == duration
    for name in ('strike', 'variant'):
        action = Action(keys[name], data[name])
        (start, life, place), = action.events(0xb0bf3fe9)
        (at, _, shape), = action.events(SHAPE)
        assert start == at == 0 and action.slots == ['self', 'target', 'bullet']
        assert integer(place[5], 0) == 1 and integer(place[0], 0) == integer(shape[0], 0) == 2
        assert spec.setdefault('radius', integer(shape[11], 0)) == integer(shape[11], 0)
        assert spec.setdefault('field', life) == life == action.duration
        hits = list(action.events(CONTACT))
        assert integer(hits[0][2][75], 0) == 1
        assert [integer(p[88], 0) for _, _, p in hits] in ([913402, 913409, 913419], [913412, 913419])
        for at, span, p in hits:
            # A scan interval as long as the field means one impact, even
            # though the per-target repeat interval is shorter.
            assert at == 0 and span == life == integer(p[4], 0) and integer(p[0], 0) == 2
        effects = set()
        for at, _, p in action.events(EFFECT):
            assert at == 0 and integer(p[0], 0) == 2
            effects.add(text(p[6]).split('/')[-1])
            if 15 in p:
                x, y, z = unpack_from('<fff', p[15])
                assert spec.setdefault('scale', x) == x == y == z
        assert effects == {'BingHenZhiWo_hurt_01', 'zb_jiansu_buff_red', 'zb_jiansu_buff_green'}
    clip = decode(data['wave'], {}, ui=True)
    spec['burst'] = round((len(clip['rows'])-1)*1000/clip['rate'])
    return spec


def export_scar(apk, check):
    files = package_records({'0': set(keys.values())}, apk)
    data = {name: files[key] for name, key in keys.items()}
    spec = actions(data)
    parts = {name: list(UnityPy.load(raw).objects) for name, raw in data.items()
             if name not in ('charge', 'alternate', 'strike', 'variant', 'wave')}

    def uses(owner, name):
        raw = owner.get_raw_data()
        obj, = [o for o in parts[name] if pack('<q', o.path_id) in raw]
        return obj

    art = {}
    for tier in ('', 'Low'):
        assert not any(o.type.name.endswith('Renderer') for o in parts['green'+tier])
        nodes = properties(parts['red'+tier])
        for owner, material, texture in [('huan', 'rim', 'band'), ('Particle System', 'snow', 'tiles')]:
            renderer = nodes[owner, 'ParticleSystemRenderer']
            mat = uses(renderer, material)
            uses(mat, texture)
            p = nodes[owner, 'ParticleSystem'].read()
            init, emission = p.InitialModule, p.EmissionModule
            assert not p.looping and not p.startDelay.scalar and p.simulationSpeed == 1
            assert not init.startSpeed.scalar and p.scalingMode == 2
            layer = dict(width=size_keys(p.SizeModule.curve, 1), **gradient_keys(p))
            if material == 'rim':
                single, = emission.m_Bursts
                assert single.time == 0 and single.countCurve.scalar == init.maxNumParticles == 1
                assert init.startLifetime.scalar*1000 == spec['field']
                mesh = uses(renderer, 'mesh')
                layer.update(mesh=effect_geometry(mesh.read())[0], life=init.startLifetime.scalar,
                             size=init.startSize.scalar)
            else:
                uv = p.UVModule
                assert uv.enabled and (uv.tilesX, uv.tilesY, uv.cycles) == (2, 2, 1)
                assert not uv.startFrame.scalar and not emission.m_Bursts
                layer.update(rate=emission.rateOverTime.scalar, count=init.maxNumParticles,
                             lift=nodes[owner, 'Transform'].read().m_LocalPosition.y,
                             size=interval(init.startSize), angle=interval(init.startRotation),
                             lifetime=interval(init.startLifetime), frames=size_keys(uv.frameOverTime, 1))
            assert art.setdefault(material, layer) == layer
    sources = {key: sha256(files[key]).hexdigest() for key in keys.values()}
    body = '// Generated from 12.1.1.10 by tools/frostscar.py. Action times in milliseconds.\n'
    for name, values in [('scarAction', spec), ('scarArt', art), ('scarSources', sources)]:
        body += 'export const '+name+'='+json.dumps(values, separators=(',', ':'))+'\n'
    file = out/'frostscar.js'
    if check:
        assert file.read_text() == body, str(file)
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_scar(args.apk, args.check)
