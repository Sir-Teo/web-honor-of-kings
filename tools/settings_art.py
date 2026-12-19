"""Export the APK's attack layout examples and shared settings UI."""
from struct import pack
from export import Image, UnityPy, out, source, sources, texture2ddecoder


def export_settings():
    prefab = source('settings/newbie', '90747cc742af3eb5')
    for key, record, stream, name, size in [
        ('basic', '7331571a4113bf4e', '3aca37bbe802ec08', 'Newbie_Setting_Attack_Mode_1', (476,296)),
        ('advanced', '65e3c89a976b3f83', '71a4f7b00370d69b', 'Newbie_Setting_Attack_Mode_2', (476,296)),
        ('tab', '3e54e6f32cdc5f7a', '7e87756fac8a8f8f', 'Common_GlowLine_Tab_Select', (328,88)),
        ('atlas', 'daffeeb1c821429a', '7deeaf118f940ab9', '014_Setting_GroupCommon_Atlas_LOD3', (512,512))
    ]:
        prefix = 'settings/'+key+'/'
        objects = list(UnityPy.load(source(prefix+'texture', record)).objects)
        texture, = (o.read() for o in objects if o.type.name=='Texture2D')
        assert (texture.m_Width, texture.m_Height)==size
        assert texture.m_Name==name and texture.m_TextureFormat==47
        sprites = {o.read().m_Name:o for o in objects if o.type.name=='Sprite'}
        if key in ('basic', 'advanced'):
            assert pack('<q', sprites[name].path_id) in prefab
        data = source(prefix+'pixels', stream)
        sources[prefix+'pixels']['match'] = 'visual'
        assert len(data)==texture.m_CompleteImageSize
        pixels = texture2ddecoder.decode_etc2a8(data, *size)
        image = Image.frombytes('RGBA', size, pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        if key!='atlas':
            image.save(out/f'settings-{key}.png')
            continue
        for part, sprite in {
            'selected':'Stetin_gImgq_ualtiySeelcted',
            'volume':'Stetin_gIco_nVol', 'voice':'Stetin_gIco_nMic',
            'meter':'Stetin_gBg_eKDuBra', 'track':'Stetin_gBg_eKDuBg'
        }.items():
            r = sprites[sprite].read().m_Rect
            x,y,w,h = map(int,(r.x,r.y,r.width,r.height))
            top = size[1]-y-h
            image.crop((x,top,x+w,top+h)).save(out/f'settings-{part}.png')
