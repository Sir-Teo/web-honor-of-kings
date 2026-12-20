"""Lu Bu's basic attacks in the two mobile 12.1.1.10 quality tiers."""
from struct import pack
from zlib import crc32
from export import Image, decode, json, out, source, sources, texture2ddecoder, UnityPy
from effect_mesh import effect_geometry
from level_up import particle_layer, size_keys

prefabs = [
    ('2676982474a9c8c3','cba65097b9ac3288'),
    ('c4ec3a601655a018','69bc37209b42b34d'),
    ('a5b95cdad7f9c289','0d5a38fd3f47e892'),
    ('03f0206931a877cf','8ddf5870ffdf37c3')
]

# Renderer material, then each linked Texture2D and a visually matched stream.
materials = {
    'edge': ('dfb30acd2dd6fe13', [('_MainTex','7887039f2aa2a6f1','b9911957cbd12000')]),
    'trail': ('194d87842b46e959', [('_MainTex1','b9c71993cb37721d','b431149da66b17c4'),
                                   ('_MainTex2','ce9290ccdc61d480','2b5697a619477727')]),
    'heavy-edge': ('4775975035fb8af3', [('_MainTex','fb621e24c9f17799','397ed77bcba5df91')]),
    'heavy-trail': ('26a416b934c5554a', [('_MainTex1','963a41b4c41807e7','7373a4b841cefc92'),
                                         ('_MainTex2','aa534ac738987279','d85447c70aa22081')]),
    'core': ('4cb1fdb69e306518', [('_MainTex','e80450397a4ec67c','0c58237c5e192b42')]),
    'point': ('15a0e22fa78c3b22', [('_MainTex','b5ca0af04709b54b','1b7315b6e9e99f26')]),
    'shadow': ('1cadb3f3cedf38b1', [('_MainTex','46bc4bab145439bc','6ae13b7e383c0c57')])
}

def export_texture(name, tex, stream):
    r = tex.read()
    file = 'halberd-attack-'+name+'.png'
    data = source(file,stream)
    w = r.m_Width
    assert w==r.m_Height and len(data)==r.m_StreamData.size
    sources[file].update(match='visual',texture=r.m_Name)
    if r.m_TextureFormat==50:
        raw = texture2ddecoder.decode_astc(data,w,w,6,6)
    else:
        assert r.m_TextureFormat==47
        raw = texture2ddecoder.decode_etc2a8(data,w,w)
    Image.frombytes('RGBA',(w,w),raw,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    return file

def tracks(key, controller, title):
    data = source('lu-bu/'+title+'/motion',key)
    clip, = UnityPy.load(data).objects
    assert pack('<q',clip.path_id) in controller.get_raw_data()
    raw = decode(data,{},ui=True)
    assert raw['rate']==30
    channels = {}
    i = 0
    for binding,kind in raw['tracks']:
        size = dict(scalar=1,quaternion=4).get(kind,3)
        channels[binding] = [r[i:i+size] for r in raw['rows']]
        i += size
    return channels

def material_layer(label, name, asset, renderer, channels):
    mat,slots = materials[label]
    record = asset(label+'/material',mat)
    assert pack('<q',record.path_id) in renderer
    props = record.read().m_SavedProperties
    colors,floats = dict(props.m_Colors),dict(props.m_Floats)
    color = colors['_Color' if len(slots)==2 else '_TintColor']
    maps = []
    for j,(prop,key,pixels) in enumerate(slots):
        ref = dict(props.m_TexEnvs)[prop]
        tex = asset(label+'/'+prop,key)
        assert tex.path_id==ref.m_Texture.m_PathID
        file = export_texture(label+('-mask' if j else ''),tex,pixels)
        entry = dict(file=file,repeat=tex.read().m_TextureSettings.m_WrapU==0)
        if channels:
            path = crc32(('New/'+name).encode())
            base = crc32((prop+'_ST').encode()) & 0x0fffffff
            values = [ref.m_Scale.x,ref.m_Scale.y,ref.m_Offset.x,ref.m_Offset.y]
            keys = [channels.get((path,base+(axis<<28))) for axis in range(4)]
            if keys[0]:
                entry['motion'] = dict(rate=30,frames=[
                    [curve[i][0] if curve else round(values[a],6) for a,curve in enumerate(keys)]
                    for i in range(len(keys[0]))])
            else:
                assert not any(keys)
                entry['uv'] = values
        maps.append(entry)
    return dict(maps=maps,tint=[color.r,color.g,color.b,color.a],
                gain=floats.get('_MMultiplier',floats.get('_TintColorMultiplier',1)))

def export_attacks(swing, effect_parts):
    result = {}
    for index,tiers in enumerate(prefabs,1):
        for lod,key in enumerate(tiers,3):
            label = 'attack%d-lod%d'%(index,lod)
            nodes,names,by,emitters,renderers,asset = effect_parts(label,key)
            assert 'LvBu_attack_%02d_LOD%d'%(index,lod) in names
            layers,channels = [],{}
            root = {}
            if index!=3:
                heavy = index==4
                parent = 'LvBu_attack_04' if heavy else 'LvBu_attack2'
                ctrl = asset('controller','f9e59c468bc77461' if heavy else '12f71020c0e59618')
                assert pack('<q',ctrl.path_id) in source('lu-bu/'+label+'/prefab',key)
                channels = tracks('a4d63a52761ea0bc' if heavy else 'ae954381fc92845d',ctrl,label)
                assert nodes[by['New']['parent']]['name']==parent
                def transform(n):
                    return {k:by[n][k] for k in ('position','rotation','scale')}
                root = dict(parent=transform(parent),pivot=transform('New'))
                if heavy:
                    assert all(row==[0,0,0] for row in channels[crc32(b'New'),4])
                pairs = [('daoguang_lvbu_01','heavy-edge' if heavy else 'edge'),
                         ('daoguang_lvbu_05','heavy-trail') if heavy else ('daoguang_lvbu_07','trail')]
            else:
                pairs = [('glow_1','core'),('glow_3','point')]
                if lod==3:pairs.append(('Dark','shadow'))
            assert len(emitters)==len(pairs)
            for node,part in pairs:
                owner = names[node]
                p = emitters[owner].read()
                burst, = p.EmissionModule.m_Bursts
                assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.ShapeModule.enabled)==(0,1,1,False)
                renderer = renderers[owner].get_raw_data()
                layer = dict(name=part,delay=round(p.startDelay.scalar,5),
                             **material_layer(part,node,asset,renderer,channels),**particle_layer(p))
                if index!=3:
                    assert nodes[by[node]['parent']]['name']=='New'
                    assert p.InitialModule.startSpeed.scalar==0 and p.RotationModule.enabled
                    edge = part.endswith('edge')
                    mesh = asset(part+'/mesh','fc6536726ec63eb1' if edge else '46df3a8894ce1f24')
                    assert pack('<q',mesh.path_id) in renderer
                    data,_ = effect_geometry(mesh.read(),vertex_alpha=True)
                    if edge:result['edge']=data
                    else:assert data['position']==swing['position']
                    layer.update(**transform(node),angle=p.InitialModule.startRotation.scalar,
                                 spin=size_keys(p.RotationModule.curve,1))
                else:
                    speed = p.ClampVelocityModule
                    assert speed.enabled and not p.InitialModule.startSpeed.minMaxState
                    layer.update(position=by[node]['position'],rotation=by[node]['rotation'],
                        speed=p.InitialModule.startSpeed.scalar,limit=speed.magnitude.scalar,dampen=speed.dampen)
                layers.append(layer)
            attack = dict(**root,layers=layers)
            if lod==3:result[str(index)] = attack
            else:
                regular = result[str(index)]
                assert attack==dict(regular,layers=regular['layers'][:len(layers)]),label
    return result
