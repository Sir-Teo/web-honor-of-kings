"""Hou Yi mobile contact effects from the 12.1.1.10 battle prefabs."""
from struct import pack, unpack_from
from UnityPy.export.Texture2DConverter import astc
from export import Image, UnityPy, json, out, rig, source, sources, texture2ddecoder
from effect_mesh import effect_geometry
from level_up import gradient_keys, particle_layer, size_keys

# Renderer -> material -> _MainTex are object references. The final column
# matches detached pixels visually, constrained by format and stream size.
maps = {
    'star': ('439a089db13ec30a','77940f9ec552fc40','373ad59805556438'),
    'spark': ('73aca85f4131114b','fdbafdd10faa9f12','7903a4940b8338dd'),
    'flash': ('2e6308553c01d062','258a2bee570f745d','18f5a002cab524d5'),
    'fragment': ('21e19788d34c73af','1667735c44d9663e','11ae71a3a33c33e0'),
    'wave': ('eba5f172d946185d','63ea543151479de4','87a0a01e75348db9'),
    'glow': ('aef7737dbc2e7b7a','7a7d4e89e807a495','0bfaa0c6f936e3bf'),
    'flare': ('724cd8b72091e76c','f3848775c16c4de5','e67db77cb4f1d2f6')
}

def material(name):
    return impact_material('bow-hit-'+name,name,*maps[name])

def impact_material(key,name,mat_key,meta_key,pixel_key,file=None):
    mat, = UnityPy.load(source(key+'/material',mat_key)).objects
    tex, = UnityPy.load(source(key+'/texture',meta_key)).objects
    props = mat.read().m_SavedProperties
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.m_PathID == tex.path_id
    tint = dict(props.m_Colors)['_TintColor']
    gain = dict(props.m_Floats)['_TintColorMultiplier']
    record = tex.read()
    file = file or key+'.png'
    raw = source(file,pixel_key)
    sources[file]['match'] = 'visual'
    particle_image(record,raw).save(out/file)
    return mat.path_id,dict(map=name,tint=[getattr(tint,c) for c in 'rgba'],gain=gain)

def particle_image(record,raw):
    w,h,fmt = record.m_Width,record.m_Height,record.m_TextureFormat
    assert len(raw) == record.m_StreamData.size == record.m_CompleteImageSize
    if fmt == 50:
        image = astc(raw,w,h,(6,6))
    else:
        decode = {34:texture2ddecoder.decode_etc1,45:texture2ddecoder.decode_etc2,47:texture2ddecoder.decode_etc2a8}[fmt]
        image = Image.frombytes('RGBA',(w,h),decode(raw,w,h),'raw','BGRA')
    return image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)

def extent(curve):
    assert curve.minMaxState in (0,3)
    return [curve.minScalar if curve.minMaxState else curve.scalar,curve.scalar]

def layer(p):
    init = p.InitialModule
    burst, = p.EmissionModule.m_Bursts
    assert (burst.time,burst.cycleCount,burst.probability,burst.countCurve.minMaxState)==(0,1,1,0)
    assert (p.EmissionModule.rateOverTime.scalar,p.startDelay.scalar,p.simulationSpeed)==(0,0,1)
    data = dict(count=int(burst.countCurve.scalar),rotation=extent(init.startRotation))
    if init.startSpeed.scalar:
        shape = p.ShapeModule
        assert shape.enabled and shape.type==4
        data.update(angle=shape.angle,speed=extent(init.startSpeed),radius=shape.radius.value)
    if init.startLifetime.minMaxState:
        assert p.RotationModule.enabled and init.startSize.minMaxState==3
        data.update(gradient_keys(p),width=size_keys(p.SizeModule.curve,1),
                    life=init.startLifetime.scalar,minLife=init.startLifetime.minScalar,
                    size=extent(init.startSize),spin=extent(p.RotationModule.curve),
                    gravity=init.gravityModifier.scalar)
    else:
        data.update(particle_layer(p))
    return data

def export_bow_impacts():
    materials = dict(material(name) for name in maps)
    mesh = next(o for o in UnityPy.load(source('bow-hit/wave','46dd083854cc92e8')).objects if o.type.name=='Mesh')
    wave,_ = effect_geometry(mesh.read())
    assert wave['name']=='xuanzeyuanhuan_van_06'
    for lod,keys in [(3,['3aa9cc83a8bc08bf','5426d31fc6fa5dd2','eb8e215dd960005a','a43554773683a970']),
                     (4,['13b59536a15be8c8','8f55be7c3df25cb0','0005411e12090adf','fddc73560f3592c7'])]:
        groups = {}
        for kind,suffix,key in zip(['basic','volley','sun','blast'],['01','spell01','spell03','spell03b'],keys):
            blob = source(f'bow-hit/{kind}/LOD{lod}',key)
            objects = list(UnityPy.load(blob).objects)
            nodes,_ = rig(blob)
            names = {o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
            assert f'HouYi_hurt_{suffix}_LOD{lod}' in names.values()
            def components(t):
                return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==t}
            renderers = components('ParticleSystemRenderer')
            layers = []
            for name,obj in components('ParticleSystem').items():
                raw = renderers[name].get_raw_data()
                props = materials[unpack_from('<q',raw,124)[0]]
                if props['map']=='wave':
                    assert pack('<q',mesh.path_id) in raw
                node = next(n for n in nodes.values() if n['name']==name)
                layers.append(dict(layer(obj.read()),**props,position=node['position'],orientation=node['rotation']))
            groups[kind] = layers
        assert [sum(d['count'] for d in group) for group in groups.values()] == (
            [1,4,7,2] if lod==3 else [1,1,3,1])
        (out/f'bow-hit-{lod}.json').write_text(json.dumps(dict(groups,wave=wave),separators=(',',':'),allow_nan=False)+'\n')
