"""Check battle information settings and export their in-match art from 12.1.1.10."""
from hashlib import sha256
import json

from export import export_args, package_records, out, Image, UnityPy, texture2ddecoder
from joystick import CONVENIENCE, COMMON, TEXTURE, SETTINGS, SETTING_PIXELS, ENGLISH, LANGUAGE, slider_geometry
from skill_controls import ATLAS, PIXELS, SCHEMAS, atlas_sprites, lookup
from unpack import values

BATTLE = '148ebd4a86362259'
# The prefab references the standalone sprite by path ID. Its detached
# ETC2 stream is the visual match among the four 5440-byte candidates.
RETURN, RETURN_PIXELS = '063b6598d48ad83c', '19d0db6aab8bc499'
ALLY = '6ff76328dde205ee'
INFO = '3a68cb2628aa5e7f'
BASE = 'BattleInfoSetting/ScrollRect/Content/'
SET = BASE+'BattleInfo/'
PANEL = 'Form_Battle/Center/PanelHeroInfo'
SWITCHES = {
    'targetInfo': ('SettingLayerOutElement1/HeroInfoBar', '目标信息', 'Show Target Info'),
    'showFps': ('SettingLayerOutElement1/FpsBar', '帧率显示', 'Display FPS'),
    'skillDecimals': ('SettingLayerOutElement2/SkillCDShow', '技能冷却小数', 'Skill Cooldown Decimals'),
    'skillLabels': ('SettingLayerOutElement3/SkillLabel', '技能标签', 'Show Skill Labels'),
    'avatarGold': ('SettingPanel7/BattleShowGold', '头像旁边显示经济', 'Show Gold next to avatar')
}


def settings(one, english, common):
    def text(path):
        return one(path, 'MonoBehaviour', 'm_Text')['m_Text']

    def title(path, expected, label):
        assert text(SET+path+'/Text') == expected
        assert label.encode()+b'\0' in english
        return label

    options = {}
    for key, (path, original, label) in SWITCHES.items():
        toggle = one(SET+path+'/Toggle', 'MonoBehaviour', 'm_IsOn')
        options[key] = dict(title=title(path, original, label), preset=bool(toggle['m_IsOn']))
    path = 'BattleFowPnl/MonsterShowHpValue'
    bar = SET+path+'/Slider'
    slider = one(bar, 'MonoBehaviour', 'm_MinValue')
    assert slider['m_WholeNumbers'] and (slider['m_MinValue'], slider['m_MaxValue']) == (0, 1)
    assert [text(bar+'/Background/Text'+str(i)) for i in (1, 2)] == ['不展示', '展示']
    assert b'Hide\0' in english and b'Display\0' in english
    for sub, file in [('/Background', 'joystick-track.png'), ('/Handle Slide Area/Handle', 'joystick-handle.png')]:
        common(one(bar+sub, 'MonoBehaviour', 'uilodComp'), file)
    options['monsterHealth'] = dict(title=title(path, '野怪生命值', 'Monster Health'),
                                    labels=dict(hide='Hide', display='Display'),
                                    preset=int(slider['m_Value']), slider=slider_geometry(one, bar))
    intensity = SET+'SettingPanel5/BattleFowSensitive'
    assert text(intensity+'/Text') == '视野提示程度'
    value = one(intensity+'/Slider', 'MonoBehaviour', 'm_MinValue')
    assert not value['m_WholeNumbers']
    options['visionStrength'] = dict(zip(('min', 'max', 'preset'),
        [round(100*value['m_'+k]) for k in ('MinValue', 'MaxValue', 'Value')]))
    return options


def target_art(battle, emit):
    def box(path):
        data = battle(path, 'RectTransform')
        return [round(data[k][axis], 3) for k in ('m_AnchoredPosition', 'm_SizeDelta') for axis in ('x', 'y')]

    def sprite(path, name):
        return emit(battle(PANEL+'/'+path, 'MonoBehaviour', 'uilodComp'), 'info-'+name+'.png')

    x, y, width, height = box(PANEL)
    assert (width, height) == (200, 46)
    sprite('TopBg', 'top')
    sprite('HpImg_Bg', 'back')
    sprite('HeroHead/Img_Frame', 'frame')
    fill = sprite('HpImg', 'fill')
    assert fill.m_Name == battle(PANEL+'/EpImg', 'MonoBehaviour', 'uilodComp')['uilodComp']['lod3Name']
    layers = {}
    for name, path in [('health', 'HpImg'), ('resource', 'EpImg'), ('value', 'HpTxt'),
                       ('portrait', 'HeroHead'), ('background', 'HpImg_Bg'), ('shade', 'TopBg')]:
        rect = battle(PANEL+'/'+path, 'RectTransform')
        x0, y0, w, h = box(PANEL+'/'+path)
        anchor = rect['m_AnchorMin']
        pivot = rect['m_Pivot']
        assert anchor == rect['m_AnchorMax']
        layers[name] = [round(x0+width*anchor['x']-w*pivot['x'], 2),
                        round(height*(1-anchor['y'])-y0-h*(1-pivot['y']), 2), w, h]
    def font(path):
        data = battle(PANEL+'/'+path, 'MonoBehaviour', 'm_Text')['m_FontData']
        assert data['m_Alignment'] == 4 and data['m_FontStyle'] == 0
        return data['m_FontSize']

    stats = []
    _, row, _, row_height = box(PANEL+'/InfoPanel')
    assert row == row_height/2
    size = font('HpTxt')
    for field, name in [('Ad', 'attack'), ('PhyDef', 'armor'), ('Ap', 'magic'), ('MgcDef', 'resist')]:
        path = 'InfoPanel/ImagePanel/'+field+'Img'
        sprite(path, name)
        left, _, w, h = box(PANEL+'/'+path)
        assert w == h == 14
        label = 'InfoPanel/TxtPanel/'+field+'Txt'
        assert font(label) == size == 16
        center, dy, _, _ = box(PANEL+'/'+label)
        assert dy == 0
        stats.append(dict(key=name, center=left, size=w, text=center))
    return dict(width=width, height=height, right=-x, layers=layers, fontSize=size,
                statY=height-row, stats=stats)


def sample_art(one, emit):
    demo = SET+'pnl_diagram/Dynamic/'
    for path, name in [('FpsImage', 'fps'), ('HeroInfoImage', 'target')]:
        emit(one(demo+path, 'MonoBehaviour', 'uilodComp'), 'info-sample-'+name+'.png')
    backgrounds = []
    for i in range(1, 4):
        path = demo+'Pnl_SkillLabel/Img_SkillLabel'+str(i)
        assert one(path, 'RectTransform')['m_SizeDelta'] == {'x': 50, 'y': 16}
        assert one(path+'/Txt_Skill', 'MonoBehaviour', 'm_Text')['m_FontData']['m_FontSize'] == 14
        backgrounds.append(one(path, 'MonoBehaviour', 'uilodComp'))
    assert all(b['uilodComp'] == backgrounds[0]['uilodComp'] for b in backgrounds)
    emit(backgrounds[0], 'info-skill.png')
    assert [one(demo+'Pnl_SkillCD/SkillCD'+str(i), 'MonoBehaviour', 'm_Text')['m_Text'] for i in (1, 2)] == ['4', '4.3']


def score_controls(one, battle, english, emit, common):
    base = 'OpSettingConvenienceWidget/KDASettingOpenType'
    assert one(base, 'GameObject')['m_IsActive']
    assert one(base+'/Text', 'MonoBehaviour', 'm_Text')['m_Text'] == '战绩/设置呼出'
    title = 'Scoreboard/Settings'
    assert b'Scoreboard/Settings are universal settings.' in english
    help_text, = (s for s in english.split(b'\0') if s.startswith(b'Single Tap: Single tap to open the Scoreboard'))
    labels = [line.split(':')[0] for line in help_text.decode().splitlines()]
    assert labels == ['Single Tap', 'Double-tap', 'Tap and Hold']
    modes = ('single', 'double', 'hold')
    groups, positions = set(), []
    for node, text in zip(('Click', 'DoubleClick', 'LongPress'), ('单击', '双击', '长按')):
        item = base+'/KDASettingOpenType'+node+'Toggle'
        assert one(item, 'GameObject')['m_IsActive']
        toggle = one(item, 'MonoBehaviour', 'm_IsOn')
        # No selection is serialized. Single Tap is the browser default.
        assert not toggle['m_IsOn']
        groups.add(toggle['m_Group']['m_PathID'])
        positions.append(one(item, 'RectTransform')['m_AnchoredPosition']['x'])
        assert one(item+'/Label', 'MonoBehaviour', 'm_Text')['m_Text'] == text
        for part, name in [('Bg', 'box'), ('Checkmark', 'check')]:
            image = one(item+'/Background/'+part, 'MonoBehaviour', 'uilodComp')
            common(image, 'score-check.png' if name == 'check' else 'target-box.png')
    assert len(groups) == 1 and 0 not in groups and positions == sorted(positions)
    common(one(base+'/Text/HelpBtn', 'MonoBehaviour', 'uilodComp'), 'target-help.png')

    top = 'Form_Battle/Center/PVPTopRightPanel/'
    assert not battle(top+'panelTopRight/PauseBtn', 'GameObject')['m_IsActive']
    timings = set()
    for path, event_ids in [('ScoreBoard/btnViewBattleInfo', (95802, 1649388064, -695328165)),
                            ('PanelBtn/MenuBtn', (-1323363630, 1916260218, 1897125429))]:
        assert battle(top+path, 'GameObject')['m_IsActive']
        events = battle(top+path, 'MonoBehaviour', 'c_doubleClickValue')
        assert tuple(events['m_on'+key+'EventID'] for key in ('Click', 'DoubleClick', 'HoldStart')) == event_ids
        timings.add(tuple(round(1000*events[key]) for key in ('c_holdTimeValue', 'c_doubleClickValue')))
    (hold, double), = timings
    assert (hold, double) == (200, 500)
    icon = top+'PanelBtn/MenuBtn/Icon'
    assert battle(icon, 'RectTransform')['m_SizeDelta'] == {'x': 36, 'y': 36}
    emit(battle(icon, 'MonoBehaviour', 'uilodComp'), 'battle-menu.png')
    assert battle(top+'TopBg', 'MonoBehaviour', 'uilodComp')['uilodComp'] == battle(PANEL+'/TopBg', 'MonoBehaviour', 'uilodComp')['uilodComp']
    for key, x, color in [('LeftScore', -310, (87, 194, 255)), ('Vs', -285, (255, 255, 255)), ('RightScore', -260, (255, 87, 99))]:
        path = top+'ScoreBoard/'+key
        text = battle(path, 'MonoBehaviour', 'm_Text')
        assert tuple(round(255*text['m_Color'][c]) for c in 'rgb') == color
        assert round(battle(path, 'RectTransform')['m_AnchoredPosition']['x'], 2) == x
    assert battle(top+'ScoreBoard/Vs', 'MonoBehaviour', 'm_Text')['m_Text'] == 'VS'
    assert not battle(top+'ScoreBoard/Time', 'GameObject')['m_IsActive']
    assert battle(top+'ScoreBoardTime/TxtTime', 'MonoBehaviour', 'm_Text')['m_Text'] == '00:00'
    return dict(title=title, labels=dict(zip(modes, labels)), holdMs=hold, doubleMs=double)


def teammate_art(battle, one, emit, manifest):
    base = 'HeroInfoElement'
    panel = 'Form_Battle/Center/MapPanel/Mini/PanelAllHeroInfo/'
    size = one(base, 'RectTransform')['m_SizeDelta']
    w, h = size['x'], size['y']
    assert (w, h) == (40, 46)
    for i in range(4):
        path = panel+'Pnl_HeroHead/Pnl_UpHero'+str(i)
        slot = battle(path, 'RectTransform')
        assert slot['m_SizeDelta'] == size
        assert slot['m_AnchoredPosition'] == {'x': w*i, 'y': 0}
        assert battle(path, 'MonoBehaviour', 'm_onClickEventID')['m_onClickEventID'] == 1355
    refs = one(base, 'MonoBehaviour', 'm_widgets')['m_widgets']

    # Normalize Unity's mixed top and center anchors to top-left boxes.
    def box(name, index=None):
        node = one(base+'/'+name, 'RectTransform')
        if index is not None:
            assert node['m_GameObject']['m_PathID'] == refs[index]['m_PathID']
        anchor = node['m_AnchorMin']
        assert anchor == node['m_AnchorMax']
        pivot, offset, dims = (node[k] for k in ('m_Pivot', 'm_AnchoredPosition', 'm_SizeDelta'))
        x = w*anchor['x']+offset['x']-pivot['x']*dims['x']
        y = h*(1-anchor['y'])-offset['y']-(1-pivot['y'])*dims['y']
        return [round(v, 2) for v in (x, y, dims['x'], dims['y'])]

    def rgb(image):
        return '#'+''.join('%02x' % round(image['m_Color'][c]*255) for c in 'rgb')

    def image(name):
        return one(base+'/'+name, 'MonoBehaviour', 'uilodComp')

    for name, file in [('heroIconImage-team', 'ally-ring'), ('Img_TipsClickBlue', 'ally-watch'),
                       ('Skill-bg', 'ultimate-bg'), ('Skill-canbe', 'ultimate-ready'),
                       ('Skill-noenough', 'ultimate-mana'), ('BadStatus', 'ally-low')]:
        sprite = emit(image(name), file+'.png', manifest)
        if name == 'Skill-canbe':
            rows = int(sprite.m_Rect.height)
    assert box('Skill-canbe', 6) == box('Skill-bg', 7)
    for name, axis in [('hpImg', 0), ('Skill-canbe', 1)]:
        layer = image(name)
        assert (layer['m_Type'], layer['m_FillMethod'], layer['m_FillOrigin']) == (3, axis, 0)
    assert image('hpImg')['uilodComp'] == image('hpImgBg')['uilodComp']
    assert image('hpImg')['uilodComp']['sourceImagePath'].endswith('/Battle_commoncolor1.png')

    def text(name, index=None):
        data = one(base+'/'+name, 'MonoBehaviour', 'm_Text')
        return dict(box=box(name, index), color=rgb(data), size=data['m_FontData']['m_FontSize'])

    return dict(slot=[w, h], face=box('heroIconImage', 0), ring=box('heroIconImage-team', 1),
                watch=box('Img_TipsClickBlue'), health=box('hpImg', 3), border=box('hpImgBg', 4),
                blue=rgb(image('hpImg')), black=rgb(image('hpImgBg')), low=box('BadStatus', 17),
                tab=box('Skill-bg'), rows=rows, mana=box('Skill-noenough', 16), cooldown=text('Skill-cd', 15),
                death=text('reviveTimeText', 5), revive=text('reviveTimeTextWhite'))


def recall_art(records, battle, emit, check, manifest=None):
    root = 'Form_Battle/Center/GoBackProcessBar'
    resolution = battle('Form_Battle', 'MonoBehaviour', 'm_referenceResolution')['m_referenceResolution']
    assert resolution == {'x': 1136, 'y': 640}
    assert battle('Form_Battle', 'MonoBehaviour', 'm_MatchWidthOrHeight')['m_MatchWidthOrHeight'] == 1

    def box(part):
        data = battle(root+'/'+part, 'RectTransform')
        assert data['m_AnchorMin'] == data['m_AnchorMax'] == data['m_Pivot'] == {'x': .5, 'y': .5}
        return [round(data[k][axis], 3) for k in ('m_AnchoredPosition', 'm_SizeDelta') for axis in 'xy']

    def image(part):
        return battle(root+'/'+part, 'MonoBehaviour', 'uilodComp')

    frame, fill, label = box('BG'), box('GoBackTime'), box('Text')
    assert frame[1] == fill[1] and frame[3] == fill[3]
    parent = battle(root, 'RectTransform')
    assert parent['m_SizeDelta']['y'] == -5.5
    center = resolution['y']/2-parent['m_AnchoredPosition']['y']
    assert image('BG')['m_Type'] == 1
    sprite = emit(image('BG'), 'return-frame.png', manifest)
    edges = sprite.m_Border
    assert edges.x == edges.z == 3 and edges.y == edges.w == 4
    title = battle(root+'/Text', 'MonoBehaviour', 'm_Text')
    assert title['m_Text'] == '回城' and title['m_FontData']['m_Alignment'] == 7
    color = '#' + ''.join(format(round(title['m_Color'][i]*255), '02x') for i in 'rgb')

    bar = image('GoBackTime')
    assert (bar['m_Type'], bar['m_FillMethod'], bar['m_FillOrigin']) == (3, 0, 0)
    objects = UnityPy.load(records[RETURN]).objects
    icon, = (o for o in objects if o.type.name == 'Sprite')
    texture, = (o for o in objects if o.type.name == 'Texture2D')
    assert icon.path_id == bar['m_Sprite']['m_PathID']
    icon, tex = icon.read(), texture.read()
    assert icon.m_RD.texture.path_id == texture.path_id
    assert tex.m_Name == icon.m_Name == 'Battle_BackBar'
    assert bar['uilodComp']['sourceImagePath'].endswith('/'+tex.m_Name+'.png')
    w, h = tex.m_Width, tex.m_Height
    assert [w, h] == fill[2:] == [icon.m_Rect.width, icon.m_Rect.height]
    assert tex.m_TextureFormat == 47 and tex.m_StreamData.size == len(records[RETURN_PIXELS]) == w*h
    pixels = texture2ddecoder.decode_etc2a8(records[RETURN_PIXELS], w, h)
    strip = Image.frombytes('RGBA', (w, h), pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    file = out/'return-fill.png'
    if check:
        with Image.open(file) as actual:
            assert actual.size == strip.size and actual.convert('RGBA').tobytes() == strip.tobytes(), file
    else:
        strip.save(file)
    if manifest is not None:
        manifest[file.name] = dict(key=RETURN_PIXELS, sha256=sha256(records[RETURN_PIXELS]).hexdigest(),
                                   match='visual', texture=tex.m_Name)
    return dict(height=resolution['y'], center=center, frame=frame, fill=fill, label=label,
                size=title['m_FontData']['m_FontSize'], color=color)


def export_info(apk, check, manifest=None):
    keys = {BATTLE, RETURN, RETURN_PIXELS, ALLY, INFO, CONVENIENCE, SCHEMAS, ATLAS, PIXELS, SETTINGS, SETTING_PIXELS, COMMON, TEXTURE}
    packages = {'0': keys, LANGUAGE: {ENGLISH}}
    records = package_records(packages, apk)
    schemas = {key: bytes(data) for key, data in values(records[SCHEMAS])}
    one = lookup(records, INFO, schemas)
    common = atlas_sprites(records, check, COMMON, TEXTURE)
    options = settings(one, records[ENGLISH], common)
    sample_art(one, atlas_sprites(records, check, SETTINGS, SETTING_PIXELS))
    battle = lookup(records, BATTLE, schemas)
    emit = atlas_sprites(records, check)
    button = 'Form_Battle/Center/PVPTopRightPanel/panelTopRight/SignalPanel/Button_AutoMsg'
    assert battle(button, 'MonoBehaviour', 'm_onClickEventID')['m_onClickEventID'] == 80451
    assert battle(button, 'RectTransform')['m_SizeDelta'] == {'x': 48, 'y': 48}
    signal = button+'/IconNode/'
    # Verify the scoreboard badges against the actual quick-message nodes.
    if check:
        names = dict(flash='shanxian', smite='chengji', heal='zhiliao', execute='zhongjie',
                     sprint='jipao', stun='xuanyun', frenzy='kuangbao', intimidate='ruohua',
                     disrupt='ganrao', cleanse='jinghua')
        for name, suffix in names.items():
            emit(battle(signal+'Type_NoSkill_'+suffix, 'MonoBehaviour', 'uilodComp'), 'report-'+name+'.png')
        emit(battle(signal+'Type_NoUniqueSkill', 'MonoBehaviour', 'uilodComp'), 'report-ultimate.png')
    # These are the three defensive equipment controls. Two have the same
    # saved sprite and the third uses Smite. Show shop art in the browser.
    for key, badge in [('huiyue', 'mingdao'), ('yueshen', 'mingdao'), ('mingdao', 'chengji')]:
        path = signal+'Type_NoSkill_'+key
        assert battle(path, 'RectTransform')['m_SizeDelta'] == {'x': 38, 'y': 38}
        lod = battle(path, 'MonoBehaviour', 'uilodComp')['uilodComp']
        assert lod['sourceImagePath'].endswith('/Battle_AutoMsg_NoSkill_'+badge+'.png')
    smite = battle(signal+'Type_PunishSkillCoolDown', 'MonoBehaviour', 'uilodComp')
    assert smite['uilodComp']['sourceImagePath'].endswith('/Battle_AutoMsg_PunishmentCooldown.png')
    emit(smite, 'signal-smite-cooldown.png', manifest)
    # The disappearance and brush controls reuse the regular field markers.
    for key, sprite, name in [('Disappear', 'Signal_Icon_XianShangXiaoShi2', 'missing'),
                              ('EnemyHide', 'Battle_AutoMsg_EnemyInGrass', 'brush'),
                              ('EnterArea', 'Battle_AutoMsg_EnemyEnterArea', 'invade')]:
        path = signal+'Type_'+key
        assert battle(path, 'RectTransform')['m_SizeDelta'] == {'x': 38, 'y': 38}
        badge = battle(path, 'MonoBehaviour', 'uilodComp')
        assert badge['uilodComp']['sourceImagePath'].endswith('/'+sprite+'.png')
        if check or name == 'invade':
            emit(badge, 'signal-'+name+'.png', manifest)
    recall = recall_art(records, battle, emit, check, manifest)
    panel = target_art(battle, emit)
    ally = teammate_art(battle, lookup(records, ALLY, schemas), emit, manifest)
    options['scoreGesture'] = score_controls(lookup(records, CONVENIENCE, schemas), battle, records[ENGLISH], emit, common)
    fps = 'Form_Battle/Center/PVPTopRightPanel/FPSAndLag/FPSText'
    assert battle(fps, 'MonoBehaviour', 'm_Text')['m_Text'] == 'FPS :60'
    sources = {key: sha256(records[key]).hexdigest() for key in sorted(records)}
    file = out/'battle-info.js'
    body = '// Extracted by tools/battle_info.py from 12.1.1.10. Panel dimensions in prefab units.\n'
    for name, data in [('infoControls', options), ('infoPanel', panel), ('allyPanel', ally), ('recallPanel', recall),
                       ('infoSources', sources)]:
        body += 'export const '+name+'='+json.dumps(data, separators=(',', ':'))+'\n'
    if check:
        assert file.read_text() == body, f'Stale {file}'
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_info(args.apk, args.check)
    print('Verified the battle info settings, score and menu gestures, preview art, quick reports, defensive item controls, scouting and Smite signals, teammate portraits, Recall bar and target panel')
