"""Extract the two card entrances, VS reveal and skill hint from 12.1.1.10."""
import json
from struct import unpack_from
from ban_pick import atlas_sheet
from loading_cheer import export_cheer, export_opening_cheer
from export import UnityPy, decode, out, source


def prefab(key, name, group='loading'):
    data = source(group+'/'+name, key)
    objects = list(UnityPy.load(data).objects)
    names = {o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    assert name in names.values()
    transforms = {o.path_id:o.read() for o in objects if o.type.name=='RectTransform'}
    root, = [i for i,r in transforms.items() if names[r.m_GameObject.path_id]==name]
    rects = {names[r.m_GameObject.path_id]:r.m_SizeDelta for i,r in transforms.items()
             if i==root or r.m_Father.path_id==root}
    owners, colors = {}, {}
    for o in objects:
        if o.type.name=='Animation':
            component = o.read(check_read=False)
            node = names[component.m_GameObject.path_id]
            owners[node] = [a.path_id for a in component.m_Animations]

        # Both SelSkill and exSkill use this Image component and tint.
        if o.type.name=='MonoBehaviour':
            raw = o.get_raw_data()
            node=names.get(unpack_from('<q',raw,4)[0])
            if (node=='IconFrame' and b'PVPLoading_Bg_skillFrameBg.png' in raw or
                    node=='Txt_LoadingPct' and len(raw)==172 or
                    node=='Bg-3' and b'Global_Frame_JianBianMask4.png' in raw):
                colors.setdefault(node,[]).append(unpack_from('<4f',raw,44))

    def curves(owner, title, file, rate):
        raw = source(group+'/'+title, file)
        obj, = [o for o in UnityPy.load(raw).objects if o.type.name=='AnimationClip']
        assert obj.path_id in owners[owner]
        header = obj.get_raw_data()
        assert header[4:4+header[0]].decode()==title
        clip = decode(raw[obj.byte_start-144:], {}, ui=True)
        assert clip['rate']==rate
        result, j = {}, 0
        for path, kind in clip['tracks']:
            if kind=='scalar':
                result[path] = [row[j] for row in clip['rows']]
            elif kind=='scale':
                result[path,'scaleX'] = [row[j] for row in clip['rows']]
                result[path,'scaleY'] = [row[j+1] for row in clip['rows']]
            j += dict(scalar=1, quaternion=4).get(kind,3)
        assert j==len(clip['rows'][0])
        return result
    return data, rects, curves, colors


def export_loading():
    main, rects, curves, _ = prefab('897e0094bb01f09e','Form_Loading')
    detail, _, popup, _ = prefab('288cc0d27abf5b6d','Form_LoadingHeroSkillHintDetail')
    motion = dict(rate=60, vsRate=30,percent={},shade={})
    cards = {}
    for team, key in [('Blue','fba614f6c996151c'),('Red','f3b8a583c1e72350')]:
        name = 'LoadingItem'+team
        cards[team], sizes, card, colors = prefab(key,name)
        def color(node):
            tint, = set(colors[node])
            assert tint[3]==1
            return '#%02x%02x%02x'%tuple(round(v*255) for v in tint[:3])
        assert len(colors['IconFrame'])==2
        motion['percent'][team.lower()]=color('Txt_LoadingPct')
        motion['shade'][team.lower()]=color('Bg-3')
        tint = color('IconFrame')
        shared_tint = motion.setdefault('spellTint',tint)
        assert shared_tint==tint
        assert sizes[name].y==rects['UpPanel'].y==rects['DownPanel'].y==312
        motion['height'] = sizes[name].y
        clip = card(name,'UX_Form_Loading_'+name+'_Fadein_01',
                    '28d5374b7a0b8e2d' if team=='Blue' else 'd31872fde1ef251b',60)
        motion[team.lower()] = clip['','m_AnchoredPosition.y']
        shared_alpha = motion.setdefault('alpha',clip['','m_Alpha'])
        assert shared_alpha==clip['','m_Alpha']
    # Normal 5v5 and Ban/Pick use the same 24-frame reveal.
    for title, key in [('55Loading_FaderIn','e6f98f52747931eb'),('BPLoading_FaderIn','bcede3726e42e013')]:
        alpha = curves('Form_Loading',title,key,30)['Panel_Bg/Img_VS','m_Color.a']
        assert all(a==1 for a in alpha[24:])
        shared_vs = motion.setdefault('vs',alpha[:25])
        assert shared_vs==alpha[:25]

    hint = curves('Img_Tiao','UX_Form_Loading_Img_Tiao_Fadein','13a92e46e1faf2ae',60)
    assert hint['HeroTipsHint/Image','m_Color.a']==hint['HeroTipsHint/TouXiangKuang','m_Color.a']
    motion['hint'] = {key:hint['HeroTipsHint/'+path,prop] for key,path,prop in [
        ('scale','Bg','scaleX'),('alpha','Bg/Bg','m_Alpha'),('portrait','Image','m_Color.a'),
        ('toggle','Button','m_Alpha'),('label','Text','m_Alpha')]}
    panel = popup('Form_LoadingHeroSkillHintDetail','UX_Form_LoadingHeroSkillHintDetail_Fadein_01',
                  '9aa4b4ea08d073de',60)
    motion['detail'] = {node:dict(x=panel[node,'scaleX'],y=panel[node,'scaleY'],
                                  alpha=panel[node+'/'+node,prop])
                        for node,prop in [('Bg','m_Alpha'),('ContentImg','m_Color.a')]}
    (out/'loading-motion.js').write_text('export const loadingMotion='+json.dumps(motion,separators=(',',':'))+'\n')

    sheet = atlas_sheet('loading','67d271c0d5b27b07','ab21189399c335fd',
                        '011_Loading_GroupCommon_Atlas_LOD3',1024,512)
    export_cheer(main,sheet)
    export_opening_cheer()
    common = atlas_sheet('loading/common','7c553261ee791e02','64e7ea83760ecd5e',
                         '904_Common_GroupCommon_Atlas_LOD2',2048,2048)
    for team, data in cards.items():
        for image, packed in [('PVPLoading_Bg'+team,'PPVLoaidng_gB'+team),
                              ('PVPLoading_frameCard_2','PPVLoaidng_rfameaCrd_2'),
                              ('PVPLoading_Bg_skillFrameBg','PPVLoaidng_gB_sklilFrmaeBg')]:
            assert (image+'.png').encode() in data and packed.encode() in data
        sheet('loading-edge-'+team.lower()+'.png','PPVLoaidng_gB'+team,36,36,asset='PVPLoading_Bg'+team)
    sheet('loading-card.png','PPVLoaidng_rfameaCrd_2',34,34,asset='PVPLoading_frameCard_2')
    for file,atlas,asset,packed,w,h in [
        ('mine',sheet,'PVPLoading_MineNameBg','PPVLoaidng_iMneNmaeBg',68,22),
        ('shade',common,'Global_Frame_JianBianMask4','GolbalF_ram_eJiaBnianaMsk4',4,42),
        ('normal',sheet,'Loading_Bg_Normal','Laodin_gBg_oNrmal',144,109)]:
        for raw in cards.values():
            assert (asset+'.png').encode() in raw and packed.encode() in raw
        atlas('loading-'+file+'.png',packed,w,h,asset=asset)
    common('loading-spell.png','PPVLoaidng_gB_sklilFrmaeBg',40,40,asset='PVPLoading_Bg_skillFrameBg')
    for file, owner, atlas, name, packed, w, h in [
        ('open',main,sheet,'Global_Btn_OpenBtn','GolbalB_tn_pOenBnt',40,40),
        ('close',main,sheet,'Global_Btn_CloseBtn','GolbalB_tn_lCosetBn',40,40),
        ('tip',detail,sheet,'Global_Img_QiPaoSanJiao2','GolbalI_mg_iQPaoaSnJioa2',19,10),
        ('frame',main,common,'Global_Frame_TouXiangKuang','GolbalF_ram_eTouiXanguKang',8,8),
        ('bar',main,common,'Global_Frame_JianBian2','GolbalF_ram_eJiaBnian2',100,10),
        ('panel',detail,common,'Global_Frame_QiPao4','GolbalF_ram_eQiPoa4',8,8),
    ]:
        assert (name+'.png').encode() in owner and packed.encode() in owner
        atlas('loading-'+file+'.png',packed,w,h,asset=name)
