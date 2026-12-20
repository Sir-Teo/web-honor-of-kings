"""Extract the 5v5 confirmation artwork and UI tracks from APK 12.1.1.10."""
from struct import pack
import json
from UnityPy.export.Texture2DConverter import astc
from export import Image, UnityPy, out, source, sources, texture2ddecoder
from motion import decode


def export_match_confirm():
    def read(name,key):
        return source('match-confirm/'+name,key)
    form=read('form','404a7fe0d2673538')
    panel=read('panel','28bc81e73aec0d10')
    backdrop=read('backdrop','2b94a3e399e10b08')
    assert b'009_Matching/FormPart/NormalRoot' in form
    objects={o.path_id:o for o in UnityPy.load(panel).objects}
    slots={}
    for o in objects.values():
        if o.type.name!='RectTransform': continue
        tr=o.read(check_read=False)
        name=objects[tr.m_GameObject.path_id].read(check_read=False).m_Name
        if name.startswith('icon') and name[4:].isdigit():
            assert tr.m_SizeDelta.x==tr.m_SizeDelta.y==80
            slots[int(name[4:])]=round(tr.m_AnchoredPosition.x)
    assert len(slots)==10
    def extract(name,key,stream,title,fmt,size,prefab):
        blob=list(UnityPy.load(read(name+'-texture',key)).objects)
        tex,=[o.read() for o in blob if o.type.name=='Texture2D']
        assert tex.m_Name==title and (tex.m_Width,tex.m_Height)==size and tex.m_TextureFormat==fmt
        if prefab:
            assert (title+'.png').encode() in prefab
            assert any(pack('<q',o.path_id) in prefab for o in blob if o.type.name=='Sprite')
        data=read(name+'-pixels',stream)
        assert len(data)==tex.m_CompleteImageSize
        sources['match-confirm/'+name+'-pixels'].update(match='visual',texture=title)
        if fmt==50:
            image=astc(data,*size,(6,6))
        else:
            decode_etc=texture2ddecoder.decode_etc2a8 if fmt==47 else texture2ddecoder.decode_etc2
            image=Image.frombytes('RGBA',size,decode_etc(data,*size),'raw','BGRA')
        image=image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        if prefab:
            file='match-'+name+'.png'
            image.save(out/file)
            sources[file]=dict(stream='match-confirm/'+name+'-pixels',texture=title)
        return image,blob

    for name,key,stream,suffix,fmt,size in [
        ('map','6231de41707c417c','27f902f3954adbe7','Bg_Map3_copy_0',45,(232,232)),
        ('orbit','2fae38d71d12dad2','17a0c2b7651629e1','Img_Bg_copy_0',50,(310,296)),
        ('diamond','06b85734548fe429','20df1712320e999d','Img_Bg3',47,(360,360)),
        ('blue','fdc0c3998f6b3eea','48ff0c6f9a4e8c26','Img_BlueBg',50,(630,216)),
        ('red','6ef617d6bc99bbbf','a3d739e6914a6b47','Img_RedBg',50,(630,216)),
    ]:
        extract(name,key,stream,'MatchingUI_'+suffix,fmt,size,backdrop)
    extract('accept','83799428b19c30be','a204e321f0153a17','Match_Btn_Yellow72',50,(330,106),panel)
    atlas,blob=extract('atlas','db3f84fea9cd53c3','596605226bccd256',
                       '009_Matching_GroupCommon_Atlas_LOD3',47,(512,512),None)
    for team,alias in [('blue','MtachignUI_mIg_PalyeruBle'),('red','MtachignUI_mIg_PalyereRd')]:
        assert alias.encode() in panel
        sprite,=[s for s in (o.read(check_read=False) for o in blob if o.type.name=='Sprite') if s.m_Name==alias]
        x,y,w,h=map(int,(sprite.m_Rect.x,sprite.m_Rect.y,sprite.m_Rect.width,sprite.m_Rect.height))
        assert w==h==63
        bounds=(x,512-y-h,x+w,512-y)
        file='match-player-'+team+'.png'
        atlas.crop(bounds).save(out/file)
        sources[file]=dict(atlas='match-confirm/atlas-pixels',sprite=alias,rect=bounds)

    def clip(label,key,name,frames):
        obj,=[o for o in UnityPy.load(read(label,key)).objects if o.type.name=='AnimationClip']
        raw=obj.get_raw_data()
        assert raw.startswith(pack('<I',len(name))+name.encode())
        data=decode(bytes(144)+raw,{},ui=True)
        assert data['rate']==60 and len(data['rows'])==frames
        channels={}
        index=0
        for node,prop in data['tracks']:
            channels[node]=[round(r[index],5) for r in data['rows']]
            index+={'scalar':1,'scale':3,'quaternion':4}[prop]
        return channels
    enter=clip('entry','cfd4cfe33d0d507d','Form_MatchingConfirmBox_FadeIn',139)
    timer=clip('timer','1b49fd5ba9a0fab7','Form_MatchingConfirmBox_Timer',1801)
    path='pnlAutoLoadBgRoot/MatchingConfirm_pnlAutoLoadBg/Bg/Pnl_Bg/'
    tracks=dict(slots=[slots[i] for i in range(1,11)],rate=60,
                button=enter['Panel/btnGroup'],show=enter['Panel/btnGroup','m_Alpha'],
                players=enter['Panel/stateGroup','m_Alpha'],count=enter['Panel/TxtReadyNum','m_Alpha'],
                arena=enter[path+'Bg02','m_Alpha'],frame=enter[path+'Bg03','m_Alpha'],
                clock=enter['Panel/Timer','m_Alpha'],fill=timer['','m_FillAmount'])
    (out/'match-confirm.js').write_text('export const confirmation='+json.dumps(tracks,separators=(',',':'))+'\n')
