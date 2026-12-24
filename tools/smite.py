"""Verify the Chengjie blade animation and export both mobile impact tiers."""
from hashlib import sha256
from math import isfinite
from UnityPy.export.Texture2DConverter import astc
from apk_fields import components
from effect_mesh import effect_geometry, effect_pose
from export import Image, UnityPy, decode, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import gradient_keys, size_keys
from unpack import values

keys = dict(prefab='57902bb66525f573', low='8f5a1d8dbd582578', Mesh='fa6cb5c3a85732b7',
            Material='36dd17dda4f2433e', Texture2D='ad30c2c0dfebea02', controller='52131b3600b44c52',
            motion='99ea8c0feb19d967', bladePixels='b309f6c20130ecc1', schemas='7e9a5d098c1ae3fa',
            impact='c1ff262033609c85', eco='79b24f718bcaeb0a',
            flare='02a2cf9510122ec0', flareTex='2b1056ec193a62bb', flarePixels='3a633fdf6842c15a',
            fire='985c30960a986641', fireTex='79b4cbbe8bc4f1c3', firePixels='49d5b093fb505f05',
            burst='9a747b488804ebe1', burstTex='9afe9c2b488aa17b', burstPixels='12902c57800d82e7')


def export_smite(sources, apk=None, check=False):
    raw = package_records({'0': set(keys.values())}, apk)
    records = {name: raw[k] for name,k in keys.items()}
    manifest = {'smite/'+n: dict(key=k,sha256=sha256(raw[k]).hexdigest())
                for n,k in keys.items() if not n.endswith('Pixels')}
    schema = {name:bytes(blob) for name,blob in values(records['schemas'])}
    images = {}

    def linked(name, ref):
        obj, = UnityPy.load(records[name]).objects
        assert obj.path_id==ref
        return obj.read(check_read=False)

    def image(key, tex, fmt):
        pixels = records[key+'Pixels']
        assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat,tex.m_CompleteImageSize)==(128,128,fmt,len(pixels))
        if fmt==50:
            img = astc(pixels,128,128,(6,6))
        else:
            decoder = texture2ddecoder.decode_etc2 if fmt==45 else texture2ddecoder.decode_etc2a8
            img = Image.frombytes('RGBA',(128,128),decoder(pixels,128,128),'raw','BGRA')
            if fmt==45:
                img = img.convert('RGB')
        file = {'blade':'smite.png','burst':'sky-burst.png'}.get(key,'smite-'+key+'.png')
        images[file] = img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        name = 'smite/burstPixels' if key=='burst' else file
        manifest[name] = dict(key=keys[key+'Pixels'],sha256=sha256(pixels).hexdigest(),texture=tex.m_Name,match='visual')

    def blade(tier):
        parts = {obj.type.name:d for _,obj,d in components(UnityPy.load(records[tier]).objects,schema)}
        mesh = linked('Mesh',parts['MeshFilter']['m_Mesh']['m_PathID'])
        mat, = parts['MeshRenderer']['m_Materials']
        props = linked('Material',mat['m_PathID']).m_SavedProperties
        maps = dict(props.m_TexEnvs)
        path = maps['_MainTex1'].m_Texture.path_id
        assert path==maps['_MainTex2'].m_Texture.path_id
        image('blade',linked('Texture2D',path),45)
        controller = linked('controller',parts['Animator']['m_Controller']['m_PathID'])
        ref, = controller.m_AnimationClips
        obj, = UnityPy.load(records['motion']).objects
        assert ref.path_id==obj.path_id
        clip = decode(records['motion'],{},ui=True)
        offsets = {}
        j = 0
        for binding,kind in clip['tracks']:
            offsets[binding] = j
            j += {'scalar':1,'position':3}[kind]
        height = offsets[0,1]+1
        color = [offsets[0,0x4daf8b71+(i<<28)] for i in range(4)]
        frames = [[row[height],row[color[3]]] for row in clip['rows']]
        tint = [clip['rows'][0][i] for i in color[:3]]
        assert all([row[i] for i in color[:3]]==tint for row in clip['rows'])
        return dict(mesh=effect_geometry(mesh)[0],rate=clip['rate'],frames=frames,tint=tint,
                    gain=dict(props.m_Floats)['_MMultiplier'])

    def bounds(c):
        assert c.minMaxState in (0,3)
        return [c.minScalar if c.minMaxState else c.scalar,c.scalar]

    def curve(c):
        return [[v if isfinite(v) else None for v in row] for row in size_keys(c,1)]

    def impact(tier):
        prefab = records[tier]
        nodes = rig(prefab)[0]
        parts = {}
        for path,obj,d in components(UnityPy.load(prefab).objects,schema):
            if obj.type.name in ('ParticleSystemRenderer','ParticleSystem'):
                parts.setdefault(path.split('/')[-1],{})[obj.type.name] = (obj,d)
        result = {}
        for name,part in parts.items():
            node = next(n for n in nodes.values() if n['name']==name)
            pos,_ = effect_pose(nodes,node)
            key,fmt = {'guangxian':('flare',45),'glow_kuaosan':('burst',50),'fire':('fire',47)}[name]
            renderer = part['ParticleSystemRenderer'][1]
            assert renderer['m_RenderMode']==renderer['m_RenderAlignment']==0
            mat, = renderer['m_Materials']
            props = linked(key,mat['m_PathID']).m_SavedProperties
            tex = linked(key+'Tex',dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id)
            image(key,tex,fmt)
            tint = dict(props.m_Colors)['_TintColor']
            floats = dict(props.m_Floats)
            assert tint.r==tint.g==tint.b and tint.a==1
            p = part['ParticleSystem'][0].read()
            init,emit = p.InitialModule,p.EmissionModule
            assert not p.looping and p.simulationSpeed==1 and not init.startSpeed.scalar
            assert p.SizeModule.enabled and not p.SizeModule.separateAxes
            layer = dict(offset=pos.tolist(),delay=p.startDelay.scalar,count=init.maxNumParticles,
                         angle=bounds(init.startRotation),gain=tint.r*floats['_TintColorMultiplier'],
                         depthTest=floats['_ZTestMode']==4,width=curve(p.SizeModule.curve),**gradient_keys(p))
            if key=='fire':
                uv = p.UVModule
                assert uv.enabled and not uv.startFrame.scalar and uv.cycles==1
                assert p.ShapeModule.type==5 and not emit.m_Bursts and p.VelocityModule.enabled
                box = p.ShapeModule.m_Scale
                layer.update(box=[box.x,box.y,box.z],speed=p.VelocityModule.y.scalar,
                             rate=emit.rateOverTime.scalar,size=bounds(init.startSize),
                             lifetime=bounds(init.startLifetime),columns=uv.tilesX,rows=uv.tilesY,
                             frames=curve(uv.frameOverTime))
            else:
                burst, = emit.m_Bursts
                assert burst.time==0 and burst.countCurve.scalar>=init.maxNumParticles==1
                layer.update(life=init.startLifetime.scalar,x=init.startSize.scalar,
                             y=init.startSizeY.scalar if init.size3D else init.startSize.scalar)
            result[key] = layer
        return result

    data = blade('prefab')
    assert data==blade('low')
    data['impact'] = impact('impact')
    assert impact('eco')=={'flare':data['impact']['flare']}
    body = json.dumps(data,separators=(',',':'),allow_nan=False,sort_keys=True)+'\n'
    path = out/'smite.json'
    if check:
        assert path.read_text()==body
        for k,v in manifest.items():
            assert sources[k]==v,k
    else:
        path.write_text(body)
        for k in list(sources):
            if k.startswith('smite/light/'):
                del sources[k]
        sources.update(manifest)
    for name,img in images.items():
        if check:
            assert Image.open(out/name).tobytes()==img.tobytes(),name
        elif name!='sky-burst.png':
            img.save(out/name)


if __name__=='__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_smite(sources,args.apk,args.check)
    if not args.check:
        path.write_text(json.dumps(sources,indent=2)+'\n')
