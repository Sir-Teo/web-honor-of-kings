"""Export movement, camera, attack and skill controls and their battle sprites."""
from hashlib import sha256
import json
import re

from export import export_args, package_records, out, UnityPy
from effect_mesh import effect_geometry
from skill_controls import ATLAS, PIXELS, SCHEMAS, atlas_sprites, lookup
from unpack import values
from settings_art import NEWBIE, SKILLS, wheel_controls

PANEL = '5a146d1fc8e2d7ef'
CAMERA = '5747eace65571e1f'
OPTIONS = '826c407710054efa'
CONVENIENCE = '1e2f2b5a4c1b3fa5'
SETTINGS, SETTING_PIXELS = 'daffeeb1c821429a', '7deeaf118f940ab9'
# Compare the two detached 904_Common sprites to their copies in 012_Battle.
COMMON, TEXTURE = '52e88224008c37d2', 'fca4ab0f6ec4c8c5'
LANGUAGE, ENGLISH = '2000000000', '3cd364534e742e9d'
BASE = 'Form_Battle_Part_Joystick'
AREA = BASE+'/Joystick'
CAMERA_FORM = 'Form_Battle_Part_CameraMove'
AIM, LANE, RETICLE = '6421ee38360a927b', '4b9a6967f96669e5', '30f9aa7a22cbe4a4'


def modes(records, one):
    path = 'OpSettingBasicOpWidget/SettingLayerOutElement4/JoystickMode/JoystickSlider'
    slider = one(path, 'MonoBehaviour', 'm_MinValue')
    assert slider['m_WholeNumbers'] and (slider['m_MinValue'], slider['m_MaxValue']) == (0, 2)
    # The help string disambiguates the middle option, whose prefab text
    # is a placeholder. Keep the existing saved names for both endpoints.
    help_text, = (s for s in records[ENGLISH].split(b'\0') if b'Fix Visual Only</color>' in s)
    labels = re.findall(r'<color=#[a-f0-9]+>([^<]+)</color>', help_text.decode())
    assert labels == ['Not Fixed', 'Fix Visual Only', 'Fully Fixed']
    assert b'Fixed Movement Wheel\0' in records[ENGLISH]
    return dict(zip(('follow', 'visual', 'fixed'), labels)), path


def slider_dimensions(one, path, emit, other):
    handle = path+'/Handle Slide Area/Handle'
    for subpath, name, border in [(path+'/Background', 'track', (4, 4, 4, 4)), (handle, 'handle', (35, 9, 42, 9))]:
        image = one(subpath, 'MonoBehaviour', 'uilodComp')
        assert image['m_Type'] == 1
        shared = one(other+subpath[len(path):], 'MonoBehaviour', 'uilodComp')
        assert shared['m_Type'] == image['m_Type']
        assert shared['uilodComp'] == image['uilodComp']
        sprite = emit(image, 'joystick-'+name+'.png')
        b = sprite.m_Border
        assert (b.x, b.y, b.z, b.w) == border
    dimensions = slider_geometry(one, path)
    assert dimensions == slider_geometry(one, other)
    return dimensions


def slider_geometry(one, path):
    handle = path+'/Handle Slide Area/Handle'
    track = one(path, 'RectTransform')['m_SizeDelta']
    handle_size = one(handle, 'RectTransform')['m_SizeDelta']
    slide = one(path+'/Handle Slide Area', 'RectTransform')
    assert slide['m_Pivot'] == slide['m_AnchorMin'] == slide['m_AnchorMax'] == {'x': .5, 'y': .5}
    travel = slide['m_SizeDelta']['x']
    start = (track['x']-travel-handle_size['x'])/2+slide['m_AnchoredPosition']['x']
    dimensions = dict(width=track['x'], height=track['y'], thumb=handle_size['x'],
                      trackHeight=track['y']+handle_size['y'], start=round(start, 3), travel=round(travel, 3))
    return dimensions


def aim_widths(records, schemas):
    # Dimensions of the directional art, before any runtime adjustments.
    # The prefab links the two detached meshes by path ID.
    one = lookup(records, AIM, schemas)

    def half_width(child, key):
        path = 'aimCenter_new/'+child
        mesh, = UnityPy.load(records[key]).objects
        assert mesh.path_id == one(path, 'MeshFilter')['m_Mesh']['m_PathID']
        scale = one(path, 'Transform')['m_LocalScale']['x']
        part, _ = effect_geometry(mesh.read())
        x = part['position'][::3]
        assert min(x) < 0 < max(x) and abs(min(x)+max(x)) < .00001
        return round((max(x)-min(x))*scale/2, 4)

    return dict(halfWidth=half_width('aimBase/Direction', LANE),
                cursor=half_width('aim/Direction/zhishiqi_jingzhun_zkj_01 (1)', RETICLE))


def minimap_aim(english):
    # These instructions identify the two responses and the recommended
    # skills. They don't specify the default or a numeric sensitivity curve.
    help_text, = (s.decode() for s in english.split(b'\0') if b'swipe the minimap' in s and b'skill wheel' in s)
    modes = re.findall(r'^(.+? Version):', help_text, re.MULTILINE)
    assert modes == ['New Version', 'Old Version']
    assert all(label.encode()+b'\0' in english for label in ['Minimap Aiming', *modes])
    slots = {}
    for hero, skill in re.findall(r"\{Hero_(\d+)\}'s (Skill [1-3]|Ultimate)", help_text):
        slots.setdefault(hero, []).append('ultimate' if skill == 'Ultimate' else int(skill[-1]))
    assert slots == {'112': [2], '137': ['ultimate'], '169': ['ultimate'], '179': [3, 'ultimate']}
    return dict(title='Minimap Aiming', labels=dict(zip(('stable', 'direct'), modes)), skills=slots)


def skill_indicator(one, english, movement_path):
    path = 'OpSettingBasicOpWidget/SettingLayerOutElement6/IsChangeIndicator/IsChangeIndicatorSlider'
    bar = one(path, 'MonoBehaviour', 'm_MinValue')
    assert bar['m_WholeNumbers'] and (bar['m_MinValue'], bar['m_MaxValue'], bar['m_Value']) == (0, 1, 1)
    stops = [one(path+'/Background/Text'+str(i), 'MonoBehaviour', 'm_Text')['m_Text'] for i in (1, 2)]
    assert stops == ['伞面型', '精准型']
    for part in ('/Background', '/Handle Slide Area/Handle'):
        image = one(path+part, 'MonoBehaviour', 'uilodComp')
        shared = one(movement_path+part, 'MonoBehaviour', 'uilodComp')
        for field in ('m_Type', 'm_Color', 'uilodComp'):
            assert image[field] == shared[field]
    help_text, = (s for s in english.split(b'\0') if b'90-degree fan-shaped indicator' in s)
    labels = re.findall(r'<color=#[a-f0-9]+>([^<]+)</color>', help_text.decode())[:2]
    assert labels == ['Fan-shaped', 'Precise']
    assert b'a rectangle formed on the two sides of the line' in help_text
    assert b'Precise Skill Indicator\0' in english
    heroes = [int(n) for n in re.findall(rb'{Hero_(\d+)}', help_text)]
    assert len(heroes) == 10 and 109 in heroes and 174 in heroes
    return dict(modes=dict(zip(('fan', 'precise'), labels)), preset=int(bar['m_Value']),
                heroes=heroes, slider=slider_geometry(one, path))


def attack_controls(options, convenience, records, check):
    base = 'OpSettingBasicOpWidget/SettingLayerOutElement'
    repeat = options(base+'2/ContinueAttackMode/Toggle', 'MonoBehaviour', 'm_IsOn')
    assert b'Auto Basic Attack\0' in records[ENGLISH]
    assert b'continue to automatically attack the target with Basic Attacks' in records[ENGLISH]
    # The avatar display is independent of the older inactive wheel/avatar selector.
    assert not options(base+'1/LockEnemyHero', 'GameObject')['m_IsActive']
    assert options(base+'1/ShowEnemyHero', 'GameObject')['m_IsActive']
    display = base+'1/ShowEnemyHero/'
    assert options(display+'Text', 'MonoBehaviour', 'm_Text')['m_Text'] == '锁敌头像显示'
    portraits = options(display+'Toggle', 'MonoBehaviour', 'm_IsOn')
    title = 'Target Lock Display'
    assert title.encode()+b'\0' in records[ENGLISH]
    assert b'Show avatars of those who can be attacked (Advanced)\0' in records[ENGLISH]
    # The tutorial distinguishes a portrait tap from casting a skill onto it.
    assert b"Tap <color=#f6bf17ff>{Hero_162}'s avatar</color> to attack and defeat her with <color=#f6bf17ff>Basic Attacks</color>" in records[ENGLISH]
    assert b"Drag the <color=#f6bf17ff>Strike a Pose</color> skill onto <color=#f6bf17ff>{Hero_142}'s avatar</color>" in records[ENGLISH]
    chase = options(base+'1/ChaseWhenMove/ChaseWhenMoveToggle', 'MonoBehaviour', 'm_IsOn')
    distance = options(base+'2/AutoChaseDistance/Slider', 'MonoBehaviour', 'm_MinValue')
    assert distance['m_WholeNumbers'] and (distance['m_MinValue'], distance['m_MaxValue']) == (0, 1)
    path = base+'5/PercisionAttack/PrecisionAttackSlider'
    slider = options(path, 'MonoBehaviour', 'm_MinValue')
    assert slider['m_WholeNumbers'] and (slider['m_MinValue'], slider['m_MaxValue'], slider['m_Value']) == (0, 2, 0)
    stops = [options(path+'/Background/Text'+str(i), 'MonoBehaviour', 'm_Text')['m_Text'] for i in (1, 2, 3)]
    assert stops == ['关闭', '精准型', '扇面型']
    english = records[ENGLISH]
    modes = dict(off='Off', precise='Precise', fan='Fan-shaped')
    casting = dict(lift='Lift to Cast', tap='Tap to Cast', adaptive='Adaptive Cast')
    for label in [*modes.values(), *casting.values(), 'Precise Basic Attack', 'Basic Attack Buffer Zone', 'Casting Method']:
        assert label.encode()+b'\0' in english, label
    assert b'Precise Basic Attacks attack the selected target first' in english
    assert b'Precise Basic Attacks attack the default target first' in english
    assert b'lifting your finger inside the buffer zone triggers a light tap' in english
    assert b'90-degree fan-shaped indicator will select the target closest to the center line' in english

    area = 'OpSettingConvenienceWidget/AttackBufferArea/'
    bar = convenience(area+'AttackBufferAreaSlider', 'MonoBehaviour', 'm_MinValue')
    assert not bar['m_WholeNumbers']
    minimum, maximum, preset = [bar['m_'+key] for key in ('MinValue', 'MaxValue', 'Value')]
    assert (minimum, maximum, preset) == (3, 8, 5)
    button = area+'SkillPnl/AttackBtn'
    emit = atlas_sprites(records, check, SETTINGS, SETTING_PIXELS)
    for part, name in [('img_Point', 'point'), ('img_bufferArea', 'zone')]:
        emit(convenience(button+'/'+part, 'MonoBehaviour', 'uilodComp'), 'buffer-'+name+'.png')

    def diameter(part):
        size = convenience(button+part, 'RectTransform')['m_SizeDelta']
        assert size['x'] == size['y']
        return size['x']

    face = convenience(button+'/Present', 'MonoBehaviour', 'uilodComp')
    assert face['uilodComp']['sourceImagePath'].endswith('Battle_commonAttack.png')
    buffer = dict(min=minimum, max=maximum, preset=preset, button=diameter(''), face=diameter('/Present'),
                  ring=diameter('/img_bufferArea'), point=diameter('/img_Point'), tint=round(face['m_Color']['r']*255))
    # The convenience panel uses the same point and zone on all
    # three skill buttons. Only one slider with numeric limits is present.
    for i in (1, 2, 3):
        skill = area+'SkillPnl/Skill'+str(i)+'Btn'
        for part in ('', '/img_Point', '/img_bufferArea'):
            rect = convenience(skill+part, 'RectTransform')
            assert rect['m_SizeDelta'] == {'x': diameter(part), 'y': diameter(part)}
            if part:
                image = convenience(skill+part, 'MonoBehaviour', 'uilodComp')
                assert image['uilodComp'] == convenience(button+part, 'MonoBehaviour', 'uilodComp')['uilodComp']
        icon = convenience(skill+'/Present/SkillImg', 'RectTransform')['m_SizeDelta']
        assert icon == {'x': 78, 'y': 78}
    buffer['skillFace'] = icon['x']
    # Only the chase slider endpoints are serialized. Their English order is inferred.
    return dict(distances=['close', 'long'], position=int(distance['m_Value']), chaseWhenMove=bool(chase['m_IsOn']),
                portraits=dict(title=title, preset=bool(portraits['m_IsOn'])),
                autoAttack=bool(repeat['m_IsOn']), modes=modes, casting=casting, buffer=buffer), path


def controls(one, base, area_path, emit):

    def point(value):
        return [round(value[k], 8) for k in 'xy']

    def rect(path, key):
        return point(one(path, 'RectTransform')['m_'+key])

    def component(path, field):
        return one(path, 'MonoBehaviour', field)[field]

    reference = point(component(base, 'm_referenceResolution'))
    assert component(base, 'm_MatchWidthOrHeight') == 0
    area = one(area_path, 'MonoBehaviour', 'm_cursorDisplayMaxRadius')
    camera = base == CAMERA_FORM
    assert (area['m_onAxisChangedEventID'], area['m_onAxisDownEventID']) == ((1006, 1008) if camera else (1104, 3602))
    assert component(area_path, 'm_RaycastTarget')
    if camera:
        assert area['m_onAxisReleasedEventID'] == 1007
        assert rect(area_path, 'AnchorMin') == rect(area_path, 'AnchorMax') == rect(area_path, 'Pivot') == [1, 1]
        assert area['m_axisFadeoutAlpha'] == 0
        region = dict(inset=[abs(n) for n in rect(area_path, 'AnchoredPosition')], size=rect(area_path, 'SizeDelta'),
                      offsetMin=point(area['m_axisScreenPositionOffsetMin']), offsetMax=point(area['m_axisScreenPositionOffsetMax']))
    else:
        assert rect(area_path, 'AnchorMin') == rect(area_path, 'AnchoredPosition') == rect(area_path, 'Pivot') == [0, 0]
        region = dict(extent=rect(area_path, 'AnchorMax'), delta=rect(area_path, 'SizeDelta'))
    axis = area_path+'/AxisRoot/Axis'
    border = axis+'/Border/BorderIndicator'
    cursor = axis+'/Cursor'
    for path in (area_path+'/AxisRoot', axis+'/Border'):
        assert rect(path, 'AnchorMin') == rect(path, 'SizeDelta') == rect(path, 'AnchoredPosition') == [0, 0]
        assert rect(path, 'AnchorMax') == [1, 1]
    assert rect(axis, 'AnchorMin') == rect(axis, 'AnchorMax')
    for path, file in [(axis, 'joystick-base.png'), (cursor, 'cast-thumb.png'), (border, 'joystick-direction.png')]:
        assert rect(path, 'Pivot') == [.5, .5]
        if path != axis:
            assert rect(path, 'AnchorMin') == rect(path, 'AnchorMax') == [.5, .5]
        emit(one(path, 'MonoBehaviour', 'uilodComp'), file)
    assert component(axis, 'm_MirrorType') == 2 and component(border, 'm_MirrorType') == 1
    assert all(abs(v) < 1e-5 for v in rect(cursor, 'AnchoredPosition'))
    assert rect(axis, 'SizeDelta')[0] == rect(axis, 'SizeDelta')[1]
    assert rect(cursor, 'SizeDelta')[0] == rect(cursor, 'SizeDelta')[1]
    assert area['m_cursorFadeoutAlpha'] == area['m_axisFadeoutAlpha']
    assert not one(cursor+'/Highlight', 'GameObject')['m_IsActive']
    return dict(reference=reference, **region,
                anchor=rect(axis, 'AnchorMin'), offset=rect(axis, 'AnchoredPosition'),
                diameter=rect(axis, 'SizeDelta')[0], thumb=rect(cursor, 'SizeDelta')[0],
                travel=area['m_cursorDisplayMaxRadius'], deadZone=area['m_cursorRespondMinRadius'],
                idle=round(area['m_cursorFadeoutAlpha'], 5),
                indicator=rect(border, 'SizeDelta'), indicatorOffset=rect(border, 'AnchoredPosition'))


def auto_add_skills(one, newbie, english):
    main = 'OpSettingBasicOpWidget/SettingLayerOutElement7/AutoAddSkillMode/'
    quick = 'Form_NewbieSettings/Center/SettingContent/OpSetting/ScrollRect/Content/SettingLayerOutElement7/AutoAddSkillMode/'
    for panel, path in [(one, main+'Text'), (newbie, quick+'group/Text')]:
        assert panel(path, 'MonoBehaviour', 'm_Text')['m_Text'] == '快捷技能加点'
    title = 'Auto-Add Skill Points'
    assert title.encode()+b'\0' in english
    assert b'the recommended skill points will be added automatically (can be enabled for selected heroes)' in english
    regular = one(main+'Toggle', 'MonoBehaviour', 'm_IsOn')['m_IsOn']
    beginner = newbie(quick+'AutoAddSkillModeToggle', 'MonoBehaviour', 'm_IsOn')['m_IsOn']
    assert not regular and beginner
    return dict(title=title, regular=bool(regular), beginner=bool(beginner))


def target_priority(one, newbie, emit, english):
    path = 'OpSettingBasicOpWidget/PickToggle'
    quick = 'Form_NewbieSettings/Center/SettingContent/OpSetting/ScrollRect/Content/PickToggle'
    title = 'Basic Attack Target Priority'
    assert title.encode()+b'\0' in english
    labels = {}
    selected = []
    group = None
    positions = []
    for key, node, text, label in [
        ('weak', 'OpMinHp', '百分比血量最少', 'Lowest Health Percentage'),
        ('absolute', 'OpRealMinHp', '绝对血量最少', 'Lowest Absolute Health'),
        ('near', 'OpPickNearest', '距离最近单位', 'Nearest Unit')
    ]:
        item = path+'/'+node
        button = one(item, 'MonoBehaviour', 'm_IsOn')
        if group is None:
            group = button['m_Group']
        assert group['m_PathID'] and button['m_Group'] == group
        assert one(item+'/Label', 'MonoBehaviour', 'm_Text')['m_Text'] == text
        assert newbie(quick+'/'+node+'/Label', 'MonoBehaviour', 'm_Text')['m_Text'] == text
        assert newbie(quick+'/'+node, 'MonoBehaviour', 'm_IsOn')['m_IsOn'] == button['m_IsOn']
        assert label.encode()+b'\0' in english
        if button['m_IsOn']:
            selected.append(key)
        labels[key] = label
        positions.append(one(item, 'RectTransform')['m_AnchoredPosition']['x'])
        style = one(item, 'MonoBehaviour', 'm_txtChosedColor')
        for field, rgb in [('m_txtChosedColor', (255, 255, 255)), ('m_txtNormalColor', (130, 160, 204))]:
            assert tuple(round(style[field][n]*255) for n in 'rgb') == rgb
        for part in ['Bg', 'Checkmark']:
            suffix = '/Background/'+part
            art = one(item+suffix, 'MonoBehaviour', 'uilodComp')
            assert art['uilodComp'] == one(path+'/OpMinHp'+suffix, 'MonoBehaviour', 'uilodComp')['uilodComp']
            assert one(item+suffix, 'RectTransform')['m_SizeDelta'] == {'x': 40, 'y': 40}

    assert positions == sorted(positions)
    preset, = selected
    for sub, name in [('OpMinHp/Background/Bg', 'box'), ('OpMinHp/Background/Checkmark', 'check'), ('Text/HelpBtn', 'help')]:
        art = one(path+'/'+sub, 'MonoBehaviour', 'uilodComp')
        emit(art, 'target-'+name+'.png')
    return dict(title=title, labels=labels, preset=preset)


def camera_sensitivity(one, emit, english):
    group = 'OpSettingBasicOpWidget/SettingLayerOutElement3/'
    path = group+'SensitivityBar/Slider'
    slider = one(path, 'MonoBehaviour', 'm_MinValue')
    assert not slider['m_WholeNumbers'] and slider['m_Direction'] == 0
    assert (slider['m_MinValue'], slider['m_MaxValue']) == (0, 1)
    assert [one(path+'/Background/Text'+n, 'MonoBehaviour', 'm_Text')['m_Text'] for n in '12'] == ['慢', '快']
    dynamic = one(group+'DynamicSensitivity/DynamicSensitivityToggle', 'MonoBehaviour', 'm_IsOn')
    for label in ['Slow', 'Fast', 'Increases sensitivity with swipe speed']:
        assert label.encode()+b'\0' in english

    def size(node):
        delta = one(path+node, 'RectTransform')['m_SizeDelta']
        return [round(delta[k], 2) for k in 'xy']

    for node, name, border in [
        ('/Background', 'track', (14, 7, 14, 7)),
        ('/Fill Area/Fill', 'fill', (1, 1, 1, 1)),
        ('/Handle Slide Area/Handle', 'thumb', (0, 0, 0, 0))
    ]:
        art = one(path+node, 'MonoBehaviour', 'uilodComp')
        assert art['m_Type'] == (0 if name == 'thumb' else 1)
        data = emit(art, 'camera-'+name+'.png').m_Border
        assert (data.x, data.y, data.z, data.w) == border
    width, height = size('')
    thumb, _ = size('/Handle Slide Area/Handle')
    assert size('/Handle Slide Area') == [0, thumb]
    assert not one(path+'/Handle Slide Area/Handle/Text', 'GameObject')['m_IsActive']
    delta, inset = size('/Fill Area/Fill')
    return dict(min=slider['m_MinValue'], max=slider['m_MaxValue'], preset=slider['m_Value'],
                dynamic=bool(dynamic['m_IsOn']), width=width, height=height, thumb=thumb,
                fillHeight=height+inset, fillInset=-delta/2)


def camera_button(one, emit, english):
    path = CAMERA_FORM+'/Center/Touch_CameraOffset'
    events = one(path, 'MonoBehaviour', 'm_onDragEventID')
    assert [events['m_on'+name+'EventID'] for name in ('Down', 'Up', 'Drag', 'Click')] == [1013, 1014, 1015, 1016]
    for label in (b'Camera Shift Button', b'Camera Movement', b'Dynamic Sensitivity', b'Camera Swipe Sensitivity'):
        assert label+b'\0' in english
    assert b'After switching to wheel movement mode, the camera shift feature and dynamic sensitivity will be disabled.' in english
    rect = one(path, 'RectTransform')
    assert rect['m_AnchorMin'] == rect['m_AnchorMax'] == {'x': 1, 'y': 1}
    position = rect['m_AnchoredPosition']
    assert one(path+'/Joystick', 'MonoBehaviour', 'm_MirrorType')['m_MirrorType'] == 2
    sizes, alpha = [], []
    for sub, file in [('', 'camera-eye.png'), ('/Joystick', 'cast-wheel.png'), ('/Joystick/Cursor', 'camera-eye.png')]:
        r = one(path+sub, 'RectTransform')
        assert r['m_Pivot'] == {'x': .5, 'y': .5}
        assert r['m_SizeDelta']['x'] == r['m_SizeDelta']['y']
        sizes.append(r['m_SizeDelta']['x'])
        image = one(path+sub, 'MonoBehaviour', 'uilodComp')
        emit(image, file)
        alpha.append(round(image['m_Color']['a']*255))
    assert sizes[0] == sizes[2] and alpha[2] == 255
    return dict(inset=[-position['x'], -position['y']], size=sizes[0], diameter=sizes[1], idle=alpha[0], background=alpha[1])


def export_joystick(check=False, apk=None):
    keys = {PANEL, CAMERA, OPTIONS, CONVENIENCE, NEWBIE, SKILLS, SETTINGS, SETTING_PIXELS,
            ATLAS, PIXELS, COMMON, TEXTURE, SCHEMAS, AIM, LANE, RETICLE}
    packages = {'0': keys, LANGUAGE: {ENGLISH}}
    records = package_records(packages, apk)
    schemas = {k: bytes(v) for k, v in values(records[SCHEMAS])}
    options = lookup(records, OPTIONS, schemas)
    common = atlas_sprites(records, check, COMMON, TEXTURE)
    labels, movement_path = modes(records, options)
    sensitivity = camera_sensitivity(options, common, records[ENGLISH])
    attack, attack_path = attack_controls(options, lookup(records, CONVENIENCE, schemas), records, check)
    newbie = lookup(records, NEWBIE, schemas)
    attack['priority'] = target_priority(options, newbie, common, records[ENGLISH])
    slider = slider_dimensions(options, movement_path, common, attack_path)
    wheel = wheel_controls(records, schemas, records[ENGLISH])
    wheel['autoAdd'] = auto_add_skills(options, newbie, records[ENGLISH])
    wheel['indicator'] = skill_indicator(options, records[ENGLISH], movement_path)
    wheel['indicator'].update(aim_widths(records, schemas))
    wheel['minimapAim'] = minimap_aim(records[ENGLISH])
    emit = atlas_sprites(records, check)
    movement = controls(lookup(records, PANEL, schemas), BASE, AREA, emit)
    one = lookup(records, CAMERA, schemas)
    camera = controls(one, CAMERA_FORM, CAMERA_FORM+'/Center/Joystick_Camera', emit)
    shift = camera_button(one, emit, records[ENGLISH])
    sources = {key: sha256(records[key]).hexdigest() for key in sorted(records)}
    def write(file, entries, header=''):
        path = out/file
        text = header+''.join('export const '+name+'='+json.dumps(data, separators=(',', ':'))+'\n'
                              for name, data in entries.items())
        if check:
            assert path.read_text() == text, f'Stale {path}'
        else:
            path.write_text(text)

    write('wheel-controls.js', dict(wheelControls=wheel))
    write('attack-controls.js', dict(attackControls=attack))
    write('joystick.js', dict(movementWheel=movement, cameraWheel=camera, cameraShift=shift,
                              cameraSensitivity=sensitivity, joystickModes=labels, joystickSlider=slider, joystickSources=sources),
          '// Extracted by tools/joystick.py from 12.1.1.10. Movement and camera controls in prefab units.\n')


if __name__ == '__main__':
    args = export_args(__doc__)
    export_joystick(args.check, args.apk)
    print('Verified movement and camera wheels, shift button, attack and skill controls, '
          'target priorities, indicator meshes, sliders and GroupCommon sprites')
