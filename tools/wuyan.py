"""Wuyan's dash, slam and Hurricane Hammer prefabs from 12.1.1.10."""
from effect_mesh import effect_mesh
from export import out,json

def export_wuyan():
    spin='fea1051e2c53941f'
    warning='ce80373a1ca25cb0'
    parts={}
    for name,prefab,mesh,material,texture in [
        ('dash','bf1a5e448d3ca651','af6573911d1f57bc','428e6f12504d820d','6e2e06a7bce98e78'),
        ('rim',warning,'64b92812f666825c','5368de5d21c1ec91','ccac973d9ebde5bb'),
        ('warning',warning,'07879bedf541a89c','f8a9465aeaaf12f7','ac31f42e3e03a1a8'),
        ('shock','b4162bdd262bd2bb','46dd083854cc92e8','a4f9b229b601b2ee','e035834e32f1371e'),
        ('ground',spin,'8915454e7b183918','a305bf44917d9b59','066ff524940619f1'),
        ('sweep',spin,'94b84b0206684f41','8110d9bdb34777d8','92bf3b37c076050d'),
        ('head',spin,'acf562537e578082','0ed9e89a5cb278c7','e180ea71131a958e')
    ]:
        parts[name]=effect_mesh('wuyan/'+name,prefab,mesh,material,texture)
    (out/'wuyan.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
