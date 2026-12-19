"""Hou Yi's two arrow meshes and the skinned Burning Sun Arrow phoenix."""
from UnityPy.export.Texture2DConverter import astc
from effect_mesh import effect_mesh
from export import out,json,source,texture,Image

def export_bow():
    arrows={}
    for kind,prefab,mesh,material,tex in [
        ('arrow','fa0f1ca4e8ba0e15','5de2a7ffafbf2719','ce69f6045cc171d4','959caef7e7fda82b'),
        ('beam','f97966620b5ef0ce','4d7b22c23fa92221','5317a005a1a8317b','2b6541f49923dd8a'),
        ('ring','82c7f3e490519bd1','d13c01c3e3a2edac','d63ad170c4a2b434','8f0e9bbc7d4824f6'),
        ('flare','0df771dfff8ab85a','25c7ec73d7a5dcf7','349569f4668d1c18','149cd1e346f9acda')
    ]:
        arrows[kind]=effect_mesh('bow/'+kind,prefab,mesh,material,tex)
    (out/'bow.json').write_text(json.dumps(arrows,separators=(',',':'))+'\n')
    body,flight=effect_mesh('bow/phoenix','598b44902becc84d','4b6bf175b9e9a404',
        '2d1394c6df9c8fe8','13ec4d7b21f1d16d',animation_root='fenghuang_van_01')
    assert len(body['parts'][0]['bones'])==11 and len(flight['tracks'])==33
    for name,data in [('phoenix',body),('phoenix-fly',flight)]:
        (out/(name+'.json')).write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
    # The APK's raw streams are separate. Use a visually matched arrow gradient
    # and streak, and adapt its gold fire texture for the animated wings.
    image=astc(source('bow-arrow.png','53728ef521b75f21'),64,64,(6,6))
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'bow-arrow.png')
    texture('bow-flare.png','3e575511ecf14d27',128,128)
    texture('phoenix-body.png','cd80e2ccffa852b4',128,128)
    texture('bow-light.png','a9106469db4cda9c',128,128)
