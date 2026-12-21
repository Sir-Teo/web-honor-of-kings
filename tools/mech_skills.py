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
    channels={attr:col for col,((k,attr),kind) in enumerate(clip['tracks']) if k==path}
    assert channels and all(kind=='scalar' for _,kind in clip['tracks'])
    def value(row,label,default,index=None):
        tag=crc32(label.encode())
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
