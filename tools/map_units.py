"""Read named unit sprites from the APK's UI3D MiniMap atlas."""
import struct
from export import source, sources, out


def export_map_units(atlas):
    meta = source('MiniMap_Atlas.prefab', '83b04b8c7160ae2a')
    names = {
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
