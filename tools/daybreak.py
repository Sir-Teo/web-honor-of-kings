"""Export the Sunchaser ring and five-second wearer glow from both mobile tiers."""
from hashlib import sha256
from struct import pack
from math import hypot

from export import UnityPy, export_args, json, out, package_records
from effect_mesh import effect_geometry
from level_up import particle_layer
from winter_particles import properties

keys = {
    'high': 'd43454cf0660304d', 'low': '174192d06580d3fb',
    'mesh': '5ee28dd60c566a90', 'material': '22c28dfcb0c22165',
    'main': '1d4ce6736f00d097', 'mask': '0bb391573930db9f',
    'glow-high': '512ebcb163da3228', 'glow-low': '1527c5cea7cd3a37',
    'quad': '3a6d0629a8348834', 'glow-material': 'd62b1bfe44f63070',
    'glow': '8ce260af5e110ff7', 'noise': '547868c986200b90'
}


def export_daybreak(sources, apk=None, check=False):
    records = package_records({'0': set(keys.values())}, apk)
    manifest = {'daybreak/'+name: dict(key=k, sha256=sha256(records[k]).hexdigest()) for name, k in keys.items()}
    objects = {name: list(UnityPy.load(records[k]).objects) for name, k in keys.items()}

    def emitter(prefix, owner, mesh, tier):
        nodes = properties(objects[prefix+tier])
        renderer = nodes[owner, 'ParticleSystemRenderer'].get_raw_data()
        for ref in (mesh, prefix+'material'):
            assert pack('<q', objects[ref][0].path_id) in renderer
        p = nodes[owner, 'ParticleSystem'].read()
        assert p.InitialModule.startLifetime.scalar == 5 and p.simulationSpeed == 1
        return p

    props = objects['material'][0].read().m_SavedProperties
    tex = dict(props.m_TexEnvs)
    assert tex['_MainTex'].m_Texture.path_id == objects['main'][0].path_id
    assert tex['_ColorMaskTex'].m_Texture.path_id == objects['mask'][0].path_id
    for ref in ('glow', 'noise'):
        assert pack('<q', objects[ref][0].path_id) in objects['glow-material'][0].get_raw_data()
    tint = dict(props.m_Colors)['_TintColor']
    floats = dict(props.m_Floats)
    mul = floats['_TintColorMul']
    mesh, _ = effect_geometry(objects['mesh'][0].read())
    assert len(mesh['position']) == 98*3 and len(mesh['index']) == 96*3
    # Normalize to unit diameter. The shared attack strip has its bright
    # edge at the opposite end of V from the Daybreak material.
    xy = mesh['position']
    radii = [hypot(x,y) for x,y in zip(xy[::3], xy[1::3])]
    outer = max(radii)
    assert .44 < outer < .45 and .32 < min(radii) < .33
    mesh['position'] = [round(n/(2*outer), 6) if i%3 != 2 else 0 for i,n in enumerate(xy)]
    mesh['uv'][1::2] = [round(1-v,6) for v in mesh['uv'][1::2]]
    clip = None
    for tier in ('high', 'low'):
        ring = emitter('', 'yuanhuan', 'mesh', tier).InitialModule
        glow = particle_layer(emitter('glow-', 'baozha02 (2)', 'quad', tier))
        color = ring.startColor.maxColor
        material = dict(tint=[mul*c for c in (tint.r,tint.g,tint.b)],
                        alpha=round(mul*color.a*tint.a,6), blend=floats['_Blend'])
        data = dict(mesh=mesh, glow=glow, band=round(1-min(radii)/outer,6), material=material,
                    color=[round(c,6) for c in (color.r,color.g,color.b)])
        assert clip is None or clip == data
        clip = data
    file = out/'daybreak-clip.js'
    code = 'export const daybreakClip='+json.dumps(clip,separators=(',',':'))+'\n'
    if check:
        assert file.read_text() == code
        for name, meta in manifest.items():
            assert sources[name] == meta, name
    else:
        file.write_text(code)
        sources.update(manifest)


if __name__ == '__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_daybreak(sources, args.apk, args.check)
    if not args.check:
        path.write_text(json.dumps(sources, indent=2)+'\n')
