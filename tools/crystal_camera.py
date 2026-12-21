"""Resolve PVP_16's end-of-match cameras relative to their crystal anchors."""
from math import asin, degrees
from apk_fields import fields
from export import UnityPy, json, out, source
from level_grid import design


def cameras(raw):
    objects = {o.path_id:o for o in UnityPy.load(raw).objects}
    records = {}
    for o in objects.values():
        if o.type.name != 'Camera':
            continue
        lens = fields(o)
        owner = objects[lens['m_GameObject']['m_PathID']].read()
        # The browser always plays as Camp 1, including when Blue loses.
        if owner.m_Name != 'MyCamera':
            continue
        node = objects[owner.m_Component[0].component.path_id].read()
        parent = objects[node.m_Father.path_id].read()
        group = objects[parent.m_GameObject.path_id].read().m_Name
        if not group.startswith('Crystal_Camera_'):
            continue
        color = group.removeprefix('Crystal_Camera_')
        root = objects[parent.m_Father.path_id].read()
        children = [objects[c.path_id].read() for c in root.m_Children]
        crystal, = (c for c in children if objects[c.m_GameObject.path_id].read().m_Name ==
                    'Crystal_'+color+'_newstyle')
        assert all(p.m_LocalRotation.w == 1 and p.m_LocalScale.x == p.m_LocalScale.y ==
                   p.m_LocalScale.z == 1 for p in (parent,root))
        assert not lens['orthographic'] and lens['m_LensShift'] == {'x':0, 'y':0}
        p, a, c = (t.m_LocalPosition for t in (node,parent,crystal))
        q = node.m_LocalRotation
        assert max(abs(q.y),abs(q.z)) < 1e-6
        # Unity +Z points north. The browser uses increasing Z to the south.
        offset = [round(v/1.11,6) for v in (p.x+a.x-c.x, p.y+a.y-c.y, c.z-p.z-a.z)]
        records[color] = dict(offset=offset, pitch=round(2*degrees(asin(q.x)),6),
                              fov=lens['field of view'], near=round(lens['near clip plane']/1.11,6),
                              far=round(lens['far clip plane']/1.11,6))
    return [records['Blue'],records['Red']]


def export_crystal_camera():
    data = design('crystal-camera/design')
    for color in ('Blue','Red'):
        group = b'/Design/Xiagu_Tongyong_Crystal_5%/'
        action = data.index(b'CrystalBrokenAg_'+color.encode()+b'_JiDi_newstyle_EndplayCelebration')
        path = group+b'Crystal_Camera_'+color.encode()+b'/MyCamera'
        refs = data[action:action+1550]
        assert refs.index(path+b'\0') < refs.index(group+b'Crystal_'+color.encode()) < refs.index(path+b'_camp2')
    views = cameras(source('crystal-camera/prefab','e740e02a55226748'))
    assert views == cameras(source('crystal-camera/scene','1cd66375ce632345'))
    (out/'terrain/crystal-camera.js').write_text(
        '// PVP_16 CrystalBrokenAg / MyCamera, blue then red\n'
        'export const crystalCameras='+json.dumps(views,separators=(',',':'))+'\n')
