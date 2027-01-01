"""Extract Gao's Split particle emitters and material animation from 12.1.1.10."""
from hashlib import sha256
from struct import pack, unpack_from
from zlib import crc32
from effect_mesh import effect_geometry, effect_pose
from export import Image, UnityPy, decode, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import gradient_keys, size_keys

# Validate the binding on each emitter, including the two different blades
# named daoguang_andi. The original gao.json already carries three meshes.
parts = {
    'edge': ('daoguang','03de7b2e714c79ff','09244b2bbbe8f9fa','223709cdf0874fcd'),
    'ribbon': ('daoguang_wenli','03de7b2e714c79ff','0990887ffb91e06c','c68d7c4bd4472837'),
    'arc': ('daoguang_andi','6b0962255917cbfa','f8846ebf2ac64af1','cd527bdeffc96248'),
    'figure': ('renwu_alpha','f6bf738964fc85a5','4c0497ac1e717422','0fa24a2efdb332ce'),
    'trail': ('tuowei','13778b4421457831','5d0650abaf31372d','a369bae411efec8c'),
    'low': ('daoguang (2)','03de7b2e714c79ff','02efc4b150851bc2','ae24e83ebc1e769b'),
}
opening = ('74f2438c66456a15','a272945d30f743fd','11351cc4a336c097','80ff7023d22dd9b8')
shadow = ('0d6295d73ffc0e60','4d94e288bf55df6e','4ae702e618b84e82','bb718cec09a63e5d')
white = '8e0210789c7cee56'


def extract(apk, check):
    keys = set(opening+shadow+(white,))
    for part in parts.values():
        keys.update(part[1:])
    data = package_records({'0':keys}, apk)

    def asset(key, kind):
        obj, = (o for o in UnityPy.load(data[key]).objects if o.type.name == kind)
        return obj

    def clip(group, columns, paths):
        controller, animation, *_ = group
        anim = asset(animation,'AnimationClip')
        assert pack('<q',anim.path_id) in data[controller]
        c = decode(bytes(144)+anim.get_raw_data(),{},ui=True)
        assert c['rate']==60 and len(c['rows'])==32
        assert [t[0][0] for t in c['tracks'] if t[1]=='scalar']==[crc32(s.encode()) for s in paths]
        return dict(rate=c['rate'], frames=[row[columns:] for row in c['rows']])

    def emitters(group, tier, labels):
        key = group[tier-1]
        nodes,_ = rig(data[key])
        objects = list(UnityPy.load(data[key]).objects)
        names = {o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        def components(kind):
            return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==kind}
        assert pack('<q',asset(group[0],'AnimatorController').path_id) in components('Animator')['effect'].get_raw_data()
        particles = components('ParticleSystem')
        renderers = components('ParticleSystemRenderer')
        result = {}
        for label in labels:
            name, mesh, material, texture = parts[label]
            binding = renderers[name].get_raw_data()
            assert pack('<q',asset(mesh,'Mesh').path_id) in binding
            mat = asset(material,'Material')
            assert pack('<q',mat.path_id) in binding
            props = mat.read().m_SavedProperties
            main = dict(props.m_TexEnvs)['_MainTex']
            assert main.m_Texture.path_id==asset(texture,'Texture2D').path_id
            node, = (n for n in nodes.values() if n['name']==name)
            pos, rot = effect_pose(nodes,node)
            p = particles[name].read()
            i = p.InitialModule
            burst, = p.EmissionModule.m_Bursts
            assert (burst.time,p.simulationSpeed,i.startSize.minMaxState,i.startSpeed.scalar)==(0,1,0,0)
            assert not i.startLifetime.minMaxState and not i.startRotation.minMaxState
            size = i.startSize.scalar
            width = size_keys(p.SizeModule.curve,size) if p.SizeModule.enabled else [[0,size]]
            layer = dict(delay=round(p.startDelay.scalar,5),life=round(i.startLifetime.scalar,5),
                         position=pos.tolist(),rotation=rot.as_quat().tolist(),scale=node['scale'],
                         angle=i.startRotation.scalar,width=width,count=int(burst.countCurve.scalar),
                         **gradient_keys(p))
            if p.RotationModule.enabled:
                layer['spin'] = size_keys(p.RotationModule.curve,1)
            if '_DissolveTex' in dict(props.m_TexEnvs):
                mask = dict(props.m_TexEnvs)['_DissolveTex']
                layer.update(range=dict(props.m_Floats)['_dissolveThresholdRange'],
                             uv=[mask.m_Scale.x,mask.m_Scale.y,mask.m_Offset.x,mask.m_Offset.y])
            result[label] = layer
        return result

    a,b = 'daoguang/daoguang_andi','daoguang/daoguang_wenli'
    # The first two transform paths are absent from both shipped prefabs.
    start = clip(opening,6,[a,a,b,a,a,a])
    follow = clip(shadow,0,['renwu_alpha']+['renwu_alpha/tuowei']*5)
    cast = emitters(opening,3,['edge','ribbon','arc'])
    chase = emitters(shadow,3,['figure','trail','arc'])
    low = emitters(shadow,4,['figure','low'])
    assert low['figure']==chase['figure'] and emitters(opening,4,['edge'])['edge']==cast['edge']
    chase['low'] = low['low']
    figure,_ = effect_geometry(asset(parts['figure'][1],'Mesh').read())
    art = dict(start=start,follow=follow,cast=cast,chase=chase,figure=figure)
    old = json.loads((out/'gao.json').read_text())
    for label,part in [('edge','double'),('arc','split'),('trail','dash')]:
        mesh,_ = effect_geometry(asset(parts[label][1],'Mesh').read(),vertex_alpha=label!='arc')
        if 'rgba' in mesh:
            art[label+'Colors'] = mesh.pop('rgba')
        assert mesh==old[part]

    tex = asset(parts['figure'][3],'Texture2D').read()
    assert (tex.m_Width,tex.m_Height,tex.m_TextureFormat,tex.m_StreamData.size)==(16,16,45,len(data[white]))
    rgba = texture2ddecoder.decode_etc2(data[white],16,16)
    assert rgba==bytes([255])*1024
    image = Image.frombytes('RGBA',(16,16),rgba)
    path = out/'split-white.png'
    module = out/'split-effects.js'
    body = '// Extracted by tools/split_effects.py from 12.1.1.10.\n'
    for name,obj in [('splitEffects',art),('splitEffectSources',{k:sha256(data[k]).hexdigest() for k in sorted(keys)})]:
        body += 'export const '+name+'='+json.dumps(obj,separators=(',',':'),allow_nan=False)+'\n'
    if check:
        assert module.read_text()==body and Image.open(path).tobytes()==rgba
    else:
        image.save(path)
        module.write_text(body)


if __name__=='__main__':
    args = export_args(__doc__)
    extract(args.apk,args.check)
