"""Sun Wukong's battle effects from the EN 12.1.1.10 package."""
from effect_mesh import effect_mesh
from export import out,json,texture,root,rig

def export_wukong():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('power','092c38453b62c272','43cb2d893198a27d','f737c75445dd3b48','5c645c874e1b537a'),
        ('staff','c565994b37485d2a','0f7b14257df56feb','ff5e0a9d4db86451','5a83c5b208bf7cb2'),
        ('blast','c565994b37485d2a','436d175e71ba16a9','94e394c486309099','2bc74fc419352501'),
        ('wave','c565994b37485d2a','36457d1fe408f2fd','1c269e174ea7b4d5','20f309f0327ec685'),
        ('guard','7f456c05cde6f026','a55e94a8579f12fb','27d2ad0a15c7934e','d0050344021957bd'),
        ('block','75bc614b07b119ce','c4b92243168de817','b5ba011cc7b93658','fe3113722cae7c8e'),
        ('vault','db9c7d00e90af29f','200f1210b2799001','f59a3da087621daf','f5a9fa068775f6c5'),
        ('swing','51cd3e0fa3cd70d5','1858bb9f8aeb73bf','0f9a2e50fdfc0f6d','4adda24c18508da9')
    ]:
        parts[name]=effect_mesh('wukong/'+name,prefab,mesh,material,tex)
        if name=='power':
            nodes,_=rig((root/prefab).read_bytes())
            glow=next(n for n in nodes.values() if n['name']=='wuqi_glow')
            parts[name]['mount']={k:glow[k] for k in ('position','rotation','scale')}
    # Visual match for the separate 128px ETC2 stream on the crossed planes.
    texture('cudgel-glow.png','f9553d3a8b9ea55d',128,128)
    (out/'wukong.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    texture('cudgel.png','4cc0c9b89e138919',128,128)
