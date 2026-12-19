"""Healing Dew flower, growth animation and BuXueHua countdown from 12.1.1.10."""
from math import atan2, tau
from struct import pack
from effect_mesh import effect_mesh
from export import UnityPy, json, mesh, out, root, source, sources, texture


def export_dew():
    mesh('dew.json','a3b006979155b956','dew')
    mat=source('dew/Material','af69e8571de68a9d')
    image=source('dew/Texture2D','aec9009d3cc54b9b')
    material=next(o for o in UnityPy.load(mat).objects if o.type.name=='Material')
    tex=next(o for o in UnityPy.load(image).objects if o.type.name=='Texture2D')
    assert pack('<q',material.path_id) in (root/sources['dew-rig']['key']).read_bytes()
    assert pack('<q',tex.path_id) in mat
    t=tex.read()
    assert t.m_Name=='PGD_M_MYHD_Fish_01_D' and t.m_TextureFormat==45
    texture('dew-body.png','9df85dd52fbcef6f',t.m_Width,t.m_Height)
    sources['dew-body.png'].update(match='visual',texture='object:'+str(tex.path_id))

    key='0b5613d1396258c4'
    ring=effect_mesh('dew/countdown','322711bbe00e2a54','47df4e12f570b113',
                     key,'b3b4d49281f71378',vertex_alpha=True)
    props=next(o.read().m_SavedProperties for o in UnityPy.load((root/key).read_bytes()).objects
               if o.type.name=='Material')
    tint=dict(props.m_Colors)['_TintColor']
    ring['color']=[round(getattr(tint,c),6) for c in 'rgba']
    ring['intensity']=dict(props.m_Floats)['_TintColorMultiplier']
    # The four concentric strips have separate vertex opacity curves.
    # Group their quads by angle so drawRange can reveal them together.
    indices=ring['index']
    sectors=[[] for _ in range(64)]
    for i in range(0,len(indices),6):
        quad=indices[i:i+6]
        assert len(set(quad))==4
        x,y=[sum(ring['position'][j*3+k] for j in set(quad)) for k in (0,1)]
        sectors[int((atan2(x,y)/tau%1)*len(sectors))].extend(quad)
    assert all(len(s)==24 for s in sectors)
    ring.update(index=sum(sectors,[]),sectors=len(sectors))
    (out/'dew-countdown.json').write_text(json.dumps(ring,separators=(',',':'),allow_nan=False)+'\n')
