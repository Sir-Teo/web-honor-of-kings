"""Read the Tyrant Reign contact emitter from both mobile quality tiers."""
from hashlib import sha256
from apk_fields import components
from export import UnityPy, export_args, json, out, package_records
from level_up import particle_layer
from unpack import values


def export_reign(apk=None, check=False):
    keys = ['03e6bdc0f1536424', 'f0ddbcd2a22891ba', '4f9c71e7bd1eac26',
            'dd2477622f52a553', '7e9a5d098c1ae3fa', 'b750c92a85359c15', '7f6bc7facd2422f3']
    raw = package_records({'0': set(keys)}, apk)
    # The two link prefabs and the Eco hit only carry empty transforms.
    # Keep the shared lightning geometry and use the high-tier flash separately.
    for key, name in zip(keys[:3], ('02_LOD3', '02_LOD4', 'shouji_LOD4'), strict=True):
        parts = {o.type.name: o for o in UnityPy.load(raw[key]).objects}
        assert set(parts) == {'GameObject', 'Transform'}
        assert parts['GameObject'].read().m_Name == 'baojun_buff_shandian_'+name
    schema = {name: bytes(blob) for name, blob in values(raw[keys[4]])}
    emitter = {o.type.name: (o, d) for path, o, d in components(UnityPy.load(raw[keys[3]]).objects, schema)
               if path == 'baojun_buff_shandian_shouji_LOD3/glow (1)'}
    assert all(s == 1 for s in emitter['Transform'][1]['m_LocalScale'].values())
    p = emitter['ParticleSystem'][0].read()
    burst, = p.EmissionModule.m_Bursts
    assert not p.startDelay.scalar and not p.InitialModule.startSpeed.scalar
    assert (p.simulationSpeed, burst.time, burst.countCurve.scalar) == (1, 0, 1)
    renderer = emitter['ParticleSystemRenderer'][1]
    assert renderer['m_RenderMode'] == renderer['m_RenderAlignment'] == 0
    material, = UnityPy.load(raw[keys[5]]).objects
    texture, = UnityPy.load(raw[keys[6]]).objects
    assert renderer['m_Materials'][0]['m_PathID'] == material.path_id
    props = material.read().m_SavedProperties
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == texture.path_id
    assert dict(props.m_Floats)['_ZTestMode'] == 8
    tint = dict(props.m_Colors)['_TintColor']
    assert (tint.r, tint.g, tint.b, tint.a, dict(props.m_Floats)['_TintColorMultiplier']) == (.5, .5, .5, 1, 2)
    sources = {key: sha256(raw[key]).hexdigest() for key in keys}
    body = '// Extracted by tools/reign.py from 12.1.1.10.\n'
    for name, value in [('reignFlash', particle_layer(p)), ('reignSources', sources)]:
        body += 'export const '+name+'='+json.dumps(value, separators=(',', ':'))+'\n'
    file = out/'reign.js'
    if check:
        assert file.read_text() == body, str(file)
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_reign(args.apk, args.check)
