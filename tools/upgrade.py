"""Level dial and skill button arrows from the international battle HUD."""
from struct import pack
from effect_mesh import effect_geometry
from export import Image, UnityPy, json, out, source, sources, texture2ddecoder
from level_up import gradient_keys, particle_layer
from motion import decode


def artwork(name,material,texture,pixels,width,height):
    prefix='upgrade-'+name
    blob=source(prefix+'/material',material)
    mat,=UnityPy.load(blob).objects
    img,=UnityPy.load(source(prefix+'/texture',texture)).objects
    assert pack('<q',img.path_id) in blob
    tex=img.read()
    assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat)==(width,height,47)
    file=prefix+'.png'
    data=source(file,pixels)
    assert len(data)==tex.m_CompleteImageSize
    raw=texture2ddecoder.decode_etc2a8(data,width,height)
    Image.frombytes('RGBA',(width,height),raw,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file]['match']='visual'
    return pack('<q',mat.path_id)


def export_upgrades():
    head=artwork('arrow','29a6956d5b8e9f20','b3cd87090152bbd5','d99f8f54ebde76e5',128,128)
    trail=artwork('tail','532b12482105534d','9acc12b408719483','56651df3c4667a23',64,32)
    mesh,=UnityPy.load(source('upgrade/plane','dea772b10caa79a9')).objects
    _,geo=effect_geometry(mesh.read())
    # The health-bar mesh is a flat subdivided rectangle with mirrored U.
    for (x,y,z),(u,v) in zip(geo.m_Vertices,geo.m_UV0):
        assert max(abs(z),abs(.5-x/1.28-u),abs(.5+y/1.28-v))<.002
    clips={}
    for name,key,anim in [('skill','1a20f5f2c84215a0','5ae1546a88929075'),
                          ('dial','c3ea773931f200bb','ff7799b24dc5c3f5')]:
        objects={o.path_id:o for o in UnityPy.load(source('upgrade/'+name+'/prefab',key)).objects}
        def read(ref):return objects[ref.path_id].read(check_read=False)
        def component(node,kind):
            parts=(objects[c.component.path_id] for c in read(node.m_GameObject).m_Component)
            return next(part for part in parts if part.type.name==kind)
        data=source('upgrade/'+name+'/clip',anim)
        take,=UnityPy.load(data).objects
        root,=[o.read(check_read=False) for o in objects.values() if o.type.name=='Animation'
               and o.read(check_read=False).m_Animation.path_id==take.path_id]
        parent=read(read(root.m_GameObject).m_Component[0].component)
        children={read(t.m_GameObject).m_Name:t for t in map(read,parent.m_Children)}
        clip=decode(data,{},ui=True)
        offsets={}
        i=0
        for path,kind in clip['tracks']:
            offsets[path]=i
            i+={'scalar':1,'position':3}[kind]
        result=clips[name]=dict(rate=clip['rate'],layers=[])
        for node,mat in [('jiantou',head),('jiantou_wei',trail),('jiantou_wei_2',trail)]:
            if name=='skill' and node=='jiantou_wei_2':continue
            obj=children[node]
            tr=obj.m_LocalScale
            y=offsets[node]+1
            active=offsets[node,'m_IsActive']
            if name=='dial':
                assert mat in component(obj,'MeshRenderer').get_raw_data()
                assert component(obj,'MeshFilter').read().m_Mesh.path_id==mesh.path_id
                alpha=offsets[node,'material._TintColor.a']
                assert all(row[offsets[node,'material._TintColor.'+c]]==.5 for row in clip['rows'] for c in 'rgb')
                layer=dict(width=round(1.28*tr.x,4),height=round(1.28*tr.y,4))
                layer['frames']=[[row[y],round(min(1,row[alpha]*2)*row[active],5)] for row in clip['rows']]
            else:
                assert mat in component(obj,'ParticleSystemRenderer').get_raw_data()
                p=component(obj,'ParticleSystem').read()
                assert p.simulationSpeed==1 and p.startDelay.scalar==0
                if mat==head:
                    init=p.InitialModule
                    burst,=p.EmissionModule.m_Bursts
                    assert (burst.time,burst.countCurve.scalar,init.startSpeed.scalar)==(0,1,0)
                    size=init.startSize.scalar
                    layer=dict(life=round(init.startLifetime.scalar,4),**gradient_keys(p),
                               width=[[0,size,0,0],[1,size,0,0]])
                else:
                    layer=particle_layer(p)
                    layer.update(density=round(p.EmissionModule.rateOverDistance.scalar,4),
                                 scale=round(tr.x,5),speed=p.InitialModule.startSpeed.scalar)
                layer['start']=next(i for i,r in enumerate(clip['rows']) if r[active])
                layer['positions']=[r[y] for r in clip['rows']]
            result['layers'].append(layer)
    (out/'upgrade.json').write_text(json.dumps(clips,separators=(',',':'),allow_nan=False)+'\n')
