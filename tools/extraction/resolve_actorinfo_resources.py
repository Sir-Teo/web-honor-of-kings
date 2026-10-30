#!/usr/bin/env python3
"""Resolve exact ActorInfo/prefab paths after a native prefix is established.

Accepts one explicit prefix per namespace, never guesses alternatives. Validates
raw XML type, full 64-bit hash, object-registry value shape and catalog identity.
An unresolved input stays unresolved. Prefix authority must be reviewed alongside
the supplied proof file; this tool does not manufacture authority from CLI input.
"""
import argparse,hashlib,json,sqlite3,struct,xml.etree.ElementTree as ET
from pathlib import Path
from qtsk_db import Database
from export_native_heroes import hash_bytes


def resolve(volume,bindings,raw_prefix,prefab_prefix,proof_path,output,extra_paths=()):
 db=Database(volume/'d9a717596b9b9855.bin');registry={r.key:bytes(r.value)for r in db.records()};catalog=sqlite3.connect(volume/'catalog.sqlite')
 ledger=json.loads(bindings.read_text());paths=set()
 paths.update(extra_paths)
 for scene in ledger['scenes']:
  for actor in scene['actors']:
   paths.update(r['actorInfo']['text']for r in actor['organRows']if r['actorInfo'].get('text'))
  for wave in scene['reachableWaves']:
   for soldier in wave['soldiers']:paths.update(r['actorInfo']['text']for r in soldier['monsterRows']if r['actorInfo'].get('text'))
 results=[]
 for logical in sorted(paths):
  canonical=(raw_prefix+logical+'.actorinfo').replace('\\','/').lower();key=hash_bytes(canonical.encode());source=volume/(key+'.bin')
  row={'logicalActorInfoPath':logical,'canonicalPath':canonical,'computedFullKey':key,'resolved':False}
  if source.exists():
   raw=source.read_bytes()
   try:root=ET.fromstring(raw)
   except ET.ParseError:root=None
   if root is not None and root.attrib.get('Type')=='Assets.Scripts.GameLogic.CActorInfo':
    row.update(resolved=True,sourceSha256=hashlib.sha256(raw).hexdigest(),actorName=root.findtext('ActorName'),soundBanks=[e.text for e in root.findall('./SoundBanks/Item')],lodSlots=[])
    for index,item in enumerate(root.findall('./ArtPrefabLOD/Item')):
     path=(item.text or '').strip()
     if not path:continue
     canonical_prefab=(prefab_prefix+path).replace('\\','/').lower();hashed=hash_bytes(canonical_prefab.encode());target=registry.get(bytes.fromhex(hashed));slot={'index':index,'logicalPath':path,'canonicalPath':canonical_prefab,'fullRegistryKey':hashed,'resolved':False}
     if target is not None:
      assert len(target)==16,('Unexpected registry value shape',hashed,len(target))
      file_key=target[:8].hex();path_id=struct.unpack_from('<q',target,8)[0];objects=catalog.execute('select type,name from objects where file_key=? and path_id=?',(file_key,path_id)).fetchall();assert len(objects)<=1,('Registry object ambiguous',file_key,path_id)
      slot.update(resolved=True,resolvedRegistry=True,packageObjectAvailable=bool(objects),fileKey=file_key,pathId=str(path_id),type=objects[0][0]if objects else None,catalogName=objects[0][1]if objects else None)
     row['lodSlots'].append(slot)
  results.append(row)
 out={'schemaVersion':1,'rawPrefix':raw_prefix,'prefabPrefix':prefab_prefix,'prefixProofPath':str(proof_path),'prefixProofSha256':hashlib.sha256(proof_path.read_bytes()).hexdigest(),'inputBindingsSha256':hashlib.sha256(bindings.read_bytes()).hexdigest(),'registrySha256':hashlib.sha256((volume/'d9a717596b9b9855.bin').read_bytes()).hexdigest(),'actorInfos':results,'limits':['Caller-supplied canonical prefixes require native source/runtime proof; CLI input alone is not authority.','Quality/skin/active mode selection remains separate.','Only exact full64bit matches are admitted, never low32 candidate matches.']}
 output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print('ActorInfo exact matches',sum(r['resolved']for r in results),'/',len(results))

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('bindings',type=Path);p.add_argument('output',type=Path);p.add_argument('--raw-prefix',required=True);p.add_argument('--prefab-prefix',required=True);p.add_argument('--prefix-proof',type=Path,required=True);p.add_argument('--actor-path',action='append',default=[]);a=p.parse_args();resolve(a.volume,a.bindings,a.raw_prefix,a.prefab_prefix,a.prefix_proof,a.output,a.actor_path)
