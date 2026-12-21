"""Sun Wukong's battle effects from the EN 12.1.1.10 package."""
from struct import pack, unpack_from
from zlib import crc32
from effect_mesh import effect_mesh
from export import Image, UnityPy, decode, hero_program, out, json, texture, root, rig, source, sources, texture2ddecoder
from level_up import particle_layer, size_keys
from wukong_particles import vault_particles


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

def export_double():
    from hero_motion import states
    def asset(label,key):
        obj,=UnityPy.load(source('wukong/double/'+label,key)).objects
        return obj
    controller=asset('controller','6a2efce1b853863f')
    effect=source('wukong/double/curves','944d0c7586c32653')
    animation,=UnityPy.load(effect).objects
    (ref,state),=states(controller.read(check_read=False))
    assert ref==animation.path_id and state['speed']==1 and not state['loop']
    values={}
    clip=decode(effect,{},ui=True,materials=values)
    assert clip['rate']==30 and len(clip['rows'])==29
    rim=asset('rim','f0c1eb9d228c190c')
    body=asset('body','87e46585350f1fb0')
    def material(obj,name,key,blend):
        shader,program=hero_program('wukong/double/'+name+'-shader',key)
        raw=(root/key).read_bytes()
        offset=raw.index(b'<noninit>')-8
        assert tuple(unpack_from('<f',raw,offset+i*20)[0] for i in (0,1))==blend
        mat=obj.read(check_read=False)
        assert mat.m_Shader.path_id==shader
        props=mat.m_SavedProperties
        return program,dict(props.m_Floats),dict(props.m_Colors),dict(props.m_TexEnvs)
    program,f,c,tex=material(rim,'rim','2cc82a9fbefa5b15',(1,1))
    assert b'dot(u_xlat1.xyz, u_xlat0.xyz)' in program and b'* _Fnl_xishu' in program
    assert b'* vec3(_Diffuse_xishu)' in program and b'* _Color.www' in program
    assert f['_VertexColorMul']==f['_wenli01_xishu']==0 and not tex['_wenli02'].m_Texture.path_id
    # The first texture has zero weight and the second slot is unbound.
    # Its shader default is white, so the rim needs no extra sampler.
    default=(root/'2cc82a9fbefa5b15').read_bytes().split(b'_wenli02',1)[1]
    assert default[40:49]==pack('<I',5)+b'white'
    result=dict(rate=clip['rate'],power=f['_Fnl_xishu'],gain=f['_Diffuse_xishu'])
    program,base,tint,tex=material(body,'body','2fce6fcf9d120efb',(5,10))
    assert b'_TintColor * vec4(_TintColorMultiplier)' in program and b'0.305306017' in program
    assert base['_Saturation']==0 and base['_FadeFactor']==base['_ZWriteMode']==1 and base['_Cull']==2
    assert tex['_MainTex'].m_Texture.path_id==3228903211108260141
    result['multiplier']=base['_TintColorMultiplier']
    for action,keys in [('atk',['a79818fd1558dd54','710c4e830370035e']),
                        ('execute',['1b1441aa294c1754','5c40accc0e1847ba'])]:
        name=f'16700_SunWuKong_lxy_{action}_01'
        for level,key in enumerate(keys,3):
            data=source(f'wukong/double/{action}-lod{level}',key)
            objects=list(UnityPy.load(data).objects)
            skin,=[o.get_raw_data() for o in objects if o.type.name=='SkinnedMeshRenderer']
            assert all(pack('<q',obj.path_id) in skin for obj in [rim,body])
            assert any(o.type.name=='Animator' and pack('<q',controller.path_id) in o.get_raw_data() for o in objects)
            assert name.encode() in data
        path=crc32((name+'/1671_SunWuKong_Mid').encode())
        active=values[crc32(name.encode()),crc32(b'm_IsActive')]
        def channel(prop,i,default):
            # Unity encodes r/g/b/a as 4..7 above the property hash.
            attr=((4+i)<<28)|(crc32(prop.encode())&0xfffffff)
            return values.get((path,attr),[default]*len(active))
        def rgba(prop,color):
            return list(zip(*(channel(prop,i,getattr(color,k)) for i,k in enumerate('rgba'))))
        frames=list(zip(rgba('_TintColor',tint['_TintColor']),rgba('_Color',c['_Color'])))
        assert all(a[0]==a[1]==a[2] for a,b in frames)
        end=max(i for i,(a,b) in enumerate(frames) if a[3] or b[3])+1
        assert all(active[:end]) and end<len(frames)
        result[action]=[[a[0],a[3],*b] for a,b in frames[:end+1]]
    (out/'wukong-double.js').write_text('export const doubleSkin='+json.dumps(result,separators=(',',':'))+'\n')

def export_wukong():
    export_double()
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
    parts['particles'] = vault_particles(out)
    (out/'wukong.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    texture('cudgel.png','4cc0c9b89e138919',128,128)
