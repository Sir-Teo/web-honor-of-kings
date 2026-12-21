"""The live Form_Surrender vote strip, controls, timer and transitions."""
import json
from apk_fields import fields
from ban_pick import atlas_sheet
from export import UnityPy, out, source
from loading import prefab


def export_surrender():
    settings = source('surrender/settings','0d31b1e3bfbe72ab')
    assert b'AutoRejectSurrendering' in settings
    form, _, curves, _ = prefab('d2e3e51040ef8081','Form_Surrender','surrender')
    objects = list(UnityPy.load(form).objects)
    names = {o.path_id:o.read(check_read=False).m_Name for o in objects if o.type.name=='GameObject'}
    parts = {}
    for o in objects:
        if o.type.name=='MonoBehaviour':
            r = fields(o)
            parts.setdefault(names[r['m_GameObject']['m_PathID']],[]).append((r,o.get_raw_data()))
    timer, = [f for f,_ in parts['PanelSurrender'] if 'm_totalTime' in f]
    assert timer['m_runImmediately'] and timer['m_closeBelongedFormWhenTimeup']
    data = dict(seconds=timer['m_totalTime'],rate=60)
    def tint(name):
        colors = {tuple(round(255*v) for v in f['m_Color'].values())
                  for f,raw in parts[name] if b'Battle_commoncolor1.png' in raw}
        color, = colors
        return '#%02x%02x%02x%02x'%color
    data['colors'] = dict(yes=tint('GreenSlot'),no=tint('RedSlot'),
                          empty=tint('LineBg'),timer=tint('process'))
    atlas = atlas_sheet('surrender','c00b04b6922498ec','baf0ec2c681f72ff',
                        '012_Battle_GroupCommon_Atlas_LOD3',2048,1024)
    for label,node,name,packed,w,h,border in [
        ('panel','PanelSurrender','Global_Frame_QiPao1','GolbalF_ram_eQiPoa1',20,20,6),
        ('compact','Img_SmallBig','Battle_Bg_TouXiangBg','BtatleB_g_TuoXiagnBg',12,12,4),
        ('button','Button_Surrender','Battle_Btn_MenuBtn','BtatleB_tn_eMnuBnt',12,12,4),
        ('arrow','Img_JianTou','Battle_Img_JianTou','BtatleI_mg_iJanTuo',11,20,0),
        ('cheer','Icon_Normal','Battle_Icon_PunchLine','BtatleI_conP_uncLhine',34,34,0)]:
        assert any((name+'.png').encode() in raw and packed.encode() in raw for _,raw in parts[node])
        atlas('vote-'+label+'.png',packed,w,h,asset=name,border=[border]*4)
    assert any(b'Battle_Icon_PunchMass.png' in raw for _,raw in parts['Icon_Light'])
    for button in ['Button_Reject','Button_AutoReject','Button_Switch1','Button_Switch2']:
        assert any(b'Battle_Btn_MenuBtn.png' in raw for _,raw in parts[button])

    def clip(name,key):
        return curves('PanelSurrender',name,key,data['rate'])
    shrink = clip('Surrender_tosmall','0f12e7b97d9f4673')
    alpha = shrink['ButtonGroup/Button_Surrender','m_Alpha']
    assert alpha==shrink['ButtonGroup/Button_Reject','m_Alpha']
    data['shrink'] = dict(width=shrink['','m_SizeDelta.x'],height=shrink['','m_SizeDelta.y'],
                          actions=alpha,scale=shrink['ButtonGroup','scaleX'],
                          title=shrink['Text','m_Color.a'],result=shrink['Text_tosmall','m_Color.a'])
    for mode,suffix,key in [('open','Display','f86889e16a09102a'),('close','Hide','be742a086cb5e5a2')]:
        tracks = clip('BtnAutoReject_'+suffix,key)
        data[mode] = {name:tracks['ButtonGroup/Button_'+actor,'m_AnchoredPosition.x']
                      for name,actor in [('yes','Surrender'),('no','Reject'),
                                         ('more','Switch1'),('auto','AutoReject')]}
    (out/'vote-motion.js').write_text('export const voteMotion='+json.dumps(data,separators=(',',':'))+'\n')
