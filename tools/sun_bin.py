"""SunBing battle meshes, clock emitters and overhead countdown in the APK."""
from math import isinf
from struct import pack,unpack_from
from effect_mesh import effect_mesh
from export import Image,UnityPy,json,out,source,texture2ddecoder
from level_up import particle_layer,gradient_keys,size_keys


def particles(name,key):
    raw=source('sun-bin/'+name+'/prefab',key)
    objects={o.path_id:o for o in UnityPy.load(raw).objects}
    parts={}
    for obj in objects.values():
        if obj.type.name!='ParticleSystem':continue
        system=obj.read()
        owner=objects[system.m_GameObject.path_id].read()
        parts[owner.m_Name.strip()]=system
    return parts,raw


def layer(p):
    init=p.InitialModule
    assert not init.startSize.minMaxState and not init.startLifetime.minMaxState
    assert p.simulationSpeed==1
    if p.SizeModule.enabled:
        data=particle_layer(p)
    else:
        data=dict(life=round(init.startLifetime.scalar,4),**gradient_keys(p),
                  width=[[0,init.startSize.scalar,0,0]])
    if p.RotationModule.enabled:
        assert not p.RotationModule.separateAxes and not p.RotationModule.curve.minMaxState
        data.update(angle=init.startRotation.scalar,speed=p.RotationModule.curve.scalar)
    return dict(**data,delay=round(p.startDelay.scalar,4))


def digit_sheet():
    material=source('sun-bin/digits/Material','d0e3027182a0651d')
    tex=source('sun-bin/digits/Texture2D','d98cd7b92b9c27d0')
    def link(data,kind):
        item,=[o for o in UnityPy.load(data).objects if o.type.name==kind]
        return pack('<q',item.path_id)
    assert link(tex,'Texture2D') in material
    assert unpack_from('<5i',tex,156+(tex[144]+3)//4*4)==(128,128,16384,0,47)
    slots=[]
    for name,key in [('timer','b3f296c681e96eca'),('timer-low','1a26818848849f79'),
                     ('enemy-timer','cc55dba91e595225'),('enemy-timer-low','3257dcbee089e70b')]:
        parts,blob=particles(name,key)
        assert link(material,'Material') in blob
        p=parts['shuzi_b (2)' if name.startswith('enemy') else 'shuzi_b (1)']
        uv=p.UVModule
        assert p.InitialModule.maxNumParticles==1 and uv.enabled and uv.cycles==1
        assert uv.animationType==0 and (uv.tilesX,uv.tilesY)==(2,2) and not uv.startFrame.scalar
        slots.append(dict(**layer(p),frames=size_keys(uv.frameOverTime,1),columns=uv.tilesX,rows=uv.tilesY))
    assert all(d==slots[0] for d in slots)
    # Unity encodes a held segment with infinite tangents at either end.
    for row in slots[0]['width']:
        for i in (2,3):
            if isinf(row[i]):row[i]=None
    # The ETC2 stream was matched visually to the 2x2 sheet and decreasing UV curve.
    name='time-digits.png'
    raw=source(name,'0d91fcb83f1e3e87')
    assert len(raw)==16384
    pixels=texture2ddecoder.decode_etc2a8(raw,128,128)
    Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
    return slots[0]


def clocks():
    field,_=particles('dial','8eeccc08dc801191')
    low,_=particles('dial-low','7490af64e6000931')
    timer,_=particles('timer','b3f296c681e96eca')
    warning,_=particles('warning','8ddc102fff0996d5')
    simple,_=particles('warning-low','44421c7c5635e290')
    assert layer(warning['warning_r_03'])==layer(simple['warning_r_03'])
    def hands(parts):
        return dict(minute=layer(parts['xiaozhizheng']),hour=layer(parts['dazhizheng']))
    data=dict(standard=hands(field),low=hands(low),timer=layer(timer['daquan']),
              dial=layer(field['daquan']),rim=layer(field['shike']),band=layer(field['huan_02']),
              tip=layer(field['zhizhen_Liang']),warning=layer(warning['warning_r_03']),digits=digit_sheet())
    for key,prefab in [('fluxClock','20f7704cb27e0106'),('fluxClockLow','59102f44abc86f36'),
                       ('enemyFlux','6cacbf91fec76fe6'),('enemyFluxLow','e46128cdf66bd49c')]:
        parts,_=particles(key,prefab)
        data[key]=layer(parts['shijianzhizhen'])
    return data


def watch_textures():
    # Both billboards are present in the low ally and high enemy prefabs.
    # Match the 12 tick marks and the centered needle in the raw streams.
    second=source('sun-bin/fluxClockLow/prefab','59102f44abc86f36')
    for name,material,texture,key,format_id in [
            ('watch','d9c78b4feb0cff36','db17ea8669305edb','f85bbba1ea0aa6a6',47),
            ('needle','e3cdecd3d1909bfa','1afdafc3c8c4cd06','0064483352a28a38',45)]:
        prefix='sun-bin/'+name
        data=effect_mesh(prefix,'6cacbf91fec76fe6','3d9b845d4f1b967b',material,texture)
        mat=source(prefix+'/Material',material)
        pointer=next(o.path_id for o in UnityPy.load(mat).objects if o.type.name=='Material')
        assert pack('<q',pointer) in second
        tex=source(prefix+'/Texture2D',texture)
        blob=source('time-'+name+'.png',key)
        assert unpack_from('<5i',tex,156+(tex[144]+3)//4*4)==(128,128,len(blob),0,format_id)
        decode=texture2ddecoder.decode_etc2a8 if format_id==47 else texture2ddecoder.decode_etc2
        image=Image.frombytes('RGBA',(128,128),decode(blob,128,128),'raw','BGRA')
        if name=='needle':
            # The additive ETC2 texture has no alpha. Use its brightness
            # as coverage on the transparent HUD and hero menu canvases.
            image.putalpha(image.getchannel('G'))
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/('time-'+name+'.png'))
    return data

def export_sun_bin():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('bomb','07388fc2b5ff5fbb','e5a7a0399787b0cd','270133b3950a01cb','d8ceb4c94a7028f6'),
        ('timer','b3f296c681e96eca','15901013e7dec8bc','476e4bb7b5b6d811','d1a87588e3e38eff'),
        ('pop','8877ac605a63b6e3','26b5a4e474517776','9b3060a86994b155','851e670cf7e49102'),
        ('flux','3b8420d60958c6ff','c8cda7109a2608e2','b1444a7f43065a24','fc550fd42e29998a'),
        ('helix','71ac08010301f0d3','9b4ea6efe980b738','39f55d35cb9a0f58','422c888dd0e2d684'),
        ('orb','ca0b4b8e98a03633','37bc938e057b8356','86557371d4ac25c8','608bea82f22091eb'),
        ('dial','8eeccc08dc801191','e4823e9f36ee602b','4c8d93109eaac9c5','d1a87588e3e38eff'),
        ('minute','8eeccc08dc801191','c506208d37eafb7f','4c8d93109eaac9c5','d1a87588e3e38eff'),
        ('hour','8eeccc08dc801191','2785f37f150557e3','4c8d93109eaac9c5','d1a87588e3e38eff'),
        ('rim','8eeccc08dc801191','2f322e949d13ed0a','4e25f8119c32644a','d1a87588e3e38eff'),
        ('wave','77fc2e2cc5c6a694','aea431397c1c7f6e','3462fd76264b0124','3bad7e38897fc3bf'),
        ('band','8eeccc08dc801191','ceda64b09c585541','46c2958ed4856189','019a0aebb3addf2f'),
        ('tip','8eeccc08dc801191','41a8aa3433e6ea9d','594be1c36b706b09','db86be7a29c500e2'),
        ('warning','8ddc102fff0996d5','df4705b52d9ca1be','a3d4099411956442','3593e66bc78703de')
    ]:
        parts[name]=effect_mesh('sun-bin/'+name,prefab,mesh,material,tex,
                                vertex_alpha=name in ('minute','hour','rim','band'))
    (out/'sun-clocks.json').write_text(json.dumps(clocks(),separators=(',',':'),allow_nan=False)+'\n')
    parts['watch']=watch_textures()
    (out/'sun-bin.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
