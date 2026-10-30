#!/usr/bin/env python3
"""Bounded source Avatar/clip coverage ledger; no retargeting or guessed paths."""
import json,sqlite3,zlib,hashlib
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
v=Path('/Users/teodev/Developer/hok-reference/volume-0');enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');c=sqlite3.connect(v/'catalog.sqlite');rows=list(c.execute("select file_key,path_id,name from objects where type='Avatar'"));cache={};hits=[];receipt=[]
for key,pid,name in rows:
 if key not in cache:
  e=UnityPy.load(str(v/(key+'.bin')));attach_packaged_type_trees(e,trees);cache[key]=next(iter(e.files.values()))
 d=cache[key].objects[pid].read_typetree();pairs=d['m_TOS'];matches=[{'hash':n,'path':s}for n,s in pairs if n in[2463291635,4286739511]];valid=sum(zlib.crc32(s.encode())&0xffffffff==n for n,s in pairs);receipt.append({'fileKey':key,'pathId':str(pid),'name':d['m_Name'],'sourceSha256':hashlib.sha256((v/(key+'.bin')).read_bytes()).hexdigest(),'pathCount':len(pairs),'crc32Matches':valid,'matches':matches})
 if matches:hits.append(receipt[-1])
root=Path(__file__).resolve().parents[2];base=root/'public/assets/native/heroes/source-animations';manifest=json.loads((base/'manifest.json').read_text());clips=[]
for entry in manifest['heroes']['arthur']['clips']:
 data=json.loads((base/entry['file']).read_text());missing=[]
 raw_path=Path('/Users/teodev/Developer/hok-reference/recovered/hero-animations')/('arthur-'+data['name']+'-'+data['source']['fileKey']+'.raw.json');raw=json.loads(raw_path.read_text())
 for binding,generic in zip(data['bindings'],raw['m_ClipBindingConstant']['genericBindings']):
  if binding['path']is None:
   assert generic['typeID']==4 and generic['customType']==0 and not generic['isPPtrCurve']and not generic['isIntCurve']and not generic['isSerializeReferenceCurve']
   missing.append({'binding':binding,'sourceGenericBinding':generic})
 clips.append({'name':data['name'],'source':data['source'],'sourceCurveFile':entry['file'],'sourceCurveSha256':entry['sha256'],'unresolved':missing})
hierarchy_path=Path('/Users/teodev/Developer/hok-reference/recovered/hero-export-full/native-materials.json');hero=next(h for h in json.loads(hierarchy_path.read_text())['heroes']if h['hero']=='arthur');nodes={str(n['path_id']):n for n in hero['hierarchy'].values()}
def local_path(node):
 parent=str(node['transform']['m_Father']['m_PathID'])
 if parent=='0':return ''
 a=local_path(nodes[parent]);return(a+'/'if a else'')+node['name']
hierarchy_matches=[]
for n in nodes.values():
 path=local_path(n);value=zlib.crc32(path.encode())&0xffffffff
 if value in[2463291635,4286739511]:hierarchy_matches.append({'path':path,'hash':value,'pathId':str(n['path_id'])})
assert not hits and not hierarchy_matches
ledger={'schemaVersion':1,'sourceManifestSha256':hashlib.sha256((base/'manifest.json').read_bytes()).hexdigest(),'unresolvedHashes':[2463291635,4286739511],'clips':clips,'avatarSearch':receipt,'hierarchySearch':{'sourcePath':str(hierarchy_path),'sourceSha256':hashlib.sha256(hierarchy_path.read_bytes()).hexdigest(),'transformCount':len(nodes),'relativeToPrefabRoot':True,'crc32MatchesToUnresolvedHashes':hierarchy_matches},'findings':['Eight clips each retain six ordinary Transform bindings (position/rotation/scale for two hashes),20scalar channels.','Generic flags typeID4,customType0,isPPtrCurve=false,isIntCurve=false,isSerializeReferenceCurve=false. No special/root-motion identity is assigned.','Neither hash equals empty-pathCRC0, and neither resolves in the selected Avatar or any of19retained Avatar m_TOS tables.','Every observed Avatar m_TOS hash matches CRC32 of its UTF8path; complete selected hierarchy paths produce neither missing hash. This corroborates absence, not a license to retarget.'],'limits':['All19 Avatar objects in retained volume0 catalog only; no other volumes/downloaded Avatar data scanned.','CRC32 is corroborated against native resource m_TOS pairs, not a recovered hash function implementation.','No guessed root-motion, special-binding or disposable-channel classification. Full native pose coverage remains incomplete.']}
output=root/'public/reference/native-hero-animation/arthur-coverage.json';output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(ledger,indent=2)+'\n');print('coverage',hashlib.sha256(output.read_bytes()).hexdigest(),'unresolved',sum(len(c['unresolved'])for c in clips))
