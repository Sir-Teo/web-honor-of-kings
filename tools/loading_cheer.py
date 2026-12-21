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
