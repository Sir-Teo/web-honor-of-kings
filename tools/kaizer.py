"""MoKai Blade Tempest and Invincible Warrior particle prefabs."""
from effect_mesh import effect_mesh
from export import out,json,texture

def export_kaizer():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('cut','0da5cf1e7f4762ec','cd7463b2bf98c29e','ae7d3f627c2fd9a5','aa300547b8076aec'),
        ('armored','c043ac7a92354719','ef2485255d39eb86','670e2d04d5967780','2392b03d914689a1'),
        ('slash','fbd0a55ec97bcd41','6bb0233759a0f5fd','7482683226e9ae14','326f7ae26040f7ba'),
        ('arc','5127ba2aa3e5f652','200f1210b2799001','9148246fe354418c','053d82a9f7db956f'),
        ('coil','69c97f681b541bd0','ee3e99033cb27ea1','33f183db01847dab','c29653a0908f3570'),
        ('wind','69c97f681b541bd0','aea431397c1c7f6e','3462fd76264b0124','3bad7e38897fc3bf'),
        ('rise','69c97f681b541bd0','39f1bd804b2fedc1','d858523a4aaeffb5','50f406cdc28b9885'),
        ('pulse','ffef4bed4d822e9f','0924c840fbb6f0ef','12cff1780091b036','b570644dc7d29b01')
    ]:
        parts[name]=effect_mesh('kaizer/'+name,prefab,mesh,material,tex)
    (out/'kaizer.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    texture('kaizer-arc.png','80fb3a53522eaa03',128,128)
    texture('kaizer-trail.png','ef21178c5dcb40e4',128,128)
    texture('kaizer-burst.png','f698efb6a483f41b',128,128)
