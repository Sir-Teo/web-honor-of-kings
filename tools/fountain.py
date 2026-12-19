"""Project PVP_16's two revive formations onto the browser terrain."""
from struct import unpack_from
from scipy.spatial.transform import Rotation
from export import UnityPy, json, out, source

# SideA/B extend beyond the 100-unit navigation grid. Move each formation
# inward as a group to leave at least one blocked half-cell at the map edge.
inset = 3
radius = 4.5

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
    teams = []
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
        teams.append(dict(x=x,y=y,slots=slots,emitter=emitter))
    (out/'terrain').mkdir(exist_ok=True)
    (out/'terrain'/'fountain.js').write_text(
        'export const fountainRadius='+str(radius)+'\nexport const fountains='+json.dumps(teams,separators=(',',':'))+'\n')

if __name__ == '__main__':
    export_fountain()
