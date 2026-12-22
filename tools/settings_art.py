"""Export the APK's attack layout examples and shared settings UI."""
from struct import pack
from apk_fields import components
from export import Image, UnityPy, out, source, sources, texture2ddecoder


NEWBIE = '90747cc742af3eb5'
SKILLS = 'a84cdd43faa16a84'


def wheel_controls(records, schemas, english):
    """Resolve toggle owners by path, independent of serialized object sizes."""
    locations = {'OnBtnLoc': 'fixed', 'OnFingerLoc': 'finger'}

    def panel(key):
        entries = list(components(UnityPy.load(records[key]).objects, schemas))
        paths = {obj.path_id: name for name, obj, _ in entries}

        def children(path):
            layout, = (d for p, obj, d in entries if p == path and obj.type.name == 'RectTransform')
            return [paths[ref['m_PathID']].split('/')[-1] for ref in layout['m_Children']]

        toggle, = (p for p, obj, _ in entries if p.endswith('/RightJoyStickToggle') and obj.type.name == 'GameObject')
        assert children(toggle) == ['Text', *locations, 'TopIcon']
        return entries, paths, children

    panel(NEWBIE)
    entries, paths, children = panel(SKILLS)
    base = 'OpSettingSkillOpWidget/'

    def control_group(title, labels, layout):
        path = base+title
        assert children(path) == layout
        buttons = {path+'/'+label for label in labels}
        groups = {p: d['m_Group']['m_PathID'] for p, _, d in entries if 'm_Group' in d and p in buttons}
        assert groups.keys() == buttons
        group, = set(groups.values())
        assert paths[group] == path
        return [labels[k] for k in layout if k in labels]

    choices = {'FlashDirFollowJoystick': 'move', 'FlashDirFollowFace': 'face', 'FlashDirAuto': 'smart'}
    directions = control_group('FlashDir', choices, ['TopIcon', 'Text', *choices])
    # Numbered toggles belong to three different groups. Check the label
    # on each child before mapping the saved value to its position.
    def choices_for(title, layout, mapping):
        for toggle, (_, label) in mapping.items():
            path = base+title+'/'+toggle+'/Label'
            text, = (d['m_Text'] for p, _, d in entries if p == path and 'm_Text' in d)
            assert text == label, (path, text)
        values = {key: value for key, (value, _) in mapping.items()}
        return control_group(title, values, [*layout[0], *values, *layout[1]])

    activation = choices_for('SkillSendCmdMode', (['TopIcon', 'Text'], []),
                             {'Toggle0': ('press', '按下释放'), 'Toggle1': ('release', '抬起释放')})
    no_target = choices_for('SkillNoTargetUse', (['Title'], ['TopIcon']),
                            {'SkillNoTargetUseToggle1': ('cancel', '取消释放'),
                             'SkillNoTargetUseToggle2': ('move', '移动方向最远端')})
    dash = choices_for('SkillIndicatorSelectMode', (['Title', 'TopIcon'], []),
                       {'SkillIndicatorSelectModeToggle1': ('target', '敌方目标单位'),
                        'SkillIndicatorSelectModeToggle2': ('move', '自身移动方向')})
    for label in ('Movement Skills: No Available Targets', 'Cancel Cast',
                  'Farthest Point in Direction of Movement', 'Skill Buffer Zone', 'Default Shift Direction'):
        assert label.encode()+b'\0' in english, label
    assert b'When using skills, lifting your finger inside the buffer zone triggers a light tap' in english
    assert b'Tapping the skill will cast it in the direction the hero is facing' in english
    path = base+'SkillCanlceTypeToggle/SkillCanlceTypePanel3/SkillCancleTime/SkillCancleTimeSlider'
    assert children(path) == ['Background', 'Fill Area', 'Handle Slide Area']
    slider, = (d for p, _, d in entries if p == path and 'm_MinValue' in d)
    limits = [round(slider['m_'+field]*1000) for field in ('MinValue', 'MaxValue', 'Value')]
    assert not slider['m_WholeNumbers'] and limits == [0, 200, 99]
    return dict(origins=list(locations.values()), flashDirections=directions, touchCast=activation,
                noTarget=no_target, dashDirections=dash, minimum=limits[0], maximum=limits[1], preset=limits[2])


def export_settings():
    prefab = source('settings/newbie', NEWBIE)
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
