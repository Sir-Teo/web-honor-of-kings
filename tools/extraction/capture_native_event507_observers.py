#!/usr/bin/env python3
"""Guarded passive inventory of the existing reference app's event507 observers.

Requires an already running, externally paused reference process. Does not launch
an emulator/app, change pause state, invoke target functions, attach, hook or write
process memory. Writes only new host-side receipt files under --output.

Run with the retained reference venv; --serial must identify the restored clone.
"""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,sys,time

ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
PKG='com.levelinfinite.sgameGlobal.midaspay'
EVENT_ID=507

def main():
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--output',type=Path,required=True)
 parser.add_argument('--serial',required=True)
 parser.add_argument('--adb',type=Path,default=REF/'android-runtime/sdk/platform-tools/adb')
 parser.add_argument('--max-listeners',type=int,default=32)
 parser.add_argument('--max-code-targets',type=int,default=64)
 args=parser.parse_args()
 assert 1<=args.max_listeners<=256 and 1<=args.max_code_targets<=512
 assert not args.output.exists(),'Use a new host output directory.'
 adb=[str(args.adb),'-s',args.serial]
 def run(*parts):return subprocess.check_output(adb+list(parts),timeout=10)
 def get_pid():
  value=run('shell','pidof',PKG).decode().strip()
  assert value.isdecimal(),'Expected exactly one already-running reference app PID.'
  return value
 pid=get_pid()
 def maps():return run('exec-out',f'su 0 cat /proc/{pid}/maps')
 start_maps=maps();ranges=[];biases=[]
 for line in start_maps.decode().splitlines():
  fields=line.split();lo,hi=[int(x,16)for x in fields[0].split('-')]
  ranges.append((lo,hi,fields[1],line))
  if line.endswith('/app_libs/libGameCore.so')and int(fields[2],16)==0:biases.append(lo)
 assert len(biases)==1,'Cannot identify this process libGameCore load bias.'
 B=biases[0];args.output.mkdir(parents=True,exist_ok=False)
 (args.output/'maps-start.txt').write_bytes(start_maps)
 sha=lambda b:hashlib.sha256(b).hexdigest()
 q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
 u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
 h=lambda b,o=0:struct.unpack_from('<H',b,o)[0]
 sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
 from core_code import data,rel
 receipts=[];guards=[];used=[];code_cache={};read_names=set()
 def mapping(addr,length,permission='r'):
  return next((r for r in ranges if r[0]<=addr and addr+length<=r[1]and permission in r[2]),None)
 def read(name,addr,length,guard=True):
  assert name not in read_names;read_names.add(name)
  assert 0<length<=256 and mapping(addr,length),(name,hex(addr),length)
  block=1
  while block<4096 and addr%(block*2)==0 and length%(block*2)==0:block*=2
  before=time.monotonic_ns();utc=datetime.datetime.now(datetime.timezone.utc).isoformat()
  blob=run('exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs={block} skip={addr//block} count={length//block} 2>/dev/null'")
  after=time.monotonic_ns();assert len(blob)==length,(name,len(blob),length)
  receipt=dict(authority='Passive procfs read of existing reference process; no target invocation',serial=args.serial,package=PKG,pid=int(pid),name=name,address=hex(addr),length=length,sha256=sha(blob),beforeUtc=utc,monotonicBeforeNs=before,monotonicAfterNs=after,mapping=mapping(addr,length)[3])
  (args.output/(name+'.bin')).write_bytes(blob)
  (args.output/(name+'.bin.json')).write_text(json.dumps(receipt,indent=2)+'\n')
  receipts.append(receipt);used.append((addr,length))
  if guard:guards.append((name,addr,blob))
  return blob
 def span(name,addr,length):
  return b''.join(read(name+'-'+str(off),addr+off,min(256,length-off))for off in range(0,length,256))
 def source(name,rva,length):
  blob=span(name,B+rva,length);assert blob==data(rva,length),(name,hex(rva),'source mismatch')
  return dict(rva=hex(rva),length=length,sha256=sha(blob))
 def target(name,addr):
  if addr in code_cache:return dict(code_cache[addr],alreadyCaptured=True)
  if not addr:return dict(pointer='0x0',stopped='null target')
  mp=mapping(addr,1,'x')
  if not mp:return dict(pointer=hex(addr),stopped='target lacks executable mapping')
  if len(code_cache)>=args.max_code_targets:return dict(pointer=hex(addr),stopped='bounded code target budget')
  length=min(128,mp[1]-addr);blob=read(name+'-code',addr,length)
  result=dict(pointer=hex(addr),mapping=mp[3],length=length,sha256=sha(blob))
  if 0<=addr-B<0x5000000:
   result.update(nativeRva=hex(addr-B),retainedNativeSourceEqual=blob==data(addr-B,length))
   assert result['retainedNativeSourceEqual'],(name,'native callback code differs')
  code_cache[addr]=result
  return result
 # Bind the exact storage, dispatch and per-list reader instructions used below.
 source_regions=[source('source-'+hex(rva),rva,n)for rva,n in[(0x3931b60,0xb0),(0x3931204,0x20),(0x3931570,0xa0),(0x3931834,0x1fc),(0x3931a30,0xec),(0x39316a8,0x48),(0x39316f4,0x4c),(0x3931dc4,0x14)]]
 dispatch=[]
 for got in[0x4b5b660,0x4b5b6b0,0x4b5b680,0x4b5b6c0,0x4b5b690,0x4b5b6a0]:
  pointer=q(read('dispatch-GOT-'+hex(got),B+got,8));assert pointer==B+rel[got]
  dispatch.append(dict(gotRva=hex(got),target=target('dispatch-'+hex(got),pointer)))
 alias=q(read('root-GOT49afff0',B+0x49afff0,8));holder=q(read('root-alias',alias,8));root=q(read('root-cell',holder,8));assert root
 frame_handle=read('frame-handle',root+0x3a0,16);frame=q(frame_handle);assert frame
 frame_generation=read('frame-identity-word-c',frame+12,4)
 # Root+3a0 is admitted as a system pointer; its adjacent word is not
 # promoted to a pool generation. Identity bytes are independently reread.
 frame_body=read('frame-body48',frame+0x48,0x40)
 assert frame_body[0]==0,'Reference process must already be paused; collector never pauses it.'
 # Host is context only; no particular hero/current skill is assumed.
 context={}
 hc=q(read('host-context',root+0x2c8,8))
 if hc:
  hp=q(read('host-holder',hc+0xa8,8))
  if hp:
   host_handle=read('host-handle',hp+0xe0,16);host=q(host_handle)
   if host:
    gen=read('host-generation',host+12,4);assert u(gen)==u(host_handle,8)
    context=dict(host=hex(host),hostGeneration=u(gen),heroId=u(read('host-config-id',host+0x50,4)))
 manager=q(read('manager-root3e8',root+0x3e8,8));assert manager
 vptr=q(read('manager-vptr',manager,8));first=q(read('manager-vtable-first',vptr,8))
 assert first in[B+0x39b1a68,B+0x3931c48],'Unadmitted EventManager family.'
 target('manager-destructor',first)
 header=read('manager-header28',manager+0x28,28);array=q(header);count=u(header,0x18)
 assert array==manager+0x48 and count==616 and EVENT_ID<count
 record_addr=array+EVENT_ID*0x48;record=read('event507-record',record_addr,0x48)
 # Publisher scope and wildcard are opaque handle packets, not arbitrary actor roles.
 pub_got=q(read('publisher-GOT49b0050',B+0x49b0050,8));publisher=q(read('publisher-cell',pub_got,8))
 publisher_bytes=read('publisher-scope-packet',publisher,24)
 wildcard=q(read('wildcard-GOT4b6ba08',B+0x4b6ba08,8));wildcard_bytes=read('wildcard-scope-packet',wildcard,24)
 lists=[]
 for label,base_off,stride,count_off,cap_off,enabled_off,mask_off,invoke_off in[
  ('main',0,0x88,0x1c,0x18,0x85,0x86,0x10),('once',0x20,0x38,0x3c,0x38,0x31,0x32,0x18)]:
  pointer=q(record,base_off);num=u(record,count_off);capacity=u(record,cap_off)
  assert num<=capacity<=65536 and(num==0 or pointer)
  result=dict(kind=label,pointer=hex(pointer),count=num,capacity=capacity,stride=stride,truncated=num>args.max_listeners,listeners=[])
  for index in range(min(num,args.max_listeners)):
   addr=pointer+index*stride;entry=read(f'{label}-{index}-entry',addr,stride)
   listener=dict(index=index,address=hex(addr),enabled=bool(entry[enabled_off]),depthMask=h(entry,mask_off),scopePacketHex=entry[:24].hex(),matchesPublisher=entry[:12]==publisher_bytes[:12],matchesWildcard=entry[:12]==wildcard_bytes[:12])
   if label=='main':delegate=addr+0x18;delegate_bytes=entry[0x18:0x80]
   else:
    delegate=q(entry,0x18)
    delegate_bytes=read(f'{label}-{index}-delegate',delegate,0x20)if delegate and mapping(delegate,0x20)else b''
   listener.update(delegatePointer=hex(delegate),delegateStorage='inline'if label=='main'else'pointer',delegateReadable=bool(delegate_bytes))
   if delegate_bytes:
    delegate_vptr=q(delegate_bytes);vtable=read(f'{label}-{index}-delegate-vtable',delegate_vptr,0x20)
    listener.update(delegateVptr=hex(delegate_vptr),invokeVirtualOffset=hex(invoke_off),invoke=target(f'{label}-{index}-invoke',q(vtable,invoke_off)))
    # Preserve potential executable member-function pointers for later decoding.
    # They are candidates, never promoted to the typed delegate's semantic fields.
    candidates=[]
    for off in range(8,len(delegate_bytes)-7,8):
     value=q(delegate_bytes,off)
     if value and mapping(value,1,'x'):candidates.append(dict(delegateByteOffset=off,target=target(f'{label}-{index}-candidate-{off}',value)))
    listener['executablePointerCandidates']=candidates
   result['listeners'].append(listener)
  lists.append(result)
 changed=[]
 for name,addr,blob in guards[:]:
  if read(name+'-end',addr,len(blob),False)!=blob:changed.append(name)
 end_maps=maps();(args.output/'maps-end.txt').write_bytes(end_maps);end_pid=get_pid()
 end_lines=set(end_maps.decode().splitlines())
 stable_maps=all(mapping(addr,n)[3]in end_lines for addr,n in used)
 summary=dict(schemaVersion=1,scope='Guarded passive dynamic event507 header and bounded delegate/function target inventory only; no target calls, UI, hooks, writes or launch.',collector=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),serial=args.serial,package=PKG,pid=int(pid),endPid=int(end_pid),bias=hex(B),root=hex(root),context=context,frame=dict(pointer=hex(frame),identityWordC=u(frame_generation),running48=False,frame5c=u(frame_body,0x14),logical80=u(frame_body,0x38)),manager=dict(pointer=hex(manager),vptr=hex(vptr),firstTarget=hex(first),array28=hex(array),count40=count),event=dict(id=EVENT_ID,address=hex(record_addr),recordRawHex=record.hex(),depth40=h(record,0x40),pendingMain42=record[0x42],pendingOnce43=record[0x43],lists=lists),sourceRegions=source_regions,dispatch=dispatch,inventoryCompleteWithinDeclaredBounds=not any(l['truncated']for l in lists),stableUsedBytes=not changed,changedRanges=changed,usedMappingsEqual=stable_maps,mapsEqual=start_maps==end_maps,pidEqual=end_pid==pid,receipts=receipts,limits=['Sequential paired paused reads are not an atomic snapshot or historical registration proof.','No callback invoked or side effect classified from pointer identity alone.','Opaque scope packets and executable-pointer candidates retain raw evidence without actor/function-member semantic assumptions.','Only event507; event489 counts are neither read nor reused.','Truncated inventory or unreadable callbacks require follow-up; list emptiness, if observed, is only this frozen state.'])
 (args.output/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
 assert not changed and stable_maps and end_pid==pid,'Capture guards failed; retain receipts as rejected evidence.'
 print(json.dumps({k:v for k,v in summary.items()if k not in['receipts','event','dispatch']},indent=2))
 print(json.dumps(dict(eventId=EVENT_ID,lists=[dict(kind=l['kind'],count=l['count'],truncated=l['truncated'])for l in lists]),indent=2))

if __name__=='__main__':main()
