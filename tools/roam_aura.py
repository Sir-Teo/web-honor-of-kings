"""Receiver effects for GuWuZhiDun (Guardian) and JiYing (Crimson Shadow)."""
from struct import pack
from zlib import crc32
from UnityPy.export.Texture2DConverter import astc
from export import Image, UnityPy, decode, json, out, rig, source, sources, texture2ddecoder
from effect_mesh import effect_geometry
from level_up import gradient_keys


def read(key):
    return source('roam-aura/'+key, key)


def linked(parent, key):
    obj, = UnityPy.load(read(key)).objects
    assert pack('<q', obj.path_id) in parent.get_raw_data()
    return obj


def texture(material, name, key, stream, fmt):
    tex = linked(material, key).read()
    assert (tex.m_Width, tex.m_Height, tex.m_TextureFormat) == (128,128,fmt)
    file = 'roam-'+name+'.png'
    raw = source(file, stream)
    assert len(raw) == tex.m_CompleteImageSize
    if fmt == 50:
        image = astc(raw,128,128,(6,6))
    else:
        pixels = texture2ddecoder.decode_etc2a8(raw,128,128)
        image = Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file].update(texture=tex.m_Name, match='visual')


def prefab(key, name, lod):
    data = read(key)
    nodes = {n['name']:n for n in rig(data)[0].values()}
    assert 'ZhuangBei_'+name+'_01_LOD'+str(lod) in nodes
    return nodes, {o.type.name:o for o in UnityPy.load(data).objects}


def guardian(key, lod):
    nodes, parts = prefab(key, 'GuWuZhiDun', lod)
    mat = linked(parts['ParticleSystemRenderer'],'98847f6aca1d019d')
    texture(mat,'glow','52651611c0790782','d5b06b0d6742e5bf',47)
    props = mat.read().m_SavedProperties
    color = dict(props.m_Colors)['_TintColor']
    p = parts['ParticleSystem'].read()
    init = p.InitialModule
    assert not p.looping and init.maxNumParticles==1 and init.startSpeed.scalar==0
    burst, = p.EmissionModule.m_Bursts
    assert burst.time==0 and burst.countCurve.scalar==1
    return dict(**gradient_keys(p),life=round(init.startLifetime.scalar,5),
                width=[[0,init.startSize.scalar,0,0]],height=nodes['guwuzhidun']['position'][1],
                tint=[color.r,color.g,color.b,color.a],level=dict(props.m_Floats)['_Level'])


def agility(key, lod):
    nodes, parts = prefab(key, 'JiYing', lod)
    name = 'ms_CPmj_WF_mmy_030'
    node = nodes[name]
    mesh = linked(parts['MeshFilter'],'e8092bb23a8feb96')
    geometry, _ = effect_geometry(mesh.read(), vertex_alpha=True)
    mat = linked(parts['MeshRenderer'],'e5e3667e9796f49c')
    texture(mat,'line','5bf12675a9c72240','c2f10b23509c08b0',47)
    texture(mat,'smoke','2e8fdfa9bcc65fa9','08f0fd15da06f8f6',50)
    props = mat.read().m_SavedProperties
    mask = dict(props.m_TexEnvs)['_MainTex2']
    floats = dict(props.m_Floats)
    controller = linked(parts['Animator'],'61c7a7cd132b544f')
    # The second clip is a sustained rotation. Only the entry burst plays on receipt.
    clip = linked(controller,'a761c9fd95d1bcfe')
    assert b'JinYing_CPmj_WF_mmy_012' in clip.get_raw_data()
    animation = decode(read('a761c9fd95d1bcfe'),{},ui=True)
    path = crc32(name.encode())
    columns, index = {}, 0
    for (owner, prop), kind in animation['tracks']:
        if owner==path:
            assert kind=='scalar'
            columns[prop] = index
        index += 1 if kind=='scalar' else 3
    def vector(prop, first):
        return [columns[(crc32(prop)&0xfffffff)|(i<<28)] for i in range(first,first+4)]
    order = vector(b'_MainTex1_ST',0)+vector(b'_Color',4)
    frames = [[row[i] for i in order] for row in animation['rows']]
    assert animation['rate']==60 and len(frames)==77
    return dict(part=geometry,position=node['position'],rotation=node['rotation'],
                scale=[a*b for a,b in zip(node['scale'],nodes['jiying']['scale'])],
                repeat=[mask.m_Scale.x,mask.m_Scale.y],scroll=[floats['_Scroll2X'],floats['_Scroll2Y']],
                rate=animation['rate'],frames=frames)


def export_roam_aura():
    effects = dict(guardian=guardian('5422e1a9c6efe6c6',3),agility=agility('e0522e29b2629fe8',3))
    # Verify that both mobile tiers can use the same files.
    assert effects['guardian']==guardian('a48de38df6344ae2',4)
    assert effects['agility']==agility('126ea034803b47ed',4)
    (out/'roam-aura.json').write_text(json.dumps(effects,separators=(',',':'),allow_nan=False))
