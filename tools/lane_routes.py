"""Resolve the two teams' PVP_16 structures, wave starts and ordered lane paths."""
import json
from math import atan2
from struct import unpack_from

from scipy.spatial.transform import Rotation

from export import out

def export_lanes(objects, records, nodes, name):
    transforms = {tr.m_GameObject.m_PathID:tr for tr in records}
    def owner(o):
        return unpack_from('<q',o.get_raw_data(),4)[0]
    components = {owner(o):o for o in objects.values() if o.type.name=='MonoBehaviour'}

    def children(t):
        for c in t.m_Children:
            yield objects[c.m_PathID].read()

    def position(t):
        # The lane and spawn parents carry offsets, including a common
        # (0.7,0,-0.7) displacement on SoldierWayPoint and SoldierSpawnPoint.
        p = t.m_LocalPosition
        x,y,z = p.x,p.y,p.z
        while t.m_Father.m_PathID:
            t = objects[t.m_Father.m_PathID].read()
            p,q,s = t.m_LocalPosition,t.m_LocalRotation,t.m_LocalScale
            r = Rotation.from_quat([q.x,q.y,q.z,q.w])
            x,y,z = r.apply([x*s.x,y*s.y,z*s.z])+[p.x,p.y,p.z]
        return dict(x=round(float(50+x/1.11),4),y=round(float(50-z/1.11),4))

    def path(group, key):
        # Use the component's reference array, not the numeric suffix.
        # Mid has an extra Waypoint31 between Waypoint3 and Waypoint4.
        route, = (t for t in children(nodes[group]) if name(t)==key)
        data = components[route.m_GameObject.m_PathID].get_raw_data()
        count, = unpack_from('<I',data,88)
        assert len(data)==92+12*count and count==len(route.m_Children)
        points = []
        for i in range(count):
            ref, = unpack_from('<q',data,96+12*i)
            child = transforms[owner(objects[ref])]
            assert child.m_Father.m_PathID==route.object_reader.path_id
            points.append(position(child))
        return points

    routes = []
    for team,color in enumerate(['Blue','Red'],1):
        lanes = []
        for lane in ['Up','Mid','Down']:
            key = str(team)+'_'+lane.lower()
            towers = []
            for i in (3,2,1):
                tr = nodes[f'Tower_{color}_{lane}_newstyle_0{i}']
                q = tr.m_LocalRotation
                towers.append(dict(**position(tr),yaw=round(2*atan2(q.y,q.w),6)))
            lanes.append(dict(towers=towers,spawn=position(nodes['SoldierArea'+key]),
                soldiers=path('SoldierWayPoint','soldierwaypoint'+key),
                bots=[path('AIWayPoint_'+variant,'AIwaypoint'+key) for variant in ('1','2')]))
        routes.append(dict(crystal=position(nodes['Crystal_'+color+'_newstyle']),lanes=lanes))
    (out/'terrain'/'routes.js').write_text(
        'export const routes='+json.dumps(routes,separators=(',',':'),allow_nan=False)+'\n')
