"""12.1.1.10 Overcharge and Robo Smash mobile renderers and material clips."""
from struct import unpack_from,pack
from zlib import crc32
from export import UnityPy,decode,rig,source
from effect_mesh import effect_geometry
from level_up import gradient_keys,size_keys
from mech_spin import image

# Detached streams matched visually within the APK and checked against
# the Texture2D format and size. The two arcs share one trail.
textures={
    'sweep':('ce1955e35c459149','0c58237c5e192b42'),
    'ribbons':('d65a0d28c4830b5c','37e344f205ee1550'),
    'gust':('cee2bc695c514148','4459fca616a27e75'),
    'halo':('6641ab2d34d94eaf','e9267f571b9b1bc8'),
    'shell':('c006bfc11296cf92','4efd6c615c8949e9'),
    'veil':('da61056e481abee8','bbdd9c1c09aab892')
}

def read(key,role,kind):
    return next(o for o in UnityPy.load(source('liu-shan/'+role,key)).objects if o.type.name==kind)

def prefab(role,key):
    data=source('liu-shan/'+role+'/prefab',key)
    objects=list(UnityPy.load(data).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    nodes={n['name']:n for n in rig(data)[0].values()}
    parts={}
    for o in objects:
        kind=o.type.name
        if kind not in ('MeshRenderer','MeshFilter','ParticleSystemRenderer','ParticleSystem','Animator'):continue
        name=names[unpack_from('<q',o.get_raw_data(),4)[0]]
        parts.setdefault(name,{})[kind]=o
    return nodes,parts

def transform(node):
    return {k:node[k] for k in ('position','rotation','scale')}

def curves(clip,name):
    # The controller includes tracks for emitters removed in the mobile
    # prefabs. Resolve each material by its object path and property.
    path=crc32(name.encode())
    channels={}
    col=0
    for (k,attr),kind in clip['tracks']:
        if k==path:channels[attr]=col
        col+=1 if kind=='scalar' else 4 if kind=='quaternion' else 3
    assert channels and col==len(clip['rows'][0])
    def value(row,label,default,index=None):
        tag=crc32(label.encode()) if isinstance(label,str) else label
        if index is not None:tag=tag&0xfffffff|index<<28
        return row[channels[tag]] if tag in channels else default
    return value

def renderer(label,name,mesh,material,main,ids,clip,nodes,parts,low):
    path='skills/'+label
    model=read(mesh,path+'/Mesh','Mesh')
    mat=read(material,path+'/Material','Material')
    for group in (parts,low) if name in low else (parts,):
        assert unpack_from('<q',group[name]['MeshFilter'].get_raw_data(),16)[0]==model.path_id
        assert unpack_from('<q',group[name]['MeshRenderer'].get_raw_data(),124)[0]==mat.path_id
    geo,_=effect_geometry(model.read(),vertex_alpha=label.startswith('claw/'))
    props=mat.read().m_SavedProperties
    maps,colors,numbers=map(dict,(props.m_TexEnvs,props.m_Colors,props.m_Floats))
    m=maps['_MainTex']
    assert m.m_Texture.path_id==ids[main]
    value=curves(clip,name)
    tint=colors.get('_TintColor')
    rgba=[tint.r,tint.g,tint.b,tint.a] if tint else [1]*4
    frames=[]
    for row in clip['rows']:
        uv=[value(row,'_MainTex_ST',v,i) for i,v in enumerate([m.m_Scale.x,m.m_Scale.y,m.m_Offset.x,m.m_Offset.y])]
        color=[value(row,'_TintColor',v,i+4) for i,v in enumerate(rgba)]
        gain=numbers.get('_TintColorMultiplier',value(row,'_Level',numbers.get('_Level',1),8))
        enabled=value(row,'m_Enabled',1)
        frames.append([*uv,*[round(c*gain,6) for c in color[:3]],min(1,color[3]*gain)*enabled])
    # Retain the frame where the last fade reaches zero for interpolation.
    if name!='mask':frames=frames[:max(i for i,f in enumerate(frames) if f[7])+2]
    layer=dict(shape=geo,map='mech-'+main,low=name in low,frames=frames,**transform(nodes[name]))
    if '_ColorMaskTex' in maps:
        mask=maps['_ColorMaskTex']
        assert mask.m_Texture.path_id==ids['ribbons']
        layer.update(mask='mech-ribbons',maskOffset=[mask.m_Offset.x,mask.m_Offset.y])
    if '_CutOff' in numbers:layer['cutoff']=numbers['_CutOff']
    return layer

def export_skill(label,standard,eco,root,controller,clipkey,bindings):
    path='skills/'+label
    nodes,parts=prefab(path,standard)
    simple,low=prefab(path+'-low',eco)
    ctrl=read(controller,path+'/Controller','AnimatorController')
    for components in (parts,low):
        assert components[root]['Animator'].read().m_Controller.path_id==ctrl.path_id
    raw=source('liu-shan/'+path+'/AnimationClip',clipkey)
    assert pack('<q',next(iter(UnityPy.load(raw).objects)).path_id) in ctrl.get_raw_data()
    clip=decode(raw,{},ui=True)
    assert clip['rate']==30
    ids={key:image(key,textures[key],'skills') for key in
        (['sweep','ribbons','gust'] if label=='claw' else ['halo','veil','shell'])}
    layers={}
    for key,binding in bindings.items():
        name=binding[0]
        if name in low:assert transform(nodes[name])==transform(simple[name])
        layers[key]=renderer(label+'/'+key,*binding,ids,clip,nodes,parts,low)
    assert transform(nodes[root])==transform(simple[root])
    data=dict(rate=clip['rate'],root=transform(nodes[root]),layers=layers)
    if label=='shield':
        name='LiuChan_loop_sepll01'
        mat=read('24132513b69b6ee4',path+'/halo/Material','Material')
        for group in (parts,low):
            assert unpack_from('<q',group[name]['ParticleSystemRenderer'].get_raw_data(),124)[0]==mat.path_id
        props=mat.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==ids['halo']
        tint=dict(props.m_Colors)['_TintColor']
        p=parts[name]['ParticleSystem'].read()
        a=p.InitialModule
        data['halo']=dict(**gradient_keys(p),width=size_keys(p.SizeModule.curve,a.startSize.scalar),
            life=a.startLifetime.scalar,spin=p.RotationModule.curve.scalar,angle=a.startRotation.scalar,
            tint=[tint.r,tint.g,tint.b,tint.a],gain=dict(props.m_Floats)['_TintColorMultiplier'])
    return data

def export_claw():
    return export_skill('claw','bfe35ce80d211563','d9c7130eab1e0772','LiuChan_attack02_spell011',
        'a4f4020076eb220b','cc18f2ab9ee5ea48',{
            'arc':('ms_CPgt_zy_231','65ecd87f17823e11','2c64acad3e3f2fc4','sweep'),
            'edge':('ms_CPgt_zy_232','1ff2f5106dbb50b9','262a718c3488457e','sweep'),
            'wind':('ms_CPgt_zy_235','5e7c002dcc71646a','6d57efe99f4e71d1','gust')})

def export_shield():
    return export_skill('shield','9193c1f3a31dddd3','c5a894947772daf5','LiuChan_attack01_spell01 (2)',
        '8617f9c294815bd8','89cd7929fba7d658',{
            'shell':('ms_CPgt_zy_224','af7349d11d216dca','0df8b242bfdd49b1','shell'),
            'veil':('mask','c02fd4331224b416','a0f6c5e77223ee48','veil')})

def export_warning():
    ids={k:image(k,pair,'warning') for k,pair in {
        'landing':('254d6933d7b04588','fe59ec44ac267170'),
        'cloud':('820b2424d0b5f9f2','4bba0b17b968d954'),
        'wash':('1541860f27ce9bdb','3e520ed3ec0f3f88')}.items()}
    nodes,parts=prefab('warning','73b442d9415f250f')
    simple,low=prefab('warning-low','ee9fbefa7c619936')
    result={}
    for name,key,material,mesh in [
        ('guangquan2','landing','6b9f9e2659c50860','0b324740f958166a'),
        ('guangyun','wash','31325bc1c39783e5','292c30badbc9ed48')]:
        path='warning/'+key
        mat=read(material,path+'/Material','Material')
        obj=read(mesh,path+'/Mesh','Mesh')
        shape,_=effect_geometry(obj.read())
        # The two meshes put their centers at opposite texture corners.
        centers={tuple(shape['uv'][2*i:2*i+2]) for i in range(len(shape['position'])//3)
            if all(abs(v)<.001 for v in shape['position'][3*i:3*i+3])}
        assert len(centers)==1
        quadrant=[(1-v)/2 for v in centers.pop()]
        for components in (parts,low) if name in low else (parts,):
            renderer=components[name]['ParticleSystemRenderer'].get_raw_data()
            assert unpack_from('<q',renderer,124)[0]==mat.path_id and pack('<q',obj.path_id) in renderer
        props=mat.read().m_SavedProperties
        colors,numbers,maps=map(dict,(props.m_Colors,props.m_Floats,props.m_TexEnvs))
        p=parts[name]['ParticleSystem'].read()
        a=p.InitialModule
        assert not p.startDelay.scalar and not a.startSpeed.scalar and p.SizeModule.enabled
        layer=dict(**gradient_keys(p),shape=shape,map='mech-'+key,low=name in low,quadrant=quadrant,
            life=a.startLifetime.scalar,width=size_keys(p.SizeModule.curve,a.startSize.scalar),
            **transform(nodes[name]))
        if key=='landing':
            for field,values in transform(nodes[name]).items():
                assert all(abs(x-y)<1e-6 for x,y in zip(values,simple[name][field]))
            other=low[name]['ParticleSystem'].read()
            assert gradient_keys(other)==gradient_keys(p)
            assert size_keys(other.SizeModule.curve,other.InitialModule.startSize.scalar)==layer['width']
            assert maps['_MainTex1'].m_Texture.path_id==ids[key] and maps['_MainTex2'].m_Texture.path_id==ids['cloud']
            assert not numbers['_ScrollX'] and not numbers['_ScrollY']
            layer.update(mask='mech-cloud',distort=colors['_UVXX'].r,gain=numbers['_MMultiplier'],
                drift=[numbers['_Scroll2X']/20,numbers['_Scroll2Y']/20])
        else:
            assert maps['_MainTex'].m_Texture.path_id==ids[key]
            layer.update(cutoff=numbers['_CutOff'],gain=numbers['_TintColorMultiplier'])
        result[key]=layer
    return result

def export_impact():
    path='impact/'
    nodes,parts=prefab('impact','4321f36871fce0e3')
    _,low=prefab('impact-low','b5cbdd1e47512d80')
    root='LiuChan_attack01_spell02 (2)'
    ctrl=read('0dfc6f2f7fd8ca0b',path+'Controller','AnimatorController')
    for group in (parts,low):
        assert group[root]['Animator'].read().m_Controller.path_id==ctrl.path_id
    raw=source('liu-shan/impact/AnimationClip','1a6feab5081b8027')
    assert pack('<q',next(iter(UnityPy.load(raw).objects)).path_id) in ctrl.get_raw_data()
    clip=decode(raw,{},ui=True)
    assert clip['rate']==60
    result=dict(rate=clip['rate'],height=nodes[root]['position'][1],layers={})
    ids={k:image(k,pair,'impact') for k,pair in {
        'dome':('cfc34ecdfda4b663','f48d49dc66c7fe0b'),
        'cracks':('50ca261b024cc15e','f3c96ff5c14f9167'),
        'smoke':('66154b54744bc5b2','42e035b850662890')}.items()}
    # The crater and light are also bound by Lian Po's Tremor.
    for key,tex in [('slam-crater','d9f5c0c46b3daacb'),('level-glow_shan','dd92e8c1afa35446')]:
        ids[key]=read(tex,path+key+'/Texture2D','Texture2D').path_id
    for name,key,mat,mesh in [
        ('qiu','dome','68b54a557aa96954','d41fca4a065fb612'),
        ('ms_CPmj_yl_007','cracks','8e172ac9dcec9e94','2c59d080fe7e88e1'),
        ('dilie','slam-crater','d5e3ad37671ff3d4','d36b3e81a1fd6ad3'),
        ('glow_b','level-glow_shan','ef917ce65d321b9c',None)]:
        prefix=path+key
        material=read(mat,prefix+'/Material','Material')
        obj=read(mesh,prefix+'/Mesh','Mesh') if mesh else None
        props=material.read().m_SavedProperties
        maps,colors,numbers=map(dict,(props.m_TexEnvs,props.m_Colors,props.m_Floats))
        main=maps['_MainTex']
        assert main.m_Texture.path_id==ids[key]
        particle='ParticleSystem' in parts[name]
        for group in (parts,) if particle else (parts,low):
            renderer=group[name]['ParticleSystemRenderer' if particle else 'MeshRenderer'].get_raw_data()
            assert unpack_from('<q',renderer,124)[0]==material.path_id
            if particle:assert unpack_from('<i',renderer,180)[0]==(4 if obj else 2)
            if obj:assert pack('<q',obj.path_id) in (renderer if particle else group[name]['MeshFilter'].get_raw_data())
        v=curves(clip,name) if name!='glow_b' else None
        layer=dict(map=key if particle else 'mech-'+key,low=name in low,
            position=nodes[name]['position'],rotation=nodes[name]['rotation'],gain=numbers['_TintColorMultiplier'],
            uv=[main.m_Scale.x,main.m_Scale.y,main.m_Offset.x,main.m_Offset.y],frames=[])
        if obj:layer['shape'],_=effect_geometry(obj.read(),vertex_alpha=key!='cracks')
        if particle:
            p=parts[name]['ParticleSystem'].read()
            a=p.InitialModule
            layer.update(**gradient_keys(p),life=a.startLifetime.scalar,width=[[0,a.startSize.scalar]])
        if key=='cracks':
            mask=maps['_DissolveTex']
            assert mask.m_Texture.path_id==ids['smoke']
            layer.update(mask='mech-smoke',range=numbers['_dissolveThresholdRange'],
                maskUV=[mask.m_Scale.x,mask.m_Scale.y,mask.m_Offset.x,mask.m_Offset.y])
        tint=colors['_TintColor']
        for i,row in enumerate(clip['rows']):
            size=1 if particle else v(row,3,None)
            rgba=[v(row,'_TintColor',x,j+4) if v else x for j,x in enumerate((tint.r,tint.g,tint.b,tint.a))]
            threshold=v(row,'_dissolveThreshold',0,8) if key=='cracks' else 0
            layer['frames'].append([size,*rgba,threshold])
            if (particle and i>=clip['rate']*layer['life']) or not rgba[3] or threshold>=1:break
        result['layers'][key]=layer
    assert len(result['layers']['cracks']['frames'])==81
    return result
