"""Export Dawnlight's two shield emitters and animated twin burst from 12.1.1.10."""
from hashlib import sha256
from struct import pack
from zlib import crc32

from effect_mesh import effect_geometry
from export import UnityPy, decode, export_args, json, out, package_records
from level_up import gradient_keys
from winter_particles import properties

keys = dict(shell='bb5f405b89a7e134', shellLow='10b38f9902d784ef',
            burst='cf7ef9693dd1e1a5', burstLow='5b1f9c4b29c95ebe',
            controller='28800ea3babac919', clip='d39289ec610c5a87', mesh='7b7af441491c9e24',
            ray='c846857e5ab9054a', dun02='67559b60d585fade', dun03='3f178d7f8d430aad',
            line='213120eb53196b59', mask='75fa370887c4f74f', circle='7b908528498ef1bd',
            hero='16f13b1b44e67609')


def export_firstlight(apk, check):
    files = package_records({'0': set(keys.values())}, apk)
    data = {k: files[key] for k, key in keys.items()}
    parts = {k: list(UnityPy.load(raw).objects) for k, raw in data.items()}

    def uses(owner, name):
        target, = parts[name]
        assert pack('<q', target.path_id) in owner.get_raw_data()
        return target

    def tint(name, *maps):
        mat, = parts[name]
        for key in maps:
            uses(mat, key)
        props = mat.read().m_SavedProperties
        color = dict(props.m_Colors)['_Color']
        return [color.r, color.g, color.b, color.a, dict(props.m_Floats)['_MMultiplier']]

    art = dict(ray=tint('ray', 'line', 'mask'))
    for tier in ('shell', 'shellLow'):
        nodes = properties(parts[tier])
        for name, texture in [('dun02', 'circle'), ('dun03', 'hero')]:
            uses(nodes[name, 'ParticleSystemRenderer'], name)
            p = nodes[name, 'ParticleSystem'].read()
            assert p.looping and p.InitialModule.maxNumParticles == 1
            assert not p.InitialModule.startSpeed.scalar and p.simulationSpeed == 1
            opacity = gradient_keys(p)['opacity']
            assert len(opacity) == 3 and [a for _, a in opacity] == [0, 1, 1]
            emitter = dict(tint=tint(name, texture), fade=opacity[1][0]*p.InitialModule.startLifetime.scalar)
            assert art.setdefault(name, emitter) == emitter

    uses(parts['controller'][0], 'clip')
    for tier in ('burst', 'burstLow'):
        nodes = properties(parts[tier])
        for kind, role, count in [('MeshFilter', 'mesh', 2), ('MeshRenderer', 'ray', 2), ('Animator', 'controller', 1)]:
            owners = [o for o in parts[tier] if o.type.name == kind]
            assert len(owners) == count
            for owner in owners:
                uses(owner, role)
        for name in ('65', '66'):
            t = nodes[name, 'Transform'].read()
            scale = t.m_LocalScale
            pose = [round(x, 5) for x in (t.m_LocalPosition.y, scale.x, scale.y, scale.z)]
            assert art.setdefault('pose', pose) == pose

    geometry, _ = effect_geometry(parts['mesh'][0].read(), vertex_alpha=True)
    assert all(x == 1 for i, x in enumerate(geometry['rgba']) if i%4 != 3)
    geometry['alpha'] = geometry.pop('rgba')[3::4]
    art['mesh'] = geometry
    clip = decode(data['clip'], {}, ui=True)
    paths = [crc32(b'shouji01/65'), crc32(b'shouji01/66')]
    uv = crc32(b'_MainTex2_ST') & 0xfffffff
    assert clip['tracks'] == ([[(path, 4), 'euler'] for path in paths] +
                              [[(path, uv | 3 << 28), 'scalar'] for path in paths] +
                              [[(path, uv | i << 28), 'scalar'] for path in paths for i in range(3)])
    frames = []
    for row in clip['rows']:
        assert row[:2] == row[3:5] == [-90, 0] and row[8:] == [1, 1.5, 0]*2
        frames.append([row[2], row[5], row[6], row[7]])
    art['clip'] = dict(rate=clip['rate'], frames=frames, repeat=clip['rows'][0][9])
    sources = {key: sha256(files[key]).hexdigest() for key in keys.values()}
    body = '// Generated from 12.1.1.10 by tools/firstlight.py\n'
    for name, values in [('firstlightArt', art), ('firstlightSources', sources)]:
        body += 'export const '+name+'='+json.dumps(values, separators=(',', ':'))+'\n'
    file = out/'firstlight.js'
    if check:
        assert file.read_text() == body, str(file)
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_firstlight(args.apk, args.check)
