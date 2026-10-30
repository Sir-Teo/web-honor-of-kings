#!/usr/bin/env python3
"""Resolve selected TDR skill paths and recurse only exact packaged AGE references.
Preserves unknown property payloads and unmatched strings without guessing fields.
"""
import argparse,collections,hashlib,json,struct
from pathlib import Path
from decode_age_actions import header

def filekey(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
p=argparse.ArgumentParser();p.add_argument('--selected-rows',type=Path,required=True);p.add_argument('--volume',type=Path,required=True);p.add_argument('--type-map',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();rows=json.loads(a.selected_rows.read_text())['tables']['ResSkillCfgInfo']['selectedRows'];names={x['typeHash']:x['namespace']+'.'+x['name']for x in json.loads(a.type_map.read_text())};ids={14210,14220,14230,16610,16620,16630,16910,16920,16930};queue=collections.deque();roots=[]
for row in rows:
 if row['iCfgID'] in ids:
  logical=row['strIdPrefab']['text'];roots.append({'skillId':row['iCfgID'],'logicalPath':logical,'fileKey':filekey('/RawAssets/Shared/'+logical+'.bytes')});queue.append((logical,0))
programs={};refs=[]
while queue:
 logical,depth=queue.popleft();path='/RawAssets/Shared/'+logical
 if path.endswith('.xml'):path=path[:-4]+'.bytes'
 elif not path.endswith('.bytes'):path+='.bytes'
 key=filekey(path)
 if key in programs:continue
 assert len(programs)<128 and depth<=8,'Recursion bound reached'
 f=a.volume/(key+'.bin')
 if not f.is_file():continue
 b=f.read_bytes()
 if b[:4]!=struct.pack('<I',1001):continue
 h=header(b);programs[key]={'fileKey':key,'logicalPath':logical,'resolvedRawPath':path,'source':str(f.resolve()),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'program':h}
 for t in h.get('tracks',[]):
  t['resolvedType']=names.get(t['typeHash'])
  for e in t['events']:
   e['startSeconds']=e['startRaw']/1000;e['durationSeconds']=e['durationRaw']/1000
   for prop in e['properties']:
    text=prop.get('lengthPrefixedUtf8Candidate','')
    if not text.lower().startswith('prefab_characters/prefab_hero/'):continue
    raw='/RawAssets/Shared/'+text
    raw=raw[:-4]+'.bytes' if raw.endswith('.xml') else raw if raw.endswith('.bytes') else raw+'.bytes'
    target=filekey(raw);tf=a.volume/(target+'.bin');isage=tf.is_file() and tf.read_bytes()[:4]==struct.pack('<I',1001)
    refs.append({'sourceKey':key,'track':t['index'],'event':e['index'],'propertyIndex':prop['propertyIndex'],'text':text,'targetKey':target,'packagedAgeProgramExists':isage,'semantics':'Exact length-prefixed payload string and full64 file join; property name not inferred.'})
    if isage:queue.append((text,depth+1))
out={'authority':'Shipped TDR references, native namespace/suffix rule, exact file-key joins and original AGE binary parser','roots':roots,'programs':list(programs.values()),'references':refs,'limits':['No active battle program execution observed. APK6 code and metadata matched runtime, whose assets auto-merged a7diff.','Serialized event class hashes absent from the recovered managed registry remain unnamed.','Property indices remain indices until the native property-name order is recovered; raw bytes retained.','Length-prefixed string candidates become exact resource references only when their full64 key resolves to a valid packaged AGE program.']};a.output.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'roots':len(roots),'programs':len(programs),'references':len(refs),'matchedReferences':sum(x['packagedAgeProgramExists']for x in refs),'output':str(a.output)}))
