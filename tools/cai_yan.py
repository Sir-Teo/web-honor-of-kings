"""CaiWenJi LOD3 and LOD4 particle systems, trail and mesh references."""
from struct import pack
from effect_mesh import effect_mesh
from export import out,json,Image,UnityPy,source,sources,texture2ddecoder
from level_up import particle_layer,gradient_keys,size_keys
from meteor_storm import read_trail


def emitters(key):
    raw=source('cai-yan/'+key+'/prefab',key)
    objects={o.path_id:o for o in UnityPy.load(raw).objects}
    result={}
    for obj in objects.values():
        if obj.type.name=='TrailRenderer':
            result['trail']=read_trail(obj.get_raw_data(),(5,5))
        if obj.type.name!='ParticleSystem':continue
        p=obj.read()
        name=objects[p.m_GameObject.path_id].read().m_Name.strip()
        if name=='jiaose':continue  # random character highlights
        init=p.InitialModule
        assert p.simulationSpeed==1 and not init.startSize.minMaxState
        layer=particle_layer(p) if p.SizeModule.enabled else dict(
            life=round(init.startLifetime.scalar,5),width=[[0,init.startSize.scalar,0,0]],**gradient_keys(p))
        layer['delay']=round(p.startDelay.scalar+min((b.time for b in p.EmissionModule.m_Bursts
            if b.countCurve.scalar>0),default=0),5)
        if p.RotationModule.enabled:
            curve=p.RotationModule.curve
            assert not p.RotationModule.separateAxes
            layer['angle']=init.startRotation.minScalar if init.startRotation.minMaxState else init.startRotation.scalar
            if curve.minMaxState:layer['spin']=size_keys(curve,1)
            else:layer['speed']=curve.scalar
        result[name]=layer
    return result


def mask(name,prefab,material,texture,stream,fmt):
    def load(kind,key):
        raw=source('cai-yan/'+name+'/'+kind,key)
        obj,=[o for o in UnityPy.load(raw).objects if o.type.name==kind]
        return obj,raw
    mat,raw=load('Material',material)
    tex,_=load('Texture2D',texture)
    assert pack('<q',mat.path_id) in source('cai-yan/'+prefab+'/prefab',prefab)
    assert pack('<q',tex.path_id) in raw
    meta=tex.read()
    assert (meta.m_Width,meta.m_Height,meta.m_TextureFormat)==(128,128,fmt)
    file='song-'+name+'.png'
    data=source(file,stream)
    assert len(data)==meta.m_CompleteImageSize
    if fmt==50:pixels=texture2ddecoder.decode_astc(data,128,128,6,6)
    elif fmt==47:pixels=texture2ddecoder.decode_etc2a8(data,128,128)
    else:pixels=texture2ddecoder.decode_etc2(data,128,128)
    image=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file]['match']='visual'


def song_tracks():
    hymn,eco=map(emitters,['e2c9b792b00e13ff','0c162493de8ad08f'])
    shot,light=map(emitters,['33eed69f81b769d0','ce03d373dc641c3f'])
    assert all(eco[k]==hymn[k] for k in ['huan','kaishi01']) and 'liuguan' not in eco
    assert light['Particle System']==shot['Particle System'] and 'trail' not in light
    tracks=dict(edge=hymn['huan'],hymn=hymn['kaishi01'],pulse=hymn['liuguan'],
                note=shot['Particle System'],trail=shot['trail'])
    for tier,tune,ward,hit,heal in [
        ('standard','98ba167b0a92bfab','d045b6cb42d52907','92f2c7a78074661c','1d2a2a866f91bd97'),
        ('low','a576f9f4d70b6e09','4fce81903d87df3c','6697b4c8f4a72e07','2d1feecd5f1fcbdf')
    ]:
        t,w,h,r=map(emitters,[tune,ward,hit,heal])
        layers=tracks[tier]=dict(tune=t['quan01'],beat=t['Particle System'],ward=w['caiwenji_attack01a_spell03'],
                                flash=h['hurt'],heal=r['shizi'])
        if tier=='standard':layers['impact']=h['Particle System']
    for row in [
        ('trail','33eed69f81b769d0','377b36080575aa30','5772725ae5a3372f','722b296f20b355a9',45),
        ('head','33eed69f81b769d0','955acaf7a78dd867','77349533c55efdcc','a49f42ca363cba0c',50),
        ('flash','92f2c7a78074661c','850ce769f705ac6f','7a7d4e89e807a495','72f80c99a08b445d',47),
        ('dim','6697b4c8f4a72e07','4c6e04011e95f27e','d7f9de1525dc549c','5ec3d9ea4cd3c3e1',50),
        ('line','92f2c7a78074661c','9bbae5ebe9e964f9','bf7e06e58d1700ba','a7b8d4fb15cb5d62',45)
    ]:mask(*row)
    (out/'song-tracks.json').write_text(json.dumps(tracks,separators=(',',':'),allow_nan=False)+'\n')

def export_cai_yan():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('hymn','e2c9b792b00e13ff','46dd083854cc92e8','3ebf50efec3f5a63','502ccfd642ad4df5'),
        ('pulse','e2c9b792b00e13ff','7f197b5bcdeab872','9508f1faa753d821','7efb63606c0f7d14'),
        ('edge','e2c9b792b00e13ff','df4705b52d9ca1be','b9229c9a4bc4e3c8','ba7cd78b288547c3'),
        ('impact','92f2c7a78074661c','d93aedef6b406eec','9bbae5ebe9e964f9','bf7e06e58d1700ba'),
        ('tune','98ba167b0a92bfab','df4705b52d9ca1be','cbfb24b8b93d337b','1b7bf9ffa97904e4'),
        ('ward','98ba167b0a92bfab','13f557cd21767c9a','2a31fee7b83378c2','3fb7dad08d25b152'),
        ('sound','0ff548b07db7ce20','7f47f162cd8624f0','be7ddea9ece216c9','9140ae34e3b92a62'),
        ('wardLow','4fce81903d87df3c','dce603fe4e0235b6','2a31fee7b83378c2','3fb7dad08d25b152')
    ]:
        parts[name]=effect_mesh('cai-yan/'+name,prefab,mesh,material,tex,vertex_alpha=name in ('impact','pulse'))
    song_tracks()
    (out/'cai-yan.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
