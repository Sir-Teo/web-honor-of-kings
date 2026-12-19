"""Extract shared combat spell meshes and selected Unity animation channels."""
from zlib import crc32
from effect_mesh import effect_mesh
from export import decode,json,out,source

def animation(name,key,channels,group='area'):
    clip=decode(source(group+'/'+name+'/motion',key),{},ui=True)
    offsets={}
    j=0
    for track,kind in clip['tracks']:
        offsets[track]=j
        j+={'scalar':1,'euler':3,'scale':3,'position':3,'quaternion':4}[kind]
    columns=[offsets[path,prop]+axis for path,prop,axis in channels]
    return dict(rate=clip['rate'],frames=[[row[i] for i in columns] for row in clip['rows']])

def export_area_spells():
    stun='2e9872ad3cd82640'
    execute='2ef351597cf7216a'
    models={}
    for name,prefab,mesh,material,tex in [
        ('shock',stun,'94a6e43346a330c8','16add83904ffdb11','1ea0d468cc670eda'),
        ('rim',stun,'72ef3302a04b1b2e','5dc403ebaf72bd23','19022ccd6b823946'),
        ('sweep',execute,'6f4bfca6dd069e25','1256e5ecc07a8901','fff88cd84d097f62'),
        ('slash',execute,'1854d2bd4a1e91c3','c285c1d5507bcfb5','e85bdb0efa1c385d'),
        ('spiral','44fe4b1ad6a9fd6c','4b63ccab395d20fc','8bd5b77c79be8f7f','946782bb86d8dc28')
    ]:
        models[name]=effect_mesh('area/'+name,prefab,mesh,material,tex)
    # ZhanSha yaw and two blade material offsets. Ruohua scale, UV and tint.
    blades=animation('execute','e95cbf911b0203f2',[
        (1482111001,4,1),(crc32(b'dg_01'),914802057,0),(crc32(b'dg_01 (1)'),914802057,0)])
    path=crc32(b'ruohua_luoxuan01_RM')
    spiral=animation('intimidate','d99d7c362ba08958',[
        (path,3,0),(path,914802057,0),(path,0x7100f6c6,0)])
    data=dict(models=models,blades=blades,spiral=spiral)
    (out/'area-spells.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
