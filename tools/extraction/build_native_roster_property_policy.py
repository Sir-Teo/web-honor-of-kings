#!/usr/bin/env python3
"""Retain exact source animation-property semantics without admitting missing targets."""
import argparse, hashlib, json, struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();ref=a.reference
sha=lambda b:hashlib.sha256(b).hexdigest()
engine=ref/'recovered/libunity-valid.so';eb=engine.read_bytes()
with engine.open('rb')as f:
 e=ELFFile(f);segments=[(s['p_vaddr'],s['p_filesz'],s['p_offset'])for s in e.iter_segments()if s['p_type']=='PT_LOAD']
def read(r,n):
 for va,size,off in segments:
  if va<=r and r+n<=va+size:return eb[off+r-va:off+r-va+n]
 raise ValueError(hex(r))
cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
ranges=[]
for label,start,end in [('gameobject-property-resolver',0x139a62c,0x139a6d0),('boolean-property-apply',0x1399060,0x139919c),('gameobject-enable',0xc6c178,0xc6c210),('gameobject-disable',0xc6c408,0xc6c450),('setactive-icall',0x9b309c,0x9b30ec),('relative-transform-path-lookup',0xf8c874,0xf8ca34),('legacy-binding-missing-path',0x1385c10,0x1385d98),('legacy-deferred-apply-type-guard',0x1387c08,0x1387c7c),('single-binding-path-resolution',0x139af24,0x139b090),('single-binding-caller-guard',0x13d1abc,0x13d1af4),('legacy-class-property-zero-type-construction',0x1385814,0x1385858),('legacy-class-property-branch',0x1385890,0x13858b8),('legacy-source-map-insert-copy',0x139bfcc,0x139bfe8),('legacy-immediate-apply-type-switch',0x1389568,0x13895dc)]:
 b=read(start,end-start);ranges.append({'label':label,'startRva':hex(start),'endExclusiveRva':hex(end),'sha256':sha(b),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,start)]})
assert read(0x21186a,11)==b'm_IsActive\0'
assert read(0x2aed92,7)==bytes([0,23,4,18,18,41,56])
assert struct.unpack('<H',read(0x2aed54,2))[0]==0
epsilon=struct.unpack('<f',struct.pack('<I',0x3a83126f))[0]
enable_volume_variant();trees=load_packaged_type_trees(ref/'volume-0/7e9a5d098c1ae3fa.bin');cache={}
def obj(source):
 k=source['fileKey']
 if k not in cache:
  env=UnityPy.load(str(ref/'volume-0'/(k+'.bin')));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
 return cache[k].objects[int(source['pathId'])].read_typetree()
models=[]
for hid in [118,537]:
 mp=Path(f'public/assets/native/full-roster/hero-{hid}.model.json');mb=mp.read_bytes();m=json.loads(mb);clips=[];meshproof=[]
 for r in m['renderers']:
  if r['kind']!='skinned':continue
  mesh=obj(r['sourceMesh']);renderer=obj(r['sourceRenderer']);shapes=mesh['m_Shapes'];weights=renderer['m_BlendShapeWeights']
  assert all(not shapes[k]for k in ['vertices','shapes','channels','fullWeights'])and not weights
  meshproof.append({'mesh':r['sourceMesh'],'renderer':r['sourceRenderer'],'shapeCounts':{k:len(v)for k,v in shapes.items()},'defaultBlendShapeWeights':weights})
 for c in m['clips']:
  if not c['unsupportedPropertyTrackCount']:continue
  rp=Path('public'+c['rawUrl']);raw=rp.read_bytes();d=json.loads(raw);dp=Path('public'+c['url']);decoded=dp.read_bytes();clip=json.loads(decoded);tracks=clip['property_tracks']+[t for t in clip['unresolved_tracks']if t['kind']=='property'];record={'name':c['name'],'source':c['source'],'rawUrl':c['rawUrl'],'rawSha256':sha(raw),'decodedUrl':c['url'],'decodedSha256':sha(decoded),'supportedTransformBinding':c['supportedTransformBinding'],'animationOwner':c['animationOwner'],'tracks':tracks}
  assert sha(raw)==c['rawSha256']and sha(decoded)==c['sha256']
  if hid==118:
   assert len(tracks)==1 and tracks[0]['attribute']=='m_IsActive'and tracks[0]['target_class']==1 and tracks[0]['path']=='come on'
   assert 'come on' not in [n['name']for n in m['nodes']]
   bindings=d['m_CompressedBindings']['bindings'];scalar=0;target=None
   for binding in bindings:
    if binding['attribute']=='m_IsActive':target=scalar;record['sourceBinding']=binding
    scalar+= {'1':3,'2':4,'3':3,'4':3}.get(binding['attribute'],1)
   stream=d['m_SelfClip']['m_Clip']['data']['m_StreamedClip'];buf=struct.pack('<'+'I'*len(stream['data']),*stream['data']);at=0;keys=[]
   while at<len(buf):
    time,count=struct.unpack_from('<fi',buf,at);at+=8
    for _ in range(count):
     index,*coefficients=struct.unpack_from('<i4f',buf,at);at+=20
     if index==target:keys.append({'time':time,'coefficients':coefficients})
   assert len(keys)==3 and all(k['coefficients'][:3]==[0,0,0]for k in keys)
   assert len({k['coefficients'][3]for k in keys})==1
   assert set(tracks[0]['values'])=={keys[0]['coefficients'][3]}
   record.update({'streamedPropertyScalar':target,'streamedKeys':keys,'constantValue':keys[0]['coefficients'][3],'resolvedSemantic':'GameObject.m_IsActive','retainedPrefabTargetPresent':False,'admission':'Native legacy missing-target no-op proved for retained prefab-only hierarchy; dynamic child lifecycle unobserved. App admission unchanged.'})
  else:
   record['sourceBindings']=[b for b in d['m_ClipBindingConstant']['genericBindings']if b['typeID']!=4]
   assert all((b['typeID'],b['customType'])in[(137,22),(1,0)]for b in record['sourceBindings'])
   record['admission']='Opaque: no exact property-name/hash decoder or retained target; empty source morph channels rule out exporting these as blendshapes.'
  clips.append(record)
 models.append({'heroId':hid,'modelUrl':'/'+str(mp).removeprefix('public/'),'modelSha256':sha(mb),'nodes':[{'name':n['name'],'parent':n['parent'],'id':n['id'],'fileKey':n['fileKey']}for n in m['nodes']],'meshShapeEvidence':meshproof,'clips':clips})
assert len(models[0]['clips'])==14 and sum(c['supportedTransformBinding']for c in models[0]['clips'])==13
assert sum(c['supportedTransformBinding']for c in models[1]['clips'])==3
out={'schemaVersion':1,'apkVersion':'12.1.1.6','scope':'Source semantics only; no App/renderer/clip schema/admission changes.','engine':{'path':str(engine),'sha256':sha(eb),'architecture':'ARM64','platform':'retained Android Unity engine'},'sourceCodeRanges':ranges,'sunBin':{'property':'m_IsActive','classId':1,'className':'GameObject','nativeResolvedType':7,'epsilonBits':'0x3a83126f','epsilon':epsilon,'booleanRule':'sample > epsilon || sample < -epsilon; equal endpoints and NaN disable.','nativeSetter':'1399060 dispatch type7→13990a0; true→c6c178, false→c6c408. GameObject+56 is the same activeSelf byte used by SetActive icall9b309c.','actualInterpolation':'All14 source property curves are constant cubic polynomials: coefficientsABC zero and D either0 or1. No invented discrete interpolation rule needed for these exact tracks.','targetPath':'come on','retainedPrefabTargetPresent':False,'missingTargetProof':'Legacy resolver1385c98 calls exact relative-path lookupf8c874 with activefilter0; NULL branch1385ca8..cd0 stores null resolved value/target and preserves incoming type. Single-binding resolver139af24 returns false on absent path; observed caller13d1ae4 branches around apply when false.','legacyMissingTargetConclusion':{'construction':'1385894 loads classRTTI x29 and1385898 branches to Transform fallback only whenNULL. Nonzero classRTTI (including recognizedGameObject) takes138581c w10=0;1385848 stores it into incoming record+18. Source map insertion139bfcc..e0 copies input+10 into maprecord+18, placing type0 at record+20.','binding':'1385c80 loads that record+20; missingpath1385cb8 stores unchanged type0 into resolvedbinding+8, and clears target+18/value+0.','deferredApply':'1387c40 loads resolved type;1387c44 CBZ skips to nextrecord without139b7d4/1399060.','immediateApply':'13895b8 reads resolvedtype0, switch13895c4..d8 uses U16table2aed54[0]=0 plusbase1389568; therefore nextrecord without139b7d4/1399060.','scope':'This exact legacy class-property path cannot activate any guessed node when target lookup fails. Admits a source-prefab-only transform preview with explicit missing-target label; it does not prove actual game runtime never creates that path.','jumpTable':{'rva':'0x2aed54','type0Offset':0,'baseRva':'0x1389568','targetRva':'0x1389568'}},'dynamicChildQualification':'Retained source hierarchy has no matching child. Actual game scripts/particles/controller may instantiate or alter children; no runtime lifecycle proof supplied.'},'devara':{'classesAndCustomTypes':[[137,22],[1,0]],'semantic':'opaque','transformCompleteSubset':{'clipNames':['Run_Idle','Atk8','Spell1_Run'],'classId':1,'customType':0,'attribute':2086281974,'pathHash':596281193,'candidate':'Exact CRC32 UTF8 m_IsActive=2086281974; engine generic attribute-hash resolution bridge not proved, so no semantic admission.'},'blendShapesExcluded':'Both source meshes have zero vertices/shapes/channels/fullWeights and renderer default weight count0.','limits':['Numeric property hashes are preserved; no near-hash or name inference admitted.','No matching retained hierarchy target; dynamic child lifecycle unobserved.']},'models':models,'limits':['GameObject activation can trigger components/OnEnable/particles/controller effects; a node-visible boolean alone does not establish full behavior.','Source m_IsActive semantics do not admit a guessed target node.','No morph delta/weights exported because actual source arrays are empty.','Current clip unsupported counts and inspector admission remain unchanged.']}
dest=Path('public/reference/native-roster/property-policy.json');dest.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(json.dumps({'sha256':sha(dest.read_bytes()),'sunBinClips':len(models[0]['clips']),'devaraClips':len(models[1]['clips']),'epsilon':epsilon}))
