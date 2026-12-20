"""Export Form_AddedSkill, the common skill selector in APK 12.1.1.10."""
from struct import pack,unpack_from
from export import source,sources,Image,UnityPy,texture2ddecoder,out,json
from loading import prefab
from ban_pick import atlas_sheet


def export_added_skill():
    form='Form_AddedSkill'
    data,_,curves,_=prefab('022d2060103669bd',form,'added-skill')
    objects={o.path_id:o for o in UnityPy.load(data).objects}
    names={o.path_id:o.read().m_Name for o in objects.values() if o.type.name=='GameObject'}
    nodes={o.path_id:o.read() for o in objects.values() if o.type.name=='RectTransform'}
    def path(rect):
        key=names[rect.m_GameObject.path_id]
        return path(nodes[rect.m_Father.path_id])+'/'+key if rect.m_Father.path_id else key
    center=form+'/Center/'
    info='Pnl_GridInfo/'
    grid=info+'Panel_Grid/ToggleList'
    toggle=grid+'/ScrollRect/Content/Toggle/'
    desc='Panel_SkillDesc/'
    controls={path(r)[len(center):]:r for r in nodes.values() if path(r).startswith(center)}
    def check(node,sprite):
        rect=controls[node]
        assert any(o.type.name=='MonoBehaviour' and unpack_from('<q',raw:=o.get_raw_data(),4)[0]==rect.m_GameObject.path_id
                   and sprite.encode() in raw for o in objects.values())
    def size(node):
        s=controls[node].m_SizeDelta
        return [round(s.x),round(s.y)]
    assert size('Pnl_GridInfo')==[896,639] and size('Panel_SkillDesc')==[384,-80]
    assert size(grid)==[788,432] and size(toggle[:-1])==[130,200]
    assert size(toggle+'Icon')==[108,108] and size(toggle+'IconFrame')==[112,112]
    assert size(toggle+'CheckMark')==[132,132]
    assert size(desc+'IconImg')==[96,96] and size(desc+'IconFrame')==[98,98]
    assert size(desc+'ContentImg')==[298,170]
    assert any(o.type.name=='MonoBehaviour' and unpack_from('<q',raw:=o.get_raw_data(),4)[0]==controls[grid].m_GameObject.path_id
               and raw[72:80]==pack('<2f',30,40) for o in objects.values())

    common=atlas_sheet('hero-select','7c553261ee791e02','64e7ea83760ecd5e',
                       '904_Common_GroupCommon_Atlas_LOD2',2048,2048)
    added=atlas_sheet('added-skill','e7025924550a6222','6856bc827accbf97',
                      '050_AddedSkill_GroupCommon_Atlas_LOD3',128,32)
    for key,node,sprite,w,h,sheet in [
        ('active',toggle+'CheckMark','GolbalF_ram_eSelcet2',112,112,common),
        ('play',desc+'VieoPlayBtn','HreoInof_VioePlaBytn',108,108,common),
        ('name',toggle+'TextFrame','CmomonB_g_SikllNmaeBg',95,32,added),
        ('tips',desc+'Img_DesBg','GolbalB_g_Tpis',10,10,added)]:
        check(node,sprite)
        sheet('spell-'+key+'.png',sprite,w,h,control=node,form='added-skill/'+form)
    # The frame and return button are already present in the draft sheets.
    for node in (desc+'IconFrame',toggle+'IconFrame'):check(node,'CmomonB_g_sikllFarmeB1g')
    check('Button_Close','GolbalB_tn_eRturBntn')
    check(desc+'ContentImg','80102.png')
    poster=source('added-skill/heal','3c45c1c72ea410b5')
    thumb,=[o.read() for o in UnityPy.load(poster).objects if o.type.name=='Texture2D']
    assert (thumb.m_Name,thumb.m_Width,thumb.m_Height,thumb.m_TextureFormat)==('80102',420,240,47)
    file='spell-heal.png'
    pix=source(file,'e109b97713450066')
    assert len(pix)==thumb.m_StreamData.size
    Image.frombytes('RGBA',(420,240),texture2ddecoder.decode_etc2a8(pix,420,240),'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file].update(match='visual',control=desc+'ContentImg')
    motion=dict(rate=60)
    for action,key,start in [('FadeIn','29068d3edb3801d8','f823e00bea18ee26'),
                              ('FadeOut','0acf541f5885b2b1','83e8f69ab1d2c5ba')]:
        clip=curves(form,action,key,60)
        initial=curves(form,action+'Start',start,60)
        tracks=motion[action]={}
        for part,node in [('back','Button_Close'),('header','Panel_TopBg'),('grid','Pnl_GridInfo'),('detail','Panel_SkillDesc')]:
            x='Center/'+node,'m_AnchoredPosition.x'
            alpha='Center/'+node,'m_Color.a' if part=='back' else 'm_Alpha'
            for track in (x,alpha):assert initial[track][0]==clip[track][0]
            tracks[part]=list(zip(clip[x],clip[alpha]))
    (out/'spell-motion.js').write_text('export const spellMotion='+json.dumps(motion,separators=(',',':'))+'\n')
