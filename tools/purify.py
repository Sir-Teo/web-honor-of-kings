"""Verify both mobile Purify prefabs, materials, curves and particle maps."""
from hashlib import sha256
from UnityPy.export.Texture2DConverter import astc
from apk_fields import components
from effect_mesh import effect_geometry, effect_pose
from export import Image, UnityPy, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import gradient_keys, particle_layer, size_keys
from rally import pair

keys = dict(glow3='53bca36921bdce09', glow4='28949cda7a076b77',
            burst3='9cfb2d8d8e51bd57', burst4='df8987c1ed7f0f76',
            schemas='7e9a5d098c1ae3fa', mesh='43e9ad21b1860a07')
# The detached pixel streams are visual matches at the specified format and size.
for name, mat, tex, pixels in [
    ('glow','dd92dd8f2fb9e861','ca688d1c187c5dc1','3cd3171d2ea916fb'),
    ('flash','db024d33a962011b','8ea05ac65c1530a2','2b9edcef19a7bd8b'),
    ('arc','09f33eea7b01e366','27cf6ebf15a61189','b5676dd147a1607c'),
    ('spark','1904fc1a2b5720b4','7491fee2a6a05c5b','37e584e505a62981')]:
    keys[name] = mat
    keys[name+'Tex'] = tex
    keys[name+'Pixels'] = pixels


def interval(c):
    assert c.minMaxState == 3
    return [c.minScalar, c.scalar]


def export_purify(sources, apk=None, check=False):
    from unpack import values
    raw = package_records({'0':set(keys.values())}, apk)
    records = {k:raw[v] for k,v in keys.items()}
    schema = {name:bytes(data) for name,data in values(records['schemas'])}
    manifest = {'purify/'+k:dict(key=v,sha256=sha256(raw[v]).hexdigest())
                for k,v in keys.items() if not k.endswith('Pixels')}
    images = {}

    def linked(key, path_id):
        obj, = UnityPy.load(records[key]).objects
        assert obj.path_id == path_id
        return obj.read(check_read=False)

    def material(name, renderer):
        ref, = {m['m_PathID'] for m in renderer['m_Materials']}
        props = linked(name,ref).m_SavedProperties
        main = dict(props.m_TexEnvs)['_MainTex']
        tex = linked(name+'Tex',main.m_Texture.path_id)
        data = records[name+'Pixels']
        size,fmt = (128,50) if name in ('spark','arc') else (256,45)
        assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat,tex.m_CompleteImageSize)==(size,size,fmt,len(data))
        if name not in images:
            if fmt==50:
                image = astc(data,size,size,(6,6))
            else:
                pixels = texture2ddecoder.decode_etc2(data,size,size)
                image = Image.frombytes('RGBA',(size,size),pixels,'raw','BGRA').convert('RGB')
            images[name] = image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            manifest['purify-'+name+'.png'] = dict(key=keys[name+'Pixels'],sha256=sha256(data).hexdigest(),
                                                    texture=tex.m_Name,match='visual')
        tint = dict(props.m_Colors)['_TintColor']
        floats = dict(props.m_Floats)
        assert floats['_TintColorMultiplier']==2 and renderer['m_Enabled']
        return dict(tint=[2*tint.r,2*tint.g,2*tint.b,tint.a], depthTest=floats['_ZTestMode']!=8)

    def layers(group,tier):
        raw = records[group+tier]
        nodes = rig(raw)[0]
        root = 'jinghua_0'+('1' if group=='glow' else '2')+'A_LOD'+tier
        parts = {}
        for path,obj,d in components(UnityPy.load(raw).objects,schema):
            assert path.split('/')[0]==root
            if obj.type.name in ('ParticleSystem','ParticleSystemRenderer'):
                parts.setdefault(path.split('/')[-1],{})[obj.type.name] = obj,d
        result = {}
        for name,part in parts.items():
            key = 'glow' if group=='glow' else {'Particle System':'spark','Particle System (1)':'flash','feng (4)a (3)':'arc'}[name]
            node = next(n for n in nodes.values() if n['name']==name)
            pos,rotation = effect_pose(nodes,node)
            renderer = part['ParticleSystemRenderer'][1]
            assert renderer['m_RenderMode']==(4 if key=='arc' else 0)
            layer = result[key] = material(key,renderer)
            obj,d = part['ParticleSystem']
            p = obj.read()
            init,emit = p.InitialModule,p.EmissionModule
            burst, = emit.m_Bursts
            assert not p.looping and p.simulationSpeed==1 and burst.time==0 and burst.cycleCount==1
            layer.update(position=pos.round(6).tolist(),delay=round(p.startDelay.scalar,5))
            if key in ('glow','flash'):
                assert init.maxNumParticles==1 and not init.startSpeed.scalar
                layer.update(particle_layer(p))
                continue
            assert not init.size3D and not p.SizeModule.separateAxes
            assert init.startColor.minMaxState==2 and p.ShapeModule.type==0
            layer.update(gradient_keys(p,separate_start=True),life=interval(init.startLifetime),
                         size=interval(init.startSize),angle=interval(init.startRotation),
                         start=[[c.r,c.g,c.b,c.a] for c in (init.startColor.minColor,init.startColor.maxColor)],
                         burst=int(burst.countCurve.scalar),limit=init.maxNumParticles,
                         rate=emit.rateOverTime.scalar,span=p.lengthInSec,radius=d['ShapeModule']['radius']['value'])
            if key=='arc':
                mesh = linked('mesh',renderer['m_Mesh']['m_PathID'])
                # Reuse the already exported geometry instead of shipping a second copy.
                assert effect_geometry(mesh)[0]==json.loads((out/'buff-spells.json').read_text())['arc']
                assert not init.startSpeed.scalar and not p.moveWithTransform
                layer.update(rotation=rotation.as_quat().tolist(),scale=node['scale'],
                             tilt=interval(init.startRotationX),spin=pair(p.RotationModule.curve),
                             width=size_keys(p.SizeModule.curve,1))
            else:
                noise,uv,clamp = p.NoiseModule,p.UVModule,p.ClampVelocityModule
                assert noise.enabled and uv.enabled and clamp.enabled and p.moveWithTransform
                assert p.ShapeModule.radiusThickness==0 and uv.cycles==1 and noise.octaves==1
                layer.update(speed=interval(init.startSpeed),width=pair(p.SizeModule.curve),
                             frequency=noise.frequency,scroll=noise.scrollSpeed.scalar,strength=size_keys(noise.strength,1),
                             dampen=clamp.dampen,terminal=clamp.magnitude.scalar,
                             columns=uv.tilesX,rows=uv.tilesY,tile=interval(uv.frameOverTime),first=uv.startFrame.scalar)
        return result

    data = {**layers('glow','3'),**layers('burst','3')}
    assert set(data)=={'glow','flash','spark','arc'}
    assert data=={**layers('glow','4'),**layers('burst','4')}
    path = out/'purify.json'
    body = json.dumps(data,separators=(',',':'),allow_nan=False,sort_keys=True)
    if check:
        assert path.read_text()==body
        for key,value in manifest.items():
            assert sources[key]==value,key
    else:
        path.write_text(body)
        sources.update(manifest)
    for name,image in images.items():
        target = out/('purify-'+name+'.png')
        if check:
            assert Image.open(target).tobytes()==image.tobytes(),name
        else:
            image.save(target)


if __name__=='__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_purify(sources,args.apk,args.check)
    if not args.check:
        path.write_text(json.dumps(sources,indent=2)+'\n')
