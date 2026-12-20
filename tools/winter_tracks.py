"""Wang Zhaojun's impact and continuous storm emitters from both mobile tiers."""
from struct import pack, unpack_from
from zlib import crc32
from export import Image, UnityPy, decode, out, source, sources, texture2ddecoder
from level_up import particle_layer, size_keys, gradient_keys
from effect_mesh import effect_geometry


def obj(key):
    item, = UnityPy.load(source('winter/tracks/'+key, key)).objects
    return item


def uses(record, key):
    item = obj(key)
    assert pack('<q', item.path_id) in record.get_raw_data()
    return item


def parts(key):
    objects = list(UnityPy.load(source('winter/tracks/'+key, key)).objects)
    names = {o.path_id:o.read().m_Name for o in objects if o.type.name == 'GameObject'}
    return {(names[unpack_from('<q', o.get_raw_data(), 4)[0]], o.type.name): o
            for o in objects if o.type.name in ('Animator','ParticleSystem','ParticleSystemRenderer',
                                               'MeshRenderer','MeshFilter')}


def texture(file, key, stream):
    tex = obj(key).read()
    assert (tex.m_Width, tex.m_Height) == (128,128)
    assert tex.m_TextureSettings.m_WrapU == tex.m_TextureSettings.m_WrapV == int(file=='winter-fracture.png')
    data = source(file,stream)
    assert len(data) == tex.m_CompleteImageSize
    decoder = {45:texture2ddecoder.decode_etc2,47:texture2ddecoder.decode_etc2a8}[tex.m_TextureFormat]
    pixels = Image.frombytes('RGBA',(128,128),decoder(data,128,128),'raw','BGRA')
    pixels.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file]['match'] = 'visual'


def emitter(items, name, material, tex, mesh=None):
    renderer = items[name,'ParticleSystemRenderer']
    if mesh:
        uses(renderer,mesh)
    uses(uses(renderer,material),tex)
    p = items[name,'ParticleSystem'].read()
    burst, = p.EmissionModule.m_Bursts
    assert (burst.time,burst.countCurve.scalar,burst.cycleCount,burst.probability) == (0,1,1,1)
    assert not p.prewarm and not p.startDelay.scalar and p.simulationSpeed == 1
    assert not p.InitialModule.startSpeed.scalar
    return p


def storm_tracks(key):
    items = parts(key)
    p = emitter(items,'feng','ff3653df4d239ea2','6f554135dd204996','1fbeb9efadba8e3e')
    rate = p.EmissionModule.rateOverTime
    i = p.InitialModule
    assert p.looping and not rate.minMaxState and p.RotationModule.enabled
    assert p.SizeModule.enabled and not p.SizeModule.separateAxes
    assert not i.randomizeRotationDirection and i.startColor.minMaxState == 2
    def bounds(curve):
        assert curve.minMaxState == 3
        return [round(v,7) for v in [curve.minScalar,curve.scalar]]
    assert p.ColorModule.enabled and p.ColorModule.gradient.minMaxState == 1
    g = p.ColorModule.gradient.maxGradient
    assert g.m_Mode == 0
    def keys(channel, count, fields):
        return [[getattr(g,channel+'time'+str(j))/65535,
                 *(getattr(getattr(g,'key'+str(j)),c) for c in fields)] for j in range(count)]
    assert all(c.r == c.g == c.b == 1 for c in (i.startColor.minColor,i.startColor.maxColor))
    wind = dict(limit=i.maxNumParticles, rate=rate.scalar, duration=p.lengthInSec,
                life=bounds(i.startLifetime), size=bounds(i.startSize),
                angle=bounds(i.startRotation), spin=bounds(p.RotationModule.curve),
                alpha=[i.startColor.minColor.a,i.startColor.maxColor.a],
                width=size_keys(p.SizeModule.curve,1), color=keys('c',g.m_NumColorKeys,'rgb'),
                opacity=keys('a',g.m_NumAlphaKeys,'a'))
    sheet = emitter(items,'wenli','52fdd64c40da1004','ab2c593f995d8804','758092a407bcf1ca')
    assert sheet.looping and not sheet.EmissionModule.rateOverTime.scalar
    assert not sheet.RotationModule.enabled and not sheet.SizeModule.enabled
    assert not sheet.ColorModule.enabled and not sheet.InitialModule.startColor.minMaxState
    color = sheet.InitialModule.startColor.maxColor
    return dict(wind=wind, ground=dict(life=round(sheet.InitialModule.startLifetime.scalar,5),
                period=sheet.lengthInSec,rgba=[color.r,color.g,color.b,color.a]))


def impact_track(items):
    name = 'Hanqi_CPxs_zl_001'
    uses(items[name,'MeshFilter'],'c06c28e392331ebb')
    material = uses(items[name,'MeshRenderer'],'fd2c42820f88d742')
    uses(material,'ab2c593f995d8804')
    props = material.read().m_SavedProperties
    gain = dict(props.m_Floats)['_TintColorMultiplier']
    controller = uses(items[name,'Animator'],'c79318cab59d5b92')
    clip = uses(controller,'a612fa0674b94c2a')
    anim = decode(bytes(144)+clip.get_raw_data(),{},ui=True)
    columns = {}
    for (path,attr),kind in anim['tracks']:
        assert not path and kind in ('scalar','scale')
        if kind == 'scale':
            scale = len(columns)
            for c in 'xyz':
                columns[c] = len(columns)
        else:
            columns[attr] = len(columns)
    def vector(name,base):
        return [columns[(crc32(name)&0xfffffff)|(i<<28)] for i in range(base,base+4)]
    order = [scale]+vector(b'_MainTex_ST',0)+vector(b'_TintColor',4)
    assert anim['rate'] == 60 and len(anim['rows']) == 62
    assert all(r[scale]==r[scale+1]==r[scale+2] for r in anim['rows'])
    return dict(rate=anim['rate'],gain=gain,frames=[[r[j] for j in order] for r in anim['rows']])


def prison_tracks(key):
    items = parts(key)
    def fixed(name, material, tex, mesh=None):
        p = emitter(items,name,material,tex,mesh)
        i = p.InitialModule
        assert not p.looping and not p.SizeModule.enabled and not p.RotationModule.enabled
        assert not i.startSize.minMaxState and not i.startLifetime.minMaxState
        return dict(life=round(i.startLifetime.scalar,5),width=[[0,round(i.startSize.scalar,5)]],
                    **gradient_keys(p))
    flash = emitter(items,'baodian','d386144ae11a6940','7964d5f40b0773d3','6b4a572659fd2ffa')
    return dict(fracture=particle_layer(flash),
                cracks=fixed('bingmian2','adacdb93df93c2b3','afb4766f9d20084f'),
                wall=fixed('hanqi1','34216bb6e61b1180','1ea74c910c894b02','82a79ec2d048e587'))


def winter_tracks():
    storm = storm_tracks('446f5b5156983792')
    assert storm == storm_tracks('22d2100870c0752d')
    high,low = parts('5db0cc9bafd30399'),parts('9a9cf68c082f5c9a')
    def layer(items, name, material, tex, mesh=None):
        p = emitter(items,name,material,tex,mesh)
        assert not p.looping and not p.EmissionModule.rateOverTime.scalar
        return particle_layer(p)
    def ground(items):
        return layer(items,'dimian','6ea65d20bc0f10a0','b6c2431224eb7c0f')
    standard = dict(floor=ground(high), impact=impact_track(high),
                    flash=layer(high,'baodian','3cbb7ffe2e3ccc05','aa9d0b04b8b2c953'))
    eco = dict(floor=ground(low),impact=layer(low,'Hanqi_CPxs_zl_001','b06b0ddae2b30a82',
                                            '0151589873b51999','c06c28e392331ebb'))
    texture('winter-mist.png','ab2c593f995d8804','f07d5435e2c700a4')
    texture('winter-wind.png','6f554135dd204996','ea5d7fbcb8a622a8')
    texture('winter-ground.png','b6c2431224eb7c0f','caa7cefcd834cdba')
    texture('winter-flash.png','aa9d0b04b8b2c953','04c3c66fd627fe9a')
    texture('winter-cracks.png','afb4766f9d20084f','7bf4baae49d029da')
    texture('winter-fracture.png','7964d5f40b0773d3','3654ca53e42cf81b')
    standard['prison'] = prison_tracks('6f4a8618ddf99310')
    eco['prison'] = prison_tracks('4ad80ae598609734')
    model,_ = effect_geometry(obj('6b4a572659fd2ffa').read())
    return dict(**storm,standard=standard,eco=eco,fracture=model)
