"""Hero selection art from the 12.1.1.10 normal and Ban/Pick forms."""
import struct
from export import Image, UnityPy, out, source, sources, texture2ddecoder

def atlas_sheet(prefix,atlas,pixels,name,w,h):
    objects=list(UnityPy.load(source(prefix+'/atlas',atlas)).objects)
    record,=[o for o in objects if o.type.name=='Texture2D']
    texture=record.read()
    assert texture.m_Name==name
    assert (texture.m_Width,texture.m_Height,texture.m_TextureFormat)==(w,h,47)
    raw=source(prefix+'/pixels',pixels)
    sources[prefix+'/pixels']['match']='visual'
    assert len(raw)==texture.m_CompleteImageSize
    rgba=texture2ddecoder.decode_etc2a8(raw,w,h)
    sheet=Image.frombytes('RGBA',(w,h),rgba,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    sprites={}
    for o in objects:
        if o.type.name=='Sprite':
            s=o.read()
            if s.m_RD.texture.path_id==record.path_id:
                sprites[s.m_Name]=s
    def extract(file,sprite,width,height,**extra):
        s=sprites[sprite]
        r=s.m_Rect
        assert (r.width,r.height)==(width,height)
        if 'border' in extra:
            b=s.m_Border
            assert [b.x,b.y,b.z,b.w]==extra['border']
        x,y=int(r.x),sheet.height-int(r.y)-height
        rect=(x,y,x+width,y+height)
        sheet.crop(rect).save(out/file)
        sources[file]=dict(atlas=prefix+'/pixels',rect=rect,sprite=sprite,**extra)
    return extract

def export_selection(hero_sheet):
    form=source('hero-select/form','21b58007d34f8c28')
    objects=list(UnityPy.load(form).objects)
    names={o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    assert 'Form_HeroSelectNormal' in names.values()
    images=[]
    for o in objects:
        if o.type.name=='MonoBehaviour':
            raw=o.get_raw_data()
            images.append((names[struct.unpack_from('<q',raw,4)[0]],raw))
    atlas='904_Common_GroupCommon_Atlas_LOD2'
    common=atlas_sheet('hero-select','7c553261ee791e02','64e7ea83760ecd5e',atlas,2048,2048)
    def image(control,sprite,texture):
        # Require the complete serialized sprite name. Several gradients
        # share the same prefix but have very different alpha profiles.
        field=struct.pack('<I',len(sprite))+sprite.encode()
        raw,=[raw for n,raw in images if n==control and field in raw and texture.encode() in raw]
        return raw
    for key,control,sprite,w,h in [
        ('confirm','btnConfirm','GolbalB_tn_vL1Yellow',140,56),
        ('skill','skillFrame','CmomonB_g_sikllFarmeB1g',60,60),
        ('active','skillFrame_Select','GolbalI_mg_eSlect',110,110),
        ('setup','CustomDefineOverviewBtn','GolbalB_tn_vL4Bleu',40,40),
        ('down','JianTou','GolbalI_mg_iXaLaiJanTuo',16,10),
        ('frame','headFrame','CmomonF_ram_eHerBogFrmae',16,16),
        ('expand','btnOpenFullHeroPanel','GolbalB_tn_rEDuotBnBg_ext',40,70),
        ('arrow','Img_Arrow','GolbalB_tn_iJanTuo4',60,72),
        ('self','SelfBg','HreoSeelct_eSlfBg',51,51),
        ('swap','ExchangeBtn','CmomonB_tn_xEchagneBtn',58,58),
        ('help','Image','HreoSeelct_cIon_eWnhao',18,18)
    ]:
        sheet=hero_sheet if key in ('help','self') else common
        texture='010_HeroSelect_GroupCommon_Atlas_LOD3' if sheet is hero_sheet else atlas
        image(control,sprite,texture)
        sheet('select-'+key+'.png',sprite,w,h,control=control,form='hero-select/form')
    sprite='GolbalF_ram_eJiaBnian2'
    colors={}
    for side in ('Blue','Red'):
        raw=image(side,sprite,atlas)
        colors[side]=[round(x*255) for x in struct.unpack_from('<4f',raw,44)]
    common('select-camp.png',sprite,100,10,control='CampColor',form='hero-select/form',colors=colors)
    export_hero_list(common,objects,images)
    export_overview(common)
    export_wanted(common)
    export_ban_presets(common,hero_sheet)
    export_lane_swap(form,common)
    export_player_info(common,hero_sheet)
    export_select_chat(common)


def export_select_chat(common):
    """Both team selection forms use the same text and history tabs."""
    forms=[]
    controls=[
        ('img_template','Ico_WenBen','quick',24,23),
        ('img_history','Ico_History','history',24,23),
        ('TextSendBtn/Image','Common_Img_Send','send',21,22),
        ('imgSelected (1)','Global_Frame_SelectBg3','tab',193,140),
        ('ListView/Bg','Global_Img_QiPaoSanJiao','tail',20,12)
    ]
    for variant,key,size in [('BanPick','905d43d28283ae89',(415,545)),('Normal','b3cc0e0c01589654',(400,504))]:
        label='ban-chat/form' if variant=='BanPick' else 'ban-chat/normal'
        forms.append(label)
        objects=list(UnityPy.load(source(label,key)).objects)
        names={o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
        rects={o.path_id:o.read() for o in objects if o.type.name=='RectTransform'}
        def path(r):
            parent=r.m_Father.path_id
            return (path(rects[parent])+'/' if parent else '')+names[r.m_GameObject.path_id]
        paths={r.m_GameObject.path_id:path(r) for r in rects.values()}
        root='Form_SelectChat_'+variant+'/Center/'
        sizes={paths[r.m_GameObject.path_id]:(round(r.m_SizeDelta.x),round(r.m_SizeDelta.y)) for r in rects.values()}
        assert sizes[root+'chatTools/node']==size
        assert sizes[root+'chatTools/TextSendBtn']==(64,48)
        assert all(sizes[root+'bubble_node/bubble'+str(i)]==(240,108) for i in range(5))
        images=[o.get_raw_data() for o in objects if o.type.name=='MonoBehaviour']
        for node,sprite,*_ in controls:
            atlas=b'904_Common_GroupCommon_Atlas_LOD2' if sprite.startswith('Global') else b'016_Chat_GroupCommon_Atlas_LOD3'
            assert any(paths.get(struct.unpack_from('<q',b,4)[0],'').endswith('/'+node)
                       and (sprite+'.png').encode() in b and atlas in b for b in images),node
    chat=atlas_sheet('ban-chat','1983ffe5eb347694','4be6eb31b994b24c','016_Chat_GroupCommon_Atlas_LOD3',1024,512)
    for node,sprite,key,w,h in controls:
        sheet=common if sprite.startswith('Global') else chat
        sheet('select-chat-'+key+'.png',sprite if sheet==chat else {
            'tab':'GolbalF_ram_eSelcetBg3','tail':'GolbalI_mg_iQPaoaSnJioa'
        }[key],w,h,forms=forms,control=node)


def export_player_info(common,hero_sheet):
    """Player record, highlights, current year and the bubble beside slot one."""
    import json
    from loading import prefab
    form='Form_HeroSelect_PlayerInfo_Normal'
    raw,_,curves,_=prefab('45544a4e37164cd5',form,'player-record')
    objects=list(UnityPy.load(raw).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    rects=[o.read() for o in objects if o.type.name=='RectTransform']
    sizes={names[r.m_GameObject.path_id]:(round(r.m_SizeDelta.x),round(r.m_SizeDelta.y)) for r in rects}
    assert sizes['Pnl_Tips']==(310,340)
    assert sizes['Record']==sizes['HighLight']==(155,40) and sizes['CurYear']==(103,40)
    assert sizes['listJobName']==sizes['listRecentBattleCount']==sizes['listTotalBattleCount']==(90,30)
    controls=[]
    for o in objects:
        if o.type.name=='MonoBehaviour':
            b=o.get_raw_data()
            controls.append((names[struct.unpack_from('<q',b,4)[0]],b))
    for key,node,sprite,w,h,border,sheet in [
        ('panel','Bg1','GolbalF_ram_eQiPoa1_ext',116,40,[76,31,37,6],common),
        ('title','Bg2','HreoSeelct_hCaKa_nBg2',30,20,[14,11,14,3],hero_sheet),
        ('row','TitleList','HreoSeelct_hCaKa_nBg3',30,2,[0,1,0,0],hero_sheet),
        ('tab','Select','GolbalF_ram_eSelcetBg_ext',68,54,[5,9,7,2],common),
        ('empty','Image','GolbalI_conT_anHoa',140,158,[0,0,0,0],common)
    ]:
        atlas=b'904_Common_GroupCommon_Atlas_LOD2' if sheet is common else b'010_HeroSelect_GroupCommon_Atlas_LOD3'
        field=struct.pack('<I',len(sprite))+sprite.encode()
        assert any(n==node and field in b and atlas in b for n,b in controls),node
        sheet('record-'+key+'.png',sprite,w,h,border=border,control=node,form='player-record/'+form)
    clip=curves('bubbleInfo','Bubble_Left_Layer1','f6ffa94564bc5e47',60)
    path='HeroGroup/Pnl_Tips'
    x,alpha=clip[path,'m_AnchoredPosition.x'],clip[path,'m_Alpha']
    assert len(x)==len(alpha)==22 and alpha[0]==0 and alpha[-1]==1
    motion=dict(rate=60,width=sizes['Pnl_Tips'][0],frames=[[round(a-x[-1],5),b] for a,b in zip(x,alpha)])
    (out/'record-motion.js').write_text('export const recordMotion='+json.dumps(motion,separators=(',',':'))+'\n')


def export_lane_swap(form,common):
    """Normal selection and Draft load the same NewFormPart swap popup."""
    from loading import prefab
    assert b'010_HeroSelect/NewFormPart/PanelSwapBranch' in form
    info=source('hero-select/player-info','45544a4e37164cd5')
    assert b'Form_HeroSelect_PlayerInfo_Normal' in info
    assert b'switchBranchBtn' in info and b'CmomonB_tn_xEchagneBtn' in info
    raw,rects,_,_=prefab('3a922ba9e8c2d66b','PanelSwapBranch','ban-pick')
    assert 'Swap' in rects and 'Btns' in rects
    objects=list(UnityPy.load(raw).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    transforms=(o.read() for o in objects if o.type.name=='RectTransform')
    sizes={names[t.m_GameObject.path_id]:t.m_SizeDelta for t in transforms}
    assert sizes['BranchItemCell1'].x==sizes['BranchItemCell2'].x==80
    images=[o.get_raw_data() for o in objects if o.type.name=='MonoBehaviour']
    for key,sprite,w,h,border,controls in [
        ('panel','GolbalF_ram_eQiPoa5',116,40,[75,30,37,6],['PanelSwapBranch']),
        ('button','GolbalB_tn_vL3Bleu',80,40,[6,34,6,4],['btnConfirmSwap','btnConfirmSwapCanel'])
    ]:
        matches={names[struct.unpack_from('<q',d,4)[0]] for d in images
                 if sprite.encode() in d and b'904_Common_GroupCommon_Atlas_LOD2' in d}
        assert set(controls)<=matches
        common('lane-swap-'+key+'.png',sprite,w,h,border=border,
               form='ban-pick/PanelSwapBranch',controls=controls)


def export_hero_list(common,objects,images):
    """The normal draft uses a separate, reusable portrait cell in the left scroll view."""
    def rects(items):
        names={o.path_id:o.read().m_Name for o in items if o.type.name=='GameObject'}
        transforms=(o.read() for o in items if o.type.name=='RectTransform')
        return {names[t.m_GameObject.path_id]:t for t in transforms}
    normal=rects(objects)
    host=normal['ListHostHeroInfo']
    assert host.m_AnchorMax.x==0 and normal['ListTeamHeroInfo'].m_AnchorMax.x==1
    listing,=[raw for n,raw in images if n=='ListHostHeroInfo' and b'/010_HeroSelect/FormPart/ListElement.prefab' in raw]
    gap=struct.unpack_from('<2f',listing,76)
    assert gap==(5,7)
    form='hero-select/list-cell'
    elements=list(UnityPy.load(source(form,'ff99b7934d3c4d15')).objects)
    cell=rects(elements)
    def size(node):
        s=cell[node].m_SizeDelta
        return [int(s.x),int(s.y)]
    assert size('ListElement')==[123,138] and size('imageIcon')==size('headFrame')==[100,100]
    assert size('selectImg')==[124,126] and size('Proficiency')==[27,24]
    width=round(host.m_SizeDelta.x+host.m_AnchoredPosition.x)
    assert width==256 and width//(size('ListElement')[0]+gap[0])==2
    sources[form].update(width=width,cell=size('ListElement'),gap=list(map(int,gap)),icon=size('imageIcon'))
    sprite='HreoSeelct_rFameH_eroeSlecFtrame'
    components=(o.get_raw_data() for o in elements if o.type.name=='MonoBehaviour')
    assert any(struct.unpack_from('<q',raw,4)[0]==cell['selectImg'].m_GameObject.path_id
               and sprite.encode() in raw and b'904_Common_GroupCommon_Atlas_LOD2' in raw for raw in components)
    common('select-hero.png',sprite,50,50,control='selectImg',form=form)


def export_overview(common):
    form = 'overview/form'
    objects = list(UnityPy.load(source(form, '6e8bab5afc0dea54')).objects)
    names = {o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    assert 'Form_Hero_Overview' in names.values()
    images = []
    for obj in objects:
        if obj.type.name=='RectTransform':
            transform = obj.read()
            if names[transform.m_GameObject.path_id]=='heroItem':
                size = transform.m_SizeDelta
                assert (size.x, size.y)==(180,280)
                sources[form]['card'] = [180,280]
        elif obj.type.name=='MonoBehaviour':
            raw = obj.get_raw_data()
            images.append((names[struct.unpack_from('<q',raw,4)[0]],raw))
    assert 'card' in sources[form]
    # The form references LOD2. The packaged HeroInfo sheet is LOD3,
    # so resolve by sprite name and scale to the control bounds in CSS.
    info = atlas_sheet('overview','12747b8280ba4b57','ea4fb766386aa4b4',
                       '046_HeroInfo_GroupCommon_Atlas_LOD3',1024,512)
    for key,control,sprite,w,h,sheet in [
        ('shade','heroNameBg','Igm_BgH_ero',180,144,info),
        ('filigree','Img_HuaWen','HreoInof_Im_gHuaeWn',126,47,info),
        ('line','heroNameBg','Lnie_B1g',12,2,info),
        ('back','Button_Close','GolbalB_tn_eRturBntn',144,80,common),
        ('frame','FrameBg','GolbalF_ram_eComomnFrmaeBg',12,12,common),
        ('selected','Img_SelectBg','SaesonaPss_eLft_eSlecetd2',15,84,common),
    ]:
        atlas = '046_HeroInfo' if sheet is info else '904_Common'
        ref = struct.pack('<I',len(sprite))+sprite.encode()
        assert any(n==control and ref in raw and (atlas+'_GroupCommon_Atlas_LOD2').encode() in raw
                   for n,raw in images), control
        sheet('overview-'+key+'.png',sprite,w,h,control=control,form=form)


def export_ban_presets(common,hero_sheet):
    # The editor and the compact list are separate prefabs. Check the
    # control and atlas references, including the exact serialized name.
    def panel(form,key,root):
        objects=list(UnityPy.load(source(form,key)).objects)
        names={o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
        assert root in names.values() and 'BanHeroList' in names.values()
        images=[]
        for obj in objects:
            if obj.type.name=='MonoBehaviour':
                raw=obj.get_raw_data()
                images.append((names[struct.unpack_from('<q',raw,4)[0]],raw))
        def export(key,control,sprite,w,h,sheet=common):
            atlas=b'904_Common_GroupCommon_Atlas_LOD2' if sheet==common else b'010_HeroSelect_GroupCommon_Atlas_LOD3'
            field=struct.pack('<I',len(sprite))+sprite.encode()
            assert sum(n==control and field in raw and atlas in raw for n,raw in images)==1,key
            sheet('ban-preset-'+key+'.png',sprite,w,h,control=control,form=form)
        return export
    editor=panel('ban-pick/presets','29d11bb35be679e8','Form_Presetting_BanHero')
    editor('cancel','Button_Cancel','GolbalB_tn_vL1Bleu',140,56)
    editor('tab','select','GolbalF_ram_eSelcetBg_ext',68,54)
    bar=panel('ban-pick/preset-list','28bf833efa6e7aea','Pnl_ChangeHero')
    bar('edit','Button','GolbalB_tn_iXuGai',58,58)
    bar('lock','Lock','GolbalI_conL_ock',46,46)
    bar('unknown','Default','HreoSeelct_cIon_nUknonwIco2n',26,26,hero_sheet)
    bar('bg','Bg','HreoSeelct_gB_HeorChosoeBg',128,8,hero_sheet)


def export_wanted(common):
    form = 'hero-select/most-used'
    objects = list(UnityPy.load(source(form, '9a38543348939ca8')).objects)
    names = {o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    assert 'Form_ChooseHeroMostUsed' in names.values()
    nodes = {o.path_id:o.read() for o in objects if o.type.name=='RectTransform'}
    def name(node):
        return names[node.m_GameObject.path_id]
    def children(node):
        return [nodes[p.path_id] for p in node.m_Children]
    group, = [node for node in nodes.values() if name(node)=='pnlHeroList']
    slots = children(group)
    assert [name(node) for node in slots] == ['head1','head2','head3']
    for node in slots:
        assert node.m_SizeDelta.x == node.m_SizeDelta.y == 70
        assert [name(child) for child in children(node)] == ['Mask','Frame','btnDel']
    controls = []
    for o in objects:
        if o.type.name=='MonoBehaviour':
            raw = o.get_raw_data()
            controls.append((names[struct.unpack_from('<q',raw,4)[0]],raw))
    for key, control, sprite, width, height, count in [
        ('empty','NoneImg','CmomonP_layreImg2',108,108,3),
        ('rim','Frame','CmomonF_ram_eTuouYan',66,66,3),
        ('remove','Img_Icon','GolbalB_tn_lCosetBn3',40,40,3),
        ('tab','select','GolbalF_ram_eSelcetBg3',193,140,1),
        ('selected','selectImg','GolbalF_ram_eSelcet',54,88,1),
        ('close','Button_Close','GolbalM_sgBxo_Bt_nCloes',46,46,1)
    ]:
        packed = struct.pack('<I',len(sprite))+sprite.encode()
        assert sum(n==control and packed in raw and b'904_Common_GroupCommon_Atlas_LOD2' in raw
                   for n,raw in controls)==count, key
        common('wanted-'+key+'.png',sprite,width,height,control=control,form=form)

def export_ban_pick():
    form=source('ban-pick/form','fef5b7fc6cba0d08')
    assert all(label.encode() in form for label in (
        'Form_HeroSelectBanPick','LeftListBan','RightListBan','btnBan','btnPick','BranchTab'))
    extract=atlas_sheet('ban-pick','1fc3f72a6db7cbc3','1f20abcaed93d90c',
                        '010_HeroSelect_GroupCommon_Atlas_LOD3',1024,512)
    for key,name,w,h in [
        ('crest','HreoSeelct_gB_BPoTpBg',146,39),
        ('frame-blue','HreoSeelct_rFameT_opB_gBluFerame',120,4),
        ('frame-red','HreoSeelct_rFameT_opB_gRedrFame',120,4),
        ('ban-blue','Bnapic_kDisbaledsipla_yBanB_ule',43,43),
        ('ban-red','Bnapic_kDisbaledsipla_yBanR_ed',43,43),
        ('lock-blue','Bnapic_kDisbaledsipla_yLoc_kBlue',17,19),
        ('lock-red','Bnapic_kDisbaledsipla_yLoc_kRed',17,19),
        ('slot-blue','HreoSeelct_aBnDipslayB_g_HaedBleu',65,65),
        ('slot-red','HreoSeelct_aBnDipslayB_g_HaedRed',65,65),
        ('vs','HreoSeelct_cIon_SV',41,28),
        ('empty','HreoSeelct_cIon_oNbody',42,42),
        ('ready','HreoSeelct_cIon_lBueRaedy_1',30,25)
    ]:
        if key.startswith('frame-') or key=='crest':
            assert name.encode() in form
        extract('bp-'+key+'.png',name,w,h)
    timer=source('ban-pick/timer','48f65e9b1a3908ed')
    t,=[o.read() for o in UnityPy.load(timer).objects if o.type.name=='Texture2D']
    assert (t.m_Name,t.m_Width,t.m_Height,t.m_TextureFormat)==('HeroSelect_Bg_TimeBg',262,50,4)
    pixels=source('bp-time.png','bfd4d1578d23fe51')
    sources['bp-time.png']['match']='visual'
    assert len(pixels)==t.m_StreamData.size
    Image.frombytes('RGBA',(262,50),pixels).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'bp-time.png')
    export_selection(extract)
    export_ban_display(form,extract)
    export_swaps(form,extract)
    export_help_pick(form,extract)
    export_help_ban(form,extract)


def export_help_ban(form,extract):
    """Ban request and response in the draft's chat bubble."""
    from loading import prefab
    parent=source('ban-chat/form','905d43d28283ae89')
    assert b'Form_SelectChat_BanPick' in parent
    assert b'016_Chat/FormPart/ChatElementItem/bubbleElemenForBpSelect' in parent
    bubble='bubbleElemenForBpSelect'
    raw,rects,_,_=prefab('40e9f27692cf73f7',bubble,'ban-chat')
    state=rects['BpState']
    assert (state.x,state.y)==(260,108)
    assert b'btnHelpBan' in raw and b'HeroSelectBanPick_HelpBanBtnName' in raw
    atlas='016_Chat_GroupCommon_Atlas_LOD3'
    chat=atlas_sheet('ban-chat','1983ffe5eb347694','4be6eb31b994b24c',atlas,1024,512)
    elements=[o.get_raw_data() for o in UnityPy.load(raw).objects if o.type.name=='MonoBehaviour']
    for name,sprite,w,h,border in [
        ('help-ban','Chat_Btn_HelpBan',40,40,[10,10,10,10]),
        ('ban-bubble','Chat_Frame_TalkBg3',32,88,[8,57,18,15]),
        ('ban-reply','Img_Talk_bg',32,88,[7,8,16,55])
    ]:
        assert any((sprite+'.png').encode() in d and atlas.encode() in d for d in elements)
        chat('bp-'+name+'.png',sprite,w,h,border=border,form='ban-chat/'+bubble)
    button='HreoSeelct_tBn_XaioAniNu2'
    assert b'btnBan' in form and button.encode() in form
    extract('bp-ask-ban.png',button,20,20,border=[5]*4,form='ban-pick/form',control='btnBan')


def export_help_pick(form,extract):
    """Help and cancel share the same portrait strip in the allied seat."""
    assert b'010_HeroSelect/FormPart/leftTeamListElement' in form
    name='ban-pick/leftTeamListElement'
    raw=source(name,'9b939c48e9d73afa')
    objects=list(UnityPy.load(raw).objects)
    nodes={o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    rects={o.path_id:o.read() for o in objects if o.type.name=='RectTransform'}
    images={}
    for o in objects:
        if o.type.name=='MonoBehaviour':
            data=o.get_raw_data()
            if b'010_HeroSelect_GroupCommon_Atlas_LOD3' in data:
                images[struct.unpack_from('<q',data,4)[0]]=data
    icon='HreoSeelct_3V1_Bnt_HeplIcon'
    strip='HreoSeelct_tBn_BnagQinag'
    assert icon.encode() in form and b'btnPickBig' in form
    for button in ('btnHelpSelect','btnCancelHelpSelect'):
        key,=[i for i,r in rects.items() if nodes[r.m_GameObject.path_id]==button]
        r=rects[key]
        assert nodes[rects[r.m_Father.path_id].m_GameObject.path_id]=='DoHelpSelectHero'
        assert (r.m_SizeDelta.x,r.m_SizeDelta.y)==(84,24)
        assert strip.encode() in images[r.m_GameObject.path_id]
        child,=[c for c in rects.values() if c.m_Father.path_id==key and nodes[c.m_GameObject.path_id]=='Icon']
        assert (child.m_SizeDelta.x,child.m_SizeDelta.y)==(18,18)
        assert icon.encode() in images[child.m_GameObject.path_id]
    extract('bp-help-pick.png',icon,12,12,form=name,control='Icon')
    extract('bp-help-strip.png',strip,22,22,form=name,control='btnHelpSelect',border=[5,4,5,4])


def export_swaps(form,extract):
    """Two distinct trades in Form_HeroSelectBanPick, with one shared fade."""
    from export import json
    from loading import prefab
    assert b'010_HeroSelect/FormPart/PanelSwapHero' in form
    assert b'010_HeroSelect/NewFormPart/PanelSwapBranch' in form
    motion = dict(rate=60)
    for panel,key,images in [
        ('PanelSwapHero','fb848e48c91180f2',[
            ('heroes','HreoSeelct_cIon_xEchagne',29,24)]),
        ('PanelSwapBranch','3a922ba9e8c2d66b',[
            ('lanes','GolbalI_conc_haneg2',24,24),
            ('branch','GolbalF_ram_eBracnh',42,42),
            ('center','HreoSeelct_cIon_hSadign_1',11,11),
            ('line','HreoSeelct_cIon_hSadign_2',16,10),
            ('accept','GolbalB_tn_oGuGo3u',24,24),
            ('cancel','GolbalB_tn_lCosetBn11',24,24)])
    ]:
        raw,rects,curves,_=prefab(key,panel,'ban-pick')
        fade=curves(panel,'PanelSwapHero_Display','011f219473891785',motion['rate'])['','m_Alpha']
        assert motion.setdefault('fade',fade)==fade and len(fade)==47
        if panel=='PanelSwapHero':
            assert rects['heroItemCell1'].x==rects['heroItemCell2'].x==68
        objects=list(UnityPy.load(raw).objects)
        components=[o.get_raw_data() for o in objects if o.type.name=='MonoBehaviour']
        for name,sprite,w,h in images:
            field=struct.pack('<I',len(sprite))+sprite.encode()
            assert any(field in data and b'010_HeroSelect_GroupCommon_Atlas_LOD3' in data for data in components)
            extract('bp-swap-'+name+'.png',sprite,w,h,form='ban-pick/'+panel)
    (out/'swap-motion.js').write_text('export const swapMotion='+json.dumps(motion,separators=(',',':'))+'\n')


def export_ban_display(form,extract):
    from export import decode,json
    panel=source('ban-pick/display','fde30f240f1ab2b2')
    assert b'010_HeroSelect/FormPart/pnl_BanHeroDisplay' in form
    assert b'Enemy disabled' in panel and b'We disabled' in panel
    for key,sprite,width in [
        ('blue','HreoSeelct_aBnDipslayT_itlLeine',82),
        ('red','Bnapic_kDisbaledsipla_ylin_eredN_ew',81)
    ]:
        assert sprite.encode() in panel
        extract('bp-line-'+key+'.png',sprite,width,6,form='ban-pick/display')
    for name in ('HeadRed','HeadBlue','Lock_Red','Lock_Blue'):
        assert (name+'.png').encode() in panel

    # Resolve each clip through the Animation component on its owning object.
    objects=list(UnityPy.load(form).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    owners={}
    for o in objects:
        if o.type.name=='Animation':
            b=o.get_raw_data()
            owners.setdefault(names[struct.unpack_from('<q',b,4)[0]],[]).append(b)
    def curves(key,name,owner,rate):
        raw=source('ban-pick/'+name,key)
        obj,=[o for o in UnityPy.load(raw).objects if o.type.name=='AnimationClip']
        assert any(struct.pack('<q',obj.path_id) in b for b in owners[owner])
        data=obj.get_raw_data()
        assert data[4:4+data[0]].decode()==name
        clip=decode(raw[obj.byte_start-144:],{},ui=True)
        assert clip['rate']==rate
        result={}
        j=0
        for path,kind in clip['tracks']:
            if kind=='scalar':result[path]=[row[j] for row in clip['rows']]
            if kind=='scale':
                result[path,kind]=[row[j:j+2] for row in clip['rows']]
            j+=dict(scalar=1,quaternion=4).get(kind,3)
        assert j==len(clip['rows'][0])
        return result

    name='UX_BanHeroDisplay_jinyonjieguo_'
    owner='Form_HeroSelectBanPick'
    enter=curves('62f57677b0790032',name+'in01',owner,30)
    leave=curves('609213a6f2f84154',name+'out01',owner,30)
    base='Center/BanHeroDisplay/pnl_BanHeroDisplay'
    content=base+'/Content'
    title=content+'/Down/Title_Red'
    face=content+'/Down/HeroIcons3/'
    alpha='m_Alpha'
    for prop in (alpha,'scale'):
        assert enter[title,prop]==enter[content+'/Up/Title_Blue',prop]
        for i in '012':
            assert enter[face+i,prop]==enter[content+'/Up/HeroIcons3/'+i,prop]
    assert enter[face+'0','scale']==enter[face+'2','scale']
    reveal=dict(rate=30,show=enter[base,alpha],hide=leave[base,alpha],
                title=enter[title,'scale'],titleOpacity=enter[title,alpha],
                outer=enter[face+'0','scale'],middle=enter[face+'1','scale'],
                opacity=[enter[face+i,alpha] for i in '012'],shrink=leave[content,'scale'])
    # The pick grid has its own pair of clips in PanelCenter.
    grid=curves('dbfeba2969180ca2','UX_BanHeroDisplay_hero01_in01','PanelCenter',30)
    close=curves('385dcdc96ace8028','UX_BanHeroDisplay_hero01_out01','PanelCenter',30)
    scroll='ListHostHeroInfo/ScrollRect'
    for key,c in [('open',grid),('close',close)]:
        reveal[key]=dict(grid=c[scroll,alpha],scale=c[scroll,'scale'],tabs=c['TabListHero',alpha])
    intro=curves('3c8fb8916e5a15d1','UI_HeroSelectBanPick_fadein01',owner,60)
    tips=curves('cca38046def280f3','Tips_Display','Tips',60)
    timer=curves('f4b3ace126c6b8a0','Timer_Display','Timer',60)
    x='m_AnchoredPosition.x'
    y='m_AnchoredPosition.y'
    board=dict(rate=60,alpha=intro['Center',alpha],left=intro['Center/PanelLeft',x],
               right=intro['Center/PanelRight',x],timer=timer['',y],tips=tips['',y],
               title=tips['lblTitle',alpha])
    (out/'ban-motion.js').write_text('export const banMotion='+json.dumps(
        dict(reveal=reveal,board=board),separators=(',',':'),allow_nan=False)+'\n')
