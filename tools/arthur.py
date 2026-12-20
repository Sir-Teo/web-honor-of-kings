"""The XiangYu spell prefabs reference YaSe shield and seal materials."""
from effect_mesh import effect_mesh
from export import out,json,texture,hip_travel

def charge_motion():
    paths={action:hip_travel(166,action,last)
           for action,last in [('Spell1',6),('Atk1',10),('Atk2',10)]}
    (out/'arthur-motion.js').write_text('export const chargeMotion='+json.dumps(paths,separators=(',',':'))+'\n')

def export_arthur():
    charge_motion()
    parts={}
    for name,prefab,mesh,material,tex in [
        ('floor','4bbb726079a7079d','3d9b845d4f1b967b','f01ddf6c62f5cf1d','6041db10727511a8'),
        ('charge','4bbb726079a7079d','9d41f77a6f2c2e22','a36fbb4c119da987','22a3a8e4b0a5a192'),
        ('shield','7c2a86ccee3ad152','69304de31b7d75b5','d49e8ea346d70d54','a5964fb0d7cd3466'),
        ('trail','731953d741ae9eb8','3c14c7722e2b22d7','746bdb5026a539dd','85fb398df7defbeb'),
        ('seal','7489884c66fae857','0552d149b787f658','f7d73a774537d29a','7b2d419149d1fe94'),
        ('halo','2ada741fb848436a','db62907b2913bcc8','952dea5627f01637','f3e934aac1c631eb'),
        ('mark','288c9597baad5ed0','f6d6ffe724ec3f1e','210fc036d3500825','152660dde7ec690d'),
        ('ray','2ada741fb848436a','2dc23a315f6ef3bb','dd726f96ef3736c1','cabf8204d8bedc26')
    ]:
        parts[name]=effect_mesh('arthur/'+name,prefab,mesh,material,tex)
    (out/'arthur.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    # The shield is a mirrored half texture matched to both YaSe Dun UV sets.
    texture('arthur-shield.png','5e65d39dcc559070',128,128)
    texture('arthur-seal.png','66c8356bb443dcfb',128,128)
    texture('arthur-trail.png','375af7e10575112b',128,128)
    texture('arthur-charge.png','d65c3f5344dac0ef',128,128)
