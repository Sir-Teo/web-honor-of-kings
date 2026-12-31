"""JiaLouLuo skill03 flying arrows, trails and hit emitter from 12.1.1.10."""
from struct import pack
from zlib import crc32
from export import Image, UnityPy, decode, out, rig, source, sources, texture2ddecoder
from level_up import particle_layer, particle_scale
from meteor_storm import read_trail


def export_barrage():
    def asset(role,key):
        obj,=UnityPy.load(source('garuda/'+role,key)).objects
        return obj

    # Both projectile prefabs reference the same feather image. Detached
    # pixel streams are matched by format, size and appearance.
    def image(name,tex,pixels,n,fmt):
        label='barrage/'+name+'/texture'
        obj=asset(label,tex)
        record=obj.read()
        assert (record.m_Width,record.m_Height,record.m_TextureFormat,record.m_MipCount)==(n,n,fmt,1)
        file='garuda-'+name+'.png'
        raw=source(file,pixels)
        assert len(raw)==record.m_StreamData.size
        sources[file].update(match='visual',texture='garuda/'+label)
        rgba=texture2ddecoder.decode_etc2a8(raw,n,n) if fmt==47 else texture2ddecoder.decode_astc(raw,n,n,6,6)
        im=Image.frombytes('RGBA',(n,n),rgba,'raw','BGRA')
        im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        return obj.path_id

    arrow=image('arrow','51ea2582e39233bd','64410430f62bd7c2',256,47)
    glow=image('hit','80267b21d24bf5af','9d49c2b7af9673ad',128,50)
    ribbon=image('trail','23de535b91fd7d19','3d2da4174fac5f5c',128,50)

    def material(role,key,tex,field):
        obj=asset('barrage/'+role+'/material',key)
        props=obj.read().m_SavedProperties
        assert dict(props.m_TexEnvs)[field].m_Texture.path_id==tex
        return obj.path_id,dict(props.m_Floats)

    def prefab(role,key,mat):
        data=source('garuda/barrage/'+role,key)
        parts={o.type.name:o for o in UnityPy.load(data).objects}
        assert pack('<q',mat) in parts['ParticleSystemRenderer'].get_raw_data()
        p=parts['ParticleSystem'].read()
        burst,=p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.startDelay.scalar,p.simulationSpeed)==(0,1,0,1)
        return p,parts,rig(data)[0]

    def flight(role,keys,mat,field,control,clip,count):
        mat,params=material(role,mat,arrow,field)
        controller=asset('barrage/'+role+'/controller',control)
        track=asset('barrage/'+role+'/clip',clip)
        assert pack('<q',track.path_id) in controller.get_raw_data()
        motion=decode(bytes(144)+track.get_raw_data(),{},ui=True)
        assert motion['rate']==30 and len(motion['rows'])==count
        # Multiple old trail bindings survive in the stripped clips. Keep
        # the common long fade, without assuming each missing child exists.
        alpha=[i for i,((_,prop),_) in enumerate(motion['tracks']) if prop==2108656497]
        assert len(alpha)==(4 if role=='flight' else 2)
        frames=[[max(row[i] for i in alpha)] for row in motion['rows']]
        if role=='burst':
            assert any(path==crc32(b'guangjian_01') for (path,_),_ in motion['tracks'])
        sizes=[]
        for tier,key in enumerate(keys,3):
            p,parts,nodes=prefab(role+'/LOD'+str(tier),key,mat)
            assert pack('<q',controller.path_id) in parts['Animator'].get_raw_data()
            assert p.InitialModule.size3D and not p.SizeModule.enabled
            assert ('TrailRenderer' in parts)==(role=='flight' and tier==3)
            node,=[n for n in nodes.values() if n['name']=='guangjian_01']
            sizes.append([round(v,5) for v in (p.InitialModule.startSize.scalar,
                          p.InitialModule.startSizeY.scalar,node['position'][2])])
            if 'TrailRenderer' in parts:
                raw=parts['TrailRenderer'].get_raw_data()
                assert pack('<q',trail_mat) in raw
                result['trail']=dict(**read_trail(raw,(4,4)),gain=trail_props['_MMultiplier'])
        assert sizes[0]==sizes[1]
        width,length,offset=sizes[0]
        return dict(width=width,length=length,offset=offset,rate=motion['rate'],frames=frames,
                    gain=round(params.get('_TintColorMultiplier',1),5))

    result={}
    trail_mat,trail_props=material('trail','65b728ea97a9af1b',ribbon,'_MainTex1')
    result['flight']=flight('flight',('3b01c894899451fd','710dd2cc83ba41f6'),
                            '79a101ee0b86a7fa','_MainTex','6ec1da35bc697d54','6caf99a7be0b169d',18)
    result['burst']=flight('burst',('4d49409dff2de358','33bfef0701adaec7'),
                           'b2eb33fbe0ef1559','_MainTex2','596515ab6b4be1f7','c4265e3e160eb8de',24)
    mat,props=material('hit','2f60c56d1d2da0e8',glow,'_MainTex')
    hits=[]
    for tier,key in enumerate(('008477b2d23b8b02','850df2543735353f'),3):
        p,_,nodes=prefab('hit/LOD'+str(tier),key,mat)
        node,=[n for n in nodes.values() if n['name']=='BaoDian01']
        rotation=p.InitialModule.startRotation
        assert rotation.minMaxState==3 and not p.RotationModule.enabled
        hits.append(dict(**particle_layer(p,particle_scale(p,node,nodes)),
                         rotation=[rotation.minScalar,rotation.scalar]))
    assert hits[0]==hits[1]
    result['hit']=dict(**hits[0],gain=round(props['_TintColorMultiplier'],5))
    return result
