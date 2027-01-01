"""Export the Scepter of Reverberation contact, ring and particle tracks."""
from hashlib import sha256
from math import hypot
from struct import pack, unpack_from
from zlib import crc32

from effect_mesh import effect_geometry
from export import UnityPy, decode, export_args, json, out, package_records
from level_up import particle_layer
from skill_actions import Action, CONTACT, EFFECT, SHAPE, integer, text
from winter_particles import properties

keys = dict(action='1afce0e848c63665', high='1ee85b7eccca128a', low='bf991bec8d6b7208',
            controller='f15404d703ad86c5', clip='4caf4477deebe398',
            wave='7fb9e74bcdc8597d', waveMat='70f1051c623b0e55', flashMat='f245e7ae204063f2',
            smoke='ef4a57985d997196', smokeMat='8e385076dc54b5a1')


def contact(raw):
    action = Action(keys['action'], raw)
    assert action.slots == ['self', 'target', 'bullet']
    (start, duration, create), = action.events(0xb0bf3fe9)
    assert start == 0 and duration == action.duration and integer(create[5], 0) == 1
    (at, _, shape), = action.events(SHAPE)
    (first, active, hit), = action.events(CONTACT)
    (cue, _, fx), = action.events(EFFECT)
    assert at == first == cue == 0
    assert all(integer(prop, 0) == 2 for prop in (create[0], shape[0], hit[0], fx[1]))
    assert integer(hit[88], 0) == 912332 and integer(hit[75], 0) == 1 and 4 not in hit
    assert text(fx[6]).endswith('/huixiang_hurt_01')
    return dict(radius=integer(shape[11], 0), active=active, duration=duration)


def export_echo(apk, check):
    records = package_records({'0': set(keys.values())}, apk)
    data = {name: records[key] for name, key in keys.items()}
    area = contact(data.pop('action'))
    parts = {name: list(UnityPy.load(raw).objects) for name, raw in data.items()}

    def uses(owner, name):
        target, = parts[name]
        assert pack('<q', target.path_id) in owner.get_raw_data()
        return target

    uses(parts['controller'][0], 'clip')
    clip = decode(data['clip'], {}, ui=True)
    path = crc32(b'cjb_wjf_001 (1)')
    uv = crc32(b'_MainTex_ST') & 0xfffffff
    tint = crc32(b'_TintColor') & 0xfffffff
    tracks = [uv | 3 << 28] + [tint | i << 28 for i in range(4, 8)] + [uv | i << 28 for i in range(3)]
    assert clip['tracks'] == [[(path, key), 'scalar'] for key in tracks]
    assert clip['rate'] == 30 and all(row[5:] == [1, 1, 0] for row in clip['rows'])
    art = dict(rate=int(clip['rate']), wave=[row[:5] for row in clip['rows']])

    for tier in ('high', 'low'):
        nodes = properties(parts[tier])
        def component(kind):
            obj, = [o for o in parts[tier] if o.type.name == kind]
            return obj
        uses(component('Animator'), 'controller')
        uses(component('MeshRenderer'), 'waveMat')
        geometry = effect_geometry(uses(component('MeshFilter'), 'wave').read())[0]
        # The wave is a flat radial mesh. Keep the UV-to-radius profile
        # to locate the animated material band between its concentric rows.
        pos = geometry['position']
        rings = {}
        for x, y, z, v in zip(pos[::3], pos[1::3], pos[2::3], geometry['uv'][1::2]):
            assert abs(x) < .001
            rings.setdefault(round(v, 4), []).append(hypot(y, z))
        edge = max(rings[1])
        profile = [[v, max(r)/edge] for v, r in sorted(rings.items())]
        assert len(profile) == 9 and art.setdefault('profile', profile) == profile
        assert (('flash (1)', 'ParticleSystem') in nodes) == (tier == 'high')
        for name, role in [('xuanzhuan (1)', 'smoke'), ('flash (1)', 'flash')]:
            if tier == 'low' and role == 'flash':
                continue
            renderer = nodes[name, 'ParticleSystemRenderer']
            mat = uses(renderer, role+'Mat').read().m_SavedProperties
            color = dict(mat.m_Colors)['_TintColor']
            p = nodes[name, 'ParticleSystem'].read()
            assert p.startDelay.scalar == 0 and p.simulationSpeed == 1
            assert p.InitialModule.startSpeed.scalar == p.EmissionModule.rateOverTime.scalar == 0
            bursts = p.EmissionModule.m_Bursts
            assert all(b.countCurve.scalar == 1 for b in bursts)
            layer = particle_layer(p)
            layer.update(bursts=[round(b.time, 4) for b in bursts], tint=[color.r, color.g, color.b, color.a])
            if role == 'smoke':
                mesh = effect_geometry(uses(renderer, 'smoke').read())[0]['position']
                radii = [hypot(x, z) for x, z in zip(mesh[::3], mesh[2::3])]
                layer.update(inner=min(radii), outer=max(radii))
            assert art.setdefault(role, layer) == layer

    sources = {key: sha256(records[key]).hexdigest() for key in keys.values()}
    body = '// Generated from 12.1.1.10 by tools/reverberation.py\n'
    for name, values in [('echoAction', area), ('echoArt', art), ('echoSources', sources)]:
        body += 'export const '+name+'='+json.dumps(values, separators=(',', ':'))+'\n'
    file = out/'reverberation.js'
    if check:
        assert file.read_text() == body, str(file)
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_echo(args.apk, args.check)
