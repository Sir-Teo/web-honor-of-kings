"""Liu Shan's spinning rings, wind plane and two-layer rim in 12.1.1.10."""
from struct import pack,unpack_from
from zlib import crc32
from UnityPy.export.Texture2DConverter import astc
from export import Image,UnityPy,decode,out,rig,source,sources,texture2ddecoder
from effect_mesh import effect_geometry
from level_up import gradient_keys

# Detached pixel streams selected by format, dimensions and appearance.
images={
    'band':('1377c677e11c718b','4c3ddee39ed053c1'),
    'inner':('48065d515a9edcbe','ffc7b84a4d9f7fd2'),
    'noise':('6a02730b78d84397','a1d46d5c53ed6af0'),
    'rim':('ca6200db5870015c','7061591662ef067c'),
    'streak':('de19f49ecc91323c','140cb997c683631f'),
    'wind':('8d06e98b3f0bfbd8','9cd6d302ce65d990')
}
bindings={
    'keji':('ring','d55af95ca70b5bfd','band','noise'),
    'keji02':('ring','4aa18714d8dc6946','inner','noise'),
    'ray':('rim','631bd14551917341','rim','streak'),
    'wind001':('wind','f14ded078322a51c','wind',None)
}

def read(role,key,kind):
    return next(o for o in UnityPy.load(source('liu-shan/rotor/'+role,key)).objects if o.type.name==kind)

def image(name):
    key,stream=images[name]
    obj=read(name+'/Texture2D',key,'Texture2D')
    tex=obj.read()
    file='mech-'+name+'.png'
    raw=source(file,stream)
    w,h=tex.m_Width,tex.m_Height
    assert len(raw)==tex.m_StreamData.size and w==h
    if tex.m_TextureFormat==50:
        pic=astc(raw,w,h,(6,6))
    else:
        fn={45:texture2ddecoder.decode_etc2,47:texture2ddecoder.decode_etc2a8}[tex.m_TextureFormat]
        pic=Image.frombytes('RGBA',(w,h),fn(raw,w,h),'raw','BGRA')
    pic.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file]['match']='visual'
    return obj.path_id

def animation():
    controller=read('Controller','0c58ceb29e3b75b7','AnimatorController')
    raw=source('liu-shan/rotor/AnimationClip','f389a494c167c988')
    assert pack('<q',next(iter(UnityPy.load(raw).objects)).path_id) in controller.get_raw_data()
    clip=decode(raw,{},ui=True)
    # Only keji's vertical offset changes. Two other material paths in
    # the controller are absent from both of these mobile prefabs.
    track=(crc32(b'keji'),crc32(b'_DissolveTex_ST'))
    moving={k:v for (k,_),v in zip(clip['tracks'],zip(*clip['rows'])) if min(v)!=max(v)}
    assert list(moving)==[track]
    values=moving[track]
    speed=values[30]
    assert all(abs(v-min(i/clip['rate']*speed,2))<1e-4 for i,v in enumerate(values))
    return controller.path_id,speed

def material(name,ids):
    mesh,key,main,secondary=bindings[name]
    obj=read(name+'/Material',key,'Material')
    props=obj.read().m_SavedProperties
    floats,colors,maps=map(dict,(props.m_Floats,props.m_Colors,props.m_TexEnvs))
    ray=name=='ray'
    tint=colors['_Color' if ray else '_TintColor']
    data=dict(mesh=mesh,tint=[tint.r,tint.g,tint.b,tint.a],gain=floats['_MMultiplier' if ray else '_TintColorMultiplier'])
    def texture(slot,key):
        m=maps[slot]
        assert m.m_Texture.m_PathID==ids[key] and m.m_Offset.x==m.m_Offset.y==0
        return dict(name='mech-'+key,repeat=[m.m_Scale.x,m.m_Scale.y])
    data['map']=texture('_MainTex1' if ray else '_MainTex',main)
    if ray:
        data.update(mask=texture('_MainTex2',secondary),distort=colors['_UVXX'].r,
            scroll=[floats['_ScrollX']/20,floats['_Scroll2X']/20])
        assert floats['_DestBlend']==10
    elif secondary:
        data.update(mask=texture('_DissolveTex',secondary),threshold=floats['_dissolveThreshold'],
            range=floats['_dissolveThresholdRange'],cutoff=floats['_CutOff'])
    return obj.path_id,data

def export_spin():
    ids={k:image(k) for k in images}
    controller,speed=animation()
    meshes={}
    mesh_ids={}
    for name,key in [('ring','a488c127f60801e7'),('rim','fc5b47a42e49da25'),('wind','5e3260278c80124c')]:
        obj=read(name+'/Mesh',key,'Mesh')
        meshes[name],_=effect_geometry(obj.read(),vertex_alpha=name!='wind')
        mesh_ids[name]=obj.path_id
    materials={k:material(k,ids) for k in bindings}
    tiers={}
    for tier,key in [('standard','fc048e192e81ce10'),('eco','17f0cc6865941566')]:
        raw=source('liu-shan/rotor/'+tier,key)
        nodes,_=rig(raw)
        objs=list(UnityPy.load(raw).objects)
        names={o.path_id:o.read().m_Name for o in objs if o.type.name=='GameObject'}
        assert next(o.read().m_Controller.m_PathID for o in objs if o.type.name=='Animator')==controller
        renderers={unpack_from('<q',o.get_raw_data(),4)[0]:o.get_raw_data() for o in objs if o.type.name=='ParticleSystemRenderer'}
        parent=next(n for n in nodes.values() if n['name']=='LiuChan_loop03_spell01')
        layers={}
        for o in objs:
            if o.type.name!='ParticleSystem':continue
            p=o.read()
            ident=p.m_GameObject.path_id
            name=names[ident]
            mat,data=materials[name]
            renderer=renderers[ident]
            assert unpack_from('<q',renderer,124)[0]==mat and unpack_from('<i',renderer,180)[0]==4
            assert pack('<q',mesh_ids[data['mesh']]) in renderer
            node=next(n for n in nodes.values() if n['name']==name)
            anchor=nodes[node['parent']]
            nested=anchor!=parent
            if nested:assert anchor['name']=='keji' and nodes[anchor['parent']]==parent
            a=p.InitialModule
            assert not a.startSpeed.scalar and not p.SizeModule.enabled and not p.startDelay.scalar
            assert p.scalingMode in (0,1)
            inherited=parent['scale'][0]*(anchor['scale'][0] if nested else 1)
            size=a.startSize.scalar*node['scale'][0]*(inherited if not p.scalingMode else 1)
            count=min(a.maxNumParticles,int(p.EmissionModule.m_Bursts[0].countCurve.scalar))
            layers[name]=dict(**data,**gradient_keys(p),count=count,position=node['position'],rotation=node['rotation'],
                width=[[0,size]],life=a.startLifetime.scalar,angle=a.startRotation.scalar,
                spread=a.startRotation.minScalar-a.startRotation.scalar if a.startRotation.minMaxState==3 else 0,
                spin=p.RotationModule.curve.scalar if p.RotationModule.enabled else 0)
            if nested:layers[name]['parent']={k:anchor[k] for k in ('position','rotation','scale')}
        tiers[tier]=layers
        if tier=='standard':root=parent
        else:assert all(root[k]==parent[k] for k in ['position','rotation','scale'])
    assert tiers['eco']=={k:tiers['standard'][k] for k in ('keji','ray')}
    assert tiers['standard'].keys()==bindings.keys()
    return dict(meshes=meshes,layers=tiers['standard'],low=list(tiers['eco']),offsetSpeed=speed,
        position=root['position'],rotation=root['rotation'],scale=root['scale'])

