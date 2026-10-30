#!/usr/bin/env python3
"""Source-backed vtable relocation-map traversal, shared by diagnostic/stat collectors.
Passive byte reads only; every used map read is retained for end revalidation.
"""
import argparse,hashlib,json,struct,subprocess,sys
from pathlib import Path
BASE=0x72faec6000;MASK=0x00ffffffffffffff
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK
rawq=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
i=lambda b,o=0:struct.unpack_from('<i',b,o)[0]
def unconditional_vptr_record(fields):
 assert len(fields)%32==0 and 0<len(fields)<=2048,'Unadmitted field record bytes'
 records=[]
 for o in range(0,len(fields),32):
  if i(fields,o)==0:records.append({'index':o//32,'fieldOffset':0,'flags':fields[o+0xc],'replacementVtable':hex(q(fields,o+0x10))})
 assert len(records)==1,'Ambiguous/non-vptr field0 layout'
 # TBZ at1f4aea4: bit3 CLEAR jumps directly to1f4af60 replacement store.
 assert records[0]['flags']&8==0,'Conditional bit3-set relocation route is outside this diagnostic admission'
 assert int(records[0]['replacementVtable'],16)>0,'Null replacement vtable'
 return records[0]

def resolve_runtime_valueproperty(read,current,source_proof):
 """Fresh known-key lookup; caller must revalidate every returned guard after its sample."""
 manager=BASE+0x4d810b0;guards={};memo={}
 for name,rva in [('constructor-relocation-bridge',0x1f6be8c),('relocation-map-consumer',0x1f4ad78)]:
  proof=next(x for x in source_proof['code']if x['rva']==hex(rva));b=read(name,BASE+rva,proof['length']);assert hashlib.sha256(b).hexdigest()==proof['sha256'],'Runtime relocation source differs'
 def tracked(name,address,length):
  b=read(name,address,length);key=(address,length)
  if key in guards:assert guards[key]['hex']==b.hex(),'Map bytes changed during traversal'
  else:guards[key]={'name':name,'address':hex(address),'length':length,'hex':b.hex()}
  return b
 bounds=tracked('manager-vtable-bounds',manager+0xb0,16);boundsPair=[q(bounds),q(bounds,8)];header=tracked('manager-map-header',manager+0x490,16);array=q(header);count=i(header,8);assert array and 0<count<=65536,'Unadmitted relocation map count'
 def entry(index):
  assert 0<=index<count
  if index not in memo:memo[index]=tracked('map-entry-'+str(index),array+index*16,16)
  return memo[index]
 first,last=rawq(entry(0)),rawq(entry(count-1));assert first<=last
 probes=[];matches=[]
 families=[('ValueProperty',0x4772520),('UltimateAwakenValueProperty',0x4772658),('UGCValueProperty',0x4772790),('EnvEntityValueProperty',0x47728c8)]
 for name,rva in families:
  key=BASE+rva;lo=0;hi=count-1;trace=[];found=None
  for _ in range(18):
   if lo>hi:break
   mid=(lo+hi)//2;record=entry(mid);k=rawq(record);trace.append({'index':mid,'rawKey':hex(k)})
   if k==key:found=(mid,record);break
   if k<key:lo=mid+1
   else:hi=mid-1
  else:raise AssertionError('Relocation map search exceeds bounded depth')
  result={'family':name,'compiledVtableRva':hex(rva),'compiledKey':hex(key),'search':trace,'found':found is not None}
  if found:
   index,record=found
   if index:assert rawq(entry(index-1))<key,'Duplicate/unsorted predecessor'
   if index+1<count:assert key<rawq(entry(index+1)),'Duplicate/unsorted successor'
   value=q(record,8);v=tracked(name+'-map-value',value,0x20);baseOffset=i(v);descriptor=q(v,0x18);assert baseOffset==0,'Nonzero object-base offset requires independent subobject proof';d=tracked(name+'-layout-descriptor',descriptor,0x28);fields=q(d,0x18);fieldcount=i(d,0x20);assert fields and 0<fieldcount<=64,'Unadmitted layout field count';fb=tracked(name+'-layout-fields',fields,fieldcount*32)
   vptr=unconditional_vptr_record(fb);replacement=int(vptr['replacementVtable'],16);result.update(mapIndex=index,mapValue=hex(value),baseOffset=baseOffset,descriptor=hex(descriptor),fieldCount=fieldcount,vptrRecord=vptr,sourceStoreRoute='bit3clear→direct1f4af60store',matchesCurrent=replacement==current)
   if replacement==current:matches.append(result)
  probes.append(result)
 unique=len(matches)==1;family=matches[0]['family']if unique else None
 return {'managerDirectStorage':hex(manager),'allowedVtableRange':[hex(x)for x in boundsPair],'map':{'array':hex(array),'count':count,'lookupStride':16,'firstRawKey':hex(first),'lastRawKey':hex(last)},'probes':probes,'sourceBoundUniqueFamily':family,'baseValuePropertyLayoutCandidate':unique and family=='ValueProperty','revalidationReads':list(guards.values())}

def admit_base_valueproperty(read,current,source_proof):
 if current==BASE+0x4772520:return {'sourceBoundUniqueFamily':'ValueProperty','baseValuePropertyLayoutCandidate':True,'route':'direct compiled vtable','revalidationReads':[]}
 binding=resolve_runtime_valueproperty(read,current,source_proof)
 assert binding['baseValuePropertyLayoutCandidate'],'Runtime vtable is not a uniquely source-bound base ValueProperty'
 binding['route']='fresh constructor relocation map'
 return binding

def revalidate_runtime_valueproperty(read,binding):
 changed=[]
 for guard in binding['revalidationReads']:
  b=read(guard['name'],int(guard['address'],16),guard['length'])
  if b.hex()!=guard['hex']:changed.append(guard['name'])
 return {'stable':not changed,'changed':changed,'checkedReadCount':len(binding['revalidationReads']),'limits':'Sequential byte equality cannot exclude intermediate or ABA changes.'}

def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);p.add_argument('--expected-actor',required=True,type=lambda s:int(s,0));p.add_argument('--expected-generation',required=True,type=int);p.add_argument('--pid',default=3236,type=int);a=p.parse_args();assert a.label.replace('-','').isalnum()
 root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');dest=ref/'recovered/current-tutorial';dest.mkdir(exist_ok=True,parents=True);adb=ref/'android-runtime/sdk/platform-tools/adb';captures=[];memo={}
 maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat',f'/proc/{a.pid}/maps'],text=True);assert any(s.startswith(f'{BASE:x}-')and s.endswith('/libGameCore.so')for s in maps.splitlines()),'Source module/load bias changed'
 def read(name,address,length):
  assert 0<address<0x1000000000000 and 0<length<=4096
  file=dest/(a.label+'-'+name+'.bin');assert not file.exists(),'Unique unused label required'
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(a.pid),'--address',hex(address),'--length',str(length),'--output',str(file)],check=True,stdout=subprocess.DEVNULL)
  b=file.read_bytes();r=json.loads(file.with_suffix('.bin.json').read_text());assert len(b)==length and hashlib.sha256(b).hexdigest()==r['sha256'];captures.append({'name':name,'receipt':r});return b
 nativeRoot=q(read('root-cell',BASE+0x4c00f50,8));rootBytes=read('root-fields',nativeRoot,0x400);context=q(rootBytes,0x2c8);host=q(read('host-context',context,0xb0),0xa8);handle=read('host-actor-handle',host+0xe0,16);actor=q(handle);gen=u(handle,8);assert actor==a.expected_actor and gen==a.expected_generation
 frame=q(rootBytes,0x3a0);begin=read('frame-begin',frame,0xb0);ab=read('actor-begin',actor,0x198);assert u(ab,0xc)==gen and u(ab,0x50)==142 and u(ab,0x58)==0;wrapper=q(ab,0x188);wg=u(ab,0x190);wb=read('wrapper-header',wrapper,0x28);assert u(wb,0xc)==wg;current=q(wb)
 sourceProof=json.loads((root/'public/reference/native-combat/valueproperty-runtime-identity.json').read_text());binding=resolve_runtime_valueproperty(read,current,sourceProof)
 revalidation=revalidate_runtime_valueproperty(lambda n,a,l:read(n+'-end',a,l),binding)
 endActor=read('actor-end',actor,0x198);endWrapper=read('wrapper-header-end',wrapper,0x28);endHandle=read('host-actor-handle-end',host+0xe0,16);end=read('frame-end',frame,0xb0)
 stable=revalidation['stable']and wb==endWrapper and endActor[0x188:0x198]==ab[0x188:0x198]and u(endActor,0xc)==gen and q(endHandle)==actor and u(endHandle,8)==gen
 family=binding['sourceBoundUniqueFamily']
 result={'authority':'Current source-backed passive relocation-map diagnostic; no target calls/writes/hooks/UI and no heap scan.','label':a.label,'pid':a.pid,'actor':hex(actor),'generation':gen,'cfgId':142,'wrapper':hex(wrapper),'wrapperGeneration':wg,'currentTaggedVptrHex':hex(rawq(wb)),'currentVptr':hex(current),**binding,'bindingRevalidation':revalidation,'baseValuePropertyLayoutAdmitted':stable and binding['baseValuePropertyLayoutCandidate'],'stableBracket':stable,'frameBracket':[u(begin,0x5c),u(end,0x5c)],'clock80Bracket':[u(begin,0x80),u(end,0x80)],'limits':['Only source-listed original compiled family keys were looked up; no spatial heap scan.','Nonzero subobject offset, absent/duplicatefield0 orchangedmap fails ratherthan guessing.','Runtime class binding alone doesnotadmit property values or AP; statgetterguards remainseparate.','Sequential passive reads are not atomic; no tutorial/PvP value parity inferred.'],'captures':captures}
 path=dest/(a.label+'.json');path.write_text(json.dumps(result,indent=2)+'\n');print(path);print(json.dumps({k:v for k,v in result.items()if k not in['captures','probes']},indent=2))
if __name__=='__main__':main()
