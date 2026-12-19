"""Tyrant's two lightning bursts from 12.1.1.10."""
from struct import pack, unpack_from
from effect_mesh import effect_geometry
from export import Image, UnityPy, json, out, rig, source, sources, texture2ddecoder
from level_up import particle_layer, size_keys


def export_tyrant():
    def asset(role,key):
        obj,=UnityPy.load(source('tyrant-impact/'+role,key)).objects
        return obj

    def sheet(name,texture,pixels,w,fmt):
        t=texture.read()
        assert (t.m_Width,t.m_Height,t.m_TextureFormat)==(w,w,fmt)
        file='tyrant-'+name+'.png'
        stream=source(file,pixels)
        assert len(stream)==t.m_StreamData.size
        # Detached streams are visual matches for the tile layout or glow.
        sources[file]['match']='visual'
        raw=texture2ddecoder.decode_etc2a8(stream,w,w) if fmt==47 else texture2ddecoder.decode_astc(stream,w,w,6,6)
        Image.frombytes('RGBA',(w,w),raw,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)

    def tint(renderer,material,tex):
        assert pack('<q',material.path_id) in renderer.get_raw_data()
        assert pack('<q',tex.path_id) in material.get_raw_data()
        props=material.read().m_SavedProperties
        c=dict(props.m_Colors)['_TintColor']
        return dict(tint=[c.r,c.g,c.b,c.a],gain=dict(props.m_Floats)['_TintColorMultiplier'])

    mesh=asset('mesh','c9f44487bbb499d8')
    geometry,_=effect_geometry(mesh.read())
    assert geometry['name']=='xiaolong_quanquan' and len(geometry['index'])==312
    data=dict(mesh=geometry)
    glow=asset('light','bb458354096f9fed')
    shade=asset('shade','a833e6613a67d430')
    halo=asset('halo','e592f73017e5b337')
    sheet('halo',halo,'c0899aae92f5b36b',256,50)
    for kind,key,mat,tex,pixels,w in [
        ('slam','ecf858d3be26ed79','c920ff3dbbaf755f','88bdd72a5a115b4a','eae79e7e3808e095',256),
        ('pulse','8a36d6b1d89fa64a','b0903dc4620cde7e','ebf278edd984e8d4','32f9e7de6075e86f',128)
    ]:
        raw=source('tyrant-impact/'+kind,key)
        nodes={n['name']:n for n in rig(raw)[0].values()}
        objects=list(UnityPy.load(raw).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        def components(type_name):
            return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==type_name}
        renderers=components('ParticleSystemRenderer')
        emitters=components('ParticleSystem')
        name='huandian'
        renderer=renderers[name]
        assert pack('<q',mesh.path_id) in renderer.get_raw_data()
        texture=asset(kind+'/texture',tex)
        sheet(kind,texture,pixels,w,47)
        record=tint(renderer,asset(kind+'/material',mat),texture)
        p=emitters[name].read()
        init,uv=p.InitialModule,p.UVModule
        burst,=p.EmissionModule.m_Bursts
        assert (p.simulationSpeed,burst.time,burst.countCurve.scalar,init.startSpeed.scalar)==(1,0,2,0)
        assert uv.enabled and (uv.tilesX,uv.tilesY,uv.cycles)==(2,2,1)
        assert [(k.time,k.value,k.inSlope,k.outSlope) for k in uv.frameOverTime.maxCurve.m_Curve]==[(0,0,1,1),(1,1,1,1)]
        assert init.startLifetime.minMaxState==3 and init.startColor.minMaxState==2
        assert init.startSize.minMaxState in (0,3) and p.SizeModule.enabled
        record.update(delay=p.startDelay.scalar,rotation=nodes[name]['rotation'],height=nodes[name]['position'][1],arcs=[])
        # Preserve both ends of the randomized burst instead of rolling
        # new sizes, lifetimes and speeds each time the browser redraws.
        for high in [False,True]:
            def value(c):
                return c.scalar if high or c.minMaxState==0 else c.minScalar
            c=init.startColor.maxColor if high else init.startColor.minColor
            alpha=[[0,c.a]]
            if p.ColorModule.enabled:
                gradient=p.ColorModule.gradient.maxGradient
                assert all(getattr(gradient,'key'+str(i)).r==1 for i in range(gradient.m_NumColorKeys))
                alpha=[[getattr(gradient,'atime'+str(i))/65535,c.a*getattr(gradient,'key'+str(i)).a]
                       for i in range(gradient.m_NumAlphaKeys)]
            record['arcs'].append(dict(life=value(init.startLifetime),color=[[0,c.r,c.g,c.b]],opacity=alpha,
                spin=value(p.RotationModule.curve) if p.RotationModule.enabled else 0,
                width=size_keys(p.SizeModule.curve,value(init.startSize))))
        for light,material in [('p_glow',glow),('p_Drak',shade)]:
            if light not in emitters:continue
            emitter=emitters[light].read()
            assert not emitter.startDelay.scalar and not emitter.looping
            record[light]={**particle_layer(emitter),**tint(renderers[light],material,halo)}
        data[kind]=record
    (out/'tyrant-impact.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
