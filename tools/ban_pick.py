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
                sprites[s.m_Name]=s.m_Rect
    def extract(file,sprite,width,height,**extra):
        r=sprites[sprite]
        assert (r.width,r.height)==(width,height)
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
        ('swap','ExchangeBtn','CmomonB_tn_xEchagneBtn',58,58),
        ('help','Image','HreoSeelct_cIon_eWnhao',18,18)
    ]:
        sheet=hero_sheet if key=='help' else common
        texture='010_HeroSelect_GroupCommon_Atlas_LOD3' if key=='help' else atlas
        image(control,sprite,texture)
        sheet('select-'+key+'.png',sprite,w,h,control=control,form='hero-select/form')
    sprite='GolbalF_ram_eJiaBnian2'
    colors={}
    for side in ('Blue','Red'):
        raw=image(side,sprite,atlas)
        colors[side]=[round(x*255) for x in struct.unpack_from('<4f',raw,44)]
    common('select-camp.png',sprite,100,10,control='CampColor',form='hero-select/form',colors=colors)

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
