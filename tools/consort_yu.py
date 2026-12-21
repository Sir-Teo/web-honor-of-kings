"""Consort Yu skill meshes and material references from the LOD3 prefabs."""
from struct import pack, unpack_from
from effect_mesh import effect_mesh
from export import out,json,source,sources,decode,UnityPy,Image,texture2ddecoder
from level_up import gradient_keys,size_keys
from apk_fields import components
from yu_vault import export_vault
from yu_winds import export_winds
from yu_oak import export_draw
from meteor_storm import read_trail


def flipbook(p):
    uv=p.UVModule
    assert uv.enabled and uv.cycles==1
    assert uv.animationType==uv.timeMode==uv.startFrame.scalar==0
    return dict(columns=uv.tilesX,rows=uv.tilesY,frames=size_keys(uv.frameOverTime,1))


def basic_bolt():
    result={}
    for quality,key in [('standard','eb895b07d9bc564d'),('eco','2808cdfcba3db245')]:
        prefab=source('yu-basic/'+quality,key)
        nodes={}
        for path,obj,fields in components(UnityPy.load(prefab).objects):
            nodes.setdefault(path,{})[obj.type.name]=(obj,fields)
        layers={}
        for parts in nodes.values():
            if 'ParticleSystem' not in parts:continue
            p=parts['ParticleSystem'][0].read()
            render,fields=parts['ParticleSystemRenderer']
            assert fields['m_RenderMode']==1 and fields['m_VelocityScale']==0
            init=p.InitialModule
            burst,=p.EmissionModule.m_Bursts
            assert not p.SizeModule.enabled and burst.countCurve.scalar==burst.cycleCount==p.simulationSpeed==1
            assert p.EmissionModule.rateOverTime.scalar==p.startDelay.scalar==burst.time==0
            layer=dict(life=round(init.startLifetime.scalar,5),width=[[0,init.startSize.scalar,0,0]],
                       stretch=fields['m_LengthScale'],**gradient_keys(p))
            if p.UVModule.enabled:
                name,mat,tex='ray','1a245175c8c24bed','67ad6a87d599e1d9'
                layer.update(flipbook(p))
            else:
                name,mat,tex='halo','5eb525cd0c67aa64','013f77e5330e7e4d'
            material,=UnityPy.load(source('yu-basic/'+name+'/material',mat)).objects
            image,=UnityPy.load(source('yu-basic/'+name+'/texture',tex)).objects
            props=material.read().m_SavedProperties
            assert pack('<q',material.path_id) in render.get_raw_data()
            assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==image.path_id
            if name=='halo':
                # The clamped Glow_h_0000_01 has the same dimensions and
                # format as Oak's repeating Glow_h_0000. Reuse its radial match.
                r=image.read()
                assert (r.m_Width,r.m_Height,r.m_TextureFormat,r.m_StreamData.size)==(64,64,47,4096)
            tint=dict(props.m_Colors)['_TintColor']
            layer.update(tint=[getattr(tint,c) for c in 'rgba'],gain=dict(props.m_Floats)['_TintColorMultiplier'])
            layers[name]=layer
        assert set(layers)==({'ray','halo'} if quality=='eco' else {'ray'})
        result[quality]=layers
    return result


def oak_bolt():
    prefab=source('oak/prefab','883762665aee66b5')
    animation=source('oak/clip','8a931ef5584e64e8')
    obj,=[o for o in UnityPy.load(animation).objects if o.type.name=='AnimationClip']
    assert pack('<q',obj.path_id) in prefab
    clip=decode(animation,{},ui=True)
    assert clip['tracks']==[[('tuowei00','m_IsActive'),'scalar']]
    active=[row[0] for row in clip['rows']]
    assert active==[1]*22+[0]*2
    objects=list(UnityPy.load(prefab).objects)
    def by_owner(kind):
        return {unpack_from('<q',o.get_raw_data(),4)[0]:o for o in objects if o.type.name==kind}
    particles=by_owner('ParticleSystem')
    result={}
    for name,mat,texture,stream,fmt in [
        ('ray','1a245175c8c24bed','67ad6a87d599e1d9','eef3aa333cebc924',45),
        ('trail','3f37bf6f8dff550b','c7e51d81b5a19542','aaa8874078bde5bf',50),
        ('halo','408ccf44d2d7b40a','c41c377716d6ed78','1b83ad71e9f45c95',47)
    ]:
        def record(kind,key):
            raw=source('oak/'+name+'/'+kind,key)
            return next(o for o in UnityPy.load(raw).objects if o.type.name==kind)
        material=record('Material',mat)
        tex=record('Texture2D',texture)
        assert pack('<q',tex.path_id) in material.get_raw_data()
        kind='TrailRenderer' if name=='trail' else 'ParticleSystemRenderer'
        owner,=[i for i,r in by_owner(kind).items() if pack('<q',material.path_id) in r.get_raw_data()]
        raw=by_owner(kind)[owner].get_raw_data()
        if name=='trail':
            result[name]=dict(read_trail(raw,(5,5)),end=active.index(0)/clip['rate'])
        else:
            p=particles[owner].read()
            init=p.InitialModule
            burst,=p.EmissionModule.m_Bursts
            assert burst.countCurve.scalar==p.simulationSpeed==1 and not p.SizeModule.enabled
            assert burst.time==p.startDelay.scalar==p.EmissionModule.rateOverTime.scalar==0
            stretch,=unpack_from('<f',raw,212)
            assert len(raw)==460 and 3<abs(stretch)<4
            result[name]=dict(life=round(init.startLifetime.scalar,5),
                width=[[0,round(init.startSize.scalar,5),0,0]],stretch=round(stretch,5),**gradient_keys(p))
            if name=='ray':result[name].update(flipbook(p))
        meta=tex.read()
        size=64 if name=='halo' else 128
        assert (meta.m_Width,meta.m_Height,meta.m_TextureFormat)==(size,size,fmt)
        # The halo shares its Texture2D and stream with Meteor Storm.
        file='meteor-impact.png' if name=='halo' else 'oak-'+name+'.png'
        data=source(file,stream)
        assert len(data)==meta.m_CompleteImageSize
        if fmt==50:pixels=texture2ddecoder.decode_astc(data,size,size,6,6)
        elif fmt==47:pixels=texture2ddecoder.decode_etc2a8(data,size,size)
        else:pixels=texture2ddecoder.decode_etc2(data,size,size)
        image=Image.frombytes('RGBA',(size,size),pixels,'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='visual'
    result['basic']=basic_bolt()
    result['draw']=export_draw()
    return result

def export_consort_yu():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('glow','271cbc011554f3fa','7f47f162cd8624f0','a8b186f4ba28dced','92755794c002ac91'),
        ('wake','b5803928c7f04127','263c7ada74e1ca99','ff39fd024d4d9d1d','b29a7f58a0b94d5d'),
        ('winds','f7a612864563ef6c','9ea111d28cb034c8','9bf9c627a9160de8','9b6402d229a96b02'),
        ('gust','f7a612864563ef6c','d9fa6c5b2b23980b','9bf9c627a9160de8','9b6402d229a96b02'),
        ('vault','18d9c998cac285d0','e5f90313170ff7bc','1c94fda64e016d01','bb58c8048987961b'),
        ('landing','4684b64454c48a46','8c8f4be25ef59a9d','ff39fd024d4d9d1d','b29a7f58a0b94d5d'),
        ('bolt','a0eb83d6f25c7f0a','292fa6165bb71ea6','13d873ffa1852d73','fed427e62c36db91'),
        ('hit','71f3542103a8a824','296e84c45b0491b4','670e2d04d5967780','2392b03d914689a1')
    ]:
        parts[name]=effect_mesh('consort-yu/'+name,prefab,mesh,material,tex,vertex_alpha=name in ('vault','bolt','hit','winds','gust'))
    parts['flight']=export_vault()
    parts['protection']=export_winds()
    (out/'consort-yu.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    (out/'oak.json').write_text(json.dumps(oak_bolt(),separators=(',',':'),allow_nan=False)+'\n')
