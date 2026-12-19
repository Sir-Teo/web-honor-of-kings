"""Projectile geometry from the minion and siege cart effects."""
from effect_mesh import effect_mesh
from export import out,json,source,Image,texture2ddecoder

def export_lane_shots():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('bolt','a72ebe311546824e','67c970dbd54139bd','32c8dbc8605308c3','d27b0f084035fccf'),
        ('shell','df577715ad2ea903','bdb353974f736485','c2e54b9f102e2ed9','56290e5b4438075e'),
        ('trail','b7e120bf850e82cc','6fd243d7dd85fb52','b455aae6260828b5','189384b5cab25899')
    ]:
        parts[name]=effect_mesh('lane-shots/'+name,prefab,mesh,material,tex)
    (out/'lane-shots.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    # Visual matches from the separate ETC2 streams. Reuse the two colored
    # streaks for wizard bolts and Vanguard shots in the browser.
    for name,key in [('bolt','7886b3f7ea1f9534'),('blue','23e14470118ebc83'),('red','d147e166636fe88c')]:
        file='lane-'+name+'.png'
        pixels=texture2ddecoder.decode_etc2a8(source(file,key),128,128)
        image=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
