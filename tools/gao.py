"""LanLingWang meshes, flight and impact clips in 12.1.1.10."""
from struct import pack
from zlib import crc32
from effect_mesh import effect_mesh
from gao_strike import strike_blades
from level_up import particle_layer
from export import Image,UnityPy,decode,out,json,source,sources,texture,texture2ddecoder

def sling_textures():
    # Detached pixels matched by dimensions, format and UV coverage. The
    # ribbon starts at U=0, the ring wraps in U and its outer lip is V=1.
    for name,part,key,pixels,w,h,fmt in [
        ('trail','trail','3f5519798d4c0f9f','9f6822526db975bd',128,64,47),
        ('ring','mark','eff9916c5d507ffd','36c9f3f9e488c23d',256,128,47),
        ('glow','flash','793a7b688bda1c15','38db9c34aa1ce55f',64,64,45)
    ]:
        label='gao/'+part+'/Texture2D'
        obj,=(o for o in UnityPy.load(source(label,key)).objects if o.type.name=='Texture2D')
        t=obj.read()
        assert (t.m_Width,t.m_Height,t.m_TextureFormat,t.m_MipCount)==(w,h,fmt,1)
        file='sling-'+name+'.png'
        data=source(file,pixels)
        assert len(data)==t.m_StreamData.size
        sources[file].update(match='visual',texture=label)
        decode_tex=texture2ddecoder.decode_etc2a8 if fmt==47 else texture2ddecoder.decode_etc2
        image=Image.frombytes('RGBA',(w,h),decode_tex(data,w,h),'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)

def sling_tracks(parts):
    def clip(group,controller,key,tiers):
        def asset(label,file,kind):
            raw=source('gao/sling/'+group+'/'+label,file)
            obj,=(o for o in UnityPy.load(raw).objects if o.type.name==kind)
            return obj
        ctrl=asset('controller',controller,'AnimatorController')
        anim=asset('clip',key,'AnimationClip')
        assert pack('<q',anim.path_id) in ctrl.get_raw_data()
        layers=[]
        for level,file in enumerate(tiers,3):
            raw=source('gao/sling/'+group+'/LOD'+str(level),file)
            objs={o.path_id:o for o in UnityPy.load(raw).objects}
            names={i:o.read().m_Name for i,o in objs.items() if o.type.name=='GameObject'}
            driver,=(o for o in objs.values() if o.type.name=='Animator')
            assert pack('<q',ctrl.path_id) in driver.get_raw_data()
            emitters={}
            for o in objs.values():
                if o.type.name!='ParticleSystem':continue
                p=o.read()
                emitters[names[p.m_GameObject.path_id]]=p
            layers.append(emitters)
        m=decode(bytes(144)+anim.get_raw_data(),{},ui=True)
        assert m['rate']==60
        return m,*layers

    fly,high,low=clip('flight','1e831e4dcce02fbd','927b357a00f813ef',
                      ['6a01405a783915e4','0bdd781979ae8e3e'])
    assert 'andi' in high and not low
    assert fly['tracks'][:2]==[[(crc32(b'bishou/bishou_lanlingwang_wjf_01'),4),'euler'],
                              [(crc32(b'bishou/andi'),3),'scale']]
    assert len(fly['rows'])==62 and all(row[:2]==[0,0] for row in fly['rows'])
    # The signed local Z of the blade tip fixes its translation when rolling.
    flight=dict(rate=fly['rate'],frames=[row[2:5] for row in fly['rows']],
                tip=-min(parts['dagger']['position'][2::3]))
    hit,high,low=clip('impact','13c1a2e7a140a08c','93a58179a18cc73b',
                      ['5c44e7f28e68ee40','3f3cb27f8d7651fb'])
    assert 'cjb' in high and 'cjb' not in low
    # Six leading frames precede the first sampled shock-ring tint.
    assert len(hit['rows'])==28 and hit['tracks']==[
        [(crc32(b'cjb'),0x0686c589+(i<<28)),'scalar'] for i in (3,0,1,2)]
    def layer(p):
        burst,=p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.looping)==(0,1,1,False)
        return dict(delay=round(p.startDelay.scalar,5),**particle_layer(p))
    glow=layer(high['glow'])
    assert glow==layer(low['glow'])
    return dict(flight=flight,glow=glow,ring=layer(high['cjb']),
                tint=dict(rate=hit['rate'],frames=[row[1:]+row[:1] for row in hit['rows']]))

def export_gao():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('dagger','6a01405a783915e4','64e5c108b60d84c9','507dce7c023bca38','c316fbdff113410f'),
        ('trail','6a01405a783915e4','e26c890470adc2c6','3a864c8c6872f892','3f5519798d4c0f9f'),
        ('mark','5c44e7f28e68ee40','0e5351161c85d89b','3355dc5081390233','eff9916c5d507ffd'),
        ('swipe','a060313932a7b777','03de7b2e714c79ff','844e6704d6922eff','ae24e83ebc1e769b'),
        ('split','4ae702e618b84e82','6b0962255917cbfa','f8846ebf2ac64af1','cd527bdeffc96248'),
        ('double','11351cc4a336c097','03de7b2e714c79ff','0990887ffb91e06c','c68d7c4bd4472837'),
        ('charge','01f37b6df3ef67cd','fd43ee610f724bd3','be95a945acbaa79b','d35d09ada1cb2d0f'),
        ('dash','155faa8ba7dc8e08','13778b4421457831','ddb64f45afd2f52b','0b7992e079fb19a5'),
        ('strike','b1dd1355c3c4f196','fed65e0ceca68305','844e6704d6922eff','ae24e83ebc1e769b')
    ]:
        parts[name]=effect_mesh('gao/'+name,prefab,mesh,material,tex)
    parts['flash']=effect_mesh('gao/flash','5c44e7f28e68ee40','c1637f3ff376981d','44036a6cd63d0295','793a7b688bda1c15')
    parts['sling']=sling_tracks(parts)
    sling_textures()
    parts['blades']=strike_blades()
    (out/'gao.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    # The only smooth blue gradient among the 1024-byte ETC2 streams.
    texture('sling-blade.png','44a06e6c1676786f',16,128)
