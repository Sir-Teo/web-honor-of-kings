"""Read named unit sprites from the APK's UI3D MiniMap atlas."""
import struct
from export import source, sources, out, UnityPy, Image, texture2ddecoder


def export_map_indicators():
    # These three sprites have separate streams outside MiniMap_Atlas.
    # Match the blue/red pair and the quarter-circle by dimensions and alpha.
    for label, meta, key in [
        ('Normal', 'f23804d0600b70df', 'ac79ccc83e7f21c9'),
        ('Red', 'ab8569e599f1c09d', '98a78c264a333d9a'),
        ('Circle', '5fc3ae7e6d5126c7', 'f7a0d3a245bfbe72'),
    ]:
        sprite = 'Map_Skill_Indicator_'+label
        objects = UnityPy.load(source(sprite, meta)).objects
        tex = next(o.read() for o in objects if o.type.name == 'Texture2D')
        assert tex.m_Name == sprite
        size = tex.m_Width, tex.m_Height
        file = 'map-aim-'+label.lower()+'.png'
        data = source(file, key)
        assert len(data) == tex.m_StreamData.size
        if label == 'Circle':
            assert tex.m_TextureFormat == 47 and size == (136, 136)
            pixels = texture2ddecoder.decode_etc2a8(data, *size)
            image = Image.frombytes('RGBA', size, pixels, 'raw', 'BGRA')
        else:
            assert tex.m_TextureFormat == 4 and size == (72, 29)
            image = Image.frombytes('RGBA', size, data)
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file].update(sprite=sprite, match='visual')


def export_map_units(atlas):
    meta = source('MiniMap_Atlas.prefab', '83b04b8c7160ae2a')
    # Both hero warning prefabs have a single UI3D Mark. Check the shared
    # MiniMap_Atlas object ID and the exact length-prefixed sprite name.
    for side, key in [('Alice','bc3aff08ae371e4d'),('Enemy','7930e4cb8b18ae7a')]:
        name = 'Map_HeroLowHPWarning'+side
        prefab = source(name, key)
        assert name.encode() in prefab
        mark, = [o for o in UnityPy.load(prefab).objects if o.type.name == 'MonoBehaviour']
        assert struct.pack('<qI', -1060380616689393933, 6)+b'bl_Hp2' in mark.get_raw_data()
    names = {
        'low-hp': 'bl_Hp2',
        'troop-blue': 'friend', 'troop-red': 'enemy',
        'ring-green': 'Img_Map_GreenLoop', 'ring-yellow': 'Img_Map_YellowLoop',
        'vanguard': 'Icon_ZhuZaiXianFeng000',
        'shadow': 'Icon_AnYingXianFeng000',
        'tempest': 'Icon_FengBaoXianFeng000',
        'portal': 'Icon_ChuanSongKou',
        'spirit-blue': 'Icon_shiyeguai',
        'spirit-red': 'Icon_shiyeguai_Enemy',
        'watch-blue': 'Icon_shiyedaoju',
        'watch-red': 'Icon_shiyedaoju_Enemy',
    }
    for name, sprite in {
        'overlord': 'xiaozhuzai', 'overlord-dark': 'Dalong2',
        'tyrant': 'Xiaolong', 'tyrant-dark': 'heianbaojun', 'storm': 'yuangubaojun',
    }.items():
        names[name+'-down'] = 'Icon_'+sprite+'_Dead'
    names['golem'] = 'Icon_XiaoGuai_1'
    names['wild'] = 'Icon_XiaoGuai_2'
    for side in ('blue', 'red'):
        names['cannon-'+side] = 'Img_Map_PaoChe_'+side
        names['siege-'+side] = 'Img_Map_PaoChe_Strengthen_'+side
        names['super-'+side] = 'Img_Map_ChaoJiBing_'+side
        names['ring-'+side] = 'Img_Map_'+side.title()+'Loop'
        names['hp-'+side] = 'Img_Map_'+side.title()+'Loop_Hp'
    for key, sprite in names.items():
        pos = meta.index(struct.pack('<I', len(sprite))+sprite.encode())
        x, y, _, _, _, _, right, bottom = struct.unpack_from('<8f', meta, pos-36)
        rect = tuple(round(v*atlas.width) for v in (x, 1-y, right, 1-bottom))
        file = 'map-'+key+'.png'
        atlas.crop(rect).save(out/file)
        sources[file] = dict(atlas='MiniMap_Atlas', sprite=sprite, rect=rect)
