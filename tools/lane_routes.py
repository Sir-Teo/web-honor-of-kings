"""Resolve the two teams' PVP_16 structures, wave starts and ordered lane paths."""
import json
from collections import defaultdict
from math import atan2
from struct import unpack_from

from scipy.spatial.transform import Rotation

from export import out
from camp_spawns import export_camps
from jungle_guard import export_guard

def map_position(objects,t):
    # Include parent rotation and scale. The spring triggers and their
    # revival slots are in separate coordinate systems.
    p = t.m_LocalPosition
    x,y,z = p.x,p.y,p.z
    while t.m_Father.m_PathID:
        t = objects[t.m_Father.m_PathID].read()
        p,q,s = t.m_LocalPosition,t.m_LocalRotation,t.m_LocalScale
        r = Rotation.from_quat([q.x,q.y,q.z,q.w])
        x,y,z = r.apply([x*s.x,y*s.y,z*s.z])+[p.x,p.y,p.z]
    return dict(x=round(float(50+x/1.11),4),y=round(float(50-z/1.11),4))

def export_lanes(objects, records, nodes, name):
    transforms = {tr.m_GameObject.m_PathID:tr for tr in records}
    def owner(o):
        return unpack_from('<q',o.get_raw_data(),4)[0]
    components = defaultdict(list)
    for obj in objects.values():
        if obj.type.name=='MonoBehaviour':
            components[owner(obj)].append(obj)

    def children(t):
        for c in t.m_Children:
            yield objects[c.m_PathID].read()

    def position(t):
        # The lane and spawn parents carry offsets, including a common
        # (0.7,0,-0.7) displacement on SoldierWayPoint and SoldierSpawnPoint.
        return map_position(objects,t)

    def path(group, key):
        # Use the component's reference array, not the numeric suffix.
        # Mid has an extra Waypoint31 between Waypoint3 and Waypoint4.
        route, = (t for t in children(nodes[group]) if name(t)==key)
        component, = components[route.m_GameObject.m_PathID]
        data = component.get_raw_data()
        count, = unpack_from('<I',data,88)
        assert len(data)==92+12*count and count==len(route.m_Children)
        points = []
        for i in range(count):
            ref, = unpack_from('<q',data,96+12*i)
            child = transforms[owner(objects[ref])]
            assert child.m_Father.m_PathID==route.object_reader.path_id
            points.append(position(child))
        return points

    export_guard(nodes, components, children, position)
    export_camps(nodes, components, name, children, position, objects, transforms)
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

    # Read the references on each JungleEye, since the two red-side
    # instances reverse their tower assignments. The closing trigger is
    # at waypoint 3. Points 4–6 continue past the stationary watch post.
    spirits = []
    def component_data(t,length):
        obj, = (o for o in components[t.m_GameObject.m_PathID] if o.byte_size==length)
        return obj.get_raw_data()
    for t in children(nodes['Xiagu_Tongyong_Eye_Monster_New2']):
        data = component_data(t,1108)
        assert b'PVPMonster_Visioncupbig_Blue' in data
        def ref(offset):
            return transforms[unpack_from('<q',data,offset)[0]]
        team = unpack_from('<i',data,984)[0]-1
        tower = name(ref(452))
        lane = ['Up','Mid','Down'].index(tower.split('_')[2])
        assert lane!=1 and team in (0,1) and tower.endswith('newstyle_02')
        assert position(ref(452)).items() <= routes[team]['lanes'][lane]['towers'][1].items()
        path = [position(ref(i)) for i in (44,112,180)]
        assert position(ref(776))==path[-1]==position(ref(1044))
        assert position(ref(844))==position(t)
        for node,radius in [(t,1000),(ref(776),1000),(ref(908),10000),(ref(1044),4130)]:
            assert unpack_from('<i',component_data(node,104),64)[0]==radius
        spirits.append(dict(team=team,lane=lane,trigger=position(t),spawn=position(ref(516)),path=path))
    assert len(spirits)==4
    (out/'terrain'/'spirits.js').write_text(
        'export const spiritRoutes='+json.dumps(spirits,separators=(',',':'),allow_nan=False)+'\n')
