"""Skinned glow and smoke on the Tempest Dragon's battle prefab."""
from struct import pack, unpack_from
import UnityPy

def storm_effect(source,prefab,mesh,colors):
    glow=mesh.read().m_Name.endswith('Vfx01')
    prefix='storm-'+('glow' if glow else 'smoke')
    key='850999b4b7326573' if glow else '023d642d90c21382'
    material=next(o for o in UnityPy.load(source(prefix+'/Material',key)).objects if o.type.name=='Material')
    assert any(pack('<q',mesh.path_id) in o.get_raw_data() and pack('<q',material.path_id) in o.get_raw_data()
               for o in UnityPy.load(prefab).objects if o.type.name=='SkinnedMeshRenderer')
    data=material.get_raw_data()
    def values(name,fmt='f'):
        start=data.index(pack('<I',len(name))+name.encode())+4
        return unpack_from('<'+fmt,data,start+((len(name)+3)//4)*4)
    def texture(name,key,file):
        tex=next(o for o in UnityPy.load(source(prefix+'/'+name,key)).objects if o.type.name=='Texture2D')
        _,ident,sx,sy,x,y=values(name,'iq4f')
        assert ident==tex.path_id
        # Original Texture2D metadata is linked, detached image streams are unconfirmed.
        return dict(substitute=file,repeat=[sx,sy],offset=[x,y])
    result=dict(alpha=[round(c[3]*255) for c in colors])
    if glow:
        result.update(map=texture('_MainTex','9007dfd602ee6021','flash-glow.png'),
                      tint=values('_TintColor','4f'),gain=values('_TintColorMultiplier')[0])
    else:
        result.update(map=texture('_MainTex1','a1165322d3b38469','golem-noise.png'),
                      mask=texture('_MainTex2','110eed7763066ecf','arthur-flame.png'),
                      tint=values('_Color','4f'),gain=values('_MMultiplier')[0],
                      speed=[values('_Scroll'+axis)[0] for axis in ['X','Y','2X','2Y']])
    return result
