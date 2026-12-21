"""Resolve the projectile and impact of Devara's second skill in 12.1.1.10."""
from struct import pack, unpack_from

from effect_mesh import effect_geometry
from export import Image, UnityPy, decode, rig, source, sources, texture2ddecoder, out
from level_up import particle_layer


def export_judgment():
    def asset(role,key):
        obj, = UnityPy.load(source('judgment/'+role,key)).objects
        return obj

    def prefab(label,key):
        data=source('judgment/'+label,key)
        nodes,_=rig(data)
        objects=list(UnityPy.load(data).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        components={}
        for o in objects:
            if o.type.name in ('Animator','ParticleSystem','ParticleSystemRenderer'):
                name=names[unpack_from('<q',o.get_raw_data(),4)[0]]
                components[name,o.type.name]=o
        return nodes,components

    flight,a=prefab('flight','899be5c5bb41e884')
    impact,b=prefab('impact','6640ca35b46ddb47')
    flight_low,c=prefab('flightLow','cc1c23291e20b709')
    impact_low,d=prefab('impactLow','354b760cc768ad86')
    controller=asset('controller','9c12ffc6ce545884')
    clip=asset('clip','95bfa2bd677835ed')
    for parts in (a,c):
        assert pack('<q',controller.path_id) in parts['ani','Animator'].get_raw_data()
    assert pack('<q',clip.path_id) in controller.get_raw_data()
    ids={n['name']:i for i,n in flight.items()}
    # The Animator on ani addresses the scale of its child main by relative path.
    nodes={ids[name]:flight[ids[name]] for name in ('ani','main','tuan')}
    nodes[ids['ani']]['parent']='0'
    assert nodes[ids['tuan']]['parent']==ids['main']
    motion=decode(bytes(144)+clip.get_raw_data(),nodes)
    assert motion['tracks']==[[ids['main'],'scale']] and motion['rate']==30
    assert len(motion['rows'])==22 and all(len(row)==3 for row in motion['rows'])

    def emitter(parts,name):
        p=parts[name,'ParticleSystem'].read()
        burst,=p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.startDelay.scalar)==(0,1,1,0)
        assert not p.looping and not p.InitialModule.startSize.minMaxState
        return p

    def mount(nodes):
        node,=[n for n in nodes.values() if n['name']=='ani']
        x,y,z=node['scale']
        assert x==y==z
        return dict(height=round(node['position'][1],5),scale=round(x,7))

    def layers(flight,impact,a,b):
        p=emitter(a,'tuan')
        assert not p.SizeModule.enabled and not p.ColorModule.enabled
        travel=dict(**mount(flight),life=round(p.InitialModule.startLifetime.scalar,4),
                    size=round(p.InitialModule.startSize.scalar,4),angle=p.InitialModule.startRotation.scalar,
                    rate=motion['rate'],frames=motion['rows'])
        ball=emitter(b,'tuan')
        glow=emitter(b,'add_glow')
        burst=dict(**mount(impact),orb=particle_layer(ball),angle=ball.InitialModule.startRotation.scalar,
                   glow=particle_layer(glow))
        return travel,burst

    # Share a single payload only if the two tiers agree on the rendered curves.
    travel,burst=layers(flight,impact,a,b)
    assert (travel,burst)==layers(flight_low,impact_low,c,d)
    ring=asset('ring','71ac529383557c6d')
    for parts in (b,d):
        assert pack('<q',ring.path_id) in parts['add_glow','ParticleSystemRenderer'].get_raw_data()
    geometry,_=effect_geometry(ring.read())

    # Prefab -> renderer -> material -> texture is verified. The separate
    # ETC2 streams have no direct path association in the unpacked catalog.
    for label,name,parts,mat,tex,key,size,match in [
        ('orb','tuan',(a,b,c,d),'f43ea912261e3ebb','44081a17d6d3ab13','ad804e1a5fdee8b1',256,'visual'),
        ('glow','add_glow',(b,d),'129394b34042f86e','cb23181b395997ad','222ae43770f9b1f0',128,'substitute')
    ]:
        material=asset(label+'/material',mat)
        for group in parts:
            assert pack('<q',material.path_id) in group[name,'ParticleSystemRenderer'].get_raw_data()
        image=asset(label+'/texture',tex)
        props=material.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==image.path_id
        record=image.read()
        assert (record.m_Width,record.m_Height,record.m_TextureFormat)==(size,size,47)
        file='judgment-'+label+'.png'
        raw=source(file,key)
        assert len(raw)==record.m_CompleteImageSize
        sources[file]['match']=match
        decoded=texture2ddecoder.decode_etc2a8(raw,size,size)
        pixels=Image.frombytes('RGBA',(size,size),decoded,'raw','BGRA')
        pixels.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        burst[label]['gain']=round(dict(props.m_Floats)['_TintColorMultiplier'],4)
    return dict(travel=travel,burst=burst,ring=geometry)
