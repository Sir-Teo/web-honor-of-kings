"""Export and verify both mobile tiers of Intimidate's caster buff."""
from hashlib import sha256
from zlib import crc32
from UnityPy.export.Texture2DConverter import astc
from apk_fields import components
from effect_mesh import effect_geometry, effect_pose
from export import Image, UnityPy, decode, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import gradient_keys, size_keys

keys = dict(guard3='44fe4b1ad6a9fd6c', guard4='82f2742f5070bb2d', schemas='7e9a5d098c1ae3fa',
            clip='d99d7c362ba08958', mesh='4b63ccab395d20fc', spiral='8bd5b77c79be8f7f', spark='c578e41ab7d555ea',
            spiralTex='946782bb86d8dc28', sparkTex='e35b1c09d10e0749',
            spiralPixels='1cfc0f894ed8cee5', sparkPixels='2fb1abab9d4c452a')


def export_intimidate(sources, apk=None, check=False):
    from unpack import values
    raw = package_records({'0': set(keys.values())}, apk)
    records = {name: raw[k] for name, k in keys.items()}
    manifest = {'intimidate/'+n: dict(key=k, sha256=sha256(raw[k]).hexdigest())
                for n,k in keys.items() if not n.endswith('Pixels')}
    schema = {name: bytes(blob) for name,blob in values(records['schemas'])}
    images = {}

    def linked(name, ref):
        obj, = UnityPy.load(records[name]).objects
        assert obj.path_id == ref
        return obj.read(check_read=False)

    def material(name, renderer):
        path, = {m['m_PathID'] for m in renderer['m_Materials']}
        props = linked(name, path).m_SavedProperties
        maps = dict(props.m_TexEnvs)
        tex = linked(name+'Tex', maps['_MainTex1' if name=='spiral' else '_MainTex'].m_Texture.path_id)
        data = records[name+'Pixels']
        size,fmt = (256,50) if name=='spiral' else (128,47)
        assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat,tex.m_CompleteImageSize)==(size,size,fmt,len(data))
        if name not in images:
            if fmt==50:
                image = astc(data,size,size,(6,6))
            else:
                image = Image.frombytes('RGBA',(size,size),texture2ddecoder.decode_etc2a8(data,size,size),'raw','BGRA')
            images[name] = image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            manifest['intimidate-'+name+'.png'] = dict(key=keys[name+'Pixels'],sha256=sha256(data).hexdigest(),
                                                        texture=tex.m_Name,match='visual')
        return maps,dict(props.m_Colors),dict(props.m_Floats)

    def interval(c):
        assert c.minMaxState==3
        return [c.minScalar,c.scalar]

    def layers(tier):
        raw = records['guard'+tier]
        nodes = rig(raw)[0]
        parts = {}
        for path,obj,d in components(UnityPy.load(raw).objects,schema):
            assert path.split('/')[0]=='ruohua_buff_01_LOD'+tier
            if obj.type.name in ('ParticleSystem','ParticleSystemRenderer','MeshFilter','MeshRenderer'):
                parts[obj.type.name] = (obj,d)
        mesh = linked('mesh',parts['MeshFilter'][1]['m_Mesh']['m_PathID'])
        geometry,h = effect_geometry(mesh)
        assert geometry==json.loads((out/'area-spells.json').read_text())['models']['spiral']
        assert all(tuple(c[:3])==(1,1,1) for c in h.m_Colors)
        node = next(n for n in nodes.values() if n['name']==mesh.m_Name)
        pos,rotation = effect_pose(nodes,node)
        maps,colors,floats = material('spiral',parts['MeshRenderer'][1])
        assert maps['_MainTex1'].m_Texture.path_id==maps['_MainTex2'].m_Texture.path_id
        color = colors['_Color']
        spiral = dict(position=pos.tolist(),scale=node['scale'],rotation=rotation.as_quat().tolist(),
                      alpha=[round(c[3],6) for c in h.m_Colors],color=[color.r,color.g,color.b,color.a],
                      gain=floats['_MMultiplier'],layers=[])
        for i,suffix in enumerate(['','2'],1):
            uv = maps['_MainTex'+str(i)].m_Scale
            spiral['layers'].append(dict(repeat=[uv.x,uv.y],speed=floats['_Scroll'+suffix+'Y']))

        emitter = next(n for n in nodes.values() if n['name']=='Particle System (3)')
        pos,rotation = effect_pose(nodes,emitter)
        renderer = parts['ParticleSystemRenderer'][1]
        _,colors,floats = material('spark',renderer)
        assert renderer['m_RenderMode']==1 and floats['_ZTestMode']==4
        obj,d = parts['ParticleSystem']
        p = obj.read()
        init,shape,emit,clamp = p.InitialModule,p.ShapeModule,p.EmissionModule,p.ClampVelocityModule
        assert p.looping and p.simulationSpeed==1 and p.scalingMode==2 and not p.moveWithTransform
        assert shape.type==4 and shape.angle==shape.radiusThickness==0 and not emit.m_Bursts
        assert clamp.enabled and not clamp.magnitude.scalar and not clamp.separateAxis
        assert all(getattr(colors['_TintColor'],k)==1 for k in 'rgba')
        spark = dict(position=pos.tolist(),rotation=rotation.as_quat().tolist(),delay=p.startDelay.scalar,
                     radius=d['ShapeModule']['radius']['value']*emitter['scale'][0],rate=emit.rateOverTime.scalar,
                     limit=init.maxNumParticles,life=interval(init.startLifetime),speed=interval(init.startSpeed),
                     size=interval(init.startSize),dampen=clamp.dampen,width=size_keys(p.SizeModule.curve,1),
                     stretch=renderer['m_LengthScale'],velocity=renderer['m_VelocityScale'],
                     gain=floats['_TintColorMultiplier'],**gradient_keys(p))
        return dict(spiral=spiral,spark=spark)

    data = layers('3')
    assert data==layers('4')
    # The area cast animates red and green. Blue stays at the material value.
    clip = decode(records['clip'],{},ui=True)
    track = crc32(b'ruohua_luoxuan01_RM')
    assert clip['tracks'][5:7]==[[(track,0x4100f6c6),'scalar'],[(track,0x5100f6c6),'scalar']]
    data['tint'] = dict(rate=clip['rate'],frames=[row[11:13] for row in clip['rows']])
    path = out/'intimidate.json'
    body = json.dumps(data,separators=(',',':'),allow_nan=False,sort_keys=True)
    if check:
        assert path.read_text()==body
        for key,value in manifest.items():
            assert sources[key]==value,key
    else:
        path.write_text(body)
        sources.update(manifest)
    for name,image in images.items():
        target = out/('intimidate-'+name+'.png')
        if check:
            assert Image.open(target).tobytes()==image.tobytes(),name
        else:
            image.save(target)


if __name__=='__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_intimidate(sources,args.apk,args.check)
    if not args.check:
        path.write_text(json.dumps(sources,indent=2)+'\n')
