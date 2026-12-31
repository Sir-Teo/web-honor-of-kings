"""Read both mobile level-up emitters including the original Unity curves."""
from struct import pack, unpack_from
from export import Image, UnityPy, json, out, rig, source, sources, texture2ddecoder


def size_keys(curve, base):
    assert curve.minMaxState == 1
    scale = base * curve.scalar
    frames = curve.maxCurve.m_Curve
    assert all(not f.weightedMode for f in frames)
    return [[f.time, f.value*scale, f.inSlope*scale, f.outSlope*scale] for f in frames]


def gradient_keys(p, gradient=None, *, separate_start=False):
    init = p.InitialModule
    assert separate_start or not init.startColor.minMaxState
    assert p.ColorModule.enabled
    if gradient is None:
        assert p.ColorModule.gradient.minMaxState == 1
        gradient = p.ColorModule.gradient.maxGradient
    assert gradient.m_Mode==0
    def keys(channel, count, channels):
        rows = []
        for i in range(count):
            time = getattr(gradient, channel+'time'+str(i))/65535
            color = getattr(gradient, 'key'+str(i))
            start = init.startColor.maxColor
            values = [getattr(color,c) for c in channels]
            if not separate_start:
                values = [getattr(start,c)*value for c,value in zip(channels, values)]
            rows.append([time, *values])
        return rows
    return dict(color=keys('c',gradient.m_NumColorKeys,'rgb'),
                opacity=keys('a',gradient.m_NumAlphaKeys,'a'))


def particle_scale(p, node, nodes):
    # Unity's Shape mode only scales emission positions. Local includes
    # the emitter, Hierarchy also includes parents (Garuda's half-size group).
    assert p.scalingMode in (0, 1, 2)
    if p.scalingMode == 2:
        return 1
    scale = 1
    while True:
        x, y, z = node['scale']
        assert x == y == z
        scale *= x
        if p.scalingMode == 1 or node['parent'] == '0':
            return scale
        node = nodes[node['parent']]


def particle_layer(p, scale=1):
    init, size = p.InitialModule, p.SizeModule
    assert size.enabled and not init.startLifetime.minMaxState
    layer = dict(life=round(init.startLifetime.scalar,4), **gradient_keys(p),
                 width=size_keys(size.curve,init.startSize.scalar*scale))
    if size.separateAxes:
        layer['length']=size_keys(size.y,init.startSizeY.scalar*scale)
    return layer


def export_level_up():
    prefab = source('level-up/prefab', 'b1884d23c3d6323d')
    nodes, _ = rig(prefab)
    objects = list(UnityPy.load(prefab).objects)
    def components(kind):
        return {unpack_from('<q', o.get_raw_data(), 4)[0]:o for o in objects if o.type.name==kind}
    names = {o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    renderers = components('ParticleSystemRenderer')
    layers = {}
    for owner, obj in components('ParticleSystem').items():
        name = names[owner]
        p = obj.read()
        burst, = p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.startDelay.scalar,p.simulationSpeed)==(0,1,0,1)
        mat, tex, pixels = {
            'guangshu':('415f1921734f0a4f','a5eec9ddd7d2407e','c0fb752a123064f0'),
            'glow_shan':('cec52efa1c0982e2','dd92e8c1afa35446','6f571803dd3e1351')
        }[name]
        key = 'level-'+name
        material = source(key+'/material', mat)
        material_id = next(iter(UnityPy.load(material).objects)).path_id
        assert pack('<q', material_id) in renderers[owner].get_raw_data()
        texture = next(iter(UnityPy.load(source(key+'/texture',tex)).objects))
        assert pack('<q', texture.path_id) in material
        record = texture.read()
        assert (record.m_Width,record.m_Height,record.m_TextureFormat)==(128,128,47)
        file = key+'.png'
        data = source(file,pixels)
        assert len(data)==record.m_CompleteImageSize
        raw = texture2ddecoder.decode_etc2a8(data,128,128)
        Image.frombytes('RGBA',(128,128),raw,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='visual'
        pos = next(n['position'] for n in nodes.values() if n['name']==name)
        layer=particle_layer(p)
        layers[name]=dict(height=-pos[1],**layer)
    assert set(layers)=={'guangshu','glow_shan'}
    (out/'level-up.json').write_text(json.dumps(layers,separators=(',',':'),allow_nan=False)+'\n')
