"""Hero proficiency and the five-axis evaluation in Form_PvpNewProfit_New."""
from struct import pack,unpack_from
from UnityPy.export.Texture2DConverter import astc
from export import source,sources,out,Image,UnityPy,json,texture2ddecoder
from motion import decode


def export_profit():
    form = source('profit/form','2f4295271d16eb14')
    objects = list(UnityPy.load(form).objects)
    names = {o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    nodes = {o.path_id:o.read() for o in objects if o.type.name in ('Transform','RectTransform')}
    def path(tr):
        parent = tr.m_Father.path_id
        return (path(nodes[parent])+'/' if parent else '')+names[tr.m_GameObject.path_id]
    root = 'Form_PvpNewProfit_New/Center/Panel'
    graph = root+'/Evaluation/AbilityGraph/Content/'
    rects = {path(tr):tr for tr in nodes.values()}
    panel = rects[root].m_GameObject.path_id
    animator, = [o.get_raw_data() for o in objects if o.type.name=='Animation'
                 and unpack_from('<q',o.get_raw_data(),4)[0]==panel]

    def pair(v):
        return [round(v.x,3),round(v.y,3)]
    data = dict(rate=60,points=[pair(rects[graph+'t'+str(i)].m_AnchoredPosition) for i in range(6)],
                chart=pair(rects[graph+'Bg'].m_SizeDelta),center=pair(rects[graph+'Bg'].m_AnchoredPosition),
                slider=pair(rects[root+'/Award/ProficiencyInfo/ProficiencySliderBg'].m_SizeDelta))
    for i,label in enumerate(['输出','生存','团战','发育','KDA'],1):
        node = rects[graph+'SomeTitle'+str(i)].m_GameObject.path_id
        assert any(label.encode() in o.get_raw_data() for o in objects
                   if o.type.name=='MonoBehaviour' and unpack_from('<q',o.get_raw_data(),4)[0]==node)
    for key,kind,count in [('9c32a7b50e28815f','In',21),('6ac000bf787646cc','Out',17)]:
        raw = source('profit/'+kind,key)
        clip, = UnityPy.load(raw).objects
        assert pack('<q',clip.path_id) in animator
        assert b'PvpNewProfit_'+kind.encode() in clip.get_raw_data()
        frames = decode(raw,{},ui=True)
        assert frames['rate']==60 and len(frames['rows'])==count
        columns = {channel:i for i,(channel,prop) in enumerate(frames['tracks']) if prop=='scalar'}
        order = [columns['','m_Alpha'],columns['WinOrLoseTitle','m_AnchoredPosition.y'],
                 columns['Award','m_AnchoredPosition.x']]
        data[kind.lower()] = [[row[j] for j in order] for row in frames['rows']]

    for label,key,stream,expected in [
        ('graph','5a51c5f888195ccc','237bbf7d11b33c16','PlayerInfo_Bg_DateBg'),
        ('stand','be55f5876cbaad28','f91e84008bfd189a','BattleSettle_HappyHouse_Btn_Stand')
    ]:
        bundle = list(UnityPy.load(source('profit/'+label,key)).objects)
        sprite, = [o for o in bundle if o.type.name=='Sprite']
        assert pack('<q',sprite.path_id) in form
        tex, = [o.read() for o in bundle if o.type.name=='Texture2D']
        assert tex.m_Name==expected
        w,h = tex.m_Width,tex.m_Height
        name = 'profit-'+label+'.png'
        pixels = source(name,stream)
        assert len(pixels)==tex.m_CompleteImageSize
        if tex.m_TextureFormat==50:
            image = astc(pixels,w,h,(6,6))
        else:
            assert tex.m_TextureFormat==47
            image = Image.frombytes('RGBA',(w,h),texture2ddecoder.decode_etc2a8(pixels,w,h),'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
        sources[name].update(match='visual',sprite=expected,form='profit/form')

    atlas = UnityPy.load(source('profit/atlas','0a741e71988b0a79'))
    sprites = {}
    for o in atlas.objects:
        if o.type.name=='Sprite':
            s = o.read(check_read=False)
            sprites[s.m_Name] = s
    raw = source('Settlement_Atlas','ece4655b7e264602')
    pixels = texture2ddecoder.decode_etc2a8(raw,1024,1024)
    sheet = Image.frombytes('RGBA',(1024,1024),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    for label,suffix in [('base','ImgE_xpeirenc_ePVPelvelO_wn'),('gain','ImgE_xpeirenc_ePVPelvelo_ver'),
                         ('track','ImgE_xpeirenc_eBg'),('frame','HapypHoues_SeflHeaFdrame'),('line','Bg_iLne')]:
        sprite = 'BtatleeSttl_e'+suffix
        assert sprite.encode() in form and sprites[sprite].m_RD.settingsRaw==64
        r = sprites[sprite].m_RD.textureRect
        box = list(map(round,[r.x,1024-r.y-r.height,r.x+r.width,1024-r.y]))
        name = 'profit-'+label+'.png'
        sheet.crop(box).save(out/name)
        sources[name] = dict(atlas='Settlement_Atlas',rect=box,sprite=sprite,form='profit/form')
    (out/'profit.js').write_text('export const profit='+json.dumps(data,separators=(',',':'))+'\n')
