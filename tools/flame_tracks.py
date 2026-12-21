"""Angela's cast, flight and Chaos Cinders emitter settings in 12.1.1.10."""
from struct import pack,unpack_from
from export import source,sources,out,UnityPy,Image,texture2ddecoder
from level_up import gradient_keys,particle_layer


def record(name,key,kind):
    data=source('angela/'+name,key)
    return next(o for o in UnityPy.load(data).objects if o.type.name==kind)


def texture(file,key,stream,fmt,width=128):
    obj=record(file+'/texture',key,'Texture2D')
    tex=obj.read()
    assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat)==(width,128,fmt)
    data=source(file,stream)
    assert len(data)==tex.m_CompleteImageSize
    if fmt==50:rgba=texture2ddecoder.decode_astc(data,width,128,6,6)
    else:rgba=texture2ddecoder.decode_etc2a8(data,width,128)
    image=Image.frombytes('RGBA',(width,128),rgba,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file]['match']='visual'
    return obj.path_id


def layers(key,materials,*,meshes=None):
    raw=source('angela/'+key+'/prefab',key)
    objects=list(UnityPy.load(raw).objects)
    def components(kind):
        return {unpack_from('<q',o.get_raw_data(),4)[0]:o for o in objects if o.type.name==kind}
    positions=components('Transform')
    renderers=components('ParticleSystemRenderer')
    result={}
    for owner,obj in components('ParticleSystem').items():
        renderer=renderers[owner].get_raw_data()
        matches=[entry for ident,entry in materials.items() if ident in renderer]
        if meshes and not matches:continue  # billboard glows use different materials
        (name,tint),=matches
        p=obj.read()
        init=p.InitialModule
        assert init.maxNumParticles in (1,2) and init.startSpeed.scalar<=.02
        assert not init.startSize.minMaxState and not init.startLifetime.minMaxState
        layer=particle_layer(p) if p.SizeModule.enabled else dict(
            life=round(init.startLifetime.scalar,5),width=[[0,round(init.startSize.scalar,5),0,0]],**gradient_keys(p))
        tr=positions[owner].read()
        if meshes:
            assert pack('<q',meshes[name]) in renderer
            layer['offset']=[round(getattr(tr.m_LocalPosition,k),6) for k in 'xyz']
            layer['rotation']=[round(getattr(tr.m_LocalRotation,k),7) for k in 'xyzw']
        if tint:layer['tint']=tint
        layer.update(delay=round(p.startDelay.scalar,5),rate=p.simulationSpeed,
                     lift=round(tr.m_LocalPosition.y,5),
                     scale=[round(getattr(tr.m_LocalScale,k),5) for k in 'xyz'])
        if p.RotationModule.enabled:
            curve=p.RotationModule.curve
            assert not curve.minMaxState
            layer['spin']=round(curve.scalar,6)
        assert name not in result
        result[name]=layer
    return result


def flame_tracks():
    # The two tiers refer to different orb materials. The detached orange
    # orb is a visual match shared with the browser's basic attack.
    orb=texture('cinder.png','5fd5bb79ed6a0b98','87964f43f5e8d961',47)
    halo=texture('barrage-halo.png','f2de855b20898ade','c5873afe77006d31',50)
    spiral=texture('cinders-spiral.png','a84836b67a8c3fdd','99a80d47ab822606',47)
    ring=texture('cinders-flame.png','4084944c122c0175','2c72c0c7bec4d5e0',47,512)
    noise=texture('cinders-mask.png','83118503b17da090','7fec2231cda76c71',47)
    materials={}
    scroll=[]
    for name,key,tex in [
        ('orb','c1842ca933113823',orb),
        ('orb','456a0a6837bb5434',record('orb-low','447d9ebc9687f08b','Texture2D').path_id),
        ('halo','904d53fec2078477',halo),
        ('funnels','33a6f36481790f06',spiral),('funnels','a9443e16db96bf75',spiral),
        ('ring','e7214571557e49f5',ring),
        ('floor','ef917ce65d321b9c',record('floor','dd92e8c1afa35446','Texture2D').path_id),
        ('burst','e58dfbcf97b9ef77',record('burst','2636b43274abdde6','Texture2D').path_id),
        ('center','3dbaf945cff1f45f',record('center','8f35103dbdd3a02c','Texture2D').path_id)
    ]:
        obj=record(name+'/'+key,key,'Material')
        props=obj.read().m_SavedProperties
        tint=None
        if name in ('orb','halo'):
            color=dict(props.m_Colors)['_TintColor']
            multiplier=dict(props.m_Floats)['_TintColorMultiplier']
            tint=[round(getattr(color,k)*multiplier,6) for k in 'rgba']
        materials[pack('<q',obj.path_id)]=(name,tint)
        maps=dict(props.m_TexEnvs)
        if name=='ring':
            floats=dict(props.m_Floats)
            for suffix,ref,speed in [('1',tex,'_ScrollX'),('2',noise,'_Scroll2X')]:
                item=maps['_MainTex'+suffix]
                assert item.m_Texture.path_id==ref
                scroll.append([round(n,5) for n in [item.m_Scale.x,item.m_Scale.y,
                              item.m_Offset.x,item.m_Offset.y,floats[speed]]])
        else:assert maps['_MainTex'].m_Texture.path_id==tex
    result=dict(scroll=scroll)
    for tier,cast,fly,cinders in [
        ('standard','2be8097899229296','6e1203b87c33eea5','512e1367a38ed2d8'),
        ('eco','86b1ddd1d469bdf4','55debcd1e775fd87','d3412994211cadf6')
    ]:
        result[tier]=dict(cast=layers(cast,materials),fly=layers(fly,materials),cinders=layers(cinders,materials))
    return result


def guard_tracks():
    # The same shield texture is bound to both spherical surfaces. The
    # detached orange lava stream is a visual match to the wrap and poles.
    tex=texture('blazing-shield.png','d4b9b7f446390d58','5d4741d1efbce3dc',47)
    materials,meshes={},{}
    for name,key,mesh in [('shell','14273829c6cfe82d','73695a724180c906'),
                          ('rim','d3f56e6561635f74','1e907ffd8c79297d')]:
        mat=record('guard/'+name,key,'Material')
        props=mat.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==tex
        model=record('guard/'+name+'/mesh',mesh,'Mesh')
        materials[pack('<q',mat.path_id)]=(name,None)
        meshes[name]=model.path_id
    high=layers('e9b573079b37053f',materials,meshes=meshes)
    low=layers('a0642e45729b2db4',materials,meshes=meshes)
    assert set(high)=={'shell'} and set(low)=={'shell','rim'}
    return dict(standard=high,eco=low)
