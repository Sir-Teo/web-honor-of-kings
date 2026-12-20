"""YunYing battle particle meshes from the EN package."""
from effect_mesh import effect_mesh
from export import out,json,hip_travel

def export_spears():
    # Spell2_2 reaches the forward hip extreme at 5. The spear follows at 6.
    path=hip_travel(538,'Spell2_2',6)
    assert path[:2]==[0,0] and path[4]<path[5]==path[6]==1
    (out/'cloudchaser.js').write_text('export const cloudchaser='+json.dumps(path,separators=(',',':'))+'\n')
    parts={}
    for name,prefab,mesh,material,texture in [
        ('spin','4cd1839d1e3e5c2f','f280d566a082250a','243bc3b7f68317a7','042edc7996f8c35e'),
        ('cut','537d14b62138d169','32ed4632a0064fad','243bc3b7f68317a7','042edc7996f8c35e'),
        ('rush','24941175f654cf0b','0329051671be0e2c','ea8c8e12b87af783','25093b66d7da353b'),
        ('burn','33fe30a101beb77e','0b68d5f479e48458','124f51fc403fe46f','a951e293dbfc7964')
    ]:
        parts[name]=effect_mesh('ying/'+name,prefab,mesh,material,texture)
    (out/'spears.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
