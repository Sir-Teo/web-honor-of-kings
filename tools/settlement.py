"""Extract results and history titles, TotalScore, team strips and motion."""
import json
from struct import pack
from export import Image, UnityPy, out, source, sources, texture2ddecoder
from motion import decode
from profit import export_profit


def export_settlement():
    score = source('settlement/score', '1d180e026fce77ae')
    menu = source('settlement/menu', '0d39b09ebfc786c5')
    for filename, suffix, texture, stream, size, prefab in [
        ('victory', 'Img_victory', 'e16db8e4138d219a', '2bd2aa4d19671eca', (222,46), 'f285b9bd20e6ba6c'),
        ('defeat', 'Img_ShiBai', 'f89109d6ea990e83', '567af04f447c2d49', (222,46), '1964cd3ceb5a46f2'),
        ('score-center', 'Img_Bule', '82c5825a9009db0a', 'd7b93bf9a5f2712c', (360,112), score),
        ('score-blue', 'Effect_T2', '54605274c65c2806', '274010bd958235d8', (304,72), score),
        ('score-red', 'Effect_T1', '64b87221f695d185', 'fb330ac0c94b19eb', (304,72), score),
        ('board-blue', 'Bg_ListMenuBlue', '7c99d04cae8e35b4', '8214fc6d904c08fb', (344,32), menu),
        ('board-red', 'Bg_ListMenuRed', '4e9140b01c393e9d', 'a53dbcc257d465a0', (344,32), menu),
    ]:
        prefix = 'settlement/'+filename
        localized = isinstance(prefab, str)
        package = '2000000000' if localized else '0'
        if localized:
            prefab = source(prefix+'/prefab', prefab, package)
        data = source(prefix+'/texture', texture, package)
        objects = list(UnityPy.load(data).objects)
        sprite, = [o for o in objects if o.type.name=='Sprite']
        assert pack('<q', sprite.path_id) in prefab
        tex, = [o.read() for o in objects if o.type.name=='Texture2D']
        assert tex.m_Name=='BattleSettle_'+suffix
        assert (tex.m_Width,tex.m_Height)==size and tex.m_TextureFormat==(4 if localized else 47)
        name = filename+'.png'
        raw = source(name, stream, package)
        assert len(raw)==tex.m_CompleteImageSize
        sources[name]['match']='visual'
        if not localized:
            raw = texture2ddecoder.decode_etc2a8(raw,*size)
        image = Image.frombytes('RGBA',size,raw,'raw','RGBA' if localized else 'BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
    export_report_motion()
    export_highlight()
    export_profit()


def export_highlight():
    from UnityPy.export.Texture2DConverter import astc
    form = source('settlement/form', '800cdc45921fb6f5')
    objects = list(UnityPy.load(source('settlement/highlight-texture','7594318787a11df4')).objects)
    sprite, = [o for o in objects if o.type.name == 'Sprite']
    tex, = [o.read() for o in objects if o.type.name == 'Texture2D']
    assert pack('<q', sprite.path_id) in form and b'HighlightFrame' in form
    assert tex.m_Name == sprite.read(check_read=False).m_Name == 'HighlightBg_2'
    assert (tex.m_Width, tex.m_Height, tex.m_TextureFormat) == (351,35,50)
    raw = source('highlight.png','2b0e7d12194dfc62')
    assert len(raw) == tex.m_CompleteImageSize
    sources['highlight.png'].update(match='visual',sprite=tex.m_Name,form='settlement/form')
    astc(raw,351,35,(6,6)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'highlight.png')

    clip = report_clip('highlight','4de539593f086b73',
                       'UX_Form_PvpNewSettlement_HighlightFrame_Fadein_01',18)
    for prop in ('scale','m_Color.a','m_AnchoredPosition.y'):
        assert clip['icon1',prop] == clip['icon2',prop]
    motion = dict(size=34, rate=60, x=[clip[k,'m_AnchoredPosition.x'] for k in ('icon1','icon2')],
                  y=clip['icon1','m_AnchoredPosition.y'], scale=clip['icon1','scale'],
                  alpha=clip['icon1','m_Color.a'], bg=clip['bg','m_Alpha'], text=clip['text','m_Alpha'])
    # History references another copy of the ribbon. Its shared icon
    # parent has a left-center pivot and moves horizontally as one unit.
    history = source('settlement/history-form','e3209ac4d10b58a0')
    assert pack('<q',1048148439032259284) in history and b'HighlightBg_2.png' in history
    assert pack('<q',6276848520591083687) in history
    assert source('settlement/history-ribbon','e20b1df830ba1d4e') == raw
    saved = report_clip('history-highlight','194978366bc9d28e',
                        'UX_Form_History_Detail_Info_Highlight_Fadein_01',18)
    for node in ('root/icon/icon1','root/icon/icon2','nullRoot'):
        assert saved[node,'m_Color.a'] == motion['alpha']
    assert saved['root/des','m_Alpha'] == motion['text']
    assert saved['root/bg','m_Color.a'] == motion['bg']
    motion['history'] = dict(x=saved['root/icon','m_AnchoredPosition.x'],scale=saved['root/icon','scale'])
    (out/'highlight.js').write_text('export const highlightMotion='+json.dumps(motion,separators=(',',':'))+'\n')


def report_clip(label, key, name, frames):
    data = source('settlement/'+label, key)
    clip, = [o for o in UnityPy.load(data).objects if o.type.name == 'AnimationClip']
    raw = clip.get_raw_data()
    assert raw.startswith(pack('<I',len(name))+name.encode())
    tracks = decode(bytes(144)+raw, {}, ui=True)
    assert tracks['rate'] == 60 and len(tracks['rows']) == frames
    channels = {}
    column = 0
    for node, prop in tracks['tracks']:
        values = [row[column] for row in tracks['rows']]
        if prop == 'scalar':
            channels[node] = values
            column += 1
        else:
            assert prop == 'scale'
            assert all(row[column:column+3] == [row[column]]*3 for row in tracks['rows'])
            channels[node, prop] = values
            column += 3
    assert column == len(tracks['rows'][0])
    return channels


def export_report_motion():
    data = {}
    for history in (False, True):
        if history:
            panel = 'pnlContainer/Panel/'
            controls = 'FuncContainer/Panel/'
            prefix = 'UX_Form_History_Detail_Info_'
            slide = report_clip('history', '13f10ab6a146c925', prefix+'Center_Fadein_01', 51)
            badge = report_clip('history-mvp', '2ca80db2feeef9ec', prefix+'MvpGroup_Fadein_01', 17)
        else:
            panel = 'NormalRoot/'
            controls = 'FuncRoot/FuncRoot/'
            slide = report_clip('results', '265ddc9fb4e34cc8', 'PvpNewSettlement_In', 209)
            badge = report_clip('results-mvp', '9ac632cdc8e2715f',
                                'UX_Form_PvpNewSettlement_Detail_Info_MvpGroup_Fadein_01', 15)
        def opacity(path):
            values = slide[path, 'm_Alpha']
            assert min(values) == values[0] == 0 and max(values) == values[-1] == 1
            # Omit the steady tail after the last sample that changes.
            return values[:max(i for i,v in enumerate(values) if v != 1)+2]
        def team(side):
            base = panel+side+'PlayerPanel/'
            path = base+side+'PlayerList/ScrollRect/Content/ContentContainer/ListElement_'
            return dict(menu=opacity(base+'OverviewMenu'),
                        rows=[opacity(path+str(i)) for i in range(5)])
        # The left and right lists reveal in pairs, even on stacked screens.
        result = team('Left')
        assert result == team('Right')
        result.update(score=opacity(panel+'TotalScore'),
                      tabs=opacity('FuncButtonGrid' if history else controls+'FuncButtonGrid'),
                      buttons=opacity(controls+'ButtonGrid_RightDown'),
                      mvp=badge['MvpIcon','m_Color.a'],
                      lane=badge['BranchIcon','m_Color.a'])
        if history:
            assert result['score'] == opacity(panel+'WinLoseTitle')
            result['rise'] = slide[panel+'TotalScore','m_AnchoredPosition.y'][:16]
            result['badgeY'] = badge['','m_AnchoredPosition.y']
        else:
            result['scale'] = badge['MvpIcon','scale']
        data['history' if history else 'results'] = result
    (out/'report-motion.js').write_text('export const reportMotion='+json.dumps(data,separators=(',',':'))+'\n')
