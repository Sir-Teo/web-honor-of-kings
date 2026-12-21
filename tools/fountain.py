"""Project PVP_16 revive formations and outer tower pickups onto browser terrain."""
from struct import unpack_from
from math import atan2
from scipy.spatial.transform import Rotation
from lane_routes import export_lanes, map_position
from apk_fields import fields
from export import UnityPy, json, out, source

# SideA/B extend beyond the 100-unit navigation grid. Move each formation
# inward as a group to leave at least one blocked half-cell at the map edge.
inset = 3

def export_fountain():
    data = source('fountain/prefab', '1cd66375ce632345')
    objects = {o.path_id:o for o in UnityPy.load(data).objects}

    def name(tr):
        raw = objects[tr.m_GameObject.m_PathID].get_raw_data()
        offset = 8 + unpack_from('<I', raw)[0]*12
        length = unpack_from('<I', raw, offset)[0]
        return raw[offset+4:offset+4+length].decode()

    transforms = [o.read() for o in objects.values() if o.type.name == 'Transform']
    nodes = {name(t):t for t in transforms}
    def trigger(key):
        node=nodes[key]
        go=objects[node.m_GameObject.path_id].read()
        records=[fields(objects[c.component.path_id]) for c in go.m_Component
                 if objects[c.component.path_id].type.name=='MonoBehaviour']
        data,=(r for r in records if 'Radius' in r)
        return map_position(objects,node),data
    radii,intervals=set(),set()
    teams,flowers = [],[]
    for side, color, sign in [('Left','Blue',1), ('Right','Red',-1)]:
        area = nodes['ReviveArea_'+side]
        origin = area.m_LocalPosition
        assert round(origin.x) == round(origin.z) == -55*sign
        q = area.m_LocalRotation
        rotation = Rotation.from_quat([q.x,q.y,q.z,q.w])
        children = [objects[c.m_PathID].read() for c in area.m_Children]
        points = {name(t):t.m_LocalPosition for t in children}
        x = inset if sign == 1 else 100-inset
        y = 100-x
        slots = []
        for i in range(5):
            p = points['SpawnPoint'+str(i)]
            dx,_,dz = rotation.apply([p.x,p.y,p.z])/1.11
            slots.append(dict(x=round(x+dx,4), y=round(y-dz,4)))
        tower = nodes['Tower_Spring_'+color].m_LocalPosition
        # Keep the actual emitter on the decorative mesh outside the playable grid.
        emitter = dict(x=round(50+tower.x/1.11,4), y=round(50-tower.z/1.11,4))
        center,spring=trigger('Trigger_Spring_'+color)
        camp=len(teams)+1
        assert spring['CampType']==camp and spring['onlySameCampTrigger']
        radii.add(spring['Radius'])
        for key,update in [('HPbuff',90015),('Speedbuff',900051),('LeaveSpring',900152)]:
            anchor,rule=trigger('Trigger_'+key+'_'+color)
            assert rule['TargetActorCamps']==[camp] and rule['IgnoreDeathActor']
            assert rule['TriggerActions'][0]['UpdateUniqueId']==update
            if key!='Speedbuff':assert anchor==center
            radii.add(rule['Radius'])
            intervals.add(rule['UpdateInterval'])
        teams.append(dict(**center,slots=slots,emitter=emitter))

        # Preserve the displacement from each tower, including the asymmetric side lanes.
        group = nodes['Mst_5_BuXueHuaGroup_'+color]
        children = [objects[c.m_PathID].read() for c in group.m_Children]
        offsets = []
        for lane,side in zip(['Up','Mid','Down'],['Top','Mid','Bot'][::sign]):
            tower = nodes['Tower_'+color+'_'+lane+'_newstyle_01'].m_LocalPosition
            flower = next(t for t in children if name(t)=='Mst_5_BuXueHua_'+side)
            p,q = flower.m_LocalPosition,flower.m_LocalRotation
            offsets.append(dict(dx=round((p.x-tower.x)/1.11,4),dy=round((tower.z-p.z)/1.11,4),
                                yaw=round(2*atan2(q.y,q.w),6)))
        flowers.append(offsets)
    (out/'terrain').mkdir(exist_ok=True)
    export_lanes(objects, transforms, nodes, name)
    (out/'terrain'/'dew.js').write_text(
        'export const dewOffsets='+json.dumps(flowers,separators=(',',':'))+'\n')
    radius,=radii
    interval,=intervals
    (out/'terrain'/'fountain.js').write_text(
        f'export const fountainRadius={radius/1110},springInterval={interval/1000}\n'
        'export const fountains='+json.dumps(teams,separators=(',',':'))+'\n')

if __name__ == '__main__':
    export_fountain()
