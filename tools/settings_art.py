"""Export the APK's attack layout examples and shared settings UI."""
from struct import pack, unpack_from
from export import Image, UnityPy, json, out, source, sources, texture2ddecoder


def wheel_controls():
    locations={'OnBtnLoc':'fixed','OnFingerLoc':'finger'}
    for label,key in [('newbie','90747cc742af3eb5'),('controls','a84cdd43faa16a84')]:
        objects=list(UnityPy.load(source('settings/'+label,key)).objects)
        nodes={o.path_id:o.read() for o in objects if o.type.name=='RectTransform'}
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        def name(node):return names[node.m_GameObject.path_id]
        def children(node):return [name(nodes[c.path_id]) for c in node.m_Children]
        toggle,=[n for n in nodes.values() if name(n)=='RightJoyStickToggle']
        assert children(toggle)==['Text',*locations,'TopIcon']
        if label=='newbie':continue
        flash,=[n for n in nodes.values() if name(n)=='FlashDir']
        assert name(nodes[flash.m_Father.path_id])=='OpSettingSkillOpWidget'
        choices={'FlashDirFollowJoystick':'move','FlashDirFollowFace':'face','FlashDirAuto':'smart'}
        assert children(flash)==['TopIcon','Text',*choices]
        # Each serialized Toggle points to the same group on FlashDir.
        toggles={unpack_from('<q',o.get_raw_data(),4)[0]:unpack_from('<q',o.get_raw_data(),332)[0]
                 for o in objects if o.type.name=='MonoBehaviour' and o.byte_size==348}
        group,={toggles[n.m_GameObject.path_id] for n in nodes.values() if name(n) in choices}
        owner,=[unpack_from('<q',o.get_raw_data(),4)[0] for o in objects if o.path_id==group]
        assert owner==flash.m_GameObject.path_id
        directions=[choices[k] for k in children(flash) if k in choices]
        slider,=[n for n in nodes.values() if name(n)=='SkillCancleTimeSlider']
        assert name(nodes[slider.m_Father.path_id])=='SkillCancleTime'
        assert children(slider)==['Background','Fill Area','Handle Slide Area']
        record,=[o.get_raw_data() for o in objects if o.type.name=='MonoBehaviour' and o.byte_size==420
                 and unpack_from('<q',o.get_raw_data(),4)[0]==slider.m_GameObject.path_id]
        # Unity Slider stores seconds and a continuous value after the direction field.
        lower,upper,integer,value=unpack_from('<ffIf',record,340)
        assert not integer and lower<=value<=upper
        limits=[round(s*1000) for s in (lower,upper,value)]
        assert limits==[0,200,99]
    config=dict(origins=list(locations.values()),flashDirections=directions,minimum=limits[0],maximum=limits[1],preset=limits[2])
    (out/'wheel-controls.js').write_text('export const wheelControls='+json.dumps(config,separators=(',',':'))+'\n')


def export_settings():
    wheel_controls()
    prefab = source('settings/newbie', '90747cc742af3eb5')
    for key, record, stream, name, size in [
        ('basic', '7331571a4113bf4e', '3aca37bbe802ec08', 'Newbie_Setting_Attack_Mode_1', (476,296)),
        ('advanced', '65e3c89a976b3f83', '71a4f7b00370d69b', 'Newbie_Setting_Attack_Mode_2', (476,296)),
        ('tab', '3e54e6f32cdc5f7a', '7e87756fac8a8f8f', 'Common_GlowLine_Tab_Select', (328,88)),
        ('atlas', 'daffeeb1c821429a', '7deeaf118f940ab9', '014_Setting_GroupCommon_Atlas_LOD3', (512,512))
    ]:
        prefix = 'settings/'+key+'/'
        objects = list(UnityPy.load(source(prefix+'texture', record)).objects)
        texture, = (o.read() for o in objects if o.type.name=='Texture2D')
        assert (texture.m_Width, texture.m_Height)==size
        assert texture.m_Name==name and texture.m_TextureFormat==47
        sprites = {o.read().m_Name:o for o in objects if o.type.name=='Sprite'}
        if key in ('basic', 'advanced'):
            assert pack('<q', sprites[name].path_id) in prefab
        data = source(prefix+'pixels', stream)
        sources[prefix+'pixels']['match'] = 'visual'
        assert len(data)==texture.m_CompleteImageSize
        pixels = texture2ddecoder.decode_etc2a8(data, *size)
        image = Image.frombytes('RGBA', size, pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        if key!='atlas':
            image.save(out/f'settings-{key}.png')
            continue
        for part, sprite in {
            'selected':'Stetin_gImgq_ualtiySeelcted',
            'volume':'Stetin_gIco_nVol', 'voice':'Stetin_gIco_nMic',
            'meter':'Stetin_gBg_eKDuBra', 'track':'Stetin_gBg_eKDuBg'
        }.items():
            r = sprites[sprite].read().m_Rect
            x,y,w,h = map(int,(r.x,r.y,r.width,r.height))
            top = size[1]-y-h
            image.crop((x,top,x+w,top+h)).save(out/f'settings-{part}.png')
