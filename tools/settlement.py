"""Extract the two localized titles, TotalScore decoration and team strips."""
from struct import pack
from export import Image, UnityPy, out, source, sources, texture2ddecoder


def export_settlement():
    score = source('settlement/score', '1d180e026fce77ae')
    menu = source('settlement/menu', '0d39b09ebfc786c5')
    for filename, suffix, texture, stream, size, prefab in [
        ('victory', 'Img_victory', 'e16db8e4138d219a', '2bd2aa4d19671eca', (222,46), 'f285b9bd20e6ba6c'),
        ('defeat', 'Img_ShiBai', 'f89109d6ea990e83', '567af04f447c2d49', (222,46), '1964cd3ceb5a46f2'),
        ('score-center', 'Img_Bule', '82c5825a9009db0a', 'd7b93bf9a5f2712c', (360,112), score),
        ('score-blue', 'Effect_T2', '54605274c65c2806', '274010bd958235d8', (304,72), score),
        ('score-red', 'Effect_T1', '64b87221f695d185', 'fb330ac0c94b19eb', (304,72), score),
        ('board-blue', 'Bg_ListMenuBlue', '7c99d04cae8e35b4', '8214fc6d904c08fb', (344,32), menu),
        ('board-red', 'Bg_ListMenuRed', '4e9140b01c393e9d', 'a53dbcc257d465a0', (344,32), menu),
    ]:
        prefix = 'settlement/'+filename
        localized = isinstance(prefab, str)
        package = '2000000000' if localized else '0'
        if localized:
            prefab = source(prefix+'/prefab', prefab, package)
        data = source(prefix+'/texture', texture, package)
        objects = list(UnityPy.load(data).objects)
        sprite, = [o for o in objects if o.type.name=='Sprite']
        assert pack('<q', sprite.path_id) in prefab
        tex, = [o.read() for o in objects if o.type.name=='Texture2D']
        assert tex.m_Name=='BattleSettle_'+suffix
        assert (tex.m_Width,tex.m_Height)==size and tex.m_TextureFormat==(4 if localized else 47)
        name = filename+'.png'
        raw = source(name, stream, package)
        assert len(raw)==tex.m_CompleteImageSize
        sources[name]['match']='visual'
        if not localized:
            raw = texture2ddecoder.decode_etc2a8(raw,*size)
        image = Image.frombytes('RGBA',size,raw,'raw','RGBA' if localized else 'BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
