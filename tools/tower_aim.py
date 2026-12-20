"""Extract ground reticles, range alpha and the BloodHud threat icon animation."""
from struct import pack, unpack_from
from export import Image, UnityPy, decode, json, out, source, sources, texture2ddecoder
from level_up import particle_layer


def reticle(phase, prefabs, material, texture, stream):
    name = 'tower-aim.' + phase
    mat, = UnityPy.load(source(name+'.material',material)).objects
    tex, = UnityPy.load(source(name+'.texture',texture)).objects
    m,t = mat.read(),tex.read()
    assert m.m_Name == t.m_Name
    assert dict(m.m_SavedProperties.m_TexEnvs)['_MainTex'].m_Texture.path_id == tex.path_id
    assert (t.m_Width,t.m_Height,t.m_TextureFormat,t.m_StreamData.size) == (64,64,47,4096)
    for lod,key in enumerate(prefabs,3):
        objects = list(UnityPy.load(source(name+'.lod'+str(lod),key)).objects)
        renderer, = [o for o in objects if o.type.name=='ParticleSystemRenderer']
        assert pack('<q',mat.path_id) in renderer.get_raw_data()
        p, = [o.read() for o in objects if o.type.name=='ParticleSystem']
        assert p.looping and p.InitialModule.maxNumParticles==1 and p.InitialModule.startSpeed.scalar==0
        if lod==3:
            layer = particle_layer(p)
            layer['duration'] = p.lengthInSec
    # The detached streams have identical alpha. Assign the gray pixels
    # to the red particle and the red pixels to the white particle.
    file = 'defense-'+phase+'.png'
    data = source(file,stream)
    assert len(data)==4096
    sources[file].update(match='visual',texture=t.m_Name)
    pixels = texture2ddecoder.decode_etc2a8(data,64,64)
    image = Image.frombytes('RGBA',(64,64),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    return layer,image.getchannel('A').tobytes()


def range_keys():
    obj, = UnityPy.load(source('tower-aim.range','02c009f450013610')).objects
    raw = obj.get_raw_data()
    assert len(raw)==364 and raw[32:63]==b'RGBCurve_TowerWarningRangeAlpha'
    assert unpack_from('<I',raw,196)==(5,)
    rows = []
    for i in range(5):
        time,value,left,right,weighted = unpack_from('<4fI',raw,200+i*28)
        assert not weighted
        rows.append([time,value,left,right])
    return rows


def hatred():
    objects = list(UnityPy.load(source('tower-aim.hud','01f7aa90b32cc0e6')).objects)
    icons = [o.path_id for o in objects if o.type.name=='GameObject'
             and o.read(check_read=False).m_Name=='HatredBuffIcon']
    anim, = [o.get_raw_data() for o in objects if o.type.name=='Animation'
             and unpack_from('<q',o.get_raw_data(),4)[0] in icons]
    clips = []
    for i,key in enumerate(['16bc2aa444a5950f','79a626048b33191d'],1):
        data = source('tower-aim.hatred'+str(i),key)
        obj, = UnityPy.load(data).objects
        assert pack('<q',obj.path_id) in anim
        clips.append(decode(data,{},ui=True,ui_root=True))
    a,b = clips
    assert a==b and a['tracks']==[['','position'],['','scale']]
    assert all(x==y==z for *_,x,y,z in a['rows'])
    return dict(rate=a['rate'],rows=[[x,y,s] for x,y,_,s,*_ in a['rows']])


def export_tower_aim():
    acquire,a = reticle('acquire',('150374f1e78b7255','ec096b01bec82424'),
                        'd29d3daec02d1bfd','8d122c407fe1ad54','d8fa784d8aafb932')
    lock,b = reticle('lock',('15e5c0a8e7c837c0','51797130a3c8634f'),
                     'e3b843a9d169c4d7','ba26ad79e80e520b','2586087957c01975')
    assert a==b
    data = dict(acquire=acquire,lock=lock,range=range_keys(),hatred=hatred())
    (out/'tower-aim.js').write_text('export const towerAim='+json.dumps(data,separators=(',',':'))+'\n')
