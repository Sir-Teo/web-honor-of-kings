"""Arrow tower charge, stretched projectile and ribbon from APK 12.1.1.10."""
from struct import unpack_from
from export import Image, UnityPy, json, out, source, sources, texture2ddecoder
from level_up import particle_layer
from meteor_storm import read_trail


def material(label, mat, tex):
    obj, = UnityPy.load(source('tower-shot/'+label+'/material', mat)).objects
    image, = UnityPy.load(source('tower-shot/'+label+'/texture', tex)).objects
    props = obj.read().m_SavedProperties
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == image.path_id
    record = image.read()
    assert (record.m_Width, record.m_Height, record.m_TextureFormat, record.m_StreamData.size) == (128,128,47,16384)
    color = dict(props.m_Colors)['_TintColor']
    gain = dict(props.m_Floats)['_TintColorMultiplier']
    return obj.path_id, [round(getattr(color,c)*gain,6) for c in 'rgb']+[round(color.a,6)]


def prefab(name, key, lod, material_id, trail_id):
    label = name+'_LOD'+str(lod)
    objects = list(UnityPy.load(source('tower-shot/'+label,key)).objects)
    assert label in [o.read().m_Name for o in objects if o.type.name=='GameObject']

    def component(kind):
        result, = [o for o in objects if o.type.name==kind]
        return result

    raw = component('ParticleSystemRenderer').get_raw_data()
    assert unpack_from('<q',raw,124)[0] == material_id
    p = component('ParticleSystem').read()
    node, = [o.read() for o in objects if o.type.name=='Transform' and
             o.read().m_GameObject.path_id==p.m_GameObject.path_id]
    burst, = p.EmissionModule.m_Bursts
    assert (burst.time,burst.countCurve.scalar,p.startDelay.scalar,p.simulationSpeed) == (0,1,0,1)
    data = particle_layer(p)
    mode, = unpack_from('<I',raw,180)
    if 'xvli' in name:
        assert mode==0 and p.InitialModule.maxNumParticles==1 and not p.EmissionModule.rateOverTime.scalar
        data['angle'] = round(p.InitialModule.startRotation.scalar,6)
    else:
        assert mode==1 and p.looping and p.InitialModule.maxNumParticles==2
        velocity,stretch = unpack_from('<2f',raw,196)
        assert velocity==0 and stretch<0
        data.update(rate=p.EmissionModule.rateOverTime.scalar,stretch=-stretch,
                    offset=round(-node.m_LocalPosition.z,5))
    trails = [o for o in objects if o.type.name=='TrailRenderer']
    if lod==3 and 'fly' in name:
        trail, = trails
        raw = trail.get_raw_data()
        assert unpack_from('<q',raw,124)[0]==trail_id
        data['trail'] = read_trail(raw,(3,4))
    else:
        assert not trails
    return data


def export_tower_shots():
    trail, tint = material('trail','2e28b8c1fc2aef71','ca3046edd820091b')
    assert tint==[1,1,1,1]
    # Detached ETC2 streams are visual matches. The head and charge reuse
    # the same team textures as the browser's legacy defense sprites.
    file = 'tower-shot-trail.png'
    data = source(file,'0d1134b93f445c36')
    assert len(data)==16384
    sources[file]['match']='visual'
    pixels = texture2ddecoder.decode_etc2a8(data,128,128)
    Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    teams = {}
    for team,letter,bolt,glow,pairs in [
        ('red','A',('8452ae3a160b749c','542736bd86999948'),('821a88d110792fe5','e4358d0ab625a78f'),[
            ('c30849fd717bbcc2','e6d0a360345d9218'),('041c5d2296b9fb2c','5c3795c68e6a23a4'),
            ('72c9829220a7b577','bdfe57b0cf5ebd26'),('5204e8dd803880c8','e5a507a6971501cb')]),
        ('blue','B',('7638656464f02edb','d4adc24486b4b0d6'),('49ab3976bb498255','2fcc78ba9d6298b0'),[
            ('863f9e3414d5bfdf','cd84a43b3f7e33b1'),('73ce628f411dcfcc','5ff2bb19ad9eff7a'),
            ('cb47414cf90d22f0','2a6dca84f877d632'),('bcdf58d2ae38e066','85b6d4dcf758e93a')])
    ]:
        head, tint = material(team,*bolt)
        charge, light = material('charge-'+team,*glow)
        assert tint==[1,1,1,1]
        row = teams[team] = dict(shots=[])
        for i,(high,low) in enumerate(pairs):
            name = f'jianta_fly_{letter}_0{i}' if i else f'jianta_xvli_{letter}_01'
            mat = head if i else charge
            layer = prefab(name,high,3,mat,trail)
            assert prefab(name,low,4,mat,trail)=={k:v for k,v in layer.items() if k!='trail'}
            if i:
                row['shots'].append(dict(layer,name=name))
            else:
                row['charge']=dict(layer,tint=light,name=name)
    (out/'tower-shot.json').write_text(json.dumps(teams,separators=(',',':'),allow_nan=False)+'\n')
