"""Garuda's two gold meshes share a material in the LOD3 skill effect."""
from effect_mesh import effect_mesh
from export import out,json,texture

def export_feathers():
    models={}
    for name,mesh in [('dart','866f5b40145d2168'),('blades','e1b1b6f093b6dbce')]:
        models[name]=effect_mesh('garuda/'+name,'f8d3a70feadd7158',mesh,
            '29bc2e905b76d8ee','e2ecf3adf0679afb')
    (out/'feathers.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    # Visual estimate for the separate 256-square ETC2 colour stream.
    texture('feathers.png','92a530d300b2551b',256,256)
