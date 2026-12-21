"""Cheer button, five portraits and team celebration from Form_Loading."""
import json
from zlib import crc32
from UnityPy.helpers.MeshHelper import MeshHandler
from apk_fields import fields
from export import UnityPy, Image, decode, out, source, sources, texture2ddecoder
from level_up import particle_layer


def export_cheer(form, sheet):
    objects = list(UnityPy.load(form).objects)
    names = {o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    nodes = {o.path_id:o.read() for o in objects if o.type.name in ('Transform','RectTransform')}
    def path(n):
        parent = n.m_Father.path_id
        return (path(nodes[parent])+'/' if parent else '')+names[n.m_GameObject.path_id]
    base = 'Form_Loading/Img_Tiao/Panel_LoadingChat/'
    elements = {p[len(base):]:n for n in nodes.values() if (p:=path(n)).startswith(base)}
    def component(node, kind, contains=b''):
        owner = elements[node].m_GameObject.path_id
        obj, = [o for o in objects if o.type.name==kind and contains in o.get_raw_data()
                and fields(o)['m_GameObject']['m_PathID']==owner]
        return obj
    def asset(label,key,kind,ref):
        raw = source('loading/cheer/'+label,key)
        obj, = [o for o in UnityPy.load(raw).objects if o.type.name==kind]
        assert obj.path_id==ref
        return obj,raw

    left = 'pnl_LoadingChatLeft/'
    group = left+'FivePlayerEffectNode'
    for name,node,original,packed,w,h in [
        ('send','Button/CanSend','Icon_ChatCheer2','cIon_hCatCeher2',60,66),
        ('sent','Button/AlreadySend','Icon_ChatCheer','cIon_hCatCeher',60,66),
        ('banner',group+'/Image','Bg_CheerUp','gB_CheerUp',199,44)]:
        sprite = 'PPVLoaidng_'+packed
        label = 'PVPLoading_'+original
        image = component(node,'MonoBehaviour',(label+'.png').encode())
        assert sprite.encode() in image.get_raw_data()
        sheet('cheer-'+name+'.png',sprite,w,h,asset=label)

    data = dict(rate=60,slots=[])
    ids = ['1d9dbdfb2fe0850b','5623a91884187032','a224298830eb930c','a63865acb43feb83','42c798f4d0eea8a7']
    for i,key in enumerate(ids,1):
        node = left+'PlayerNode/PlayerNode_'+str(i)
        rect = elements[node]
        assert rect.m_SizeDelta.x==rect.m_SizeDelta.y==40
        data['slots'].append(round(rect.m_AnchoredPosition.x,3))
        owner = fields(component(node,'Animation'))
        obj,raw = asset('portrait-'+str(i),key,'AnimationClip',owner['m_Animation']['m_PathID'])
        clip = decode(raw[obj.byte_start-144:],{},ui=True)
        assert clip['rate']==60 and clip['tracks']==[[('','m_Alpha'),'scalar']]
        opacity = [v for v, in clip['rows']]
        assert data.setdefault('opacity',opacity)==opacity

    ref = fields(component(group,'Animator'))['m_Controller']
    controller,_ = asset('controller','a30e482411da3165','AnimatorController',ref['m_PathID'])
    binding, = fields(controller)['m_AnimationClips']
    obj,raw = asset('celebration','f0d648326229844c','AnimationClip',binding['m_PathID'])
    clip = decode(raw[obj.byte_start-144:],{},ui=True)
    assert clip['rate']==60
    tracks = {}
    j = 0
    for channel,kind in clip['tracks']:
        width = 1 if kind=='scalar' else 3
        tracks[channel] = [r[j:j+width] for r in clip['rows']]
        j += width
    assert j==len(clip['rows'][0])
    def track(node,prop,axis=0):
        assert group+'/'+node in elements
        return [r[axis] for r in tracks[crc32(node.encode()),prop]]

    data['banner'] = track('Image',304273561)
    assert not any(a for a,on in zip(data['banner'],track('Image',2086281974)) if not on)
    fist = 'Effect/VFX/quantouguang'
    data['burst'] = track(fist,2086281974).index(1)
    particle = component(group+'/'+fist+'/quantou','ParticleSystem')
    data['fist'] = particle_layer(particle.read(check_read=False))
    assert fields(particle)['EmissionModule']['m_Bursts'][0]['time']==0

    def texture(node,renderer,name,material,key,pixels,fmt):
        ref, = fields(component(group+'/'+node,renderer))['m_Materials']
        mat,_ = asset(name+'-material',material,'Material',ref['m_PathID'])
        props = fields(mat)['m_SavedProperties']
        ref = dict(props['m_TexEnvs'])['_MainTex']['m_Texture']
        tex,_ = asset(name+'-texture',key,'Texture2D',ref['m_PathID'])
        t = fields(tex)
        assert (t['m_Width'],t['m_Height'],t['m_TextureFormat'])==(128,128,fmt)
        filename = 'cheer-'+name+'.png'
        stream = source(filename,pixels)
        assert len(stream)==t['m_CompleteImageSize']
        sources[filename]['match']='visual'
        rgba = (texture2ddecoder.decode_etc2a8(stream,128,128) if fmt==47
                else texture2ddecoder.decode_astc(stream,128,128,6,6))
        Image.frombytes('RGBA',(128,128),rgba,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/filename)
        return dict(props['m_Colors'])['_TintColor']

    texture(fist+'/quantou','ParticleSystemRenderer','fist','179dfab2a5cc39cf',
            '7f78a2e5cddd6831','676ab4bcd56a58c6',47)
    line = 'Effect/VFX/xian_'
    tint = texture(line+'zuo','MeshRenderer','light','4adc4302182246b9',
                   '0c39b2fbde7ada32','179e052f651e0236',50)
    data['tint'] = [round(255*tint[k]*2) for k in 'rgb']
    data['lines'] = []
    for side in ('zuo','you'):
        name = line+side
        ref = fields(component(group+'/'+name,'MeshFilter'))['m_Mesh']
        obj,_ = asset('plane','bb8dc04489a900f6','Mesh',ref['m_PathID'])
        plane = MeshHandler(obj.read(),version=(2022,3,5,1))
        plane.process()
        assert all(abs(x-2.54*u)<.001 and abs(y-2.54*(.5-v))<.001
                   for (x,y,_),(u,v) in zip(plane.m_Vertices,plane.m_UV0))
        sign = -1 if side=='zuo' else 1
        assert abs(elements[group+'/'+name].m_LocalRotation.y)==int(side=='zuo')
        data['lines'].append([[round(x+sign*w*1.27,3),round(w*2.54,3),round(h*2.54,3),a]
            for x,w,h,a in zip(track(name,1),track(name,3),track(name,3,1),track(name,1895888582))])
    (out/'cheer-motion.js').write_text('export const cheerMotion='+json.dumps(data,separators=(',',':'))+'\n')

def export_opening_cheer():
    """SignalTips binds a separate legacy clip for the first team message."""
    from ban_pick import atlas_sheet
    from battle_controls import export_sprite
    form = source('battle/cheer-form','f7de9fab455a8dc4')
    objects = list(UnityPy.load(form).objects)
    names = {o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    nodes = {o.path_id:o.read() for o in objects if o.type.name in ('Transform','RectTransform')}
    group, = [n for n in nodes.values() if names[n.m_GameObject.path_id]=='FivePlayerCheerUp']
    def node(path):
        current = group
        for name in path.split('/') if path else []:
            current, = [nodes[p.path_id] for p in current.m_Children
                        if names[nodes[p.path_id].m_GameObject.path_id]==name]
        return current
    def part(path,kind,pattern=b''):
        owner = node(path).m_GameObject.path_id
        obj, = [o for o in objects if o.type.name==kind and pattern in o.get_raw_data()
                and fields(o)['m_GameObject']['m_PathID']==owner]
        return obj

    bg = fields(part('Bg','MonoBehaviour',b'BlueBg1.png'))
    record = '50833e584274fd2d'
    sprite, = [o for o in UnityPy.load(source('BlueBg1',record)).objects if o.type.name=='Sprite']
    assert bg['m_Sprite']['m_PathID']==sprite.path_id and bg['m_Type']==1
    border = sprite.read().m_Border
    assert [border.x,border.y,border.z,border.w]==[100,20,100,20]
    export_sprite('BlueBg1',record,'49903f0dfbdc8e37','cheer-band.png')
    sources['cheer-band.png']['match']='visual'
    atlas = atlas_sheet('battle/cheer','c00b04b6922498ec','baf0ec2c681f72ff',
                        '012_Battle_GroupCommon_Atlas_LOD3',2048,1024)
    icon = part('Icon','MonoBehaviour',b'Battle_Icon_PunchMass.png')
    assert b'BtatleI_conP_uncMhass' in icon.get_raw_data()
    atlas('cheer-punch.png','BtatleI_conP_uncMhass',34,34,asset='Battle_Icon_PunchMass')
    assert node('Bg').m_SizeDelta.x==560 and node('Bg').m_SizeDelta.y==44
    assert node('Icon').m_SizeDelta.x==40 and node('Icon').m_AnchoredPosition.x==-192
    assert fields(part('Text','MonoBehaviour','团队的荣耀'.encode()))['m_FontData']['m_FontSize']==24

    materials = {}
    for name,renderer,key in [('quantou_01','MeshRenderer','179dfab2a5cc39cf'),
                              ('glow','ParticleSystemRenderer','e03df0f1f29ac556')]:
        ref, = fields(part('Effect/'+name,renderer))['m_Materials']
        material, = UnityPy.load(source('battle/cheer/'+name,key)).objects
        assert ref['m_PathID']==material.path_id
        materials[name] = fields(material)['m_SavedProperties']
    ref = dict(materials['glow']['m_TexEnvs'])['_MainTex']['m_Texture']
    tex, = UnityPy.load(source('battle/cheer/glow-texture','07700fdb75b23435')).objects
    assert tex.path_id==ref['m_PathID']
    texture = tex.read()
    assert (texture.m_Width,texture.m_Height,texture.m_TextureFormat)==(256,256,47)
    pixels = source('cheer-glow.png','dc52a9420e588251')
    assert len(pixels)==texture.m_CompleteImageSize
    sources['cheer-glow.png']['match']='visual'
    rgba = texture2ddecoder.decode_etc2a8(pixels,256,256)
    Image.frombytes('RGBA',(256,256),rgba,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'cheer-glow.png')
    glow = node('Effect/glow')
    layer = particle_layer(part('Effect/glow','ParticleSystem').read(check_read=False))
    layer.update(x=glow.m_LocalPosition.x,y=glow.m_LocalPosition.y,
                 sx=glow.m_LocalScale.x,sy=glow.m_LocalScale.y)

    owner = fields(part('','Animation'))
    raw = source('battle/cheer/clip','6a213d0478944fdf')
    obj, = UnityPy.load(raw).objects
    assert obj.path_id==owner['m_Animation']['m_PathID']
    clip = decode(raw[obj.byte_start-144:],{},ui=True)
    assert clip['rate']==60
    fist = 'Effect/quantou_01'
    assert clip['tracks'][:6]==[
        [('','m_Alpha'),'scalar'],[(fist,'material._TintColor.a'),'scalar'],
        [(fist,'m_IsActive'),'scalar'],[('Effect/glow','m_IsActive'),'scalar'],
        [fist,'position'],[fist,'scale']]
    rows = clip['rows']
    end = max(i for i,r in enumerate(rows) if r[1])+1
    assert all(r[2] for r in rows[:end])
    data = dict(rate=60,opacity=[r[0] for r in rows],glow=layer,
                burst=next(i for i,r in enumerate(rows) if r[3]),
                fist=[[r[5],r[7],r[8],r[1]*2] for r in rows[:end]])
    (out/'cheer-opening.js').write_text('export const openingMotion='+json.dumps(data,separators=(',',':'))+'\n')
