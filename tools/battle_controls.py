"""Standalone 12.1.1.10 battle sprites with their original transparent margins."""
from export import Image,UnityPy,out,source,texture2ddecoder

def export_controls():
    # Match the detached streams by dimensions and imagery. The level textures
    # have gaps at 60 or 120 degrees, beginning at twelve o'clock.
    for name,asset,record,key in [
        ('attack','commonAttack','6f7096a4dd595d62','6dd1e4929f61dc1f'),
        ('stick','rockingBar','e25965b2b0a3df3f','644f71b0f66c7039'),
        ('stick-base','rockingBarBg_Half','4b73aa93b939e704','73f14f4e41fc1b8f'),
        ('skill-frame','skillFrameBg_new','c8caec845a099237','e7f46f9c55557dae'),
        ('skill-rank-3','SkillLevel3','9a0a0254c8fd48cf','577ce2752529482f'),
        ('skill-rank-6','SkillLevel6','0d3ec0ea3f20b687','47bddd3a35ddb855')
    ]:
        export_sprite('Battle_'+asset,record,key,name+'.png')

    # Standalone objective announcements, visually matched to the detached
    # 100px portraits and the short version of the blue notification strip.
    export_sprite('Battle_KillNotify_Blue_Soldier','d0d2531b02037ea1','4081af2292e7e25d','notify-soldier.png')
    export_sprite('kn_Tower','f6af127f64dd5c71','a15e633d5318f446','notify-tower.png')
    export_sprite('Battle_KillNotify_Bg_Mini_Blue','e595883c1755a1e4','4197c5f173bef62a','notify-mini-blue.png')

def export_sprite(asset,record,key,file):
    objects=UnityPy.load(source(asset,record)).objects
    sprite=next(o.read() for o in objects if o.type.name=='Sprite')
    obj=next(o for o in objects if o.type.name=='Texture2D')
    tex=obj.read()
    assert sprite.m_RD.texture.path_id==obj.path_id and tex.m_Name==asset
    size=tex.m_Width,tex.m_Height
    assert size==(sprite.m_Rect.width,sprite.m_Rect.height)
    data=source(file,key)
    length=tex.m_CompleteImageSize
    if len(data)!=length:
        assert len(data)==(length+15)//16*16 and not any(data[length:])
        data=data[:length]
    if tex.m_TextureFormat==47:
        pixels=texture2ddecoder.decode_etc2a8(data,*size)
        image=Image.frombytes('RGBA',size,pixels,'raw','BGRA')
    else:
        assert tex.m_TextureFormat==4
        image=Image.frombytes('RGBA',size,data)
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/(file))
