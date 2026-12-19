"""Meshes and material references from Dian Wei's LOD3 effect prefabs."""
from effect_mesh import effect_mesh
from export import out,json

def export_dian_wei():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('axe','5f81053bed33ede4','b7c8f564054fc8ee','ae1ab5a93ce02c87','df0c5323ad9f18ae'),
        ('rush','75aa1dd107ab9f6e','027d4d8490c0efed','7be378ff49249477','84235dda96d89489'),
        ('aura','d080f77c8247fbf3','24fc5fe0f6257004','c80279f45af73735','3ffaf35b0d63fab7'),
        ('cleave','20140e11b2ab655b','552b18cae73c53e3','b6f6b81b246ca443','7a66f24be8770241'),
        ('charge','c445d1df16683b42','f7ccd0e44557c8a7','dab5e18bc8720b40','1e8230d6cc2ec60d'),
        ('swing','7e7149bf6cb7cdf9','d1f8766be3411576','4f07fd6a7d43bc33','6d6b77af9f3da833'),
        ('fracture','da1d2957883bf4c7','88a7021c1a55431f','cf7569c57daae2c2','5b1180b6a9397977'),
        ('shock','da1d2957883bf4c7','4621da14d463ed2a','be322f25ac97662b','7563eb60079dc1ff'),
        ('burst','da1d2957883bf4c7','68f9b1bafa944c31','5b9bbab0e96bfcc6','2edc54683c847b89')
    ]:
        parts[name]=effect_mesh('dian-wei/'+name,prefab,mesh,material,tex)
    (out/'dian-wei.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
