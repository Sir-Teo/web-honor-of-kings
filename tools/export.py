"""Export APK textures and compressed meshes into the web client."""
from argparse import ArgumentParser
from base64 import b64encode
from io import BytesIO
from zipfile import ZipFile
from unpack import selected_records
from motion import decode,paths
from zlib import crc32
from rig import rig,prefabs
import hashlib
import json
import struct
import lz4.block
from pathlib import Path

import texture2ddecoder
import UnityPy
from PIL import Image
from fontTools.ttLib import woff2
from UnityPy.files.SerializedFile import SerializedType
from UnityPy.helpers.MeshHelper import MeshHandler

root = Path('.work/raw/0')
out = Path('web/assets')
out.mkdir(exist_ok=True, parents=True)
sources = {}


def export_args(description):
    parser = ArgumentParser(description=description)
    parser.add_argument('--apk', help='read the supplied APK instead of the unpacked records')
    parser.add_argument('--check', action='store_true', help='verify the checked-in assets without rewriting them')
    return parser.parse_args()


def package_records(packages, apk):
    """Read selected record keys from the cache or the corresponding APK packages."""
    if not apk:
        return {key: (root.parent/group/key).read_bytes()
                for group, keys in packages.items() for key in keys}
    records = {}
    with ZipFile(apk) as archive:
        for group, keys in packages.items():
            records.update((key, bytes(data)) for key, data in selected_records(archive, group, keys))
    return records


# Stream keys identified from decoded ETC contact sheets. The large portraits
# were matched against the inline 30xxx00 Texture2D icons in the same release.
heroes = {
    537: ('682be0037aa90852', '0f7fc60b7dbdde5c', '5685492ec4132b91'),
    110: ('f37e41e2c1c8c36f', '1541bd10a7d7b357', 'b5864bb54705dd78'),
    193: ('2aaf18d1f8e3bc3b', '048510bdd64bf965', '0875beb85a61974e'),
    118: ('9f3e367eedf675cf', '750bd98407d2adec', '743b35636617f787'),
    184: ('461d9a01d4f76840', '862ffc0214329f4a', '6cab9863fe690973'),
    129: ('3cbbef6dae2b0700', 'cebae0ccdc64c859', '8877d3391aaa16bf'),
    117: ('66e758d6b4375209', 'c33cb1cbb1fe587b', 'e1ee4715938ed1ef'),
    114: ('00ff72a2d2d57160', '81bf7ba533d1fe8e', '4b88fc75393bd2ba'),
    112: ('829d7cca9080903c', 'a790f6c015618416', 'f9a7e6208b76c626'),
    153: ('9cde2b6d4eeefef0', '39c7da7acb065f75', '5f013348ed5f32a7'),
    123: ('9515cd4ca79a753a', '6d930d371fe7c05c', '4111ff95f3bbbb2b'),
    152: ('43e8a807318e9f37', 'a301c08191e32ef2', 'cd05a20d3f4c64d0'),
    106: ('6d3b86d31f3e4daf', '2881e6113a155d82', 'c29b8e2d90514d72'),
    109: ('381824012a73f158', 'b6e8ea4c64e55297', 'e8b1bf407a78d4ac'),
    167: ('2ffa8ee69dbad8b1', 'fb217ae0c9c9fa7f', 'df942900adf2b37c'),
    105: ('e82447cbfa0162c9', 'e011c872723eeff0', '939bebfb21d44e94'),
    142: ('c6ec6bcfd4648fdc', '26836541743889ca', '2675c13e340952b1'),
    166: ('f31aaccec1a5fd15', 'aee9a2c07ce312e5', 'bbcd643009eb5664'),
    169: ('d068bc8902747689', '89eff349bb1d34f0', 'ff4899e34d1a18ef'),
    174: ('dd794c16efd796fc', '0fd2168efd212c92', 'de9828ec0c5faa94'),
    538: ('fd87a1598f29c532', '757154d407d19338', 'dd5158d0af731293'),
}

def source(name,key,package='0'):
    data=(root.parent/package/key).read_bytes()
    sources[name]=dict(key=key,sha256=hashlib.sha256(data).hexdigest())
    if package!='0': sources[name]['package']=package
    return data

def texture(name,key,w,h):
    data=source(name,key)
    assert len(data)==w*h//2
    pixels=texture2ddecoder.decode_etc2(data,w,h)
    image=Image.frombytes('RGBA',(w,h),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/name)

# This build omits type tree nodes but still writes the dependencies.
original=SerializedType.__init__
def read_type(self,reader,file,ref):
    enabled=file._enable_type_tree
    file._enable_type_tree=False
    try:
        original(self,reader,file,ref)
    finally:
        file._enable_type_tree=enabled
    if enabled:
        reader.read_int_array()
SerializedType.__init__=read_type

def detail_skin(hero,nodes,m,h,indices):
    # Alternate meshes can have different bone palette orders. Match
    # Unity path hashes to the animated skeleton instead of copying indices.
    lookup={crc32(path.encode()):key for path,key in paths(nodes)}
    palette=[lookup.get(code) for code in m.m_BoneNameHashes]
    missing={i for i,key in enumerate(palette) if key is None}
    if hero=='azure' and m.m_Name=='PVPMonster_BlueBaba2025_Mid':
        # The battle clips omit two symmetric head ornaments and the last
        # two tail segments. Keep their vertices rigid relative to the
        # animated parent by sharing its joint AND inverse bind transform.
        parents={11:0,34:0,16:6,17:6}
        assert missing==set(parents)
        assert nodes[palette[0]]['name']=='Bip001 Head'
        assert nodes[palette[6]]['name']=='Bone_tail_01'
        for child,parent in parents.items():
            palette[child]=palette[parent]
            m.m_BindPose[child]=m.m_BindPose[parent]
        return palette,indices
    if hero==537:
        # The standalone weapon is a detached island. In the supplied mid
        # prefab its renderer has a null transform at this exact index.
        _,skins=rig(source('537-detail-rig','44ce37c7561418e5'))
        bones=skins[2294900825739133033]
        assert missing=={i for i,k in enumerate(bones) if k=='0'}=={39}
    else:assert not missing
    if hero==167:
        assert m.m_Name=='1671_SunWuKong_Low'
        assert len(palette)==len(set(palette))==33
        assert len(indices)==797*3 and len(h.m_Vertices)==798
        staff=next(i for i,b in enumerate(palette) if nodes[b]['name']=='Bip001 Prop1')
        assert any(staff==j and w>0 for ii,ww in zip(h.m_BoneIndices,h.m_BoneWeights) for j,w in zip(ii,ww))
    if missing:
        valid=[not any(w and i in missing for i,w in zip(joints,weights))
               for joints,weights in zip(h.m_BoneIndices,h.m_BoneWeights)]
        assert all(len({valid[i] for i in indices[n:n+3]})==1 for n in range(0,len(indices),3))
        remap={i:j for j,i in enumerate(k for k,keep in enumerate(valid) if keep)}
        indices=[remap[i] for i in indices if valid[i]]
        for attr in ('m_Vertices','m_Normals','m_UV0','m_BoneIndices','m_BoneWeights'):
            rows=getattr(h,attr)
            setattr(h,attr,[rows[i] for i in remap])
        kept=[i for i,b in enumerate(palette) if b]
        table={i:j for j,i in enumerate(kept)}
        h.m_BoneIndices=[[table.get(i,0) for i in row] for row in h.m_BoneIndices]
        palette=[palette[i] for i in kept]
        m.m_BindPose=[m.m_BindPose[i] for i in kept]
    return palette,indices

def clip_data(hero,action,data):
    if hero==167 and action=='DoubleExecute':
        # Take 001 is packaged after the Mid mesh. The motion decoder
        # expects the standalone clip's 144-byte serialized file header.
        clip,=[o for o in UnityPy.load(data).objects if o.type.name=='AnimationClip']
        return bytes(144)+clip.get_raw_data()
    return data

def mesh(name,key,hero,detail=False,*,golem_effect=False):
    prefab=source(str(hero)+"-rig",prefabs[hero])
    nodes,skins=rig(prefab)
    if hero=='dew':
        # Animation paths start on the flower child, below the effect root.
        next(n for n in nodes.values() if n['name']=='flower_Idle_mid')['parent']='0'
    parts=[]
    for obj in UnityPy.load(source(name,key)).objects:
        if obj.type.name!='Mesh':continue
        m=obj.read()
        # The prefab leaves the alternate torso inactive.
        if hero=='vanguard' and 'ShenTi' in m.m_Name:continue
        # The Falcon's detached coin is a separate effect.
        if hero=='falcon' and m.m_Name=='JinBi_Mid':continue
        # Buff death effects use a separate material from the body.
        if hero in ('azure','crimson') and ('_TX_' in m.m_Name)!=golem_effect:continue
        h=MeshHandler(m,version=(2022,3,5,1))
        h.process()
        def pack(rows):
            return [round(x,6) for row in rows for x in row]
        indices=[i for group in h.get_triangles() for tri in group for i in tri]
        if detail:
            skins[obj.path_id],indices=detail_skin(hero,nodes,m,h,indices)
            if hero=='sprite':
                # The mid prefab's bind skeleton is 40% of the battle rig.
                # Convert both mesh and inverse bind translations to battle units.
                h.m_Vertices=[[x*2.5 for x in row] for row in h.m_Vertices]
                for b in m.m_BindPose:
                    b.e03*=2.5
                    b.e13*=2.5
                    b.e23*=2.5
        assert len(h.m_Vertices)==len(h.m_UV0) and max(indices)<len(h.m_Vertices)
        # Preserve the authored normals across UV seams. Signed normalized
        # bytes feed WebGL directly, with four base64 characters per vertex.
        if h.m_Normals:
            assert len(h.m_Normals)==len(h.m_Vertices)
            assert all(.99<sum(v*v for v in row)<1.01 for row in h.m_Normals)
            normals=bytes(round(x*127)&255 for row in h.m_Normals for x in row)
        else:
            assert hero in ('crystal0','crystal1')
        parts.append(dict(name=m.m_Name,bones=skins[obj.path_id],weights=pack(h.m_BoneWeights),
                          joints=pack(h.m_BoneIndices),bind=[[getattr(b,f'e{i}{j}') for i in range(4) for j in range(4)] for b in m.m_BindPose],position=pack(h.m_Vertices),uv=pack(h.m_UV0),index=indices))
        if h.m_Normals:
            parts[-1]['normal']=b64encode(normals).decode('ascii')
        if hero=='storm' and '_Vfx' in m.m_Name:
            from storm_effects import storm_effect
            parts[-1]['stormEffect']=storm_effect(source,prefab,obj,h.m_Colors)
        print(m.m_Name,len(h.m_Vertices),len(indices)//3,[(round(min(v),2),round(max(v),2)) for v in zip(*h.m_Vertices)])
    assert parts
    if golem_effect:
        assert detail and len(parts)==1
        return parts[0]
    clips={} if detail else json.loads(Path('tools/clips.json').read_text())[str(hero)]
    for action,asset in clips.items():
        file=f'{hero}-{action.lower()}.json'
        data=source(file,asset)
        if hero=='lizard' and action in ('Born','Look'):
            # The stationary 5v5 variant uses the same bones as the
            # roaming rig, with a different entrance and a doubt pose.
            stop=source('lizard-stop-rig','9bf22a13e91a173a')
            ref,=[o.path_id for o in UnityPy.load(data).objects if o.type.name=='AnimationClip']
            assert struct.pack('<q',ref) in stop
        bow=hero in ('archer0','archer1') and action in ('Atk1','Atk2')
        if hero=='falcon' and action in ('Spell1','Spell2'):
            # Only the detailed 5v5 bird binds the gust. Both meshes share
            # the same animated hierarchy, so sample it on the battle rig.
            detail_rig=source('falcon-spell-rig','fec94daf6cbfaf41')
            ref,=[o.path_id for o in UnityPy.load(data).objects if o.type.name=='AnimationClip']
            assert struct.pack('<q',ref) in detail_rig
        boss_motion = (hero in ('tyrant','overlord') and action in ('Spell2','Leave') or
                       hero in ('tyrant','storm') and action=='Run')
        if bow or hero=='bear' or action=='Hit' or boss_motion:
            # Tyrant references an AnimatorController. Overlord and the
            # bear, and camp hit reactions reference the clips directly.
            from struct import pack
            ref=next(o.path_id for o in UnityPy.load(data).objects if o.type.name=='AnimationClip')
            if hero=='tyrant':
                controller=source('tyrant-controller','1ce35acbcea86a5c')
                obj,=UnityPy.load(controller).objects
                assert obj.type.name=='AnimatorController' and pack('<q',obj.path_id) in prefab
                assert pack('<q',ref) in obj.get_raw_data()
            else:
                assert pack('<q',ref) in prefab
        clip=decode(clip_data(hero,action,data),nodes)
        if hero=='falcon' and action in ('Spell1','Spell2'):
            assert (len(clip['tracks']),len(clip['rows']),clip['rate'])==(113,35 if action=='Spell1' else 54,30)
        if bow:
            assert (len(clip['tracks']),len(clip['rows']),clip['rate'])==(42,26,30)
            assert any(nodes[node]['name']=='Bone06' and prop=='position' for node,prop in clip['tracks'])
        if action=='Spell2' and hero in ('tyrant','overlord'):
            expected={'tyrant':(140,140),'overlord':(117,92)}
            assert (len(clip['tracks']),len(clip['rows']))==expected[hero] and clip['rate']==30
        (out/file).write_text(json.dumps(clip,separators=(',',':'),allow_nan=False))
    (out/name).write_text(json.dumps(dict(nodes=nodes,parts=parts),separators=(',',':')))

def hip_travel(hero,action,last):
    """Scale forward hip travel after wind-up, holding at maximum extension."""
    nodes=json.loads((out/f'{hero}.json').read_text())['nodes']
    clip=json.loads((out/f'{hero}-{action.lower()}.json').read_text())
    assert clip['rate']==30 and len(clip['rows'])>last
    column=0
    for key,kind in clip['tracks']:
        if kind=='position' and nodes[key]['name']=='Bip001':
            break
        column+=4 if kind=='quaternion' else 3
    else:
        raise ValueError(f'{hero} {action} has no Bip001 translation')
    z=[row[column+2] for row in clip['rows'][:last+1]]
    start,peak=z.index(min(z)),z.index(max(z))
    assert start<peak and z[start:peak+1]==sorted(z[start:peak+1])
    return [round((z[max(start,min(i,peak))]-z[start])/(z[peak]-z[start]),6)
            for i in range(last+1)]

def hero_program(name,key):
    """Read the GLES program block in these 12.1.1.10 YARP shaders."""
    return shader_program(source(name,key))

def shader_program(data):
    shader,=UnityPy.load(data).objects
    assert shader.type.name=='Shader'
    start=data.index(b'Hidden/YARPErrorShader')+24
    length,_,size,_=struct.unpack_from('<4I',data,start+32)
    program=lz4.block.decompress(data[start+48:start+48+length],uncompressed_size=size)
    assert b'#version 300 es' in program
    return shader.path_id,program

def hero_material(hero,name,key,shader_id):
    obj,=UnityPy.load(source(name,key)).objects
    material=obj.read(check_read=False)
    assert material.m_Shader.path_id==shader_id
    prefab=(root/prefabs[hero]).read_bytes()
    if hero==167:
        # The Mid rig comes from a clone effect. Verify that its textured
        # pass points at the same diffuse as Wukong's normal Low renderer.
        clone,=UnityPy.load(source(name+'/clone','87e46585350f1fb0')).objects
        assert any(struct.pack('<q',clone.path_id) in o.get_raw_data() for o in UnityPy.load(prefab).objects
                   if o.type.name=='SkinnedMeshRenderer')
        def diffuse(mat):
            return dict(mat.m_SavedProperties.m_TexEnvs)['_MainTex'].m_Texture.path_id
        texture,=UnityPy.load(source(name+'/diffuse','58e88c288afbe159')).objects
        assert texture.read(check_read=False).m_Name=='1671_SunWuKong_D_Lod'
        assert diffuse(clone.read(check_read=False))==diffuse(material)==texture.path_id
        prefab=source(name+'/renderer','61acb3941367e7d1')
        sources[name].update(reference=material.m_Name,match='Low body material applied to Mid mesh')
    renderers=[o for o in UnityPy.load(prefab).objects
               if o.type.name=='SkinnedMeshRenderer']
    links=sum(struct.pack('<q',obj.path_id) in o.get_raw_data() for o in renderers)
    assert links>0,(hero,material.m_Name)
    return material.m_SavedProperties,links

def export_outlines():
    shader,program=hero_program('hero-outline/shader','6da128789fa09866')
    assert b'in_NORMAL0.xyz' in program and b'vec3(_OutlineSize)' in program
    assert b'vec3(0.0399999991, 0.0399999991, 0.0399999991) + in_POSITION0.xyz' in program
    assert b': _OutlineColor;' in program
    # The body pass weights direct light per vertex, then adds the volume
    # lookup and applies cloud tint before mixing in control surfaces.
    for instruction in (
        b'(-in_POSITION0.x) * _HightOffset.x + _HightOffset.y',
        b'u_xlat16_5.x = u_xlat9 * u_xlat9',
        b'u_xlat16_8 = (-_HightOffset.w) + 1.0',
        b'u_xlat16_5.x = u_xlat16_5.x * u_xlat16_8 + _HightOffset.w',
        b'vs_TEXCOORD1.w = u_xlat16_5.x * u_xlat16_2.x',
        b'vs_TEXCOORD1.www * _HeroMainLightColor.xyz + u_xlat16_4.xyz',
        b'vec3(_ConstCloudShadowColor.x, _ConstCloudShadowColor.y, _ConstCloudShadowColor.z)',
    ):
        assert instruction in program
    materials={
        105:'fac9fcd968409efd',106:'4fad1de47dd122d3',109:'0cb69bcbde819768',
        112:'a8922dca3a7cfbdc',114:'8d36123bff884904',117:'bd9f2f8a4f83072c',
        118:'01b5b9e6338aaa3b',123:'5bf52f05a9e4534d',129:'4a5000c358fc9e1d',
        142:'0a97ee4918532d4b',152:'c6211608d4286d7c',153:'6253fa4330154311',
        166:'d7c1fb5c6567025a',167:'3ddb76874fcfc2e1',169:'87e5bf55f554a8f1',174:'af867ddd9d260fe5',
        184:'951b65d6e7cf5ed0',193:'92e117ab003b5d60',538:'55ffa6b1e7020e9b',
    }
    styles=set()
    lighting=set()
    for hero,key in materials.items():
        props,links=hero_material(hero,f'hero-outline/{hero}',key,shader)
        assert links==(2 if hero in (105,184) else 1)
        c=dict(props.m_Colors)['_OutlineColor']
        styles.add((c.r,c.g,c.b,c.a,dict(props.m_Floats)['_OutlineSize']))
        channels=dict(props.m_Colors)
        rim=channels['_RimColor']
        assert rim.r==rim.g==rim.b==0
        values=dict(props.m_Floats)
        assert values['_MulColor']==values['_EffectTexScale']==1
        offset,cloud=channels['_HightOffset'],channels['_ConstCloudShadowColor']
        lighting.add((offset.r,offset.g,offset.a,cloud.r,cloud.g,cloud.b))
    (r,g,b,a,size),=styles
    (slope,bias,floor,red,green,blue),=lighting
    settings=dict(heroes=list(materials),color=[r,g,b],alpha=a,width=.04*size,
                  offset=[slope,bias,floor],cloud=[red,green,blue])
    (out/'hero-outline.js').write_text('export const outline='+json.dumps(settings,separators=(',',':'))+'\n')

def export_hero_lighting():
    # _LightTex is separate from the diffuse on these materials. Check
    # the Unity path IDs before using the visually matched ETC2 streams.
    shader,program=hero_program('hero-light/shader','81a872d233f8a584')
    wing_shader,wing_program=hero_program('hero-light/wing-shader','c80007369abf3adf')
    for code in [program,wing_program]:
        for fragment in (b'(-in_POSITION0.x) * _HightOffset.x + _HightOffset.y',
                         b'(-_HightOffset.w) + 1.0',b'_Metalness, _Glossiness) + vec2(-0.300000012, -1.0)',
                         b'textureLod(_HeroMatCup, u_xlat16_6.xy',b' * 6.0;',b' * vec3(50.0, 50.0, 50.0)',
                         b'+ 0.532000005;',b' * 0.0399999991;'):
            assert fragment in code,fragment
    # Hdr_Matcup_01_Mip has a unique stream size in this APK. Its ARGB32
    # levels contain prefiltered light, including a separate sun in alpha.
    obj,=UnityPy.load(source('hero-light/matcap','3a1b245ae88b270e')).objects
    cap=obj.read()
    assert cap.m_Name=='Hdr_Matcup_01_Mip'
    assert (cap.m_Width,cap.m_Height,cap.m_TextureFormat,cap.m_MipCount,cap.m_ColorSpace)==(128,128,5,8,1)
    sampling=cap.m_TextureSettings
    assert (sampling.m_FilterMode,sampling.m_WrapU,sampling.m_WrapV)==(2,0,0)
    name='hero-matcap.bin'
    pixels=source(name,'06e2cb969487d7c0')
    length=cap.m_StreamData.size
    assert length==sum(4*(128>>i)**2 for i in range(8))==87380
    assert pixels[length:]==bytes(12)
    assert max(pixels[:65536:4])==255 and max(pixels[81920:86016:4])==94
    (out/name).write_bytes(pixels[:length])
    sources[name].update(texture=cap.m_Name,match='size, mip layout and highlight falloff')
    # The PBR shader applies blue once and multiplies the result by
    # linear albedo before adding it to the diffuse and reflection terms.
    assert b'u_xlat16_0.xyz = texture(_LightTex,' in program
    assert b'u_xlat16_9.xyz = u_xlat16_0.zzz * vec3(_GlowColor.x' in program
    assert b'u_xlat16_9.xyz = u_xlat16_9.xyz * vec3(vec3(_GlowIntension' in program
    assert b'u_xlat16_9.xyz * u_xlat16_2.xyz + u_xlat16_3.xyz' in program
    settings = {}
    for form, mat, meta, base, pixels, size in [
        ('537', '4e5d39705c9b1dcc', '565344d044b1b81c', 'edcde97d9fd78e05', 'de0dff724c14a932', 1024),
        ('legacy', 'f4ee53456640f4fb', 'ac0a61447e0a6a0d', '9732a3ace5623d13', '909f0ec342be241b', 1024),
        ('110', '773465f4c586a405', 'cfc2c94d7ddd7865', '2693013f743cacb3', 'f5f6135987f4458b', 512),
        ('110-wings', '8a7bd46cd86c57ec', '2ef896ebbc90cd93', 'c07dbdf412c5826e', 'f43bfdf6e6aa9e59', 512),
    ]:
        key = form+'-light'
        obj, = UnityPy.load(source(key+'/material',mat)).objects
        material=obj.read()
        assert material.m_Shader.path_id==(wing_shader if form=='110-wings' else shader)
        props = material.m_SavedProperties
        refs = dict(props.m_TexEnvs)
        for slot, asset in [('_MainTex',base),('_LightTex',meta)]:
            tex, = UnityPy.load(source(key+'/'+slot,asset)).objects
            assert tex.path_id == refs[slot].m_Texture.m_PathID
            info = tex.read()
            fmt = 47 if form=='110' and slot=='_MainTex' else 45
            assert (info.m_Width,info.m_Height,info.m_TextureFormat)==(size,size,fmt)
        texture(key+'.png',pixels,size,size)
        sources[key+'.png'].update(texture=info.m_Name,match='visual')
        floats = dict(props.m_Floats)
        color = dict(props.m_Colors)['_GlowColor']
        offset=dict(props.m_Colors)['_HightOffset']
        settings[form] = dict(glow=[color.r,color.g,color.b],intensity=floats['_GlowIntension'],
                              offset=[offset.r,offset.g,offset.a],
                              metalness=floats['_Metalness'],gloss=floats['_Glossiness'])
    (out/'hero-light.json').write_text(json.dumps(settings,indent=2)+'\n')

def export_garuda_body(diffuse):
    file='110-body.png'
    data=texture2ddecoder.decode_etc2a8(source(file,diffuse),512,512)
    Image.frombytes('RGBA',(512,512),data,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)

def export_portraits():
    """Match detached 100 px heads to named, inline 60 px Texture2Ds."""
    import numpy as np
    refs={
        105:'5760e6af6548c693',106:'30ff7522e253227f',109:'0be3c641395017ef',
        110:'7b58a2b84990714d',112:'8efdca91dcd1398d',114:'1648d51404056571',
        117:'20f8e55b7286e3a4',118:'1fd11d77adb2bd0f',123:'3593245b477e40f6',
        129:'6bfdc17b5941a6cb',142:'6bef3392593d1293',152:'1077e92d02c6717b',
        153:'648f53b836babb67',166:'fc38e94deef401aa',167:'2dbc9e63df88c026',
        169:'3a79fbad680cdbfa',174:'ca441aadd84ab150',184:'8c3e08b29ed43446',
        193:'12bc585b0045e669',537:'7840f309eacc8d5d',538:'c72a3687f5e34e48',
    }
    assert refs.keys()==heroes.keys()
    images={}
    for path in sorted(root.iterdir()):
        if path.stat().st_size!=10000:continue
        pixels=texture2ddecoder.decode_etc2a8(path.read_bytes(),100,100)
        images[path.name]=Image.frombytes('RGBA',(100,100),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    keys=list(images)
    small=np.stack([np.asarray(im.resize((60,60))) for im in images.values()]).astype(np.int16)
    (out/'heads').mkdir(exist_ok=True)
    for hero,ref in refs.items():
        label=f'portrait/{hero}'
        record,=[o for o in UnityPy.load(source(label,ref)).objects if o.type.name=='Texture2D']
        tex=record.read()
        assert tex.m_Name==f'30{hero}00' and (tex.m_Width,tex.m_Height,len(tex.image_data))==(60,60,3600)
        sample=np.asarray(tex.image.convert('RGBA'))
        # Ignore the transparent padding around the face. Several raw streams
        # are duplicates, so require separation from the next distinct image.
        mask=sample[:,:,3]>245
        errors=np.abs(small[:,mask,:3]-sample[mask,:3]).mean((1,2))
        best=float(errors.min())
        tied=[keys[i] for i in np.flatnonzero(errors==best)]
        assert best<20 and min(errors[errors>best])>40,(hero,best)
        assert len({images[k].tobytes() for k in tied})==1
        original=heroes[hero][0]
        if original in tied:
            key=original
            name=f'{hero}.png'
        else:
            texture(f'{hero}.png',original,180,280)
            name=f'heads/{hero}.png'
            key=tied[0]
        source(name,key)
        sources[name].update(reference=label,texture=tex.m_Name,meanError=round(best,2))
        images[key].save(out/name)

def export_heroes():
    export_outlines()
    export_portraits()
    from hero_motion import export_timing
    export_timing(source)
    for name,key in [('EN','096a0625fb6317fb'),('EN_Bold','449866bb5672ec1d'),('EN_Art','8a9aa58698bb48f4')]:
        font=next(o.read() for o in UnityPy.load(source(name+'.ttf',key)).objects if o.type.name=='Font')
        woff2.compress(BytesIO(bytes(font.m_FontData)),out/(name+'.woff2'))
    pixels=texture2ddecoder.decode_etc2a8(source('logo.png','594a04586b435531'),320,96)
    Image.frombytes('RGBA',(320,96),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'logo.png')

    texture('lobby.png','7b46d253490aebbe',1024,1024)
    for name,key,w,h in [
        ('start','f88b3278ea8d545c',280,88),
        ('heroes','b73f4690856afb69',68,68),
        ('equipment','b6d80380645a8ef9',68,68),
        ('battle','ad99e591df1115d0',68,68),
        ('left','4dc2acd8ff3f4b17',832,268),
        ('right','461de3d0d4f25d8a',832,268),
    ]:
        file='lobby-'+name+'.png'
        data=source(file,key)
        assert len(data)==w*h
        pixels=texture2ddecoder.decode_etc2a8(data,w,h)
        Image.frombytes('RGBA',(w,h),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)

    (out/'skills').mkdir(exist_ok=True)
    # Keep visual substitutes separate from identified skill icons.
    icons=json.loads(Path('tools/skills.json').read_text())
    art=json.loads(Path('tools/skill-art.json').read_text())
    assert not icons.keys() & art.keys()
    for name,key in (icons|art).items():
        file=f'skills/{name}.png'
        pixels=texture2ddecoder.decode_etc2a8(source(file,key),128,128)
        Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    (out/'items').mkdir(exist_ok=True)
    for ident,key in json.loads(Path('tools/items.json').read_text()).items():
        file=f'items/{ident}.png'
        pixels=texture2ddecoder.decode_etc2a8(source(file,key),64,64)
        Image.frombytes('RGBA',(64,64),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)

    texture('193-suit.png','215ac6ac5385af2b',256,256)
    for hero,(portrait,diffuse,model) in heroes.items():
        if hero==110:
            export_garuda_body(diffuse)
            texture('110-wings.png','2189cd2d53f88bdf',512,512)
        elif hero==537:
            texture('537-body.png',diffuse,1024,1024)
            texture('legacy-body.png','922caac280aa5c63',1024,1024)
            export_hero_lighting()
            mesh('legacy.json','c8b2bf081a90e6ea','legacy')
        else:
            texture(f'{hero}-body.png',diffuse,256,256)
        mesh(f'{hero}.json',model,hero)
    mesh('538-detail.json','49ba1dec3bf77b77',538,detail=True)
    mesh('167-low.json','3fb6c9018d3e9a31',167,detail=True)
    mesh('537-detail.json','02648560105065ec',537,detail=True)
    for name,key in [('gorge','bcc995552e304a9f'),('draft','5fdac7de2d8d2590'),('sky','1fece6c9ed60d48c')]:
        texture(name+'.png',key,1024,1024)

if __name__=='__main__':
    export_heroes()
    (out/'sources.json').write_text(json.dumps(sources,indent=2)+'\n')
