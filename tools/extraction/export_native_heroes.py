#!/usr/bin/env python3
"""Export provenance, exact material links, static geometry and packaged rig data.

No guessed texture or animation substitution. Streamed image export uses exact
normalized resS paths and checks the complete source extent.
"""
import argparse,hashlib,json,sqlite3,struct
from pathlib import Path
import UnityPy
from UnityPy.helpers.MeshHelper import MeshHandler
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees

def hash_bytes(raw):
    a,b=0x5bd1e995,0xab9423a7
    for x in raw:a=((a*33)^x)&0xffffffff
    for x in raw[::-1]:b=((b*33)^x)&0xffffffff
    return struct.pack('<II',a,b).hex()

guid_key=hash_bytes

def browser_safe(value,field=""):
    if isinstance(value,dict):return {k:browser_safe(v,k)for k,v in value.items()}
    if isinstance(value,(list,tuple)):return [browser_safe(v,field)for v in value]
    if isinstance(value,int)and not isinstance(value,bool)and (abs(value)>9007199254740991 or field in ['m_PathID','path_id','filter_path_id']):return str(value)
    return value


def export(volume,output,renderer_records=None):
    enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={};db=sqlite3.connect(volume/'catalog.sqlite');output.mkdir(exist_ok=True,parents=True)
    def load(key):
        if key not in cache:
            e=UnityPy.load(str(volume/(key+'.bin')));attach_packaged_type_trees(e,trees);cache[key]=next(iter(e.files.values()))
        return cache[key]
    def resolve(asset,ref):
        if not ref['m_PathID']:return None,None
        f=load(guid_key(asset.externals[ref['m_FileID']-1].guid))if ref['m_FileID']else asset
        return f,f.objects[ref['m_PathID']]
    def describe(asset,ref):
        f,o=resolve(asset,ref)
        if o is None:return None
        key=next(k for k,v in cache.items()if v is f)
        return {'file_key':key,'file_sha256':hashlib.sha256((volume/(key+'.bin')).read_bytes()).hexdigest(),'path_id':o.path_id,'type':o.type.name,'data':o.read_typetree()}
    renderers=renderer_records if renderer_records is not None else json.loads((volume.parent/'recovered/hero-renderers.json').read_text());heroes=[]
    identities={6118911330450530779:'arthur',-703958777874204688:'angela',3304546183092101635:'hou-yi'}
    for r in renderers:
        asset=load(r['key']);renderer=r['renderer'];meshfile,mo=resolve(asset,renderer['m_Mesh']);mesh=mo.parse_as_object();handler=MeshHandler(mesh);handler.process();id=r.get('id')or identities[mo.path_id]
        obj=mesh.export();(output/(id+'.obj')).write_text(obj)
        materials=[]
        for ref in renderer['m_Materials']:
            item=describe(asset,ref);ma,_=resolve(asset,ref);item['textures']=[]
            for name,env in item['data']['m_SavedProperties']['m_TexEnvs']:
                if env['m_Texture']['m_PathID']:
                    texture=describe(ma,env['m_Texture']);td=texture['data'];stream=td.get('m_StreamData')
                    if stream and stream['path']:
                        key=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode())
                        raw=(volume/(key+'.bin')).read_bytes();start=stream['offset'];end=start+stream['size']
                        if end>len(raw):raise ValueError('Texture stream extent exceeds recovered file')
                        from UnityPy.export.Texture2DConverter import parse_image_data
                        image=parse_image_data(raw[start:end],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True)
                        filename=id+'-'+name.lstrip('_')+'.png';image.save(output/filename)
                        texture['export']={'file':filename,'sha256':hashlib.sha256((output/filename).read_bytes()).hexdigest(),'stream_key':key,'stream_sha256':hashlib.sha256(raw).hexdigest(),'stream_bytes':len(raw)}
                    item['textures'].append({'slot':name,'scale':env['m_Scale'],'offset':env['m_Offset'],'texture':texture})
            materials.append(item)
        bones=[describe(asset,x)for x in renderer['m_Bones']]
        # Each transform retains exact local translation/quaternion/scale and parent
        # pointer. Resolve its parent chain, including the model import transform.
        hierarchy={}
        pending=[(asset,x)for x in renderer['m_Bones']]
        gamefile,go=resolve(asset,renderer['m_GameObject']);game=go.read_typetree()
        for component in game['m_Component']:
            ref=component.get('component',component)
            f,o=resolve(gamefile,ref)
            if o.type.name=='Transform':pending.append((gamefile,ref))
        while pending:
            f,ref=pending.pop();tf,o=resolve(f,ref)
            if o is None:continue
            k=next(k for k,v in cache.items()if v is tf);identity=k+':'+str(o.path_id)
            if identity in hierarchy:continue
            d=o.read_typetree();gfile,gobj=resolve(tf,d['m_GameObject']);name=gobj.read_typetree()['m_Name']
            hierarchy[identity]={'file_key':k,'path_id':o.path_id,'name':name,'transform':d}
            if d['m_Father']['m_PathID']:pending.append((tf,d['m_Father']))
            pending.extend((tf,child)for child in d['m_Children'])
        row={'hero':id,'mesh':describe(asset,renderer['m_Mesh']),'renderer':r,'materials':materials,'hierarchy':hierarchy,'obj_sha256':hashlib.sha256(obj.encode()).hexdigest(),'vertex_count':handler.m_VertexCount,'triangle_count':sum(len(t)for t in handler.get_triangles()),'decoded_bone_indices':handler.m_BoneIndices,'decoded_bone_weights':handler.m_BoneWeights,'limits':['OBJ is a static mesh export. UnityPy OBJ reverses X and face winding.','Exact rig/local transforms and compressed mesh weights are retained; animation playback is not implemented.','PNG uses UnityPy texture decoding and vertical image flip; shader recreation remains separate.']}
        heroes.append(row);print(id,'vertices',handler.m_VertexCount,'bones',len(bones),'hierarchy',len(hierarchy),'materials',len(materials),flush=True)
    (output/'native-materials.json').write_text(json.dumps(browser_safe({'heroes':heroes}),indent=2,default=str)+'\n')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);a=p.parse_args();export(a.volume,a.output)
