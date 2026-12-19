"""Sun Wukong's battle effects from the EN 12.1.1.10 package."""
from struct import pack, unpack_from
from effect_mesh import effect_mesh
from export import Image, UnityPy, decode, out, json, texture, root, rig, source, sources, texture2ddecoder
from level_up import particle_layer, size_keys


def golden_cudgel():
    blob = (root/'c565994b37485d2a').read_bytes()
    nodes, _ = rig(blob)
    by_name = {n['name']:n for n in nodes.values()}
    objects = list(UnityPy.load(blob).objects)
    names = {o.path_id:o.read().m_Name for o in objects if o.type.name == 'GameObject'}

    def components(kind):
        return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name == kind}

    def asset(label, key):
        obj, = UnityPy.load(source('wukong/slam/'+label, key)).objects
        return obj

    # Animator sits on the mesh emitter. Its zero path resolves to this
    # object's local position, relative to the rotated ground emitter.
    staff = 'jingubang_van_01'
    animator = components('Animator')[staff]
    controller = asset('AnimatorController','13c5d1a72141f162')
    clip = asset('AnimationClip','ec21f7883ea2b1a7')
    assert pack('<q',controller.path_id) in animator.get_raw_data()
    assert pack('<q',clip.path_id) in controller.get_raw_data()
    motion = decode(bytes(144)+clip.get_raw_data(), {staff:dict(by_name[staff],parent='0')})
    assert motion['tracks'] == [[staff,'position']]
    assert len(motion['rows']) == 12 and motion['rate'] == 60
    assert abs(motion['rows'][-1][2]-by_name[staff]['position'][2]) < .001

    renderers = components('ParticleSystemRenderer')
    floor = asset('floor-material','c54dda2977de3572')
    mask = asset('floor-texture','4d8667d67f0718f2')
    assert pack('<q',floor.path_id) in renderers['dimian_baoguang'].get_raw_data()
    assert pack('<q',mask.path_id) in floor.get_raw_data()
    layers = {}
    for name, obj in components('ParticleSystem').items():
        p = obj.read()
        burst, = p.EmissionModule.m_Bursts
        assert not p.looping and p.simulationSpeed == 1 and burst.time == 0
        layer = particle_layer(p)
        layer.update(delay=round(p.startDelay.scalar,4),count=int(burst.countCurve.scalar),
                     offset=by_name[name]['position'])
        if p.SizeModule.separateAxes:
            layer['depth'] = size_keys(p.SizeModule.z,p.InitialModule.startSizeZ.scalar)
        if name == 'cig':
            size = p.InitialModule.startSize
            assert size.minMaxState == 3 and p.ShapeModule.enabled
            layer.update(radius=p.ShapeModule.radius.value,angle=p.ShapeModule.angle,
                         sizeRatio=size.minScalar/size.scalar)
        key = {staff:'staff','dimian_baoguang':'floor','dilie_1':'wave','cig':'blast'}[name]
        layers[key] = layer
    # Detached ETC2 streams. The two 128px masks are visually selected
    # substitutes for the unconfirmed ray and scrolling trail streams.
    for name, key, size in [('floor','8edb90db9c6910f1',256),
                            ('ray','4b411c4339cd8732',128),
                            ('wave','34440ac0a65d631f',128)]:
        file = 'cudgel-'+name+'.png'
        data = source(file,key)
        assert len(data) == size*size
        sources[file]['match'] = 'visual' if name == 'floor' else 'substitute'
        pixels = texture2ddecoder.decode_etc2a8(data,size,size)
        image = Image.frombytes('RGBA',(size,size),pixels,'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    scale = by_name['wukong_attack_spell03_LOD3']['scale']
    assert scale[0] == scale[1] == scale[2]
    return dict(rate=motion['rate'],frames=motion['rows'],scale=round(scale[0],4),**layers)

def export_wukong():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('power','092c38453b62c272','43cb2d893198a27d','f737c75445dd3b48','5c645c874e1b537a'),
        ('staff','c565994b37485d2a','0f7b14257df56feb','ff5e0a9d4db86451','5a83c5b208bf7cb2'),
        ('blast','c565994b37485d2a','436d175e71ba16a9','94e394c486309099','2bc74fc419352501'),
        ('wave','c565994b37485d2a','36457d1fe408f2fd','1c269e174ea7b4d5','20f309f0327ec685'),
        ('guard','7f456c05cde6f026','a55e94a8579f12fb','27d2ad0a15c7934e','d0050344021957bd'),
        ('block','75bc614b07b119ce','c4b92243168de817','b5ba011cc7b93658','fe3113722cae7c8e'),
        ('vault','db9c7d00e90af29f','200f1210b2799001','f59a3da087621daf','f5a9fa068775f6c5'),
        ('swing','51cd3e0fa3cd70d5','1858bb9f8aeb73bf','0f9a2e50fdfc0f6d','4adda24c18508da9')
    ]:
        parts[name]=effect_mesh('wukong/'+name,prefab,mesh,material,tex)
        if name=='power':
            nodes,_=rig((root/prefab).read_bytes())
            glow=next(n for n in nodes.values() if n['name']=='wuqi_glow')
            parts[name]['mount']={k:glow[k] for k in ('position','rotation','scale')}
    # Visual match for the separate 128px ETC2 stream on the crossed planes.
    texture('cudgel-glow.png','f9553d3a8b9ea55d',128,128)
    parts['slam'] = golden_cudgel()
    (out/'wukong.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    texture('cudgel.png','4cc0c9b89e138919',128,128)
