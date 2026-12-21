"""PVP_16 neutral spawn groups from the same scene as the towers and waves."""
import json
from math import hypot
from scipy.spatial.transform import Rotation
from export import out
from apk_fields import fields

# CommonSpawnGroup.TheActorMeta.ConfigId. Each side can have its own actor.
species = {
    266010:'azure', 266011:'crimson', 266008:'cheetah', 2660081:'cub',
    266023:'lizard', 2660142:'lizard', 266050:'spiketail', 266051:'spiketail',
    266052:'boar', 266053:'boar', 2660521:'piglet', 2660531:'piglet',
    266054:'firebeak', 2660541:'firebeak', 266060:'bear', 266061:'bear',
}

def export_camps(nodes, components, name, children, position):
    root = nodes['Xiagu_Tongyong_JungleMonster-4.0_5%_2']
    assert root.m_LocalRotation.w==1
    sides = [{},{}]

    def orientation(t):
        q = t.m_LocalRotation
        return Rotation.from_quat([q.x,q.y,q.z,q.w])

    def point(t,rotation):
        x,_,z = rotation.apply([0,0,1])
        return dict(**position(t),face=dict(x=round(float(x),6),y=round(float(-z),6)))

    def spawn(t):
        entries = [group for o in components[t.m_GameObject.m_PathID]
                   if (group:=fields(o)).get('SpawnerList')]
        if not entries:
            return None,None
        group, = entries
        actor = group['SpawnerList'][0]
        return species.get(actor['TheActorMeta']['ConfigId']),group

    for tr in children(root):
        kind,data = spawn(tr)
        if not kind:
            continue
        side = sides[int(name(tr).split('_')[2])-1]
        rotation = orientation(tr)
        actor = point(tr,rotation)
        # Pursuit sector fields use millimetres in XZ, a fixed-point direction
        # and cosine.
        pursuit = data['SpawnerList'][0]['Pursuit']
        origin, direction = pursuit['PursuitOrigin'], pursuit['PursuitDir']
        x,z = origin['x'],origin['z']
        dx,dz = direction['x'],direction['z']
        angle,r,cos = pursuit['PursuitAngle'],pursuit['PursuitRadius'],pursuit['CosHalfAngle']
        length = hypot(dx,dz)
        assert 0<angle<180 and 998<length<1002
        sector = dict(x=round(50+x/1110,4),y=round(50-z/1110,4),radius=round(r/1110,5),
                      dx=round(dx/length,6),dy=round(-dz/length,6),cos=cos/1000000)
        assert not data['StartUpDelayRandomRange'] and not data['SpawnInternvalRandomRange']
        respawn = data['SpawnInternval']/1000
        assert respawn==(90 if kind in ('azure','crimson') else 70)
        arrival = dict(start=data['StartUpDelay']/1000, duration=data['DisplayDelayTime']/1000)
        assert 0<arrival['start']<30 and arrival['duration']>0
        actor.update(respawn=int(respawn),sector=sector,arrival=arrival)
        side[kind] = actor
        for child in children(tr):
            # The den itself is behind the navigation edge. Its marker on
            # the path back to the den is reachable from the jungle.
            if name(child)=='PreReturnToBornPos':
                assert kind=='lizard'
                actor['den'] = position(tr)
                actor.update(position(child))
            small,extra = spawn(child)
            if small:
                assert (kind,small) in (('cheetah','cub'),('boar','piglet'))
                assert extra['SpawnerList'][0]['Pursuit']==pursuit
                side[small] = point(child,rotation*orientation(child))
        assert (kind=='lizard')==('den' in actor)

    assert all(set(side)==set(species.values()) for side in sides)
    pits = {}
    def timing(t):
        group,=(r for o in components[t.m_GameObject.m_PathID] if 'StartUpDelay' in (r:=fields(o)))
        assert not group['StartUpDelayRandomRange'] and not group['SpawnInternvalRandomRange']
        assert not group['SpawnTimes'] and not group['bTriggerSpawn']
        assert bool(group['KillCurrentWhenSwitch'])==bool(group['InvalidTime'])
        return dict(start=group['StartUpDelay']/1000,entrance=group['DisplayDelayTime']/1000,
                    respawn=group['SpawnInternval']/1000,until=group['InvalidTime']/1000 or None)
    phases=[]
    for key,suffixes in [('overlord',('littleduke','duke')),
                         ('tyrant',('baojun','baojunadvance'))]:
        pits[key] = []
        for i,suffix in enumerate(suffixes):
            t = nodes['pvp_jungle_'+suffix]
            pits[key].append(point(t,orientation(t)))
            phase=timing(t)
            if key=='overlord':phases.append(phase)
            else:assert phases[i]==phase
    upper = nodes['pvp_jungle_baojunAncientDuke']
    lower = nodes['pvp_jungle_baojunAncientBaoJun']
    assert lower.m_Father.m_PathID==upper.object_reader.path_id
    phases.append(timing(upper))
    pits['storm'] = [point(upper,orientation(upper)),point(lower,orientation(upper)*orientation(lower))]
    def export(key,records):
        return 'export const '+key+'='+json.dumps(records,separators=(',',':'),allow_nan=False)+'\n'
    (out/'terrain'/'camps.js').write_text(export('campSites',sides)+export('riverSites',pits)+export('riverPhases',phases))
