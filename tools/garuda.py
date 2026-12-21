"""Garuda's two gold meshes share a material in the LOD3 skill effect."""
from effect_mesh import effect_mesh
from garuda_flight import export_barrage
from garuda_formation import export_formation
from export import out,json,texture,source,Image,texture2ddecoder

def export_feathers():
    models={'barrage':export_barrage()}
    for name,mesh in [('dart','866f5b40145d2168'),('blades','e1b1b6f093b6dbce')]:
        models[name]=effect_mesh('garuda/'+name,'f8d3a70feadd7158',mesh,
            '29bc2e905b76d8ee','e2ecf3adf0679afb')
    models['formation']=export_formation(models)
    models['pinwheel']=effect_mesh('garuda/pinwheel','53ea1d4261bd87f2','be92b50aac31f542',
        '1302593821605872','dd4454d5efd33d8b')
    models['scatter']=effect_mesh('garuda/scatter','b76a284e05eed190','b78c0686054dd0f4',
        '4751a0e8f59b1073','a644aba4348c5b28')
    # Best UV coverage matches among the APK's separate 256-square ETC streams.
    data=source('garuda-pinwheel.png','56c3ee5f449cb3af')
    assert len(data)==256*256
    image=Image.frombytes('RGBA',(256,256),texture2ddecoder.decode_etc2a8(data,256,256),'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'garuda-pinwheel.png')
    texture('garuda-scatter.png','86e9a6b21450af08',256,256)
    (out/'feathers.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    # Visual estimate for the separate 256-square ETC2 colour stream.
    texture('feathers.png','92a530d300b2551b',256,256)
