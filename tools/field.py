from structure_mesh import export_structures
from hero_cards import export_cards
from unit_lighting import export_unit_lighting
from golem_buffs import export_golem_buffs
from golem_death import export_golem_deaths
from river_parts import export_river_parts
from defense_flashes import export_defense_flashes
from tower_aim import export_tower_aim
from color_curves import export_hurt
from tower_hit import export_tower_hit
from tower_smoke import export_tower_smoke
from hero_defeat import export_hero_defeat
from tower_shots import export_tower_shots
from tower_protection import export_tower_protection
from dew import export_dew
from spirit_eye import export_spirit_eye
from target_rings import export_target_rings, export_attack_range
from skill_indicators import export_skill_indicators
from aim_shapes import export_aim_shapes
from spawn import export_spawn
from crystal_break import export_crystal_break
from crystal_camera import export_crystal_camera
from level_up import export_level_up
from settings_art import export_settings
from lobby import export_lobby
from match_confirm import export_match_confirm
from ban_pick import export_ban_pick
from team_stage import export_team_stage
from added_skill import export_added_skill
from loading import export_loading
from surrender import export_surrender
from kill_notify import export_kill_notify
from end_banner import export_end_banner
from settlement import export_settlement
from mvp import export_mvp
from shadow_warning import export_shadow_warning
from impact import export_impact
from sky import export_sky
from phantom import export_phantom
from countersiege import export_countersiege
from stealth import export_stealth
from daybreak import export_daybreak
from slow_trail import export_slow_trail
from control_surfaces import export_control_surfaces, export_control_particles
from map_units import export_map_units, export_map_indicators
from map_motion import export_map_motion
from lane_guides import export_lane_guides
from awards import export_awards
from lineup_badges import export_badges
from battle_controls import export_controls, export_cooldown_flash
from health_warning import export_health_warning
from gesture import export_gestures
from edge_alert import export_edge_alert
from divine import export_divine
from ranged import export_ranged
from death_recap import export_death_recap
from lane_banners import export_lane_banners
from lane_shots import export_lane_shots
from boar_quills import export_quills
from angela import export_flames
from ying import export_spears
from kaizer import export_kaizer
from lian_po import export_lian_po
from battle_spirit import export_spirit
from arthur import export_arthur
from consort_yu import export_consort_yu
from liu_shan import export_liu_shan
from xiao_qiao import export_xiao_qiao
from daji import export_daji
from cai_yan import export_cai_yan
from song_buff import export_song_buff
from mirror_domain import export_mirror_domain
from rally import export_rally
from sun_bin import export_sun_bin
from gao import export_gao
from dian_wei import export_dian_wei
from lu_bu import export_lu_bu
from wukong import export_wukong
from wuyan import export_wuyan
from weapon_swings import export_swings
from garuda import export_feathers
from hou_yi import export_bow
from skill_actions import export_actions
from charge_timers import export_timers
from unit_bars import export_units
from attack_buttons import export_attack_buttons
from enemy_portraits import export_enemy_portraits
from skill_controls import export_skill_controls
from precision_art import export_precision
from skill_ready import export_ready
from joystick import export_joystick
from layout_controls import export_layout_controls
from battle_info import export_info
from battle_atlas import BARS, STATUS, decode_atlas
from bow_impacts import export_bow_impacts
from contact_effects import export_contacts
from overlord import export_overlord_buff
from tyrant import export_tyrant
from winter import export_winter
from winter_particles import export_winter_particles
from frost_items import export_frost_items
from roam_aura import export_roam_aura
from luban import export_luban
from recall import export_recall
from smite import export_smite
from flash import export_flash
from healing import export_healing
from area_spells import export_area_spells
from intimidate import export_intimidate
from execute import export_execute
from buff_spells import export_buff_spells
from portal_effects import export_portal
from lane_gold import export_lane_gold
from fountain import export_fountain
from sanctuary_effects import export_sanctuary
from shield_effects import export_shields
from rescue import export_rescue
from starburst import export_starburst
from purify import export_purify
from disrupt import export_disrupt
from status_motion import export_status_motion
from upgrade import export_upgrades
from combat_text import export_combat_text
from UnityPy.export.Texture2DConverter import astc
from export import mesh
from export import root,export_heroes,out,source,texture,sources,UnityPy,MeshHandler,Image,texture2ddecoder,json

def structure_texture(name,key):
    pixels=texture2ddecoder.decode_etc2a8(source(name,key),256,256)
    image=Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/name)

def export_side_detail():
    mesh('sprite-detail.json','9b28969de9f2d10e','sprite',detail=True)
    mesh('falcon-detail.json','ae6afd033c95e72e','falcon',detail=True)
    # This atlas includes the coin strip beside the narrower wing UVs.
    file='falcon-detail-body.png'
    image=astc(source(file,'20f5dbe4b29596bd'),256,256,(8,8))
    sources[file]['match']='visual'
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/file)

def export_team_fights():
    """Verify the normal scoreboard's time filters, comparison bars and team strips."""
    import struct
    from UnityPy.export.Texture2DConverter import astc
    form=source('battle/team-fights','e3b66349d1c7aa1b')
    objects=list(UnityPy.load(form).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    nodes={o.path_id:o.read() for o in objects if o.type.name=='RectTransform'}
    def name(node):
        return names[node.m_GameObject.path_id]
    def children(node):
        return {name(nodes[c.path_id]):nodes[c.path_id] for c in node.m_Children}
    view,=[node for node in nodes.values() if name(node)=='BattleStatView']
    chart=children(view)['ChartView']
    assert {'Coin','Exp'}==children(children(chart)['Banner']).keys()
    for side,parts in [
        ('Blue',[('Blue','ed9fe6221f8e3374','398b2f59cbc1ce6e'),
                     ('bg1','505dd249428998f5','e35c4841d15f2198'),
                     ('bg3','0474d5bbd669f6b2','5a82ed7dc8bf2231')]),
        ('Red',[('Red','74165f2266306815','780c6e45eadc2bed'),
                    ('bg2','983038feca254558','92c3d95a0031462b'),
                    ('bg4','00567024129fd112','3611602be4c8d5c2')])
    ]:
        bg=children(chart)[side+'bg']
        assert round(bg.m_SizeDelta.x)==1209
        for (suffix,key,stream),layer,node in zip(parts,['','-strip','-edge'],
                                                  [bg,children(bg)['Redbg1'],children(bg)['Redbg2']]):
            sprite='Battle_Bg_Eco'+suffix
            assert any(o.type.name=='MonoBehaviour' and (sprite+'.png').encode() in o.get_raw_data()
                       and struct.unpack_from('<q',o.get_raw_data(),4)[0]==node.m_GameObject.path_id for o in objects)
            data=UnityPy.load(source('battle/'+sprite,key))
            tex,=[o.read() for o in data.objects if o.type.name=='Texture2D']
            assert tex.m_Name==sprite
            file='lead-'+side.lower()+layer+'.png'
            raw=source(file,stream)
            size=tex.m_Width,tex.m_Height
            length=tex.m_CompleteImageSize
            assert len(raw)==(length+15)//16*16 and not any(raw[length:])
            if tex.m_TextureFormat==50:
                image=astc(raw,*size,(6,6))
            else:
                assert tex.m_TextureFormat==4
                image=Image.frombytes('RGBA',size,raw[:length])
            image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
            sources[file].update(match='visual',sprite=sprite,form='battle/team-fights')
    for t in range(2):
        heroes=children(children(view)['HeroView'])['HeroList_'+str(t)]
        stats=children(children(view)['BattleMatchInfo'])['HeroList_'+str(t)]
        values=children(children(view)['HeroValueInfo'])['HeroList_'+str(t)]
        for i in range(5):
            row=children(heroes)[str(i)]
            assert round(row.m_SizeDelta.y)==99 and children(row)['HeadIcon'].m_SizeDelta.x==68
            slots=children(children(children(stats)[str(i)])['RandomTalentsIcon'])
            assert all(children(slots['item'+str(j)])['img'].m_SizeDelta.x==44 for j in range(1,7))
            fields=children(children(children(values)[str(i)])['ValueInfo'])
            assert list(fields)==['HP','AD','AP','ADDef','APDef']
    for label,size,colors in [
        ('Img_bg',488,{(10,27,51,128)}),('MineBg',500,{(45,146,232,128),(207,50,50,128)}),
        ('DeadNum',156,{(184,206,232,255)}),('Txt_Score',156,{(227,251,255,255),(255,228,230,255)})]:
        actual={tuple(round(v*255) for v in struct.unpack_from('<4f',raw,44))
                for o in objects if o.type.name=='MonoBehaviour' and o.byte_size==size
                for raw in [o.get_raw_data()] if names.get(struct.unpack_from('<q',raw,4)[0])==label}
        assert colors==actual
    panel,=[node for node in nodes.values() if name(node)=='TeamFightDataView']
    title,teams,filters=children(panel).values()
    assert name(title)=='TeamFightCmpBar' and name(teams)=='TeamFightDataList'
    assert {'StartTime','EndTime','Confirm','DataToggleList','ShrinkBottomBtn'}==children(filters).keys()
    for slot in ['StartTime','EndTime']:
        assert {'InputField','InputFieldSec','TimeDisp'}<=children(children(filters)[slot]).keys()
    for side,key,stream,slot in [('Blue','c949d68d3bf49265','dfd9a3bfadcebad2',1),
                                  ('Red','153a2851a7db1275','9be844f7e9096d48',2)]:
        row=children(teams)['CampInfoList_'+str(slot)]
        for part in ['ScrollRect','Content','ListElement_Template_Template_Template']:
            row=children(row)[part]
        assert children(row)['Head'].m_SizeDelta.x==70 and children(row)['Bar'].m_SizeDelta.x==325
        for layer,expected in [('BarFill',[44,122,209,255,80,191,255,255]),('BarFillRed',[148,54,56,255,239,73,89,255])]:
            go=children(children(row)['Bar'])[layer].m_GameObject.path_id
            raw,=[o.get_raw_data() for o in objects if o.type.name=='MonoBehaviour' and o.byte_size==104
                  and struct.unpack_from('<q',o.get_raw_data(),4)[0]==go]
            assert [round(v*255) for v in struct.unpack_from('<8f',raw,68)]==expected
        file='fight-'+side.lower()+'.png'
        data=list(UnityPy.load(source('battle/fight-'+side.lower(),key)).objects)
        sprite,=[o for o in data if o.type.name=='Sprite']
        ref=children(title)[side+'BG'].m_GameObject.path_id
        assert any(struct.pack('<q',sprite.path_id) in o.get_raw_data() for o in objects
                   if o.type.name=='MonoBehaviour' and struct.unpack_from('<q',o.get_raw_data(),4)[0]==ref)
        tex,=[o.read() for o in data if o.type.name=='Texture2D']
        assert tex.m_Name=='Battle_Bg_title'+side and (tex.m_Width,tex.m_Height,tex.m_TextureFormat)==(254,54,50)
        raw=source(file,stream)
        assert len(raw)==tex.m_StreamData.size
        astc(raw,254,54,(6,6)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file].update(match='visual',sprite=tex.m_Name,form='battle/team-fights')

def verify_skill_buttons(data):
    """Follow the actual skill hierarchy, since arrowSkill also names the charge indicator."""
    import struct
    objs={o.path_id:o for o in UnityPy.load(data).objects}
    def read(ref):return objs[ref.path_id].read(check_read=False)
    def child(rect,name):
        children=map(read,rect.m_Children)
        node,=[r for r in children if read(r.m_GameObject).m_Name==name]
        return node
    def layer(rect,node,sprite,width,height,scale=1):
        r=child(rect,node)
        assert (r.m_SizeDelta.x,r.m_SizeDelta.y,r.m_LocalScale.x)==(width,height,scale)
        go=read(r.m_GameObject)
        assert any(('/Battle_'+sprite+'.png').encode() in objs[c.component.path_id].get_raw_data()
                   for c in go.m_Component)
        return r
    buttons={g.m_Name:read(g.m_Component[0].component) for o in objs.values()
             if o.type.name=='GameObject' and (g:=o.read()).m_Name in ('SkillBtn1','SkillBtn2','SkillBtn3')}
    assert len(buttons)==3
    panel,=[o.read() for o in objs.values() if o.type.name=='GameObject' and o.read().m_Name=='Panel_SkillTip']
    tip=read(panel.m_Component[0].component)
    def uses(rect,sprite):
        return any(('/'+sprite+'.png').encode() in objs[c.component.path_id].get_raw_data()
                   for c in read(rect.m_GameObject).m_Component)
    assert tip.m_SizeDelta.x==468 and uses(tip,'Global_Frame_QiPao1')
    effects=child(tip,'skillEffectObj')
    assert len(effects.m_Children)==3
    for i in range(1,4):
        tag=child(effects,'EffectNode'+str(i))
        assert uses(tag,'Battle_Frame_SkillTagBg')
        child(tag,'Text')
    cd=child(tip,'SkillCDText')
    for rect,rgb in [(child(tip,'skillNameText'),(255,255,255)),(cd,(120,213,253)),
                     (child(cd,'SkillEnergyCostText'),(120,213,253)),
                     (child(tip,'SkillDescribeText'),(132,176,235))]:
        parts=(objs[c.component.path_id].get_raw_data() for c in read(rect.m_GameObject).m_Component)
        raw,=[r for r in parts if r[92:100]==struct.pack('<q',7621863231915290958)]
        assert tuple(round(v*255) for v in struct.unpack_from('<3f',raw,44))==rgb
    for button in buttons.values():
        face=child(button,'Present')
        layer(face,'SkillLvlFrame_right','SkillLevelBg6',48,96)
        layer(face,'SkillLvlFrame_left','SkillLevelBg6',48,96,-1)
        layer(face,'SkillLvlImg','SkillLevel6',96,96)
        layer(face,'noblueFrame','NoBlue',78,78)
        layer(face,'disableFrame','NoAction',82,82)
        shade=layer(face,'cdAniFrame','SkillCd_2',78,78,-1)
        layer(shade,'arrowSkill','SkillCd',78,78)
        if read(button.m_GameObject).m_Name=='SkillBtn1':
            panel=child(face,'Panel_CD')
            ring=child(child(panel,'CD_Star'),'UI_anjian_01')
            export_cooldown_flash(objs,panel,ring,child(ring,'Particle System'))

def export_battle_hud():
    import struct
    # Check source names in the prefabs and get each rectangle from its Sprite.
    sprites=source('battle/sprites','c00b04b6922498ec')
    atlas='012_Battle_GroupCommon_Atlas_LOD3'
    pixels=texture2ddecoder.decode_etc2a8(source(atlas,'baf0ec2c681f72ff'),2048,1024)
    image=Image.frombytes('RGBA',(2048,1024),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    buff_form=source('Form_Battle_Part_BuffSkill','003e650652f6a7f1')
    assert all(f'BuffSkillBtn_{i}'.encode() in buff_form for i in range(11))
    assert all(k in buff_form for k in (b'BuffDesc',b'CountdownText',b'OverlyingNumTxt'))
    form=source('battle/signal-form','148ebd4a86362259')
    chat='f10cd9b20398b41f'
    window=source('battle/chat',chat)
    assert b'Form_InBattleChat' in window
    objects=list(UnityPy.load(window).objects)
    names={o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    rects=[o.read() for o in objects if o.type.name=='RectTransform']
    sizes={(names[t.m_GameObject.path_id],round(t.m_SizeDelta.x),round(t.m_SizeDelta.y)) for t in rects}
    assert {('ShortCut',259,375),('tab_0',44,77),('ShortCutList',0,-42),('cell',0,48),
            ('node',258,467),('History',0,-53)}<=sizes
    verify_battle_controls(form)
    export_watch_motion(form)
    shop='a9f107c3dbd457ed'
    verify_shop(source('battle/shop',shop))
    info='45f7110677bfb21d'
    verify_hero_info(source('battle/hero-info',info))
    skills='5c550cc28ebb5789'
    ultimate='d73f2429e5c77033'
    fourth='574833bc650af50e'
    verify_skill_buttons(source('battle/skill-buttons',skills))
    source('battle/ultimate-ranks',ultimate)
    source('battle/four-ranks',fourth)
    rank_forms={skills:'battle/skill-buttons',ultimate:'battle/ultimate-ranks',fourth:'battle/four-ranks'}
    export_team_fights()
    for key,entries in [
        (chat,[
            ('radio-tab','Chat_Bg_Normal',50,4),
            ('radio-selected','Chat_Bg_Select',34,56),
            ('radio-quick','Chat_Icon_ShortCut',19,17),
            ('radio-close','Chat_Btn_Close',39,39),
            ('radio-divider','Chat_Img_Line1',9,1),
            ('radio-tabs','Chat_EmojiTabBg',29,29)
        ]),
        (info,[
            ('hero-info-frame','Img_skillFrame2_ext',33,33),
            ('hero-info-arrow','Global_Btn_JianTou4',39,47),
            ('hero-info-close','Global_Btn_CloseBtn6',30,30),
            ('hero-info-select','Global_Btn_Select3_ext',93,19)]),
        ('e3b66349d1c7aa1b',[
            ('lead-gold','Icon_Coin',27,27),
            ('lead-xp','Icon_Exp2',28,28),
            ('lead-grid','Bg_Minetaget_03',100,8),
            ('lead-tick','Bg_Tag_1',14,14),
            ('lead-zero','Line_Middo_2',60,1),
            ('live-head-blue','Bg_BoxBlue',6,74),
            ('live-head-red','Bg_BoxRed',6,74),
            ('live-mine','Global_Frame_JianBian2',100,10),
            ('live-skill','Img_TalentSkill',26,26),
            ('live-dragon','Icon_ZhuZai2',20,18),
            ('live-tower','Icon_FangYuTa',20,18),
            ('live-gold','Icon_JingBi2',20,18),
            ('live-coin','Icon_JingBi',20,20),
            ('live-kill','Icon_Jian',20,20),
            ('live-death','Icon_KuLou',20,20),
            ('live-assist','Icon_QuanTou',20,20),
            ('fight-head','HeroBgFrame',20,20),
            ('fight-track','Frame_CommonBg',10,10),
            ('fight-bar','commoncolor1',4,4),
            ('fight-box','Global_Bg_ToggleBg',20,20),
            ('fight-check','Global_Icon_GouGou',26,26),
            ('fight-fold','Icon_ShuoXiao',24,24)]),
        (shop,[
            ('gear-slot','Img_ZhuangBeiKuang',56,56),
            ('gear-select','Global_Img_Select',72,72),
            ('gear-owned','BattleEquip_owned',20,20),
            ('gear-order','BattleEquip_Icon_PreBuy_new',37,37),
            ('gear-active','BattleEquip_Icon_ZhuDong',27,20),
            ('gear-tab','Global_Frame_SelectBg3',126,91),
            ('gear-pattern','BattleEquip_Img_HuaWen1',114,33),
            ('gear-background','Global_Bg_Diban2',10,10),
            ('gear-frame','Global_Bg_Frame1',10,10),
            ('gear-blue','Global_Btn_Lv2Blue',119,48),
            ('gear-gold','Global_Btn_Lv2Yellow',119,48),
            ('gear-flip','Btn_Shezhi',33,33),
            ('gear-preview','Btn_Preview',37,37),
            ('gear-classic','Tradition',19,18),
            ('gear-classic-on','Tradition2',19,18),
            ('gear-compact','Simple',19,18),
            ('gear-compact-on','Simple2',19,18),
            ('gear-detailed','Detailed',19,18),
            ('gear-detailed-on','Detailed2',19,18),
            ('gear-price','Icon_SkillNameBg',47,16),
            ('gear-low','BattleEquip_Frame_Low',56,56),
            ('gear-mid','BattleEquip_Frame_Mid',56,56),
            ('gear-high','BattleEquip_Frame_Hig',56,56),
            ('gear-send','BattleEquip_Btn_Send',46,26),
        ]),
        ('003e650652f6a7f1',[
            ('buff-negative','BuffFrameNegative',32,32),
            ('buff-bg','Bg_buffBg',16,16),
            ('buff-tip','Global_Frame_QiPao1',20,20)]),
        ('ca5a6b26d8663dd0',[('buff-positive','BuffFramePositive',32,32)]),
        ('9010adc102220217',[('notify-crystal-blue','kn_Crysta_Blue_round',65,65)]),
        ('93ae11572144e055',[('notify-crystal-red','kn_Crysta_Red_round',65,65)]),
        ('3aaec35da840372b',[('notify-tower-blue','kn_Tower_Blue_round',65,65)]),
        ('0f7e96babdf4368b',[('notify-tower-red','kn_Tower_Red_round',65,65)]),
        ('8c186b2a5e784990',[
            ('notify-overlord','kn_custom_dalong',58,58),
            ('notify-tyrant','kn_custom_heianbaojun',58,58),
            ('notify-storm','kn_custom_fengbaolongwang',58,58)]),
        ('5e0a61bbcc2c34fd',[('notify-overlord-dark','kn_custom_dalong10',58,58)]),
        ('0ec1a6ad1ce84dba',[('notify-tyrant-dark','kn_custom_heianbaojun10',58,58)]),
        ('ff29e5254d703c7f',[('notify-vanguard','kn_custom_anyingxianfeng',34,34)]),
        ('ef6875015d931562',[('notify-wild','kn_yeguai',65,65)]),
        ('148ebd4a86362259',[
            ('radio-objectives','GM_WildMonster',37,37),
            ('watch-camera','Signal_Tips_Camera',28,19),
            ('watch-strip','Signal_Tips_DieBg',150,70),
            ('shop-entrance','Entrance',16,16),
            ('shop-coin','Icon_Gold',52,52),
            ('shop-frame','icon_owned',39,39),
            ('shop-price','Frame_JiaGeBg',12,12),
            ('shop-info','Global_Frame_JianBian2',100,10),
            ('shop-exchange','Img_Exchange',19,19),
            ('shop-blocked','Img_TanHao',19,19),
            ('ping-attack','Signal_Voice_Atk',42,42),
            ('ping-retreat','Signal_Voice_Def',42,42),
            ('ping-gather','Signal_Voice_Set',42,42),
            ('signal-missing','Signal_Icon_XianShangXiaoShi2',42,42),
            ('signal-coming','Signal_Icon_ZaiLuShang2',42,42),
            ('ping-alert','Signal_Normal',28,28),
            ('ping-frame','Img_YuanQuan',58,58),
            ('ping-held','Signal_Btn_Voice_Highlight',38,38),
            ('ping-drag','AttackOrgan_light',40,41),
            ('ping-cd','Signal_Btn_CD_ext',38,38),
            ('ping-map','Signal_Btn_OpenBigMap',45,45),
            ('ping-chat','atk_voice',42,42),
            ('ping-communicate','Icon_CommunicationIcon',36,36),
            ('ping-bubble','Global_Frame_QiPao1',20,20),
            ('ping-tail','Global_Img_QiPaoSanJiao',20,12),
            ('signal-brush','AutoMsg_EnemyInGrass',42,42),
            ('signal-buff','AutoMsg_AttackBuff',42,42),
            ('signal-wounded','AutoMsg_BadState',42,42),
            ('report-flash','AutoMsg_NoSkill_shanxian',42,42),
            ('report-smite','AutoMsg_NoSkill_chengji',42,42),
            ('report-heal','AutoMsg_NoSkill_zhiliao',42,42),
            ('report-execute','AutoMsg_NoSkill_zhongjie',42,42),
            ('report-sprint','AutoMsg_NoSkill_jipao',42,42),
            ('report-stun','AutoMsg_NoSkill_xuanyun',42,42),
            ('report-frenzy','AutoMsg_NoSkill_kuangbao',42,42),
            ('report-intimidate','AutoMsg_NoSkill_ruohua',42,42),
            ('report-disrupt','AutoMsg_NoSkill_ganrao',42,42),
            ('report-cleanse','AutoMsg_NoSkill_jinghua',42,42),
            ('report-ultimate','AutoMsg_EnemyNoUniqueSkill',42,42),
            ('score-kill','KDAScore_Icon_kill',19,19),
            ('score-death','KDAScore_Icon_dead',19,19),
            ('score-assist','KDAScore_Icon_help',19,19)]),
        ('73fbe7ab417a51e8',[
            ('notify-ring-blue','KillNotify_Blue_Ring',63,63),
            ('notify-ring-red','KillNotify_Red_ring',63,63),
            ('notify-dead','KillNotify_Dead',13,74)]),
        ('f81463b9aa4bc24d',[
            ('notify-top-blue','KillNotify_Stage1_Top',55,28),
            ('notify-top-purple','KillNotify_Stage2_Top',55,28),
            ('notify-top-gold','KillNotify_Stage3_Top',55,28),
            ('notify-top-mini-blue','KillNotify_Bg_Mini_Blue_Top',37,19),
            ('notify-top-red','KillNotify_Bg_Mini_Top',37,19)]),
        ('949ad32c46ada4bd',[('notify-soldier-red','KillNotify_Red_Soldier',65,65)]),
        ('347f5996a6f33b75',[('notify-cannon-red','KillNotify_Red_Paoche',65,65)]),
        ('d6d26d06c4ab1b91',[('notify-cannon-blue','KillNotify_Blue_Paoche',65,65)]),
        ('9e6cf8aacca71a3b',[('auto-camera','DeathInteraction_AutoCamera',45,45)]),
        (ultimate,[('skill-track-3','SkillLevelBg3',54,107)]),
        (fourth,[('skill-track-4','SkillLevelBg4',54,107)]),
        (skills,[
            ('skill-panel','Global_Frame_QiPao1',20,20),
            ('skill-tag','Frame_SkillTagBg',8,8),
            ('skill-track-6','SkillLevelBg6',54,107),
            ('skill-locked','skillFrameBg_lock',63,63)])
    ]:
        prefab=(root/key).read_bytes()
        for file,suffix,width,height in entries:
            name=suffix if suffix.startswith(('kn_','Global_','Signal_','BattleEquip_','Chat_')) else 'Battle_'+suffix
            assert (name+'.png').encode() in prefab
            # Sprite names swap the second and third characters of each group of five.
            encoded=list(name)
            for i in range(1,len(encoded)-1,5):
                encoded[i],encoded[i+1]=encoded[i+1],encoded[i]
            # The frame's atlas name preserves its literal 2_ext suffix.
            label='BtatleI_mg_ksillrFame2_ext' if file=='hero-info-frame' else ''.join(encoded)
            start=sprites.index(struct.pack('<I',len(name))+label.encode())
            offset=start+4+4*((len(name)+3)//4)
            x,y,w,h=map(int,struct.unpack_from('<4f',sprites,offset))
            assert (w,h)==(width,height)
            rect=(x,1024-y-h,x+w,1024-y)
            image.crop(rect).save(out/(file+'.png'))
            sources[file+'.png']=dict(atlas=atlas,rect=rect)
            if key in rank_forms:
                sources[file+'.png'].update(sprite=name,form=rank_forms[key])
            if key==info:
                sources[file+'.png'].update(sprite=name,form='battle/hero-info')
            if key==chat:
                sources[file+'.png'].update(sprite=name,form='battle/chat')
            if file.startswith(('fight-','live-','lead-')):
                sources[file+'.png'].update(sprite=name,form='battle/team-fights')
            if key==shop:
                border=struct.unpack_from('<4f',sprites,offset+24)
                sources[file+'.png'].update(sprite=name,form='battle/shop',border=list(map(int,border)))
            if file.startswith(('ping-','shop-')) or name.startswith('Signal_') or file=='radio-objectives':
                sources[file+'.png'].update(sprite=name,form='battle/signal-form')
            if file=='watch-strip':
                border=list(map(int,struct.unpack_from('<4f',sprites,offset+24)))
                assert border==[29,0,67,0]
                sources[file+'.png']['border']=border
            if file.startswith('shop-') or file in ('ping-bubble','skill-panel','skill-tag'):
                border=struct.unpack_from('<4f',sprites,offset+24)
                assert len(set(border))==1
                sources[file+'.png']['border']=int(border[0])

def export_watch_motion(form):
    from export import decode
    objs={o.path_id:o for o in UnityPy.load(form).objects}
    def path(t):
        name=objs[t.m_GameObject.path_id].read(check_read=False).m_Name
        return path(objs[t.m_Father.path_id].read())+'/'+name if t.m_Father.path_id else name
    panel='Form_Battle/Center/MapPanel/Mini/PanelAllHeroInfo/DieBg'
    tree={}
    for o in objs.values():
        if o.type.name=='RectTransform':
            t=o.read()
            if path(t).startswith(panel):tree[path(t)[len(panel):]]=t
    def components(node):
        go=objs[tree[node].m_GameObject.path_id].read(check_read=False)
        return [objs[c.component.path_id] for c in go.m_Component]
    for node,label in [('/Img_Camera','Camera'),('/Bg_TipsDie/Bg_TipsDie','DieBg')]:
        assert any(('Signal_Tips_'+label+'.png').encode() in c.get_raw_data() for c in components(node))
        assert round(tree[node].m_LocalScale.x,2)==.66
    anim,=[c.read(check_read=False) for c in components('') if c.type.name=='Animation']
    data=source('battle/watch-ally','42f00f8c10b35601')
    obj,=UnityPy.load(data).objects
    assert obj.path_id==anim.m_Animation.path_id
    clip=decode(data[obj.byte_start-144:],{},ui=True)
    assert clip['tracks']==[['Bg_TipsDie','scale'],[('Img_Camera','m_AnchoredPosition.x'),'scalar'],
        [('Bg_TipsDie/Bg_TipsDie','m_Color.a'),'scalar'],[('Img_Camera','m_Color.a'),'scalar']]
    camera=tree['/Img_Camera']
    assert clip['rate']==60 and len(clip['rows'])==17
    frames=[]
    for sx,sy,sz,x,a,b in clip['rows']:
        assert sy==sz==1 and a==b
        frames.append([sx,round(x-camera.m_AnchoredPosition.x,4),a])
    assert frames[-1]==frames[-2]==[1,0,1]
    motion=dict(rate=60,width=round(tree[''].m_SizeDelta.x,1),frames=frames[:-1])
    (out/'watch-motion.js').write_text('export const watchMotion='+json.dumps(motion,separators=(',',':'))+'\n')


def verify_hero_info(data):
    """Check the source geometry and text colors used by the responsive report."""
    from catalog import metadata
    from struct import unpack_from
    rows=list(metadata(data))
    names={int(k):n for t,n,k,*_ in rows if t==1}
    assert 'Form_Battle_HeroInfo' in names.values()
    sizes,colors={},{}
    for t,n,k,p,z in rows:
        if t not in (224,114): continue
        name=names[unpack_from('<q',data,p+4)[0]]
        if t==224:
            size=tuple(round(x,1) for x in unpack_from('<2f',data,p+z-16))
            sizes.setdefault(name,[]).append(size)
        elif name in ('Text_Tittle','Text_Detail','Text_CD','Text_EnergyCost') and z>=160:
            color=tuple(round(x*255) for x in unpack_from('<4f',data,p+44))
            colors.setdefault(name,[]).append(color)
    assert sizes['SkillTipsBg']==[(1210,578)]
    for i in range(5):
        assert (1210,115.6) in sizes['Panel'+str(i)]
    assert sizes['SkillFrame']==[(80,80)]*5 and sizes['SkillImg']==[(-4,-4)]*5
    assert sizes['SkillDesc']==[(772,0)]*5
    assert sizes['Panel_HeroProp']==[(1094,363)]
    for side in ('Left','Right'):
        assert sizes[side+'NameList'] and sizes[side+'ValueList']
    assert all(sizes['Bg'+str(i)]==[(0,40)] for i in range(1,6))
    assert colors['Text_Tittle']==[(221,235,255,255)]*5
    for name in ('Text_Detail','Text_CD','Text_EnergyCost'):
        assert colors[name]==[(149,180,224,255)]*5

def verify_shop(data):
    from motion import decode
    objects=list(UnityPy.load(data).objects)
    names={o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    assert 'Form_Battle_Equip' in names.values()
    rects={o.path_id:o.read() for o in objects if o.type.name=='RectTransform'}
    main,=[i for i,r in rects.items() if names[r.m_GameObject.path_id]=='Panel_Main']
    def size(r):
        return round(r.m_SizeDelta.x),round(r.m_SizeDelta.y)
    panels={names[r.m_GameObject.path_id]:r for r in rects.values() if r.m_Father.path_id==main}
    assert size(rects[main])==(1280,650)
    assert size(panels['Panel_EquipTab'])==(140,575)
    assert size(panels['Panel_InfoRoot'])==(270,650)
    assert size(panels['Panel_EquipTree'])==(870,549)
    assert size(panels['Panel_DetailEquipItem'])==(872,546)
    detail={names[rects[c.path_id].m_GameObject.path_id]:size(rects[c.path_id])
            for c in panels['Panel_DetailEquipItem'].m_Children}
    assert detail['Panel_InnerEquipList']==(554,-72)
    assert detail['Panel_InnerEquipTree']==(320,0)
    assert detail['Panel_InnerEquipTab']==(554,72)
    assert any(names[r.m_GameObject.path_id]=='sendMsg' and size(r)==(56,33) for r in rects.values())
    modes=panels['Panel_EquipShowModeTab']
    while modes.m_Children and names[modes.m_GameObject.path_id]!='ContentContainer':
        modes=next(rects[c.path_id] for c in modes.m_Children
                   if names[rects[c.path_id].m_GameObject.path_id] in ('MenuList','ScrollRect','Content','ContentContainer'))
    assert size(modes)==(212,222)
    assert [size(rects[c.path_id]) for c in modes.m_Children]==[(212,74)]*3
    assert size(panels['PreviewEquipPanel'])==(706,56)
    assert b'Battle_icon_owned.png' in data and b'Battle_Img_Exchange.png' in data
    bag=panels['Panel_EquipBag']
    slots=[names[rects[c.path_id].m_GameObject.path_id] for c in bag.m_Children]
    assert size(bag)==(722,114) and all('equipItem'+str(i) in slots for i in range(6))
    for side,key,offset in [('Left','30f191ade273207e',-65),('Right','75fee9db87d6c284',64)]:
        raw=source('battle/shop-'+side.lower(),key)
        clip,=[o for o in UnityPy.load(raw).objects if o.type.name=='AnimationClip']
        assert clip.path_id.to_bytes(8,'little',signed=True) in data
        assert ('Equip_'+side).encode() in clip.get_raw_data()[:32]
        motion=decode(raw[clip.byte_start-144:],{},ui=True)
        column=0
        for path,kind in motion['tracks']:
            if path==('Panel_EquipTree','m_AnchoredPosition.x'):
                assert all(row[column]==offset for row in motion['rows'])
                break
            column+=dict(scalar=1,quaternion=4).get(kind,3)
        else:
            raise ValueError('Missing equipment tree position')

def verify_battle_controls(data):
    # The form includes other icons (including CheTui). Follow the child
    # references to resolve the actual three buttons on the primary page.
    objs={o.path_id:o for o in UnityPy.load(data).objects}
    def component(go):
        return objs[go.m_Component[0].component.path_id].read()
    def references(go,name):
        path=('/'+name+'.png').encode()
        return any(path in objs[c.component.path_id].get_raw_data()
                   for c in go.m_Component if c.component.path_id in objs)
    controls={go.m_Name:go for go in (o.read() for o in objs.values() if o.type.name=='GameObject')}
    def child(go,name):
        for ref in component(go).m_Children:
            node=objs[objs[ref.path_id].read().m_GameObject.path_id].read()
            if node.m_Name==name:return node
        raise ValueError(name)
    def size(go):
        s=component(go).m_SizeDelta
        return (s.x,s.y)
    equip=child(controls['Panel_Equip'],'EquipBtn')
    plate=child(equip,'Img_BuyBg')
    coin=child(child(equip,'Image_GoldCoin'),'Image_GoldCoin')
    lock=child(equip,'Image_EquipRcmdLock')
    assert size(lock)==(28,28) and references(lock,'Battle_Img_TanHao')
    assert size(plate)==(76,76) and references(plate,'Battle_Entrance')
    assert size(coin)==(40,40) and references(coin,'Battle_Icon_Gold')
    panel=child(controls['Panel_Equip'],'Panel_quicklyBuy')
    for index in range(2):
        item=child(panel,'equipItem'+str(index))
        assert size(item)==(170,60) and component(item).m_AnchoredPosition.y==-72*index
        frame=child(item,'imgFrame')
        price=child(item,'moneyBg')
        info=child(child(item,'Panel_Info'),'Img_Bg')
        assert references(frame,'Battle_icon_owned') and size(frame)==(60,60)
        assert size(child(item,'imgIcon'))==(56,56)
        assert references(price,'Battle_Frame_JiaGeBg') and size(price)==(48,20)
        assert references(child(child(price,'moneyNode'),'imgExchange'),'Battle_Img_Exchange')
        assert references(info,'Global_Frame_JianBian2') and component(info).m_LocalScale.x==-1
    chat=controls['Button_Chat']
    assert size(chat)==(48,48) and round(component(chat).m_AnchoredPosition.y)==-260
    for name,sprite,w,h in (
        ('Img_IconBg','Battle_Img_YuanQuan',0,0),
        ('icon','Battle_atk_voice',40,40),
        ('icon_drag','Battle_Icon_CommunicationIcon',54,54),
        ('cd','Signal_Btn_CD_ext',0,0),
        ('info','Global_Frame_QiPao1',220,64)
    ):
        node=child(chat,name)
        assert tuple(map(round,size(node)))==(w,h) and references(node,sprite), (name,size(node),references(node,sprite))
    tail=child(child(chat,'info'),'Img_JianTou')
    assert size(tail)==(20,12) and references(tail,'Global_Img_QiPaoSanJiao')
    icons={2:'Voice_Atk',3:'Voice_Def',4:'Voice_Set',
           6:'Icon_XianShangXiaoShi2',7:'Icon_ZaiLuShang2',8:'Normal'}
    for index,icon in icons.items():
        button=controls['Button_Signal_'+str(index)]
        rect=component(button)
        y=[53,-4,-61][(index-2)%4]
        assert round(rect.m_AnchoredPosition.y)==y and rect.m_SizeDelta.x==rect.m_SizeDelta.y==48
        assert references(button,'Battle_Img_YuanQuan')
        children={}
        for ref in rect.m_Children:
            child=objs[objs[ref.path_id].read().m_GameObject.path_id].read()
            children[child.m_Name]=child
        size=component(children['icon']).m_SizeDelta
        assert size.x==size.y==(40 if index<5 else 38)
        assert references(children['icon'],'Signal_'+icon)
        assert references(children['cd'],'Signal_Btn_CD_ext')
        assert references(children['high'],'Signal_Btn_Voice_Highlight')
        if index<5:
            assert references(children['dragHigh'],'Battle_AttackOrgan_light')

def export_bar_icons(atlas,rects):
    for name,sprite in [('guard-blue','bl_icon_organ_self'),('guard-red','bl_icon_organ_enemy'),
                        ('vital-health','Battle_greenHp_v44'),('vital-heal','Battle_Hp_recovery'),
                        ('vital-shield','bl_base_shield_1'),('vital-veil','bl_base_shield_2')]:
        x,y,w,h=rects[sprite]
        rect=(x,y,x+w,y+h)
        atlas.crop(rect).save(out/(name+'.png'))
        sources[name+'.png']=dict(atlas='bars.png',rect=rect)


def export_bar_atlases():
    for name,(key,meta,size,offset) in [('bars',BARS),('status',STATUS)]:
        file=name+'.png'
        atlas,rects=decode_atlas(source(file,key),source(name+'.json',meta),size,offset)
        atlas.save(out/file)
        (out/(name+'.json')).write_text(json.dumps(rects,indent=2)+'\n')
        if name=='bars':
            for item in ('ChiRe','Fuhuojia','Mingdao'):
                assert rects['Battle_SoulFore_'+item][2:]==[80,80]
            for shield in ('bl_base_shield_1','bl_base_shield_2'):
                assert rects[shield][2:]==[186,16]
            export_bar_icons(atlas,rects)


def export_lizard_warning():
    from bow_impacts import particle_image
    from level_up import size_keys
    from struct import pack
    prefab = source('lizard-warning/prefab','b4287ff9e6fb31a8')
    mat, = UnityPy.load(source('lizard-warning/material','98d0ee5c8ad47dca')).objects
    tex, = UnityPy.load(source('lizard-warning/texture','72763342608137e8')).objects
    assert pack('<q', mat.path_id) in prefab
    assert dict(mat.read().m_SavedProperties.m_TexEnvs)['_MainTex'].m_Texture.path_id == tex.path_id
    image = 'lizard-warning.png'
    raw = source(image,'c5df0174f7372258')
    sources[image]['match'] = 'visual'
    particle_image(tex.read(),raw).save(out/image)
    emitter, = [o.read() for o in UnityPy.load(prefab).objects if o.type.name=='ParticleSystem']
    init = emitter.InitialModule
    assert init.maxNumParticles == 1 and emitter.SizeModule.enabled and not emitter.UVModule.enabled
    data = dict(life=init.startLifetime.scalar, size=size_keys(emitter.SizeModule.curve,init.startSize.scalar))
    (out/'lizard-warning.js').write_text('export const lizardWarning='+json.dumps(data,separators=(',',':'))+'\n')


def export_field():
    export_battle_hud()
    export_side_detail()
    export_heroes()
    export_combat_text()
    export_recall()
    export_spawn()
    export_crystal_camera()
    export_crystal_break()
    export_level_up()
    export_settings()
    export_lobby()
    export_match_confirm()
    export_ban_pick()
    export_team_stage()
    export_added_skill()
    export_loading()
    export_surrender()
    export_kill_notify()
    export_end_banner()
    export_settlement()
    export_mvp()
    export_shadow_warning()
    export_target_rings()
    export_attack_range()
    export_skill_indicators()
    export_aim_shapes()
    export_defense_flashes()
    export_tower_aim()
    export_hurt()
    export_tower_hit()
    export_tower_smoke(sources)
    export_hero_defeat(sources)
    export_tower_shots()
    export_tower_protection()
    export_dew()
    export_spirit_eye()
    export_smite(sources)
    export_flash()
    export_healing()
    export_area_spells()
    export_execute(sources)
    export_intimidate(sources)
    export_buff_spells()
    export_purify(sources)
    export_golem_buffs()
    export_golem_deaths()
    export_portal()
    export_lane_gold()
    export_fountain()
    export_sanctuary()
    export_shields()
    export_rescue(sources)
    export_starburst(sources)
    export_disrupt()
    export_status_motion()
    export_upgrades()
    export_luban()
    export_winter()
    export_winter_particles(sources)
    export_frost_items()
    export_roam_aura()
    export_actions()
    export_bow()
    export_bow_impacts()
    export_contacts()
    export_flames()
    export_spears()
    export_kaizer()
    export_lian_po()
    export_spirit()
    export_arthur()
    export_wukong()
    export_wuyan()
    export_swings()
    export_control_surfaces()
    export_control_particles()
    export_impact(sources)
    export_sky(sources)
    export_phantom(sources)
    export_countersiege(sources)
    export_stealth(sources)
    export_daybreak(sources)
    export_slow_trail(sources)
    export_lu_bu()
    export_dian_wei()
    export_gao()
    export_sun_bin()
    export_cai_yan()
    export_song_buff(sources)
    export_mirror_domain(sources)
    export_rally(sources)
    export_daji()
    export_consort_yu()
    export_liu_shan()
    export_xiao_qiao()
    structure_texture("halberds.png","ec575c597e898792")
    export_lane_shots()
    export_quills()
    export_ranged()
    export_divine()
    export_overlord_buff()
    export_tyrant()
    export_feathers()
    # ChooseBranch map and selected, allied and enemy lane markers.
    for name,keys in {
        'map':['cc7d10891eb66327'],
        'clash':['d4c8df5706f7df1a','78b0f2a06ae76dd2','9b72088de9009674'],
        'mid':['7f80ff19cd5f9c6c','e9a3850b9b7b6092','ab8c44539996c7f1'],
        'jungle':['9034279bc2a3e712','2787477d9539e3b2','d93a5776eb899f0e'],
        'roam':['02de7821906c20b7','d3782a79216c60cc','3b69d2ba896c1687'],
        'farm':['ed179b899f775fe7','98c4ce3aca42114e','593bad636b68fda6']
    }.items():
        for i,key in enumerate(keys):
            size=1024 if name=='map' else [136,124,124][i]
            file='branch-'+name+['','-blue','-red'][i]+'.png'
            pixels=texture2ddecoder.decode_etc2a8(source(file,key),size,size)
            image=Image.frombytes('RGBA',(size,size),pixels,'raw','BGRA')
            image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    export_lane_banners()
    export_death_recap()
    for name,model,key in [
        ('archer0','fc9125b6aed4ba17','517558b46399be97'),
        ('archer1','50dffead826ee85d','55ab35c167a0b1c4'),
        ('ballista0','c2593d8990727e5d','f6127ca624aa557d'),
        ('ballista1','14093f05866beffe','dc12ed9d0ec74177'),
        ('cannon0','c78a849475762807','3d76e286cfe1331b'),
        ('super0','586252158a0aec7e','2410271ab66061eb'),
        ('super1','cdf5f98c7f2f7ce7','20932f0732e29487'),
    ]:
        mesh(name+'.json',model,name)
        texture(name+'-body.png',key,128,128)
    mesh('falcon.json','5e88650d0c4ecc43','falcon')
    image=astc(source('falcon-body.png','92c294130072e744'),256,256,(8,8))
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/'falcon-body.png')
    texture('tempest-body.png','553a4a28e7a8e82f',256,256)
    texture('volley.png','6cf821fd7eb93486',256,256)
    texture('lightning.png','43c47bdcb106825c',256,256)
    texture('frost.png','4f7e6255bdddadbc',256,256)
    texture('snow.png','2aae931078d397a3',256,256)
    mesh('storm.json','1590d203e7442404','storm')
    texture('storm-body.png','5c8b1c730e794a7a',512,512)
    mesh('overlord.json','a2f3e8c9704e2f7c','overlord')
    mesh('tyrant.json','25427ab1d70a2b13','tyrant')
    export_river_parts()
    pixels=texture2ddecoder.decode_etc2a8(source('overlord-body.png','283dc715ba4e1fdc'),512,512)
    Image.frombytes('RGBA',(512,512),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/'overlord-body.png')
    image=astc(source('tyrant-body.png','8652fbbd94f1d6ea'),512,512,(8,8))
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/'tyrant-body.png')
    for name,model,key in [
        ('sprite','5c76a6ebce2d5163','8b50ad2179e08829'),
        ('cheetah','7792b108c50c9d9c','a324626891ca54c2'),
        ('cub','cc094be3dee03542','89e475e13b998293'),
        ('lizard','2278a0c230a45377','3c22da9f2eb6e334'),
        ('hatchling','6512f973977c6f00','d722a640a52f9804'),
        ('boar','cc6fbb3d5e2fdab8','f6f4d2c4a439a693'),
        ('piglet','d2367fac00ba4537','3aef7e3d680e214a'),
        # PVPMonster_BigBear_Low and the ETC2 stream matching the UV seams
        # of PVPMonster_bear_D_256 (Texture2D 6fb14ffadd5c16b4).
        ('bear','2531a826575afc98','2c94926abef23c2b'),
        ('firebeak','bfad29b30d15a47e','cfde1e3d3dcabf7f'),
        ('spiketail','e1cd7d8c9376e2e4','49d035fdfbb00c31'),
        ('warrior1','edc398b41f3a9f41','9fc38e936d6fa997'),
        ('warrior0','0ea7e94fdc1c1084','e2a7253ab0b917e6'),
        ('wizard1','1174217f23e9f206','9719c206e5995bb2'),
        ('wizard0','51cf2b5fa3d6bc98','5bc0a4702911502f'),
        ('cannon1','7769c4bfc5d3f92f','4ab06686d8cfb38f'),
        ('siege1','52efe09800939697','243d8b9436ac45ec'),
        ('siege0','1074e45282e59aa2','895cc472bb1ab67f'),
    ]:
        mesh(name+'.json',model,name)
        texture(name+'-body.png',key,256,256)
    export_lizard_warning()
    for name,model,key in [
        ('azure','5893adc1ca303b95','b3e3e37601f08f5f'),
        ('crimson','5db868b9ef67ec62','c45f880296335459'),
    ]:
        mesh(name+'.json',model,name)
        file=name+'-body.png'
        image=astc(source(file,key),256,256,(6,6))
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/file)
    for name,key in [('azure','f1d11e3683b3871a'),('crimson','76b39cb424ee8bd3'),
                     ('lizard','ce346b7a1ce77d66')]:
        mesh(name+'-detail.json',key,name,detail=True)
    mesh('vanguard.json','e63fda62f4fe708c','vanguard')
    export_unit_lighting()
    for name,model,diffuse in [
        # MeshFilter of Yun in the Wukong recall prefab e69917acf423b334.
        ('nimbus','6d807e5b1f7a5c42','2425b516b60c7d4d'),
        ('ruin0','a8c5ca40bad7b7b2','0ec5718d9c096b32'),
        ('ruin1','62bebe7ef0a7fa21','0ec5718d9c096b32'),
    ]:
        obj=next(o for o in UnityPy.load(source(name+'.json',model)).objects if o.type.name=='Mesh')
        m=obj.read()
        h=MeshHandler(m,version=(2022,3,5,1))
        h.process()
        def pack(rows):return [round(x,6) for row in rows for x in row]
        data=dict(position=pack(h.m_Vertices),uv=pack(h.m_UV0),index=[i for sub in h.get_triangles() for tri in sub for i in tri])
        (out/(name+'.json')).write_text(json.dumps(data,separators=(',',':')))
        if name=='nimbus':
            pixels=texture2ddecoder.decode_etc2a8(source('nimbus.png',diffuse),512,512)
            Image.frombytes('RGBA',(512,512),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'nimbus.png')
    texture('tower0.png','3f6da6aa0d9d9984',256,256)
    texture('tower1.png','a012d0f8328d721e',256,256)
    texture('base0.png','a12d303bd36a8974',256,256)
    structure_texture('base1.png','e8e976f6fa2baa8f')
    # Both tower DM prefabs use the same atlas. Station DM prefabs have
    # distinct baked textures and animated fracture rigs for each team.
    texture('ruin.png','0ec5718d9c096b32',256,256)
    texture('ruin-hd.png','3f3c67fa0d71e6a5',512,512)
    for name,key,diffuse in [
        ('crystal0','24390278b6b29f61','026b6a19105b2e5a'),
        ('crystal1','7cfa658b6eb152a0','310c8490c31c5bef')
    ]:
        mesh(name+'.json',key,name)
        structure_texture(name+'-body.png',diffuse)
    # Includes the signed vertex colors in the ruin and fracture meshes.
    export_structures()

    pixels=texture2ddecoder.decode_etc2a8(source('arcana-slot.png','8f1259c0fd638018'),92,92)
    Image.frombytes('RGBA',(92,92),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'arcana-slot.png')

    # Battle_KillNotify_Stage1–3 and Battle_KillNotify_Bg_Mini_Red.
    for name,key,w,h in [
        ('blue','dd79636befaa9fed',512,60),
        ('purple','739aac9b41c7cc9c',512,60),
        ('gold','31541bd743b8d134',512,60),
        ('red','90aca3b8423780c7',256,48),
    ]:
        file='notify-'+name+'.png'
        data=source(file,key)
        assert len(data)==w*h
        pixels=texture2ddecoder.decode_etc2a8(data,w,h)
        Image.frombytes('RGBA',(w,h),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    for name,key,rect in [
        # Visually matched danger-zone fill and rim from the ETC2 streams.
        ('danger-zone','2dc4621adf13d516',(34,34,222,222)),
        ('aim-line','d6981151c4c87831',(52,0,204,256)),
        ('aim-arrow','54e3ce1406d514c7',(18,108,217,153)),
        ('aim-range','5575e653e7db77a8',(36,40,218,222)),
    ]:
        file=name+'.png'
        pixels=texture2ddecoder.decode_etc2a8(source(file,key),256,256)
        image=Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        image.crop(rect).save(out/file)
        sources[file]['rect']=rect
    for file,key in [('danger-rim.png','716a986003ebd6c3'),('danger-hit.png','e70844dd5549eb2b')]:
        pixels=texture2ddecoder.decode_etc2a8(source(file,key),128,128)
        Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    export_cards()
    # 3011000 and 3053700 card portraits, matched to their square icons.
    texture('110-card.png','7d5f0dee8f1a71c3',180,280)
    texture('537-card.png','4a3302d4584aeb4b',180,280)
    # Starry portrait backdrop from the 180 x 280 ETC2 streams.
    texture('lineup-sky.png','82ad7a7a1054e02a',180,280)
    # HeroJob banners. The unlabelled ETC2 streams were paired visually.
    for role,key in {
        'fighter':'2de6f2e85fb17063','mage':'ce6f99cedc31c19b','marksman':'56a7a3064467818d',
        'tank':'735bc1e34116f340','assassin':'d1fa11c963e308b1','support':'df80e7a42db2517c'
    }.items():
        file='role-'+role+'.png'
        pixels=texture2ddecoder.decode_etc2a8(source(file,key),264,72)
        image=Image.frombytes('RGBA',(264,72),pixels,'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    texture('canyon.png','6fccbd48dd934280',1024,1024)
    texture('settlement.png','95ae177a27fb0f6a',1024,1024)
    for atlas_name,key,height,regions in [
        # WishAdd1 and WishDel1 in the 34cf79a866ae5889 sprite table.
        ('019_Mall_GroupCommon_Atlas_LOD3','f19b33c303327676',512,{
            'favorite':(943,342,981,380),'favorite-on':(983,342,1021,380)}),
        ('Loading_Atlas','ab21189399c335fd',512,{
            # Sprite rectangles in 67d271c0d5b27b07, in top-left coordinates.
            'loading-blue':(719,77,795,159),'loading-red':(187,87,263,169),
            'versus':(835,268,943,318),'card-blue':(526,121,670,211),'card-gold':(866,121,1010,211)}),
        ('Settlement_Atlas','ece4655b7e264602',1024,{
            'mvp':(738,210,828,234),
            'stats':(35,153,68,182),'record':(175,153,210,189)}),
    ]:
        pixels=texture2ddecoder.decode_etc2a8(source(atlas_name,key),1024,height)
        atlas=Image.frombytes('RGBA',(1024,height),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        for name,rect in regions.items():
            atlas.crop(rect).save(out/(name+'.png'))
            sources[name+'.png']=dict(atlas=atlas_name,rect=rect)
    # Sprite rectangles in the MiniMap_Atlas serialized file ec56f46b7e2ed32b.
    pixels=texture2ddecoder.decode_etc2a8(source('MiniMap_Atlas','2d09853fdf3a5c0d'),2048,2048)
    atlas=Image.frombytes('RGBA',(2048,2048),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    for name,rect in {
        'recall':(0,148,92,240),'overlord':(627,109,715,197),'overlord-dark':(433,0,521,88),
        'tyrant':(535,353,623,441),'tyrant-dark':(357,359,445,447),'storm':(535,442,623,530),
        'supply':(165,119,185,139),
        'danger':(875,805,899,869),
        # The stripped Map_Track prefabs retain names but no sprite rectangles.
        # Match the paired silhouettes directly in the same ETC2 atlas.
        'rocket-blue':(836,532,932,581),'rocket-red':(589,710,638,806),
        'arrow':(836,454,944,520),'track-blue':(962,65,1084,114),'track-red':(1027,0,1149,49)
    }.items():
        file='map-'+name+'.png'
        atlas.crop(rect).save(out/file)
        sources[file]=dict(atlas='MiniMap_Atlas',rect=rect)
    export_map_units(atlas)
    export_enemy_portraits(atlas=atlas)
    export_map_motion()
    export_lane_guides()
    export_map_indicators()
    export_bar_atlases()
    export_units(False, None)
    export_timers()
    # Reuse APK effects for skills, impacts and defensive fire.
    for file,key,size in [('heal-badge.png','8e7969f11ce883c7',128),
                          ('heal-pulse.png','0aa44e2e180a7e9a',128),
                          ('thunder-ring.png','697e22991b6f0fa6',128),
                          ('thunder-core.png','38fcd01faa3c2147',128),
                          ('thunder-flash.png','f78fa50745d2ac0e',128),
                          ('fire-pulse.png','6acd355338e593cd',128),
                          ('ember.png','cbace0ecb93cad78',128),
                          ('blaze.png','6f649bf8ddf19c9b',128),
                          ('shadow-dagger.png','4e679abddc9ce056',256),
                          # Visually matched effect streams for the fist and release ring.
                          ('divine-fist.png','9723bf1be578eab4',256),
                          ('feather-ring.png','a4e11a4bb616e704',128),
                          ('melee-hit.png','b143641ac34d1301',128),
                          ('melee-crit.png','f603b548a405f223',256),
                          ('kaizer-blade.png','5f46d648ad9ab981',128),
                          ('arthur-flame.png','a1dc652553156f71',256),
                          ('cudgel-mark.png','03b12513f131a1fd',128),
                          ('ram-fissure.png','9fee6e0c6d9e4868',128),
                          ('slam-crater.png','e95263b19bdeab2e',256),
                          ('slam-dust.png','ba5f3ec0e8525919',128),
                          ('slam-vortex.png','4d1bccff7fac42bb',128),
                          ('hammer-rocks.png','f7b0aec9453f1fd2',128),
                          ('hammer-impact.png','009c54bfd2149f9f',128),
                          ('meteor.png','6ce367e07ea4a94c',128),
                          ('petals.png','d0b0b4a502a5007f',128),
                          ('charm.png','31c4bc74435cd62d',128),
                          ('heart.png','300bc02c225d0a32',128),
                          ('soul-blast.png','b593cac2c7b2a8e7',64),
                          ('defense-blue.png','746363a9e64a9126',128),
                          ('defense-red.png','c652c7eb54b5bdaf',128),
                          ('earworm.png','5e8f096c4c4fff78',256)]:
        data=source(file,key)
        assert len(data)==size*size
        pixels=texture2ddecoder.decode_etc2a8(data,size,size)
        Image.frombytes('RGBA',(size,size),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    # 32px UI_xdt minimap icons from the 12.1.1.10 ETC2 streams.
    for name,key in [('attack','1415e87d46a830c5'),('retreat','53f2b2ba213e1b66'),
                     ('gather','1fffad1ced2ff815'),('caution','83259428712ae96b')]:
        file='signal-'+name+'.png'
        data=source(file,key)
        assert len(data)==32*32
        pixels=texture2ddecoder.decode_etc2a8(data,32,32)
        Image.frombytes('RGBA',(32,32),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    # Battle_SoldierAttack and Battle_AttackOrgan are separate 110px RGBA streams.
    for name,key in [('minion','3149a9c9c370c11b'),('tower','57f80d1525006d74')]:
        file='attack-'+name+'.png'
        pixels=source(file,key)
        assert len(pixels)==110*110*4
        Image.frombytes('RGBA',(110,110),pixels).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    export_awards()
    export_badges()
    export_controls()
    export_attack_buttons()
    export_skill_controls()
    export_precision()
    export_ready()
    export_joystick()
    export_layout_controls()
    export_info(None, False, sources)
    export_health_warning()
    export_gestures()
    export_edge_alert()
    b=source('Battle_Atlas','64e7ea83760ecd5e')
    pixels=texture2ddecoder.decode_etc2a8(b,2048,2048)
    atlas=Image.frombytes('RGBA',(2048,2048),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    for name,rect in [('hourglass',(1663,380,1733,450)),('bounty',(1001,0,1070,77))]:
        atlas.crop(rect).save(out/(name+'.png'))
        sources[name+'.png']=dict(atlas='Battle_Atlas',rect=rect)

if __name__=='__main__':
    export_field()
    (out/'sources.json').write_text(json.dumps(sources,indent=2)+'\n')
