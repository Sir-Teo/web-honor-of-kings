"""Extract Blazing Cape contacts, fire layers and impact material animation."""
from hashlib import sha256
from math import hypot
from struct import pack, unpack_from
from zlib import crc32

from effect_mesh import effect_geometry
from export import UnityPy, decode, export_args, json, out, package_records
from skill_actions import Action, ATTACH, CONTACT, EFFECT, SHAPE, integer, text

keys = dict(pulse='b5bbdd14475af312', aura='526975cc60cdd1ae', burst='c416b6b9560f8556',
            high='f6edd2d064c3c98b', low='50d43ccd02409d25',
            hit='67d86ac2d5f06408', hitLow='4eb127aadc874c6e',
            controller='8ec080eb1c2bc0a3', clip='c7be3607b51e66ba',
            inside='4cdf0fd95e886325', insideMat='3784055a85d8c9a5',
            outside='613fd0b9931a61b7', outsideMat='b820e0916abf1e44', glow='e57e62421758a9e9',
            base='0d2e9fef7f06dd70', baseMat='9c8fe00a4ebfc748', baseBack='689c39f7fa957430',
            spark='851e3f0477d42c63', sparkMat='985bf4a38a16c4d7', sparkBack='c0234cb5d287b782')


def cape_action(pulse, aura, burst):
    assert pulse.slots == ['self', 'target', 'bullet']
    (at, duration, origin), = pulse.events(0xb0bf3fe9)
    assert at == 0 and duration == pulse.duration and integer(origin[5], 0) == 0
    (at, _, shape), = pulse.events(SHAPE)
    assert at == 0 and integer(shape[0], 0) == integer(origin[0], 0) == 2
    first, extra, second = contacts = list(pulse.events(CONTACT))
    assert [integer(e[2][88], 0) for e in (first, second)] == [913310, 913311]
    assert [integer(e[2][89], 0) for e in (first, second)] == [913312, 913313]
    assert integer(extra[2][82], 0) == 913314
    for at, span, props in contacts:
        assert at == 0 and span == duration and integer(props[4], 0) == span
        assert integer(props[0], 0) == 2 and integer(props[75], 0) == 1
    (at, span, effect), = aura.events(ATTACH)
    assert at == 0 and span == duration and integer(effect[0], 0) == 0
    assert text(effect[8]).endswith('/ZhuangBei_HongLianDongPeng_01')
    (at, _, hit), = burst.events(EFFECT)
    assert at == 0 and text(hit[6]).endswith('/ZhuangBei_HongLianDongPeng_02')
    return dict(radius=integer(shape[11], 0), interval=duration)


def material_tracks(raw):
    clip = decode(raw, {}, ui=True)
    assert clip['rate'] == 30 and len(clip['rows']) == 32
    def channel(path, prop, index):
        key = (crc32(path.encode()), (crc32(prop.encode()) & 0xfffffff) | index << 28)
        return clip['tracks'].index([key, 'scalar'])
    # The two glows are layered with two counter-scrolling fire bands.
    indices = [channel(name, '_Color', i) for name in ('52', '52 (1)') for i in range(4, 8)]
    for name in ('eff_dise/2', 'eff_dise/2 (1)'):
        indices += [channel(name, '_MainTex2_ST', 3), channel(name, '_Color', 7)]
    return dict(rate=int(clip['rate']), frames=[[row[i] for i in indices] for row in clip['rows']])


def export_cape(apk, check):
    records = package_records({'0': set(keys.values())}, apk)
    data = {name: records[key] for name, key in keys.items()}
    action = cape_action(*(Action(keys[k], data.pop(k)) for k in ('pulse', 'aura', 'burst')))
    art = material_tracks(data['clip'])
    objects = {name: list(UnityPy.load(raw).objects) for name, raw in data.items()}

    def uses(owner, name):
        target, = objects[name]
        assert pack('<q', target.path_id) in owner.get_raw_data()
        return target

    def components(tier):
        names = {o.path_id: o.read().m_Name for o in objects[tier] if o.type.name == 'GameObject'}
        return {(names[unpack_from('<q', o.get_raw_data(), 4)[0]], o.type.name): o for o in objects[tier]
                if o.type.name in ('MeshFilter', 'MeshRenderer', 'Animator', 'ParticleSystem', 'ParticleSystemRenderer')}

    uses(objects['controller'][0], 'clip')
    for tier in ('hit', 'hitLow'):
        nodes = components(tier)
        uses(nodes['effect', 'Animator'], 'controller')
        for name, mesh in [('2', 'base'), ('52', 'spark')]:
            for suffix, mat in [('', 'Mat'), (' (1)', 'Back')]:
                uses(nodes[name+suffix, 'MeshFilter'], mesh)
                uses(nodes[name+suffix, 'MeshRenderer'], mesh+mat)
    for tier in ('high', 'low'):
        nodes = components(tier)
        assert (('glow', 'ParticleSystem') in nodes) == (tier == 'high')
        if tier == 'high':
            mat = uses(nodes['glow', 'ParticleSystemRenderer'], 'glow').read().m_SavedProperties
            color = dict(mat.m_Colors)['_TintColor']
            art['glow'] = [color.r, color.g, color.b, color.a]
        for name, label in [('eff_zhuti01', 'inside'), ('eff_zhuti02', 'outside')]:
            particle = nodes[name, 'ParticleSystem'].read()
            assert particle.looping and particle.InitialModule.maxNumParticles == 1
            assert particle.InitialModule.startLifetime.scalar*1000 == action['interval']
            renderer = nodes[name, 'ParticleSystemRenderer']
            mesh = effect_geometry(uses(renderer, label).read())[0]
            pos = mesh['position']
            radii = [hypot(x, y) for x, y in zip(pos[::3], pos[1::3])]
            mat = uses(renderer, label+'Mat').read().m_SavedProperties
            colors = dict(mat.m_Colors)
            color = colors['_Color']
            layer = dict(size=particle.InitialModule.startSize.scalar, inner=min(radii), outer=max(radii),
                         scroll=colors['_UVXX'].r, tint=[color.r, color.g, color.b, color.a])
            assert art.setdefault(label, layer) == layer
    sources = {key: sha256(records[key]).hexdigest() for key in keys.values()}
    body = '// Generated from 12.1.1.10 by tools/blazing_cape.py\n'
    for name, values in [('capeAction', action), ('capeArt', art), ('capeSources', sources)]:
        body += 'export const '+name+'='+json.dumps(values, separators=(',', ':'))+'\n'
    file = out/'blazing-cape.js'
    if check:
        assert file.read_text() == body, str(file)
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_cape(args.apk, args.check)
