#!/usr/bin/env python3
"""Narrow passive source-bound message1a5 listener diagnostic. No target execution or writes."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;MASK=0x00ffffffffffffff
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def empty_message_entry_admitted(entry):
 if len(entry)!=0x48:return False
 return u(entry,0x1c)==0 and u(entry,0x3c)==0 and entry[0x42]==entry[0x43]==0 and 0<=struct.unpack_from('<h',entry,0x40)[0]<16

def admit_runtime_event_manager(read,current,source_proof):
 """Single source compiled class key via proven constructor relocation map; no reverse scan."""
 if current==BASE+0x4900a30:return {'route':'direct compiled vtable','compiledVtableRva':'0x4900a30'}
 from capture_native_valueproperty_identity import unconditional_vptr_record
 for name,rva in [('constructor-relocation-bridge',0x1f6be8c),('relocation-map-consumer',0x1f4ad78)]:
  proof=next(x for x in source_proof['code']if x['rva']==hex(rva));b=read(name,BASE+rva,proof['length']);assert hashlib.sha256(b).hexdigest()==proof['sha256'],'Runtime relocation source differs'
 manager=BASE+0x4d810b0;bounds=read('relocation-manager-bounds',manager+0xb0,16);header=read('relocation-manager-map',manager+0x490,16);array=q(header);count=u(header,8);assert array and 0<count<=65536
 memo={}
 def entry(index):
  assert 0<=index<count
  if index not in memo:memo[index]=read('relocation-map-entry-'+str(index),array+index*16,16)
  return memo[index]
 key=BASE+0x4900a30;lo=0;hi=count-1;found=None;trace=[]
 for _ in range(18):
  if lo>hi:break
  mid=(lo+hi)//2;b=entry(mid);k=struct.unpack_from('<Q',b)[0];trace.append({'index':mid,'rawKey':hex(k)})
  if k==key:found=(mid,b);break
  if k<key:lo=mid+1
  else:hi=mid-1
 assert found,'Source event-manager key absent from bounded map lookup'
 index,b=found
 if index:assert struct.unpack_from('<Q',entry(index-1))[0]<key
 if index+1<count:assert key<struct.unpack_from('<Q',entry(index+1))[0]
 value=q(b,8);v=read('event-manager-map-value',value,0x20);assert struct.unpack_from('<i',v)[0]==0,'Unproved subobject base offset'
 descriptor=q(v,0x18);d=read('event-manager-layout',descriptor,0x28);fields=q(d,0x18);n=u(d,0x20);assert fields and 0<n<=64
 fb=read('event-manager-layout-fields',fields,n*32);record=unconditional_vptr_record(fb);assert int(record['replacementVtable'],16)==current,'Source class replacement differs from current vptr'
 return {'route':'fresh single-key constructor relocation map','compiledVtableRva':'0x4900a30','search':trace,'descriptor':hex(descriptor),'vptrRecord':record,'managerBounds':[hex(q(bounds)),hex(q(bounds,8))]}

def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);p.add_argument('--pid',type=int,default=3236);a=p.parse_args();assert a.label.replace('-','').isalnum()and a.label.startswith('source-edge1028c-')
 sys.path.insert(0,str(Path(__file__).resolve().parent));root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/current-tutorial';adb=ref/'android-runtime/sdk/platform-tools/adb';captures=[];guards=[];result={'authority':'Source-derived bounded passive diagnostic only; no target call/write/hook; no moving-cast predecessor admission.'}
 sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source
 maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat',f'/proc/{a.pid}/maps'],text=True);assert any(l.startswith(f'{BASE:x}-')and l.endswith('/libGameCore.so')for l in maps.splitlines()),'Module/bias mismatch'
 def read(name,address,length,guard=True):
  assert 0<address<0x1000000000000 and 0<length<=4096
  dest=out/(a.label+'-'+name+'.bin');assert not dest.exists(),'Fresh unique label required'
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(a.pid),'--address',hex(address),'--length',str(length),'--output',str(dest)],check=True,stdout=subprocess.DEVNULL)
  b=dest.read_bytes();j=json.loads(dest.with_suffix('.bin.json').read_text());assert len(b)==length and hashlib.sha256(b).hexdigest()==j['sha256'];captures.append({'name':name,'receipt':j})
  if guard:guards.append((name,address,b))
  return b
 try:
  for name,rva,length in [('root-event-manager-install',0x3a9a0d0,0xa4),('root-event-manager-factory',0x39c8ca0,0xb4),('root-event-manager-constructor',0x39b1a24,0x30),('dispatch',0x3931570,0xa0),('normal-listener',0x3931834,0x1fc),('once-listener',0x3931a30,0xec)]:assert read('code-'+name,BASE+rva,length)==source(rva,length),'Code identity mismatch'
  rootCell=read('root-cell',BASE+0x4c00f50,8);nativeRoot=q(rootCell);rb=read('root-fields',nativeRoot,0x400);context=q(rb,0x2c8);cb=read('host-context',context,0xb0);host=q(cb,0xa8);hb=read('host-handle',host+0xe0,16);actor=q(hb);gen=u(hb,8);ab=read('actor-identity',actor,0x60);assert u(ab,0xc)==gen and u(ab,0x50)==142 and u(ab,0x58)==0 and actor==0x700ee21cd0 and gen==24,'Host identity changed; re-resolve explicitly'
  manager=q(rb,0x3e8);mb=read('event-manager',manager,0x48);assert u(mb,0xc)==u(rb,0x3f0),'Event manager generation mismatch';result.update(nativeRoot=hex(nativeRoot),hostActor=hex(actor),hostGeneration=gen,eventManager=hex(manager),eventManagerVtable=hex(q(mb)))
  identityProof=json.loads((root/'public/reference/native-combat/valueproperty-runtime-identity.json').read_text());result['eventManagerIdentity']=admit_runtime_event_manager(read,q(mb),identityProof)
  count=u(mb,0x40);assert 0x1a5<count<=0x268,'Event table count outside source allocation'
  table=q(mb,0x28);entry=table+0x1a5*0x48;eb=read('event1a5-entry',entry,0x48);result.update(eventEntry=hex(entry),normalCount=u(eb,0x1c),onceCount=u(eb,0x3c))
  sentinelCell=read('sentinel-cell',BASE+0x4b6ba08,8);sentinel=read('sentinel-handle',q(sentinelCell),24);ids=[(actor,gen),(q(sentinel),u(sentinel,8))];result['sentinelIdentity']={'pointer':hex(ids[1][0]),'generation':ids[1][1]};listeners=[]
  for kind,off,countOff,stride,enabledOff,callbackOff,virtual in [('normal',0,0x1c,0x88,0x85,0x18,0x10),('once',0x20,0x3c,0x38,0x31,0x18,0x18)]:
   n=u(eb,countOff);array=q(eb,off);assert n<=16 and (not n or array),'Listener array outside bounded diagnostic'
   if not n:continue
   rows=read(kind+'-listeners',array,n*stride)
   for i in range(n):
    row=rows[i*stride:(i+1)*stride];identity=(q(row),u(row,8));matches=identity in ids;item={'kind':kind,'index':i,'ownerPointer':hex(identity[0]),'ownerGeneration':identity[1],'enabled':bool(row[enabledOff]),'matchesHostOrSentinel':matches}
    if matches and row[enabledOff]:
     if kind=='normal':callback=array+i*stride+callbackOff;vt=q(row,callbackOff)
     else:
      callback=q(row,callbackOff);assert callback;header=read(f'{kind}-{i}-callback-header',callback,0x30);vt=q(header)
     assert vt>0,'Null source-used callback vtable'
     slot=read(f'{kind}-{i}-callback-slot',vt+virtual,8);fn=q(slot);rva=fn-BASE;assert 0<rva<0x454f000,'Callback entry outside retained text'
     body=read(f'{kind}-{i}-callback-code',fn,0x80);assert body==source(rva,0x80),'Callback code mismatch'
     item.update(callback=hex(callback),vtable=hex(vt),operatorSlot=hex(virtual),function=hex(fn),functionRva=hex(rva))
    listeners.append(item)
  result['listeners']=listeners
  changed=[]
  for name,address,b in guards[:]:
   if read('end-'+name,address,len(b),False)!=b:changed.append(name)
  result.update(stableUsedBytes=not changed,changedRanges=changed,currentCallbackEntriesResolved=not changed,currentEmptyListenerBranchAdmitted=not changed and empty_message_entry_admitted(eb),ordinaryMovingCastRetainsRun=False)
  assert not changed,'Anchors or used callback bytes changed'
 finally:
  result['limits']=['Sequential byte equality cannot exclude intermediate/ABA changes; no atomic cast-time snapshot.', 'Current listener counts do not predict later cast-time registrations or other movement/controller effects.', 'Nonempty callback entry/source-code capture does not alone admit the callback behavior.']
  result['captures']=captures;dest=out/(a.label+'.json');assert not dest.exists();dest.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
