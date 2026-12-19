"""Extract the golem defeat skins and the material channels in their shared clip."""
from struct import pack, unpack_from
from zlib import crc32
from export import UnityPy, decode, json, mesh, out, rig, source

def export_golem_deaths():
    for key,prefab,model,material in [
        ('azure','280a41d87acd8f5f','1284db0f0076be29','63c43b9651a53b12'),
        ('crimson','3b4780d489671e85','76b39cb424ee8bd3','514b6576239ccabe')
    ]:
        prefix=key+'-defeat/'
        part=mesh(prefix+'Mesh',model,key,detail=True,golem_effect=True)
        prefab_data=source(prefix+'prefab',prefab)
        nodes,skins=rig(prefab_data)
        shape=next(o for o in UnityPy.load(source(prefix+'Mesh',model)).objects
                   if o.type.name=='Mesh' and o.read().m_Name==part['name'])
        mat=next(o for o in UnityPy.load(source(prefix+'Material',material)).objects if o.type.name=='Material')
        assert shape.path_id in skins
        assert any(pack('<q',shape.path_id) in o.get_raw_data() and pack('<q',mat.path_id) in o.get_raw_data()
                   for o in UnityPy.load(prefab_data).objects if o.type.name=='SkinnedMeshRenderer')
        data=mat.get_raw_data()
        def values(name,fmt='f'):
            i=data.index(pack('<I',len(name))+name.encode())+4
            return unpack_from('<'+fmt,data,i+((len(name)+3)//4)*4)
        curves={}
        clip=decode(source(key+'-dead.json','8789fd05b52fe5a0'),nodes,materials=curves)
        path=part['name'].encode()
        dissolve=(crc32(b'_dissolveThreshold')&0xfffffff)|0x80000000
        threshold=curves[crc32(path),dissolve]
        assert abs(threshold[0]-values('_dissolveThreshold')[0])<1e-5
        # Both body renderers carry a descending 1..0 scalar in the Dead clip.
        fade=curves[crc32(path.replace(b'_TX_',b'_')),0x810cfa85]
        assert len(threshold)==len(fade)==len(clip['rows']) and fade[0]==1 and fade[-1]==0
        part['defeat']=dict(rate=clip['rate'],threshold=threshold,fade=fade,
            tint=values('_Color','4f'),gain=values('_MMultiplier')[0],
            width=values('_dissolveThresholdRange')[0],uv=values('_MainTex2','iq4f')[2:],
            speed=[values('_Scroll2'+axis)[0] for axis in 'XY'])
        (out/(key+'-defeat.json')).write_text(json.dumps(part,separators=(',',':'))+'\n')
