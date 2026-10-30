#!/usr/bin/env python3
"""Bounded passive target-intent diagnostic. Never executes native getters.
This does not establish a skill action recipient or an event-timed damage target.
"""
import argparse,hashlib,json,struct,subprocess,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture_native_valueproperty_identity import unconditional_vptr_record
BASE=0x72faec6000;MASK=0x00ffffffffffffff
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK
rawq=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
i=lambda b,o=0:struct.unpack_from('<i',b,o)[0]

def resolve_actor_id(read,manager,object_id):
 """3dcce0c/3dd4f08 sorted map, including native wrapped-index branch."""
 if object_id==0:return {'objectId':0,'resolved':False,'reason':'native null target ID'}
 h=read('actor-map-header',manager+0x2e70,0x44);array=q(h);wrapped=u(h,0x40)!=0;count=u(h,0x3c if wrapped else 0x1c)
 assert array and 0<count<=16384,'Unadmitted actor map count'
 capacity=u(h,0x1c)
 assert count<=capacity<=16384,'Unadmitted actor map physical entry count'
 def physical(index):
  if wrapped:
   remap=q(h,0x20);assert remap,'Null actor map remapping array';index=(index+u(read('actor-map-remap-'+str(index),remap+index*4,4)))&0xffffffff
  assert index<capacity,'Actor map physical index outside source storage capacity'
  return index
 lo=0;hi=count
 for _ in range(16):
  if lo>=hi:return {'objectId':object_id,'resolved':False,'reason':'ID absent from source map'}
  mid=((lo+hi)&0xffffffff)>>1;idx=physical(mid);entry=read('actor-map-entry-'+str(idx),array+idx*32,32);key=u(entry)
  if object_id<key:hi=mid
  elif key<object_id:lo=mid+1
  else:
   actor=q(entry,8);generation=u(entry,16)
   if not actor:return {'objectId':object_id,'resolved':False,'reason':'null map actor handle'}
   ab=read('selected-actor-'+str(object_id),actor,0x198)
   assert u(ab,0xc)==generation,'Selected actor generation invalid'
   assert u(ab,0x34)==object_id,'Map actor object ID differs'
   return {'objectId':object_id,'resolved':True,'actor':hex(actor),'generation':generation,'cfgId':u(ab,0x50),'actorType':u(ab,0x58),'mapPhysicalIndex':idx}
 raise AssertionError('Actor map search exceeds bounded native count')

def admit_default_mode(read,current):
 """Only source DefaultAttackMode original-key unconditional field0 map route."""
 key=BASE+0x4772360
 if current==key:return {'route':'compiled DefaultAttackMode vtable'}
 manager=BASE+0x4d810b0
 read('class-manager-bounds',manager+0xb0,16)
 h=read('class-map-header',manager+0x490,16);array=q(h);count=i(h,8);assert array and 0<count<=65536
 lo=0;hi=count-1
 for _ in range(18):
  if lo>hi:raise AssertionError('DefaultAttackMode compiled key absent')
  mid=(lo+hi)//2;b=read('class-map-entry-'+str(mid),array+mid*16,16);k=rawq(b)
  if k<key:lo=mid+1
  elif key<k:hi=mid-1
  else:
   if mid:assert rawq(read('class-map-entry-'+str(mid-1),array+(mid-1)*16,16))<key
   if mid+1<count:assert key<rawq(read('class-map-entry-'+str(mid+1),array+(mid+1)*16,16))
   value=q(b,8);v=read('mode-map-value',value,0x20);assert i(v)==0,'Unproved mode subobject adjustment'
   descriptor=q(v,0x18);d=read('mode-layout-descriptor',descriptor,0x28);fields=q(d,0x18);n=i(d,0x20);assert fields and 0<n<=64
   record=unconditional_vptr_record(read('mode-layout-fields',fields,n*32));assert int(record['replacementVtable'],16)==current,'Current mode is not source DefaultAttackMode relocation'
   return {'route':'fresh source original-key map lookup','compiledVtableRva':'0x4772360','replacementVptr':hex(current),'record':record,'limitation':'One named constructor mapping; global cross-class replacement alias uniqueness is not asserted.'}
 raise AssertionError('Class map bounded search exceeded')

def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);p.add_argument('--pid',type=int,default=3236);p.add_argument('--expected-actor',required=True,type=lambda x:int(x,0));p.add_argument('--expected-generation',required=True,type=int);a=p.parse_args();assert a.label.replace('-','').isalnum()
 root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/current-tutorial';adb=ref/'android-runtime/sdk/platform-tools/adb';proof=json.loads((root/'public/reference/native-combat/current-target-selection.json').read_text());guards={};captures=[];counter=0
 maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat',f'/proc/{a.pid}/maps'],text=True);assert any(l.startswith(f'{BASE:x}-')and l.endswith('/libGameCore.so')for l in maps.splitlines()),'Module load bias changed'
 def rawread(name,address,length):
  nonlocal counter
  counter+=1;assert 0<address<0x1000000000000 and 0<length<=4096
  dest=out/(a.label+'-'+str(counter)+'-'+name+'.bin');assert not dest.exists(),'Unique output label required'
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(a.pid),'--address',hex(address),'--length',str(length),'--output',str(dest)],check=True,stdout=subprocess.DEVNULL)
  b=dest.read_bytes();receipt=json.loads(dest.with_suffix('.bin.json').read_text());assert len(b)==length and hashlib.sha256(b).hexdigest()==receipt['sha256'];captures.append({'name':name,'receipt':receipt});return b
 def read(name,address,length):
  k=(address,length)
  if k in guards:return bytes.fromhex(guards[k]['hex'])
  b=rawread(name,address,length);guards[k]={'name':name,'hex':b.hex()};return b
 for region in proof['code']:
  b=read('code-'+region['name'],BASE+int(region['rva'],16),region['length']);assert hashlib.sha256(b).hexdigest()==region['sha256'],'Source code guard failed'
 for slot,value in proof['dispatchSlots'].items():assert q(read('slot-'+slot,BASE+int(slot,16),8))==BASE+int(value,16),'Source dispatch changed'
 nr=q(read('root-cell',BASE+0x4c00f50,8));rb=read('root-fields',nr,0x400);context=q(rb,0x2c8);host=q(read('host-context',context+0xa8,8));hh=read('host-handle',host+0xe0,16);actor=q(hh);generation=u(hh,8);assert actor==a.expected_actor and generation==a.expected_generation
 frame=q(rb,0x3a0);begin=rawread('frame-begin',frame,0xb0);ab=read('host-actor',actor,0x168);assert u(ab,0xc)==generation and u(ab,0x50)==142 and u(ab,0x58)==0
 controller=q(ab,0x158);cg=u(ab,0x160);ch=read('controller-header',controller,16);assert u(ch,0xc)==cg
 virtual=q(read('controller-mode-vfunc',q(ch)+0x1d8,8));assert virtual in [BASE+0x35a5dd0,BASE+0x35a5dd8],'Unadmitted controller mode virtual override'
 handle=read('mode-handle',controller+0x418,16);mode=q(handle);mg=u(handle,8);mb=read('mode-header',mode,0x20);assert u(mb,0xc)==mg
 assert q(mb,0x10)==actor and u(mb,0x18)==generation,'Attack mode owner differs from current host'
 binding=admit_default_mode(read,q(mb));ids=read('manual-intent-id',mode+0x48,8);selection=read('current-selection-id',mode+0x1e8,12);manager=q(rb,0x388)
 targets={'manualIntent48':resolve_actor_id(read,manager,u(ids)),'selectedAttackIntent1f0':resolve_actor_id(read,manager,u(selection,8))}
 changed=[]
 for (address,length),g in list(guards.items()):
  if rawread('end-'+g['name'],address,length).hex()!=g['hex']:changed.append(g['name'])
 end=rawread('frame-end',frame,0xb0);stable=not changed
 result={'authority':'Bounded passive source target-intent diagnostic; no target invocation/writes/hooks/input or heap scan.','hostActor':hex(actor),'hostGeneration':generation,'controller':hex(controller),'mode':hex(mode),'modeGeneration':mg,'defaultModeBinding':binding,'targets':targets,'selectedTargetFlag1e8':selection[0],'manualHistoricalId4c':u(ids,4),'stableUsedBytes':stable,'changed':changed,'frameBracket':[u(begin,0x5c),u(end,0x5c)],'clock80Bracket':[u(begin,0x80),u(end,0x80)],'lockedCombatRecipientAdmitted':False,'limits':['Both fields are source target intents, not proof of an active skill action recipient, projectile collision or HP mutation.','No HUD highlight equivalence is asserted. Target can differ per skill/selection/fallback/command timing.','Every used class-map/search entry, remap, map actor handle and identity field is rechecked; sequential equality cannot exclude intermediate/ABA changes.','Actor manager map and target-generation stability admit identity only. Enemy effective stats require separate getter guards.'],'captures':captures}
 for t in targets.values():t['stableIdentityAdmitted']=stable and t['resolved']
 dest=out/(a.label+'.json');assert not dest.exists();dest.write_text(json.dumps(result,indent=2)+'\n');print(dest);print(json.dumps({k:v for k,v in result.items()if k!='captures'},indent=2))
if __name__=='__main__':main()
