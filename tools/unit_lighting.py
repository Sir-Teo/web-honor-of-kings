"""Link the lane and jungle body renderers to their APK lighting settings."""
import json

from apk_fields import fields
from export import UnityPy, hero_program, out, root, source, sources
from rig import prefabs


# Only the body material using 6da128789fa09866 belongs here. Other
# renderers in the same prefab can be effects with a different shader.
materials = {
    'cheetah': '6cd021d7fe1f5339', 'cub': '3b56df5c09fde1b9',
    'lizard': '101a841142e544ed', 'hatchling': 'b7cdba50854f41bb',
    'boar': '7ed6167a2ccfb4ba', 'piglet': '23fc833f919ba673',
    'bear': '85a63fea77c45230', 'firebeak': '0f5e2f04bdac18ec',
    'spiketail': '4d989d44bfcc61f0', 'storm': '8a1bb9c1d82563d2',
    'overlord': '754b11f207d11434',
    'archer0': '7b19300849ac9be8', 'archer1': '14d752ae860cefc9',
    'ballista0': '4dde3bebff6bd274', 'ballista1': '8d2e95703f07ffc1',
    'cannon0': 'd55d4829a7671162', 'cannon1': '59e938a06b9bb402',
    'super0': 'acfc57f63e554f81', 'super1': '74fc0ad9265deda1',
}


def linked_mesh(actor, material_id):
    rig = UnityPy.load((root / prefabs[actor]).read_bytes())
    renderers = [fields(o) for o in rig.objects if o.type.name == 'SkinnedMeshRenderer']
    mesh_id, = (r['m_Mesh']['m_PathID'] for r in renderers
                if any(m['m_PathID'] == material_id for m in r['m_Materials']))
    data = UnityPy.load((root / sources[actor+'.json']['key']).read_bytes())
    mesh, = (o for o in data.objects if o.type.name == 'Mesh' and o.path_id == mesh_id)
    return mesh.read().m_Name


def export_unit_lighting():
    shader, program = hero_program('hero-outline/shader', '6da128789fa09866')
    assert b'_LightTex' not in program and b'_ConstCloudShadowColor' in program
    settings = {}
    for actor, key in materials.items():
        label = 'unit-light/' + actor
        obj, = UnityPy.load(source(label, key)).objects
        mat = obj.read(check_read=False)
        assert mat.m_Shader.path_id == shader
        mesh = linked_mesh(actor, obj.path_id)
        sources[label].update(mesh=mesh, material=mat.m_Name)
        props = mat.m_SavedProperties
        colors, floats = dict(props.m_Colors), dict(props.m_Floats)
        rim = colors['_RimColor']
        assert rim.r == rim.g == rim.b == 0
        assert floats['_MulColor'] == floats['_EffectTexScale'] == floats['_OutlineSize'] == 1
        ink = colors['_OutlineColor']
        assert [round(c, 5) for c in (ink.r,ink.g,ink.b,ink.a)] == [.12,.1,.1,.5]
        offset, cloud = colors['_HightOffset'], colors['_ConstCloudShadowColor']
        settings[mesh] = dict(offset=[offset.r,offset.g,offset.a], cloud=[cloud.r,cloud.g,cloud.b])
    # High uses the same battle rig with a separately exported detail mesh.
    settings['PVPMonster_BigLizard_02_Low'] = settings['PVPMonster_BigLizard_02_LowLow']
    assert len(settings) == len(materials)+1
    (out/'unit-light.js').write_text('export const unitLight='+json.dumps(settings,indent=2)+'\n')


if __name__ == '__main__':
    manifest = out/'sources.json'
    sources.update(json.loads(manifest.read_text()))
    export_unit_lighting()
    manifest.write_text(json.dumps(sources,indent=2)+'\n')
