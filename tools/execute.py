"""Export the two Execute blade tiers and verify the existing motion and meshes."""
from hashlib import sha256
from zlib import crc32
from apk_fields import components
from effect_mesh import effect_geometry, effect_pose
from export import Image, UnityPy, decode, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import gradient_keys, size_keys
from unpack import values

keys = dict(high='2ef351597cf7216a', eco='1d4e1913af09ba60', schemas='7e9a5d098c1ae3fa',
            clip='e95cbf911b0203f2', sweepMesh='6f4bfca6dd069e25', slashMesh='1854d2bd4a1e91c3',
            sweep='1256e5ecc07a8901', slash='c285c1d5507bcfb5',
            sweepTex='fff88cd84d097f62', slashTex='e85bdb0efa1c385d',
            sweepPixels='ee9822943cd9d245', slashPixels='53523c2da1538a84')


def export_execute(sources, apk=None, check=False):
    raw = package_records({'0': set(keys.values())}, apk)
    records = {name: raw[k] for name,k in keys.items()}
    schema = {name: bytes(b) for name,b in values(records['schemas'])}
    area = json.loads((out/'area-spells.json').read_text())
    manifest = {'execute/'+n: dict(key=k,sha256=sha256(raw[k]).hexdigest())
                for n,k in keys.items() if n in ('high','eco','schemas')}
    images = {}
    clip = decode(records['clip'],{},ui=True)
    uv = crc32(b'_MainTex_ST') & 0x0fffffff
    assert clip['tracks'][0]==[(1482111001,4),'euler']
    for i,name in enumerate([b'dg_01',b'dg_01 (1)']):
        assert clip['tracks'][1+i]==[(crc32(name),uv | 0x30000000),'scalar']
        assert all(row[5+3*i:8+3*i]==[1,1,0] for row in clip['rows'])
    assert area['blades']==dict(rate=clip['rate'],frames=[[r[1],r[3],r[4]] for r in clip['rows']])

    def linked(name, ref):
        obj, = UnityPy.load(records[name]).objects
        assert obj.path_id==ref
        return obj.read(check_read=False)

    def material(key, renderer):
        mesh = linked(key+'Mesh',renderer['m_Mesh']['m_PathID'])
        assert effect_geometry(mesh)[0]==area['models'][key]
        path, = {m['m_PathID'] for m in renderer['m_Materials']}
        props = linked(key,path).m_SavedProperties
        env = dict(props.m_TexEnvs)['_MainTex']
        tex = linked(key+'Tex',env.m_Texture.path_id)
        tint = dict(props.m_Colors)['_TintColor']
        assert all(getattr(tint,k)==1 for k in 'rgba')
        fmt = 45 if key=='sweep' else 47
        pixels = records[key+'Pixels']
        assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat,tex.m_CompleteImageSize)==(128,128,fmt,len(pixels))
        decoder = texture2ddecoder.decode_etc2 if fmt==45 else texture2ddecoder.decode_etc2a8
        name = 'execute-'+key+'.png'
        image = Image.frombytes('RGBA',(128,128),decoder(pixels,128,128),'raw','BGRA')
        images[name] = image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        manifest[name] = dict(key=keys[key+'Pixels'],sha256=sha256(pixels).hexdigest(),texture=tex.m_Name,match='visual')
        floats = dict(props.m_Floats)
        assert floats['_ZTestMode']==(8 if key=='sweep' else 4)
        return floats['_TintColorMultiplier']

    def layers(tier):
        prefab = records[tier]
        nodes = rig(prefab)[0]
        parts = {}
        for path,obj,d in components(UnityPy.load(prefab).objects,schema):
            if obj.type.name not in ('ParticleSystem','ParticleSystemRenderer'):
                continue
            name = path.split('/')[-1]
            parts.setdefault(name,{})[obj.type.name] = (obj,d)
        result = {}
        for name,objects in parts.items():
            node = next(n for n in nodes.values() if n['name']==name)
            pos,rotation = effect_pose(nodes,node)
            key = 'sweep' if name=='Particle System' else 'slash'
            renderer = objects['ParticleSystemRenderer'][1]
            assert renderer['m_RenderMode']==4 and renderer['m_RenderAlignment']==2
            p = objects['ParticleSystem'][0].read()
            init = p.InitialModule
            burst, = p.EmissionModule.m_Bursts
            assert burst.countCurve.scalar==1 and p.simulationSpeed==1 and p.scalingMode==2
            assert not (init.startSpeed.scalar or p.startDelay.scalar or p.SizeModule.enabled)
            assert p.RotationModule.enabled and all(getattr(init.startColor.maxColor,k)==1 for k in 'rgba')
            result[name] = dict(position=pos.tolist(),rotation=rotation.as_quat().tolist(),
                                size=init.startSize.scalar,life=init.startLifetime.scalar,
                                angle=init.startRotation.scalar,spin=size_keys(p.RotationModule.curve,1),
                                gain=material(key,renderer),**gradient_keys(p))
        return result

    high = layers('high')
    slash = high.pop('dg_01')
    assert high==layers('eco')
    second = high['dg_01 (1)']
    assert dict(slash,angle=second['angle'])==second
    data = dict(slash=slash,second=second['angle'],sweep=high['Particle System'])
    path = out/'execute.json'
    body = json.dumps(data,separators=(',',':'),allow_nan=False,sort_keys=True)
    if check:
        assert path.read_text()==body
        for key,value in manifest.items():
            assert sources[key]==value,key
        for name,image in images.items():
            assert Image.open(out/name).tobytes()==image.tobytes(),name
    else:
        path.write_text(body)
        sources.update(manifest)
        for name,image in images.items():
            image.save(out/name)


if __name__=='__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_execute(sources,args.apk,args.check)
    if not args.check:
        path.write_text(json.dumps(sources,indent=2)+'\n')
