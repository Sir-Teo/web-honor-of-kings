"""Read the equipment links and healing pulse in both mobile tiers."""
from hashlib import sha256
from apk_fields import components
from effect_mesh import effect_geometry, effect_pose
from export import Image, UnityPy, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import particle_layer

keys = dict(green='c75a8815755fc8cc', greenEco='debe07a90cd8c36c',
            amber='54719f4b469492cc', amberEco='b672f82864991a5f',
            pulse='0a8ddae798176cbb', pulseEco='612db93593afb254', schemas='7e9a5d098c1ae3fa',
            mesh='578263fa25146455', line='772010e7c53e7e0d', ray='82553845509da7ba', glow='b860367caa5e36af')
# The detached ETC2A8 records are visual matches at the texture header's resolution.
for name, header, stream in [('line','fc5a7f5a6eef91b2','7444ac8e66875f61'),
                             ('ray','13157cf4217518a4','fae6b4c3a8b92b4f'),
                             ('glow','1bf04d6da9b8d1bb','8fb48769fdcc950e')]:
    keys[name+'Tex'] = header
    keys[name+'Pixels'] = stream


def export_starburst(sources, apk=None, check=False):
    from unpack import values
    raw = package_records({'0':set(keys.values())}, apk)
    records = {k:raw[key] for k,key in keys.items()}
    manifest = {'starburst/'+k:dict(key=key, sha256=sha256(raw[key]).hexdigest())
                for k,key in keys.items() if not k.endswith('Pixels')}
    schema = {name:bytes(blob) for name,blob in values(records['schemas'])}
    images = {}

    def linked(key, ref):
        obj, = UnityPy.load(records[key]).objects
        assert obj.path_id == ref
        return obj.read(check_read=False)

    def material(key, renderer):
        ref, = {m['m_PathID'] for m in renderer['m_Materials'] if m['m_PathID']}
        props = linked(key,ref).m_SavedProperties
        tint = dict(props.m_Colors)['_TintColor']
        floats = dict(props.m_Floats)
        env = dict(props.m_TexEnvs)['_MainTex']
        tex = linked(key+'Tex',env.m_Texture.path_id)
        size = 64 if key=='ray' else 128
        blob = records[key+'Pixels']
        assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat,tex.m_CompleteImageSize) == (size,size,47,len(blob))
        assert renderer['m_Enabled'] and floats['_TintColorMultiplier']==2
        if key not in images:
            rgba = texture2ddecoder.decode_etc2a8(blob,size,size)
            images[key] = Image.frombytes('RGBA',(size,size),rgba,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            manifest['starburst-'+key+'.png'] = dict(key=keys[key+'Pixels'],sha256=sha256(blob).hexdigest(),
                                                      texture=tex.m_Name,match='visual')
        return dict(tint=[tint.r,tint.g,tint.b,tint.a], depthTest=floats['_ZTestMode']!=8, offset=env.m_Offset.x)

    def parts(key, number, eco):
        prefab = records[key+('Eco' if eco else '')]
        root = 'zhuangbei_lianjie_0'+number+'_LOD'+('4' if eco else '3')
        nodes = rig(prefab)[0]
        systems = {}
        for path,obj,d in components(UnityPy.load(prefab).objects,schema):
            assert path.split('/')[0]==root
            systems.setdefault(path.split('/')[-1],{})[obj.type.name] = obj,d
        return nodes,systems

    def line(key, number, eco=False):
        _,systems = parts(key,number,eco)
        part = systems['lianjie']
        renderer = part['LineRenderer'][1]
        scroll = part['MonoBehaviour'][1]
        assert renderer['m_UseWorldSpace'] and not renderer['m_Loop'] and scroll['m_bRepeat']
        assert scroll['m_fTilingX']==1 and not scroll['m_fScrollSpeedY']
        params = renderer['m_Parameters']
        assert not params['alignment'] and not params['textureMode']
        assert all(f['value']==1 for f in params['widthCurve']['m_Curve'])
        gradient = params['colorGradient']
        def stops(channel, count, channels):
            return [[gradient[channel+'time'+str(i)]/65535,*(gradient['key'+str(i)][c] for c in channels)]
                    for i in range(gradient[count])]
        result = material('line',renderer)
        result.update(width=params['widthMultiplier'],speed=scroll['m_fScrollSpeedX'],start=scroll['m_fOffsetX'],
                      color=stops('c','m_NumColorKeys','rgb'),opacity=stops('a','m_NumAlphaKeys','a'))
        return result

    def pulse(eco=False):
        nodes,systems = parts('pulse','4',eco)
        result = {}
        for name,part in systems.items():
            if 'ParticleSystem' not in part:
                continue
            key = {'lizi_glow_s':'ray','guang_2':'glow'}[name]
            renderer = part['ParticleSystemRenderer'][1]
            assert renderer['m_RenderMode']==(4 if key=='ray' else 0)
            obj = part['ParticleSystem'][0].read()
            burst, = obj.EmissionModule.m_Bursts
            assert (obj.looping,obj.startDelay.scalar,burst.time,burst.countCurve.scalar,obj.simulationSpeed)==(False,0,0,1,1)
            node = next(n for n in nodes.values() if n['name']==name)
            pos,rotation = effect_pose(nodes,node)
            layer = material(key,renderer)
            layer.update(particle_layer(obj),height=round(float(pos[1]),5))
            if key=='ray':
                mesh = linked('mesh',renderer['m_Mesh']['m_PathID'])
                layer.update(part=effect_geometry(mesh,vertex_alpha=True)[0],rotation=rotation.as_quat().tolist(),
                             scale=node['scale'])
            result[key] = layer
        return result

    data = pulse()
    eco = pulse(True)
    assert eco==dict(ray={**data['ray'],'height':eco['ray']['height']})
    data['ray']['ecoHeight'] = eco['ray']['height']
    for key,number in [('green','2'),('amber','3')]:
        data[key] = line(key,number)
        assert line(key,number,True)==data[key], key
    path = out/'starburst.json'
    body = json.dumps(data,separators=(',',':'),allow_nan=False)
    if check:
        assert path.read_text()==body
        for key,meta in manifest.items():
            assert sources[key]==meta,key
    else:
        path.write_text(body)
        sources.update(manifest)
    for key,image in images.items():
        file = out/('starburst-'+key+'.png')
        if check:
            assert Image.open(file).tobytes()==image.tobytes(),key
        else:
            image.save(file)


if __name__=='__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_starburst(sources,args.apk,args.check)
    if not args.check:
        path.write_text(json.dumps(sources,indent=2)+'\n')
