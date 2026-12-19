"""Hero selection art from the 12.1.1.10 Ban/Pick form and its common atlas."""
from export import Image, UnityPy, out, source, sources, texture2ddecoder

def export_ban_pick():
    form=source('ban-pick/form','fef5b7fc6cba0d08')
    assert all(label.encode() in form for label in (
        'Form_HeroSelectBanPick','LeftListBan','RightListBan','btnBan','btnPick','BranchTab'))
    atlas=source('ban-pick/atlas','1fc3f72a6db7cbc3')
    objects=list(UnityPy.load(atlas).objects)
    record,=[o for o in objects if o.type.name=='Texture2D']
    texture=record.read()
    assert texture.m_Name=='010_HeroSelect_GroupCommon_Atlas_LOD3'
    assert (texture.m_Width,texture.m_Height,texture.m_TextureFormat)==(1024,512,47)
    raw=source('ban-pick/pixels','1f20abcaed93d90c')
    sources['ban-pick/pixels']['match']='visual'
    assert len(raw)==texture.m_CompleteImageSize
    rgba=texture2ddecoder.decode_etc2a8(raw,1024,512)
    sheet=Image.frombytes('RGBA',(1024,512),rgba,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    sprites={o.read().m_Name:o.read() for o in objects if o.type.name=='Sprite'}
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
        sprite=sprites[name]
        assert sprite.m_RD.texture.path_id==record.path_id
        r=sprite.m_Rect
        assert (r.width,r.height)==(w,h)
        x,y=int(r.x),sheet.height-int(r.y)-h
        rect=(x,y,x+w,y+h)
        file='bp-'+key+'.png'
        sheet.crop(rect).save(out/file)
        sources[file]=dict(atlas='ban-pick/pixels',rect=rect,sprite=name)
    timer=source('ban-pick/timer','48f65e9b1a3908ed')
    t,=[o.read() for o in UnityPy.load(timer).objects if o.type.name=='Texture2D']
    assert (t.m_Name,t.m_Width,t.m_Height,t.m_TextureFormat)==('HeroSelect_Bg_TimeBg',262,50,4)
    pixels=source('bp-time.png','bfd4d1578d23fe51')
    sources['bp-time.png']['match']='visual'
    assert len(pixels)==t.m_StreamData.size
    Image.frombytes('RGBA',(262,50),pixels).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'bp-time.png')
