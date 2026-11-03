"""Import-safe original Sparkforged E3 beam and impact asset identity graph.

read_assets() decodes retained source bytes only. Import performs no reads,
collection, target calls, output writes or image/shader export.
"""


def read_assets() -> dict:
    from pathlib import Path
    import sys,json,struct,hashlib,sqlite3
    ROOT=Path(__file__).resolve().parents[2];REF=ROOT.parent/'hok-reference';V=REF/'volume-0'
    sys.path.insert(0,str(ROOT/'tools/extraction'))
    import UnityPy
    from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
    from export_native_heroes import hash_bytes,browser_safe
    from qtsk_db import Database
    sha=lambda b:hashlib.sha256(b).hexdigest()
    enable_volume_variant();trees=load_packaged_type_trees(V/'7e9a5d098c1ae3fa.bin')
    assert sha((V/'d9a717596b9b9855.bin').read_bytes())=='b1a05dcd1166bb893b6cac4b0b609fab1161969f07bc0fc683d60d66ba590dbc'
    registry={x.key:bytes(x.value)for x in Database(V/'d9a717596b9b9855.bin').records()}
    expectedCarrierHashes={'78c7eb34aa541a69': '4c132a1808aea3d178fa9b600b22b42e61fcc01d84d4b07c541f79f4c3eca464', '455ab97777f336af': '7960289401b7d6f0d60f3de23c250152b04f054440f00184f51913ca7b4e32fb', '7f734b51cd46c2a5': 'df8c18c57eb741e6e368a76d2b75b7c91971509544adf3cac0ebe4d23393459a', 'd796fac7e57c413d': '5c31897d07a4a7fc233acb058dba362209723dab9f7d38771c0812511def5d22', '852a4b0a375f5cbc': '49aafd2680288f87b8deb869164ccd2becd81809dcc64ce29704657e30fe9b42', '583fdd004af1743c': '1afb453f6f3893edb513a9802737056d88a6910ea814b434109a4d73739aa657', '369bb4b4a4bcf1ed': '480a4c2dc041a38abcc24880cc33c15ba98bb5c1064f83ebf6eee4eaeec0e834', '4a44fa9f587902c6': 'aaf5df538e040bef121ecf9c8d33128af612ec78a6f26fcd12cb39afca47162c', '41a958f2334ef117': 'cf15752e661b68a196f6a0022944bd5293e44dc41ae304ed60aacc2107d83f05', '09b7ea23fb5bd229': '86d7a54ba204dea5e4541b3a8bde552959d8719217f50a3746e967e5ba6b42c7', '183a693b0a5d5e1d': 'b797931ec61d7bde43d4414829237de3adc9c3252babef34affb562089ce479c', '141fd50f06d26465': '78e0b85af4cbe7dd36e0e2dd47d82eb4fceb29ff810bec406f1eb24360eaf829'}
    expectedStreamHashes={'e978839d9b6b3bf5': 'a42f1f3153efb0f2cd1aa39d32202c7f608528e332a8936b045abc7d40c281c5', 'e515fabf97aa96aa': 'c272b63bc210de28cf62e1d9fb182b4dd89395acc2a773228cbd6f1ea70cdb6d', '1a64ad9e88c1056e': 'e5c105df88739cf3b71c56977658c88fc6a6e82c0a26d1f77ce50022e661bf93'}
    cache={};sources={}
    def load(k):
     if k not in cache:
      path=V/(k+'.bin');raw=path.read_bytes();assert sha(raw)==expectedCarrierHashes[k];e=UnityPy.load(str(path));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()));sources[k]=dict(path=str(path),sha256=sha(raw),bytes=len(raw),externals=[dict(fileId=i+1,guidHex=x.guid.hex(),fileKey=hash_bytes(x.guid),path=x.path)for i,x in enumerate(cache[k].externals)])
     return cache[k]
    def resolve(k,ref):
     if not ref['m_PathID']:return None,None
     f=load(k);fk=hash_bytes(f.externals[ref['m_FileID']-1].guid)if ref['m_FileID']else k
     return fk,load(fk).objects[int(ref['m_PathID'])]
    materials={};textures={};scripts={};edges=[]
    catalog=sqlite3.connect('file:'+str(V/'catalog.sqlite')+'?mode=ro',uri=True)
    def material(k,o):
     identity=k+':'+str(o.path_id)
     if identity in materials:return identity
     d=o.read_typetree();sk,so=resolve(k,d['m_Shader']);materials[identity]=dict(fileKey=k,pathId=str(o.path_id),data=d,shader=dict(fileKey=sk,pathId=str(so.path_id)))
     edges.append(dict(source=identity,property='m_Shader',sourcePPtr=d['m_Shader'],target=sk+':'+str(so.path_id)))
     for name,te in d['m_SavedProperties']['m_TexEnvs']:
      if not te['m_Texture']['m_PathID']:continue
      tk,to=resolve(k,te['m_Texture']);tid=tk+':'+str(to.path_id);edges.append(dict(source=identity,property='m_TexEnvs.'+name,sourcePPtr=te['m_Texture'],target=tid))
      if tid in textures:continue
      td=to.read_typetree();texture=dict(fileKey=tk,pathId=str(to.path_id),data=td)
      stream=td.get('m_StreamData')
      if stream and stream['path']:
       key=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode());raw=(V/(key+'.bin')).read_bytes();assert sha(raw)==expectedStreamHashes[key];start=stream['offset'];end=start+stream['size'];assert 0<=start<end<=len(raw)
       texture['stream']=dict(fileKey=key,path=str(V/(key+'.bin')),sha256=sha(raw),offset=start,size=stream['size'],extentSha256=sha(raw[start:end]))
      textures[tid]=texture
     return identity
    programPath=ROOT/'public/reference/native-equipment/sparkforged-program.json';programs=json.loads(programPath.read_bytes())['programs']
    e3=next(p for p in programs if p['logicalPath'].endswith('/1135E3'));e2=next(p for p in programs if p['logicalPath'].endswith('/1135E2'))
    for p in[e3,e2]:assert (V/(p['key']+'.bin')).read_bytes()==bytes.fromhex(p['bytesHex'])and sha(bytes.fromhex(p['bytesHex']))==p['sha256']
    resources=[dict(kind='beam',track=3,logical='prefab_skill_effects/tongyong_effects/tongyong_hurt/zhuangbei_shandian_01'),dict(kind='impact',track=0,logical='prefab_skill_effects/tongyong_effects/tongyong_hurt/zhuangbei_shandian_02')]
    for resource in resources:
     track=e3['tracks'][resource['track']]
     assert track['enabled'] and not track['conditions']
     prop=next(x for x in track['events'][0]['properties']if x['index']==(4 if resource['kind']=='beam'else 6))
     b=bytes.fromhex(prop['rawHex']);assert b[0]==0 and len(b)==5+struct.unpack_from('<I',b,1)[0] and b[5:].decode()==resource['logical']
    assert next(t for t in e2['tracks']if t['eventClass']=='AGE::TriggerParticle')['enabled']is False
    joins=[];prefabs=[]
    for resource in resources:
     for suffix in['','_hdd','_LOD0','_LOD1','_LOD2','_LOD3','_LOD4']:
      canonical=('Shared/'+resource['logical']+suffix).lower();key=hash_bytes(canonical.encode());value=registry.get(bytes.fromhex(key));join=dict(**resource,suffix=suffix,canonical=canonical,full64RegistryKey=key,registryValueHex=value.hex()if value else None)
      if value:join.update(fileKey=value[:8].hex(),pathId=str(struct.unpack_from('<q',value,8)[0]),retained=(V/(value[:8].hex()+'.bin')).exists())
      joins.append(join)
      if suffix not in['_LOD3','_LOD4']or not join.get('retained'):continue
      k=join['fileKey'];f=load(k);root=f.objects[int(join['pathId'])];assert root.type.name=='GameObject';objects=[]
      for o in f.objects.values():
       d=o.read_typetree();identity=k+':'+str(o.path_id);record=dict(identity=identity,type=o.type.name,data=d,objectByteStart=o.byte_start,objectByteSize=o.byte_size,objectSha256=sha(o.get_raw_data()));objects.append(record)
       if resource['kind']=='impact'and o.type.name=='ParticleSystem':
        record['moduleSummary']={key:dict(enabled=val.get('enabled'),fieldCount=len(val))for key,val in d.items()if isinstance(val,dict)and'enabled'in val}
        record['data']={key:d[key]for key in['m_GameObject','lengthInSec','simulationSpeed','stopAction','looping','playOnAwake','moveWithTransform','scalingMode','startDelay','InitialModule','EmissionModule']if key in d}
        record['omittedModuleFields']='Other module bodies omitted; original object byte range/hash, enabled/module field counts retained. No particle simulation claim.'
       if o.type.name.endswith('Renderer'):
        for ref in d.get('m_Materials',[]):
         mk,mo=resolve(k,ref)
         if mo:edges.append(dict(source=identity,property='m_Materials',sourcePPtr=ref,target=material(mk,mo)))
        for field in['m_Mesh']:
         if d.get(field,{}).get('m_PathID'):
          mk,mo=resolve(k,d[field]);edges.append(dict(source=identity,property=field,sourcePPtr=d[field],target=mk+':'+str(mo.path_id)))
       if o.type.name=='MonoBehaviour':
        pid=int(d['m_Script']['m_PathID']);matches=catalog.execute("select file_key from objects where path_id=? and type='MonoScript'",(pid,)).fetchall()
        for row in matches:
         mk=row[0];mo=load(mk).objects[pid];md=mo.read_typetree();props=bytes(md['m_PropertiesHash']['bytes['+str(i)+']']for i in range(16))
         if props==o.serialized_type.old_type_hash:
          scripts[identity]=dict(scriptIdentity=mk+':'+str(pid),scriptData=md,propertyHash=props.hex(),componentOldTypeHash=o.serialized_type.old_type_hash.hex(),componentScriptId=o.serialized_type.script_id.hex(),qualification='Original PPtr uses builtin resourcesvolumecontext path; catalogMonoScript pathID plus exact PropertiesHash==componentoldtypehash establishes typed schema identity. Does not establish method runtime scheduling.')
      prefabs.append(dict(join=join,rootName=root.read_typetree()['m_Name'],objects=objects))
    shaderProof=ROOT/'public/reference/native-projectiles/angela-s3-material.json'
    shaderIdentity=json.loads(shaderProof.read_bytes())['shaderSource']
    assert all(m['shader']['fileKey']==shaderIdentity['key']and m['shader']['pathId']==str(shaderIdentity['pathId'])for m in materials.values())
    assert sources[shaderIdentity['key']]['sha256']==shaderIdentity['sha256']
    assert len(prefabs)==4 and len(materials)==len(textures)==3 and len(scripts)==2
    assert all(script['propertyHash']=='19a7dbe04316f0db5e154a2ac79ab76e'for script in scripts.values())
    catalog.close()
    proof=dict(schemaVersion=1,targetCalls=0,sourceVersion='12.1.1.6',program=dict(path=str(programPath),sha256=sha(programPath.read_bytes()),e3=dict(logical=e3['logicalPath'],key=e3['key'],sha256=e3['sha256'],tracks=e3['tracks']),e2DisabledParticle=next(t for t in e2['tracks']if t['eventClass']=='AGE::TriggerParticle')),registry=dict(path=str(V/'d9a717596b9b9855.bin'),sha256=sha((V/'d9a717596b9b9855.bin').read_bytes())),typeTrees=dict(path=str(V/'7e9a5d098c1ae3fa.bin'),sha256=sha((V/'7e9a5d098c1ae3fa.bin').read_bytes())),joins=joins,prefabs=prefabs,materials=materials,textures=textures,scripts=scripts,edges=edges,sourceFiles=sources,sourceShaderIdentity=shaderIdentity,existingShaderProof=dict(path=str(shaderProof),sha256=sha(shaderProof.read_bytes())),currentRuntimeLod=None,retainedLods=['_LOD3','_LOD4'],parserReuse=['tools/extraction/inventory_unity_volume.py','tools/extraction/export_native_heroes.py','tools/extraction/qtsk_db.py'],registryPPtrMethod='Same canonical Shared lowercase path/full64 registry/PPtr and streamed-texture descriptor logic as export_angela_s1_visual.py; no derived export or shader program duplication.',limits=['LOD3/LOD4 exact retained variants; current runtime quality/suffix choice not observed. hdd/LOD1/LOD2 beam registry records may refer to missing private-volume files.','LineRenderer is serialized dynamicgeometry, not a source staticMesh. World-space endpoint updates, width/alignment/camera tessellation and shaderstreams require consumers.','SpriteAnimation settings and exact PropertiesHash association are authenticated here; selected scalar consumers belong separate native_sparkforged_sprite_fixtures.py proof.','MoveBeam property schema/constructor/native endpoint transport belongs independent investigation. PlayMaterialEffectDuration has no resource string in selectedraw payload, so no texture/materialasset is inferred for that event.', 'Impact ParticleSystem and component/module values preserved, not a native particle simulator. Shader source identity does not establish active LOD/globalkeywords or display parity.','No source assets, derived image exports or output files changed by read_assets.'])
    def clean(value):
        if isinstance(value, (bytes, bytearray)):
            return dict(byteLength=len(value), sha256=sha(bytes(value)))
        if isinstance(value, dict):
            return {key: clean(item) for key, item in value.items()}
        if isinstance(value, (list, tuple)):
            return [clean(item) for item in value]
        return value
    return clean(browser_safe(proof))
