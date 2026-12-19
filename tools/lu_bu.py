"""Lu Bu LOD3 effect meshes and their APK material references."""
from effect_mesh import effect_mesh
from export import out,json

def export_lu_bu():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('arena','a32093ee1113edf8','3770f332058557db','5a007e5e88ac188b','c65d966694b8b49a'),
        ('rim','a32093ee1113edf8','eb137acad9d21e52','95aaca94e7effdd2','b197a4fec3f5d066'),
        ('warning','3c3ffb926e6ea2b0','af3b30aa1dee0f30','52f98a8ac0996581','df1a444c2d019c9b'),
        ('impact','3c3ffb926e6ea2b0','fb45cd31c97aa11a','c7260a26b59e9f6d','e448cc55b6287ce9'),
        ('blade','97851fc625116a86','9757f88425138cda','9d92e2c26fa09864','4ba6d0a7b9995f29'),
        ('slash','97851fc625116a86','2b95d9a89995de94','3008928ae2578ab6','0233e20d10e98620'),
        ('soul','ebadbb15d9621340','076e6b79b593fc84','39b66d084b8428c7','ae22b712bc3564ab'),
        ('shield','510b56d5a33b08d8','e7715d13558a0305','709a8a7622e4adfc','e223da97b07499f2'),
        ('swing','2676982474a9c8c3','46df3a8894ce1f24','194d87842b46e959','ce9290ccdc61d480')
    ]:
        if name=='arena':
            arena,clip=effect_mesh('lu-bu/arena',prefab,mesh,material,tex,
                animation_root='ms_Cpmj_pxy_125_s',clip_key='7ecdd0cdec4147e3')
            assert len(clip['tracks'])==160 and len(clip['rows'])==143
            parts[name]=arena
            (out/'halberds-rise.json').write_text(json.dumps(clip,separators=(',',':'),allow_nan=False)+'\n')
        else:
            parts[name]=effect_mesh('lu-bu/'+name,prefab,mesh,material,tex)
    (out/'lu-bu.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
