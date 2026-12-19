"""Visioncupbig eye meshes, local poses and material motion from the PVP_16 package."""
from struct import pack,unpack_from
from zlib import crc32
from effect_mesh import effect_geometry
from export import UnityPy,decode,json,out,rig,source


def export_spirit_eye():
    def read(name,key):return source('spirit-eye/'+name,key)
    prefab=read('prefab','f9f292408bfe992c')
    objects=list(UnityPy.load(prefab).objects)
    nodes=rig(prefab)[0]
    def owner(obj,component):
        ref=pack('<q',obj.path_id)
        data,=[o.get_raw_data() for o in objects if o.type.name==component and ref in o.get_raw_data()]
        return unpack_from('<q',data,4)[0]
    def pose(node):
        return {k:[round(v,6) for v in node[k]] for k in ('position','rotation','scale')}

    eye='yanjing_cpmj_hjj_001'
    parent,=[k for k,n in nodes.items() if n['name']==eye and nodes[n['parent']]['name'].endswith('loop_02')]
    children={n['name']:n for n in nodes.values() if n['parent']==parent}
    mesh=read('Mesh','86311796547c54c6')
    meshes={o.read().m_Name:o for o in UnityPy.load(mesh).objects if o.type.name=='Mesh'}
    parts=[]
    for i,key in enumerate(['c9e48483bb9967bb','9f6d99756d059009','4486b73f56a3d05e'],1):
        name=f'yanjing_cpmj_hjj_{i:03d}'
        obj=meshes[name]
        data=read(name+'/Material',key)
        mat,=[o for o in UnityPy.load(data).objects if o.type.name=='Material']
        assert owner(obj,'MeshFilter')==owner(mat,'MeshRenderer')
        props=mat.read().m_SavedProperties
        tint=dict(props.m_Colors)['_Color' if i==2 else '_Fnl_Color']
        part,_=effect_geometry(obj.read(),vertex_alpha=i!=3)
        part.update(pose=pose(children[name]),color=[round(getattr(tint,c),6) for c in 'rgb'])
        parts.append(part)

    rise=decode(read('rise','2199788a535c9036'),nodes)
    assert all(nodes[k]['parent']=='0' for k,_ in rise['tracks'])
    assert [p for k,p in rise['tracks']]==['position','scale']
    assert rise['rows'][-1]==[round(v,5) for k in ('position','scale') for v in nodes[parent][k]]
    loop=decode(read('loop','9d0959baaf875766'),nodes,ui=True)
    # The looping clip moves the effect and pans the iris texture horizontally.
    path=crc32((eye+'/'+parts[2]['name']).encode())
    offset=(crc32(b'_MainTex_ST')&0xfffffff)|0x20000000
    assert loop['tracks'][:2]==[[(0,1),'position'],[(path,offset),'scalar']]
    assert all(row[4:]==[1,1,0] for row in loop['rows'])
    result=dict(rotation=pose(nodes[parent])['rotation'],parts=parts,
                rise=dict(rate=rise['rate'],frames=rise['rows']),
                loop=dict(rate=loop['rate'],frames=[row[:4] for row in loop['rows']]))
    (out/'spirit-eye.json').write_text(json.dumps(result,separators=(',',':'),allow_nan=False)+'\n')
