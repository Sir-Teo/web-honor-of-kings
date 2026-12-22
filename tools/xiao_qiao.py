"""Xiao Qiao’s attack projectile, thrown fan, whirlwind and meteors."""
from struct import pack,unpack_from
from effect_mesh import effect_mesh
from meteor_storm import export_storm
from level_up import gradient_keys, particle_layer, size_keys
from export import out,json,texture,source,sources,UnityPy,Image,texture2ddecoder


def export_projectiles():
    def components(label,key):
        blob=source('xiao-qiao/'+label+'/prefab',key)
        objs=list(UnityPy.load(blob).objects)
        names={o.path_id:o.read().m_Name for o in objs if o.type.name=='GameObject'}
        renderers={unpack_from('<q',o.get_raw_data(),4)[0]:o.get_raw_data()
                   for o in objs if o.type.name=='ParticleSystemRenderer'}
        return {names[p.m_GameObject.path_id]:(p,renderers[p.m_GameObject.path_id])
                for p in (o.read() for o in objs if o.type.name=='ParticleSystem')}

    def spin(p):
        rot=p.RotationModule
        assert rot.enabled and not rot.separateAxes and not rot.curve.minMaxState
        assert not p.InitialModule.startSpeed.scalar and p.simulationSpeed==1
        return rot.curve.scalar

    def emitter(p):
        init,emission=p.InitialModule,p.EmissionModule
        assert not emission.rateOverTime.minMaxState and not emission.m_Bursts
        assert init.startRotation.minMaxState in (0,3) and not init.startRotation.minScalar
        return dict(**particle_layer(p),spin=spin(p),count=init.maxNumParticles,
                    rate=emission.rateOverTime.scalar,turn=init.startRotation.scalar)

    def fan(layer):
        p,renderer=layer['sanzi_mesh']
        assert pack('<q',7048420335066333850) in renderer
        assert p.InitialModule.maxNumParticles==1 and not p.SizeModule.enabled
        assert not p.InitialModule.startRotation.scalar and not p.moveWithTransform
        return dict(size=p.InitialModule.startSize.scalar,spin=spin(p))

    high=components('fan','6ee6fa9cbc9effe7')
    low=components('fan-low','a1cd4709d375f2ee')
    data=fan(high)
    assert data==fan(low) and set(low)=={'sanzi_mesh'}
    p,renderer=high['zhongxin01']
    assert p.moveWithTransform==1 and p.InitialModule.startRotation.minMaxState==3
    data['trail']=emitter(p)
    mat=source('xiao-qiao/trail/Material','98fb0e870a81ae23')
    tex=source('xiao-qiao/trail/Texture2D','ed0c02841f28eac6')
    assert pack('<q',next(iter(UnityPy.load(mat).objects)).path_id) in renderer
    record=next(iter(UnityPy.load(tex).objects))
    assert pack('<q',record.path_id) in mat
    t=record.read()
    assert (t.m_Name,t.m_Width,t.m_Height,t.m_TextureFormat)==('other_bo_28',128,128,50)
    file='fan-trail.png'
    raw=source(file,'50f5167c0284217d')
    assert len(raw)==t.m_CompleteImageSize
    pixels=texture2ddecoder.decode_astc(raw,128,128,6,6)
    image=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file]['match']='visual'
    (out/'fan-motion.js').write_text('export const fanMotion='+json.dumps(data,separators=(',',':'))+'\n')

    # Basic attacks use the same mask as the fan wake, but emit faster
    # and have separate color curves at each quality level.
    high=components('attack','300c2d9da2115d3a')
    low=components('attack-low','7efe0c866cdd37a3')
    assert set(high)=={'zhongxin01','zhongxin02'} and set(low)=={'zhongxin01'}
    def attack(layer,part,material,texture,local):
        p,renderer=layer[part]
        assert p.looping and not p.startDelay.scalar and p.moveWithTransform==int(not local)
        assert pack('<q',next(o.path_id for o in UnityPy.load(material).objects if o.type.name=='Material')) in renderer
        assert pack('<q',next(o.path_id for o in UnityPy.load(texture).objects if o.type.name=='Texture2D')) in material
        return emitter(p)

    low_mat=source('xiao-qiao/attack-low/Material','0e6fde9c1c3d0d38')
    core=source('xiao-qiao/attack/Material','6a3056fa38d381e5')
    core_tex=source('xiao-qiao/attack/Texture2D','24c40a8a365ad0ba')
    return dict(trail=attack(high,'zhongxin01',mat,tex,False),
                trailLow=attack(low,'zhongxin01',low_mat,tex,False),
                glow=attack(high,'zhongxin02',core,core_tex,True))


def wind_layers(materials):
    # Battle, enemy telegraph and impact are three different prefabs.
    # Low keeps the rotating rim, rising mesh and ground flower only.
    def read(label, key, expected):
        objects = list(UnityPy.load(source('xiao-qiao/'+label+'/prefab',key)).objects)
        names = {o.path_id:o.read().m_Name for o in objects if o.type.name == 'GameObject'}
        assert expected in names.values()
        def parts(kind):
            return {unpack_from('<q',o.get_raw_data(),4)[0]:o for o in objects if o.type.name==kind}
        transforms = parts('Transform')
        renderers = parts('ParticleSystemRenderer')
        return {names[owner]:(obj.read(), transforms[owner].read(), renderers[owner].get_raw_data())
                for owner,obj in parts('ParticleSystem').items()}

    def bound(layer, material):
        p,transform,renderer = layer
        assert pack('<q',materials[material]) in renderer
        assert p.simulationSpeed==1 and not p.looping and not p.moveWithTransform
        return p

    def single(layer, material):
        p = bound(layer,material)
        init,rotation = p.InitialModule,p.RotationModule
        assert init.maxNumParticles==1 and not init.startRotation.minMaxState
        assert not rotation.enabled or not rotation.separateAxes and not rotation.curve.minMaxState
        if p.SizeModule.enabled:
            spec = particle_layer(p)
        else:
            assert not init.startSize.minMaxState and not init.startLifetime.minMaxState
            spec = dict(**gradient_keys(p),life=round(init.startLifetime.scalar,4),
                        width=[[0,init.startSize.scalar,0,0]])
        return dict(**spec,delay=round(p.startDelay.scalar,4),angle=init.startRotation.scalar,
                    spin=rotation.curve.scalar if rotation.enabled else 0,
                    height=round(layer[1].m_LocalPosition.y,4))

    def petals(layer):
        p = bound(layer,'petals')
        init,uv = p.InitialModule,p.UVModule
        assert uv.enabled and uv.tilesX==uv.tilesY==4 and not uv.startFrame.scalar and uv.cycles==1
        def interval(curve):
            assert curve.minMaxState==3
            return [round(curve.minScalar,5),round(curve.scalar,5)]
        return dict(**gradient_keys(p),width=size_keys(p.SizeModule.curve,1),
                    life=interval(init.startLifetime),size=interval(init.startSize),
                    speed=interval(init.startSpeed),spin=interval(p.RotationModule.curve),
                    frames=size_keys(uv.frameOverTime,1),columns=uv.tilesX,rows=uv.tilesY,
                    radius=round(p.ShapeModule.radius.value,4),height=round(layer[1].m_LocalPosition.y,4),
                    rate=p.EmissionModule.rateOverTime.scalar,limit=init.maxNumParticles,
                    duration=round(p.lengthInSec,4))

    prefix = 'xiaoqiao_skill02_bullet'
    wind = read('wind','3dc9d602cf6a7db0',prefix+'02_LOD3')
    enemy = read('warning','87a85901f58f2149',prefix+'02_E_LOD3')
    impact = read('spiral','f6225ba8e4945857',prefix+'_LOD3')
    low = read('wind-low','62f52d53b06f500b',prefix+'02_LOD4')
    red = read('warning-low','c239097b10c01ed9',prefix+'02_E_LOD4')
    low_hit = read('spiral-low','9aa677f7485c061e',prefix+'_LOD4')
    for label,mat,tex in [('wind-low','693c6c6f9b68d652','c44819a5163a3923'),
                          ('petals','7afeab5628cf3fee','9f777318ed04a92f'),
                          ('light','a6ab3fcb74bba014','741be5d2e65a4234')]:
        blob = source('xiao-qiao/'+label+'/Material',mat)
        materials[label] = next(o.path_id for o in UnityPy.load(blob).objects if o.type.name=='Material')
        texture = source('xiao-qiao/'+label+'/Texture2D',tex)
        ref, = (o for o in UnityPy.load(texture).objects if o.type.name=='Texture2D')
        assert pack('<q',ref.path_id) in blob
    assert set(low)==set(red)=={'xuanfeng02'} and set(low_hit)=={'xuanfeng02','dishang_fazhen'}
    rim = single(wind['xuanfeng02'],'wind')
    danger = single(enemy['xuanfeng02'],'wind')
    spiral = single(impact['xuanfeng02'],'spiral')
    flower = single(impact['dishang_fazhen'],'flower')
    assert rim==single(low['xuanfeng02'],'wind-low') and danger==single(red['xuanfeng02'],'wind')
    return dict(rim=rim,danger=danger,spiral=spiral,flower=flower,
                spiralLow=single(low_hit['xuanfeng02'],'spiral'),flowerLow=single(low_hit['dishang_fazhen'],'flower'),
                warning=single(enemy['Particle System (1)'],'warning'),
                flare=single(enemy['guangshu01'],'light'),light=single(impact['guangshu01'],'light'),
                petals=petals(wind['dishang_huaban']),redPetals=petals(enemy['dishang_huaban']))


def export_xiao_qiao():
    parts={'attack':export_projectiles()}
    materials={}
    for name,prefab,mesh,material,tex in [
        ('fan','6ee6fa9cbc9effe7','80597ec4124c6435','0722f9dff53fbb06','de4c23deccfd8f46'),
        ('spiral','f6225ba8e4945857','6bda3d5959463d70','e655b47ef4b6466d','151be43c67cd15fe'),
        ('wind','3dc9d602cf6a7db0','f44bcf4226bd3628','6a8ca35eb847e6d6','c44819a5163a3923'),
        ('warning','87a85901f58f2149','b48ce41c26528333','713e61290360c1e0','c31dddd071616686')
    ]:
        parts[name]=effect_mesh('xiao-qiao/'+name,prefab,mesh,material,tex,vertex_alpha=name=='spiral')
        if name in ('wind','spiral','warning'):
            blob=source('xiao-qiao/'+name+'/Material',material)
            materials[name]=next(o.path_id for o in UnityPy.load(blob).objects if o.type.name=='Material')
    texture('blossoming-fan.png','72a9da36a082837c',128,128)
    # Spell03 uses particle materials without a mesh. Check the flower reference.
    prefab=source('storm-flower/prefab','632b076851eca419')
    material=source('storm-flower/Material','1fc3e240eda8481b')
    image=source('storm-flower/Texture2D','f95d73008bb9f3b8')
    for data,role,parent in [(material,'Material',prefab),(image,'Texture2D',material)]:
        obj=next(o for o in UnityPy.load(data).objects if o.type.name==role)
        assert pack('<q',obj.path_id) in parent
    texture('storm-flower.png','42e0cf0bd0561ed7',128,128)
    materials['flower']=next(o.path_id for o in UnityPy.load(material).objects if o.type.name=='Material')
    parts['breeze']=wind_layers(materials)
    (out/'xiao-qiao.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    export_storm()
