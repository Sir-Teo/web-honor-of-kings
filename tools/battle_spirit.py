"""Extract both intensities of the looping gauntlet emitters, APK 12.1.1.10."""
from struct import pack, unpack_from
from export import Image, UnityPy, json, out, rig, source, sources, texture2ddecoder
from level_up import gradient_keys, size_keys

# Material → Texture2D pointers are exact. Pixel files are visual matches.
materials = {
    'ci': ('be79ef846c807116','dee8526b8ceb8906','ec9ed9f0fe56aa5d'),
    'lizi': ('7d6259628fbdadee','857d7574f75982f3','a8772bf23ad4d46b'),
    'fire': ('9074a29e424176d0','66ef0a5ab4293b9e','6cf821fd7eb93486')
}
prefabs = {
    3: ('136e5fada164ccfd','30cd4266e2a4a01f'),
    4: ('e3548eaed1027a84','7c3edf96ae2bd1bf')
}

def texture(name, raw):
    material, record, key = materials[name]
    prefix = 'battle-spirit/'+name
    def asset(kind, path):
        objects = UnityPy.load(source(prefix+'/'+kind,path)).objects
        return next(o for o in objects if o.type.name == kind)
    obj = asset('Material',material)
    assert pack('<q',obj.path_id) in raw
    props = obj.read().m_SavedProperties
    tex = asset('Texture2D',record)
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.m_PathID == tex.path_id
    data = tex.read()
    n = data.m_Width
    assert n==data.m_Height and data.m_TextureFormat==(45 if name=='fire' else 47)
    file = 'volley.png' if name=='fire' else 'spirit-'+name+'.png'
    stream = source(file,key)
    assert len(stream)==data.m_StreamData.size
    if name!='fire':
        pixels = texture2ddecoder.decode_etc2a8(stream,n,n)
        image = Image.frombytes('RGBA',(n,n),pixels,'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='visual'
    tint = dict(props.m_Colors)['_TintColor']
    gain = dict(props.m_Floats)['_TintColorMultiplier']
    return dict(file=file,tint=[gain*tint.r,gain*tint.g,gain*tint.b,tint.a])

def interval(prop):
    assert prop.minMaxState in (0,3)
    return [prop.minScalar if prop.minMaxState else prop.scalar,prop.scalar]

def extract(tier,number,key):
    title = f'LianPo_buff{number:02d}_LOD{tier}'
    data = source('battle-spirit/'+title,key)
    nodes = rig(data)[0]
    by_name = {v['name']:v for v in nodes.values()}
    assert title in by_name
    objects = list(UnityPy.load(data).objects)
    names = {o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    def components(kind):
        return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o
                for o in objects if o.type.name==kind}
    renderers = components('ParticleSystemRenderer')
    result = {}
    for name,obj in components('ParticleSystem').items():
        p = obj.read()
        init = p.InitialModule
        raw = renderers[name].get_raw_data()
        assert unpack_from('<i',raw,180)[0]==1  # Stretched billboard
        assert p.looping and p.simulationSpeed==1 and p.ShapeModule.type==4
        assert p.startDelay.minMaxState==0 and p.EmissionModule.rateOverTime.minMaxState==0
        burst = p.EmissionModule.m_Bursts
        assert all(b.cycleCount==1 and b.probability==1 and b.countCurve.minMaxState==0 for b in burst)
        mount = by_name['fire']
        assert name=='fire' or nodes[by_name[name]['parent']]==mount
        distance = mount['position'][0]+(0 if name=='fire' else by_name[name]['position'][2])
        assert abs(mount['rotation'][1]-.7071)<.001
        if name!='fire':assert abs(by_name[name]['rotation'][1]-1)<.001
        v = dict(**texture(name,raw), **gradient_keys(p), offset=distance, period=p.lengthInSec,
                 delay=p.startDelay.scalar, rate=p.EmissionModule.rateOverTime.scalar,
                 bursts=[[b.time,int(b.countCurve.scalar)] for b in burst],
                 life=interval(init.startLifetime), speed=interval(init.startSpeed),
                 size=interval(init.startSize), angle=p.ShapeModule.angle, radius=p.ShapeModule.radius.value,
                 width=size_keys(p.SizeModule.curve,1), gravity=init.gravityModifier.scalar,
                 stretch=unpack_from('<f',raw,200)[0], velocityScale=unpack_from('<f',raw,196)[0])
        if init.size3D:v['breadth']=interval(init.startSizeY)
        if p.SizeModule.separateAxes:v['length']=size_keys(p.SizeModule.y,1)
        if p.UVModule.enabled:
            uv=p.UVModule
            assert (uv.tilesX,uv.tilesY,uv.cycles)==(4,4,1)
            v['frames']=size_keys(uv.frameOverTime,1)
            v['start']=uv.startFrame.scalar
        result[name]=v
    assert set(result)==({'ci'} if tier==4 else set(materials))
    return result

def rounded(v):
    if isinstance(v,float):return round(v,6)
    if isinstance(v,list):return [rounded(i) for i in v]
    if isinstance(v,dict):return {k:rounded(i) for k,i in v.items()}
    return v

def export_spirit():
    for tier,keys in prefabs.items():
        layers=[extract(tier,i+1,key) for i,key in enumerate(keys)]
        (out/f'battle-spirit-{tier}.json').write_text(json.dumps(rounded(layers),separators=(',',':'))+'\n')
