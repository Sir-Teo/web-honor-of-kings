"""Extract the four jungle protection polygons and battle status badge."""
import json
from apk_fields import fields
from ban_pick import atlas_sheet
from export import out, source, sources, UnityPy


def export_guard(nodes, components, children, position):
    root = nodes['Xiagu_Tongyong_YeQuBUFF_5%']
    zones = [[], []]
    for team in children(root):
        records = [fields(c) for c in components[team.m_GameObject.path_id]]
        assert any(b['bluePrint'] == 'common/YeQuBUFF.gl'
                   for r in records for b in r.get('bluePrint', []))
        variables = {v['_Name']: v['_intValue'] for r in records for v in r.get('NamedVariable', [])}
        # camp is the side receiving the debuff when it enters the polygon.
        invader = variables['camp'] - 1
        assert variables['buffid'] == 600161 - invader
        for polygon in children(team):
            shape, = (fields(o) for o in components[polygon.m_GameObject.path_id])
            # Use the transformed positions. The red side rotates each polygon
            # separately. VertexList contains nulls in the exported prefab.
            vertices = [position(t) for t in children(polygon)]
            assert len(vertices) == len(shape['VerticeData'])
            zones[1-invader].append([[v['x'], v['y']] for v in vertices])
    assert all(sorted(map(len, side)) == [6, 9] for side in zones)
    key = 'terrain/jungle-guard.js'
    (out/key).write_text('export const jungleZones='+json.dumps(zones, separators=(',', ':'))+'\n')
    sources[key] = dict(prefab='fountain/prefab', node='Xiagu_Tongyong_YeQuBUFF_5%', buffs=[600161,600160])

    form = source('jungle-guard/form', '3d8380a4cf8b7d23')
    binding, = (fields(c)['uilodComp'] for c in UnityPy.load(form).objects if c.type.name == 'MonoBehaviour')
    atlas = '012_Battle_GroupCommon_Atlas_LOD3'
    assert binding['sourceImagePath'].endswith('/BattleState_EventsIcon_YequbaohuDa.png')
    assert binding['lod3Path'].endswith('/'+atlas+'.asset')
    extract = atlas_sheet('jungle-guard','c00b04b6922498ec','baf0ec2c681f72ff',atlas,2048,1024)
    extract('jungle-guard.png', binding['lod3Name'], 34, 34, form='jungle-guard/form')
