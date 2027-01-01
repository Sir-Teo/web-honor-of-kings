"""Frostscar's Embrace and Glacial Buckler, mobile LOD3 and LOD4."""
from math import hypot
from struct import pack, unpack_from
from zlib import crc32
from export import Image, UnityPy, decode, json, out, rig, source, sources, texture2ddecoder
from level_up import gradient_keys, size_keys
from battle_spirit import interval
from effect_mesh import effect_geometry, effect_pose


def data(key):
    return source('frost-items/'+key, key)


def uses(owner, key):
    obj, = UnityPy.load(data(key)).objects
    assert pack('<q', obj.path_id) in owner.get_raw_data()
    return obj


def prefab(key):
    raw = data(key)
    objects = list(UnityPy.load(raw).objects)
    names = {o.path_id:o.read().m_Name for o in objects if o.type.name == 'GameObject'}
    items = {(names[unpack_from('<q', o.get_raw_data(), 4)[0]], o.type.name):o for o in objects
             if o.type.name in ('ParticleSystem','ParticleSystemRenderer','MeshFilter','MeshRenderer','Animator')}
    nodes = {n['name']:n for n in rig(raw)[0].values()}
    return items, nodes


def texture(name, key, stream):
    obj, = UnityPy.load(data(key)).objects
    tex = obj.read()
    assert (tex.m_Width, tex.m_Height) == (128,128)
    file = 'frost-'+name+'.png'
    raw = source(file, stream)
    assert len(raw) == tex.m_CompleteImageSize
    decoder = {45:texture2ddecoder.decode_etc2, 47:texture2ddecoder.decode_etc2a8,
               50:texture2ddecoder.decode_astc}[tex.m_TextureFormat]
    block = (6,6) if tex.m_TextureFormat==50 else ()
    pixels = decoder(raw,128,128,*block)
    Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file].update(match='visual', texture=tex.m_Name)


def emitter(items, name, material, texture):
    mat = uses(items[name,'ParticleSystemRenderer'],material)
    uses(mat,texture)
    props = mat.read().m_SavedProperties
    tint = dict(props.m_Colors)['_TintColor']
    gain = dict(props.m_Floats)['_TintColorMultiplier']
    p = items[name,'ParticleSystem'].read()
    init, size, grad = p.InitialModule, p.SizeModule, p.ColorModule.gradient
    assert grad.minMaxState in (1,3) and p.simulationSpeed == 1
    result = dict(life=1, lifetime=interval(init.startLifetime), delay=p.startDelay.scalar,
                  size=interval(init.startSize), speed=interval(init.startSpeed), angle=interval(init.startRotation),
                  tint=[gain*tint.r,gain*tint.g,gain*tint.b,gain*tint.a],
                  width=size_keys(size.curve,1) if size.enabled else [[0,1]],
                  **gradient_keys(p,grad.maxGradient))
    if grad.minMaxState==3:
        result['alternate'] = gradient_keys(p,grad.minGradient)
    if size.enabled and size.separateAxes:
        result['length'] = size_keys(size.y,init.startSizeY.scalar)
    if p.ShapeModule.enabled:
        result.update(radius=p.ShapeModule.radius.value, gravity=init.gravityModifier.scalar)
    if p.ClampVelocityModule.enabled:
        cap = p.ClampVelocityModule
        result.update(limit=interval(cap.magnitude), dampen=cap.dampen)
    if p.RotationModule.enabled:
        result['spin'] = interval(p.RotationModule.curve)
    if p.UVModule.enabled:
        assert (p.UVModule.tilesX,p.UVModule.tilesY)==(2,2)
        result['tiles'] = 2
    if p.looping:
        result.update(rate=p.EmissionModule.rateOverTime.scalar, count=init.maxNumParticles)
    else:
        burst, = p.EmissionModule.m_Bursts
        assert (burst.time,burst.cycleCount,burst.probability)==(0,1,1)
        result['count'] = min(init.maxNumParticles,int(burst.countCurve.scalar))
    return result


def impact(items, nodes):
    mesh = uses(items['kuosan_a','MeshFilter'],'de2a2bb68c3aa5e1')
    part, h = effect_geometry(mesh.read(),vertex_alpha=True)
    radius = max(hypot(x,y) for x,y,z in h.m_Vertices)
    mat = uses(items['kuosan_a','MeshRenderer'],'71a379b083cc260b')
    uses(mat,'987293754aa80a21')
    uses(mat,'ac487db3fe9c0110')
    controller = uses(items['binghenzhiwo_hurt','Animator'],'4996d526fb5c9522')
    uses(controller,'c061533dd2dcf347')
    clip = decode(data('c061533dd2dcf347'),{},ui=True)
    columns, index = {}, 0
    for key, kind in clip['tracks']:
        assert kind in ('scale','scalar')
        columns[key] = index
        index += 3 if kind=='scale' else 1
    wave = crc32(b'kuosan_a')
    def vector(name, base, path=wave):
        return [columns[path,(crc32(name)&0xfffffff)|(i<<28)] for i in range(base,base+4)]
    scale = columns[wave,3]
    order = [columns[wave,crc32(b'm_Enabled')],scale,scale+1]
    order += vector(b'_MainTex_ST',0)+vector(b'_ColorMaskTex_ST',0)
    order += vector(b'_TintColor',4)+vector(b'_TintColor',4,crc32(b'ice'))
    frames = [[row[i] for i in order] for row in clip['rows']]
    assert clip['rate']==30 and len(frames)==19
    return dict(part=part, rotation=nodes['kuosan_a']['rotation'], radius=radius*max(f[1] for f in frames),
                rate=clip['rate'], frames=frames)


def projectile(low):
    key = 'ca93a234d8b054ae' if low else '474273f7b596e8a8'
    parts, names = prefab(key)
    nodes = rig(data(key))[0]

    def layer(name, mesh, material):
        emitter = parts[name, 'ParticleSystem'].read()
        renderer = parts[name, 'ParticleSystemRenderer']
        part = effect_geometry(uses(renderer, mesh).read())[0]
        props = uses(renderer, material).read().m_SavedProperties
        tint = dict(props.m_Colors)['_Color']
        gain = dict(props.m_Floats)['_MMultiplier']
        init = emitter.InitialModule
        assert not init.startSize.minMaxState and init.startSpeed.scalar == 0
        assert init.startLifetime.scalar > 1 and not emitter.RotationModule.enabled
        pos, rot = effect_pose(nodes, names[name])
        assert not pos.any()
        return dict(part=part, rotation=rot.as_quat().tolist(), size=init.startSize.scalar,
                    tint=[gain*tint.r, gain*tint.g, gain*tint.b, tint.a])
    layers = [layer('bingkuai_02', '96a55c4ec448f0eb', 'bcccd2bdee6c7cbc')]
    if not low:
        layers.append(layer('bingkuai_01', '62e6002fb005002d', '20c2b4c4b2fe9430'))
    return layers


def tier(low):
    shock, nodes = prefab('68fb9f937ab8b7f9' if low else '1d1c6768af0f1ad3')
    scar, transforms = prefab('34fa046da61f3955' if low else '9c4cb5950e44d3a7')
    charge, _ = prefab('629833e6f0b5d5ed' if low else '3bd8a17209afbc2b')
    ring = emitter(shock,'glow (1)','0766f3a5752b640a','19f95874ab523e99')
    mesh = uses(shock['glow (1)','ParticleSystemRenderer'],'dce603fe4e0235b6')
    ring.update(part=effect_geometry(mesh.read())[0], rotation=nodes['glow (1)']['rotation'])
    glow = 'dd92e8c1afa35446'  # Shared with level-glow_shan.png
    shards = ('3a17905ba85fa28a','2cf02c117e67ba70')
    layers = dict(ring=ring, flash=emitter(scar,'glow_b','c9e5ce073b8b78b7',glow),
                  star=emitter(charge,'star_lizi',*shards))
    if not low:
        layers.update(wave=impact(scar,transforms), ice=emitter(scar,'ice',*shards),
                      line=emitter(shock,'line','02dc0937d0a2c069','f1c53b86833075e3'),
                      glow=emitter(shock,'glow','1cd7292dce8d84ed',glow),
                      aura=emitter(charge,'glow_a','cfadc61cbd6708b3','7f294eb1cde86489'))
    layers['projectile'] = projectile(low)
    return layers


def export_frost_items():
    # The four mirrored UV islands each cover a quarter circle,
    # centered on the texture's bottom right corner.
    texture('ring','19f95874ab523e99','dab8c5d3c84358cc')
    texture('line','f1c53b86833075e3','e74da21755feb963')
    texture('wave','987293754aa80a21','cddc45887f85d47c')
    texture('mask','ac487db3fe9c0110','56abace144ef258b')
    texture('ice','2cf02c117e67ba70','fd46c3aa0f040f76')
    texture('aura','7f294eb1cde86489','61db157a9386a749')
    for low in (False,True):
        file = 'frost-items-eco.json' if low else 'frost-items.json'
        (out/file).write_text(json.dumps(tier(low),separators=(',',':'),allow_nan=False)+'\n')
