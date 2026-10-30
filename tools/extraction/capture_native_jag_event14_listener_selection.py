#!/usr/bin/env python3
"""Source-typed passive slot3/CD/configAction sampler; UI belongs to external owner."""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,sys,time
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--samples',type=int,default=2);p.add_argument('--release-file',type=Path);a=p.parse_args();assert 1<=a.samples<=32;a.output.mkdir(parents=True,exist_ok=False)
REF=Path('/Users/teodev/Developer/hok-reference');adb=[str(REF/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';pid=subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip();assert pid.isdecimal();q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0];i=lambda b,o=0:struct.unpack_from('<i',b,o)[0];sha=lambda b:hashlib.sha256(b).hexdigest();dec=lambda v:i(struct.pack('<I',((v>>13)|(v<<19))&0xffffffff))
def maps():return subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps'])
mp=maps();(a.output/'maps-start.txt').write_bytes(mp);ranges=[];bias=[]
for line in mp.decode().splitlines():
 f=line.split();lo,hi=[int(x,16)for x in f[0].split('-')];ranges.append((lo,hi,f[1],line))
 if line.endswith('/app_libs/libGameCore.so')and f[2]=='00000000':bias.append(lo)
assert len(bias)==1;B=bias[0];guards=[];receipts=[];used=[]
def read(name,addr,n,guard=True):
 assert 0<n<=256 and any(lo<=addr and addr+n<=hi and'r'in perms for lo,hi,perms,_ in ranges),(name,hex(addr),n)
 bs=1
 while bs<4096 and addr%(bs*2)==0 and n%(bs*2)==0:bs*=2
 before=time.monotonic_ns();utc=datetime.datetime.now(datetime.timezone.utc).isoformat();b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs={bs} skip={addr//bs} count={n//bs} 2>/dev/null'"],timeout=5);after=time.monotonic_ns();assert len(b)==n;(a.output/(name+'.bin')).write_bytes(b);receipts.append(dict(name=name,address=hex(addr),length=n,sha256=sha(b),beforeUtc=utc,monotonicBeforeNs=before,monotonicAfterNs=after));used.append((addr,n))
 if guard:guards.append((name,addr,b))
 return b
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
for r,n in[(0x2c48d6c,64),(0x2c48f88,32),(0x2c4971c,64),(0x2d272a8,32)]:assert read('source-'+hex(r),B+r,n)==data(r,n)
alias=q(read('root-got',B+0x49afff0,8));holder=q(read('root-alias',alias,8));root=q(read('root-cell',holder,8));hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);assert u(read('host-generation',host+12,4))==u(hh,8)and u(read('host-cfg',host+0x50,4))==169
sh=read('host-skill-handle',host+0x170,16);skill=q(sh);assert u(read('host-skill-generation',skill+12,4))==u(sh,8);slh=read('slot3-handle',skill+0xc0+3*24,16);slot=q(slh);assert u(read('slot3-generation',slot+12,4))==u(slh,8);frame=q(read('frame-pointer',root+0x3a0,16));read('frame-generation',frame+12,4)
fb=read('frame-paused-body48',frame+0x48,0x40);assert not fb[0]

for r,n in [(0x3d68fb4,160),(0x3d6a064,96)]:assert read('map-group-source-'+hex(r),B+r,n)==data(r,n)
battle=q(read('root-battle-logic3b8',root+0x3b8,8));assert battle;mh=read('battle-map-handle88',battle+0x88,16);m=q(mh);mapInfo=dict(battleLogic=hex(battle),map=hex(m),expectedGeneration=u(mh,8))
if not m:mapInfo['stopped']='null map'
else:
 gen=u(read('map-generation',m+12,4));mapInfo['actualGeneration']=gen
 if gen!=u(mh,8):mapInfo['stopped']='stale map'
 else:
  vb=read('map-group-vector140',m+0x140,32);arr=q(vb);capacity=u(vb,0x18);count=u(vb,0x1c);assert count<=capacity<=65536
  mapInfo.update(data=hex(arr),count=count,capacity=capacity,qualification='Header-only source role; no entries/group objects or startup/mode execution claim.')
  if count:assert arr and any(lo<=arr and arr+count*24<=hi and 'r'in perm for lo,hi,perm,_ in ranges)

assert mapInfo.get('count')==23
entryChunks=[]
for offset in range(0,23*24,240):entryChunks.append(read('map-group-vector-entries-'+str(offset),arr+offset,min(240,23*24-offset)))
entries=b''.join(entryChunks);assert len(entries)==552;(a.output/'map-group-vector-full.bin').write_bytes(entries)
mapInfo.update(entries=[dict(index=idx,rawHex=entries[idx*24:(idx+1)*24].hex(),pointer=hex(q(entries,idx*24)),generation=u(entries,idx*24+8))for idx in range(23)],entriesSHA256=sha(entries),qualification='Exactly23 raw vector entries only; no pointee generation/vtable/group reads or type/owned-state inference.')


assert read('CommonSpawnGroup-constructor36b9e68',B+0x36b9e68,64)==data(0x36b9e68,64)
pointees=[]
for idx in range(23):
 rawPointer=struct.unpack_from('<Q',entries,idx*24)[0];ptr=q(entries,idx*24);generation=u(entries,idx*24+8);row=dict(index=idx,rawTaggedPointer=hex(rawPointer),pointer=hex(ptr),entryGeneration=generation)
 if not ptr:row['stopped']='null entry'
 elif not any(lo<=ptr and ptr+16<=hi and 'r'in perm for lo,hi,perm,_ in ranges):row['stopped']='header unreadable'
 else:
  head=read('map-group-pointee-header-'+str(idx),ptr,16);actualGen=u(head,12);row.update(pointeeGeneration=actualGen,vtable=hex(q(head)))
  if actualGen!=generation:row['stopped']='generation mismatch; pointee not admitted'
  else:row['classification']='CommonSpawnGroup'if q(head)==B+0x48bedd8 else 'untyped other vtable'
 pointees.append(row)
mapInfo['pointeeHeaders']=pointees
mapInfo['qualification']='Exactly23 bounded first16B pointee headers only after current vector; generation matching required for vptr classification. No UID/field/body reads.'


valid=[row for row in pointees if row.get('pointeeGeneration')==row['entryGeneration']and row.get('vtable')];vtables=sorted(set(int(row['vtable'],16)for row in valid));assert len(vtables)==1 and len(valid)==23
vptr=vtables[0];cell18=read('actual-group-vtable18',vptr+0x18,8);tailCells=read('actual-group-vtablec8-e8',vptr+0xc8,40);actualSlots=[]
from core_code import e as coreELF
segments=[dict(seg.header)for seg in coreELF.iter_segments()if seg['p_type']=='PT_LOAD']
for offset in [0x18,0xc8,0xd8,0xe0,0xe8]:
 fn=q(cell18)if offset==0x18 else q(tailCells,offset-0xc8);row=dict(offset=hex(offset),pointer=hex(fn));mapping=next((line for lo,hi,perm,line in ranges if lo<=fn<hi),None);row['mapping']=mapping
 if not fn:row['stopped']='null slot'
 elif not any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges):row['stopped']='not executable mapped'
 else:
  rv=fn-B;seg=next((seg for seg in segments if seg['p_flags']&1 and seg['p_vaddr']<=rv and rv+64<=seg['p_vaddr']+seg['p_filesz']),None)
  if not seg:row['stopped']='not known original GameCore executable PTLOAD'
  else:
   body=read('actual-group-slot-'+hex(offset)+'-source',fn,64);assert body==data(rv,64);row.update(targetRVA=hex(rv),originalSourceEqual=True)
 actualSlots.append(row)
mapInfo['actualSharedVtable']=dict(pointer=hex(vptr),slots=actualSlots,qualification='Actual dispatch identities only. No class/copy/hotfix claim from heap vptr, noUID/datafields read.')


for r,n in [(0x392439c,0x58),(0x39226d4,0x24),(0x391d4bc,128),(0x391d91c,12)]:assert read('group-actor-chain-source-'+hex(r),B+r,n)==data(r,n)
assert count<=64
actualDispatch={r['offset']:r.get('targetRVA')for r in actualSlots};assert actualDispatch['0xc8']=='0x36b77d0'and actualDispatch['0xd8']=='0x36b8498'
def handleInfo(raw):return dict(rawHex=raw.hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',raw)[0]),pointer=hex(q(raw)),generation=u(raw,8))
def generationHeader(label,raw):
 ptr=q(raw)
 if not ptr:return None,'null handle'
 if not any(lo<=ptr and ptr+16<=hi and 'r'in perm for lo,hi,perm,_ in ranges):return None,'unreadable header'
 hb=read(label+'-header',ptr,16)
 if u(hb,12)!=u(raw,8):return None,'generation mismatch'
 return hb,None
actorChains=[]
for entryRow in valid:
 if entryRow['index']!=2:continue
 idx=entryRow['index'];ptr=int(entryRow['pointer'],16);row=dict(index=idx,group=hex(ptr),groupGeneration=entryRow['entryGeneration'])
 spHeader=read('chain-spawner-header-'+str(idx),ptr+0x198,32);spCount=u(spHeader,0x1c);spCap=u(spHeader,0x18);row['spawnerHeader']=dict(data=hex(q(spHeader)),count=spCount,capacity=spCap,rawHex=spHeader.hex())
 if not(0<=spCount<=spCap<=65536 and spCount==1):row['spawnerStopped']='unexpected vector count/capacity'
 else:
  sd=q(spHeader);handle=read('chain-spawner-embedded-handle-'+str(idx),sd+0x1a8,16);si=handleInfo(handle);row['spawner']=si;head,stop=generationHeader('chain-spawner-'+str(idx),handle)
  if stop:si['stopped']=stop
  else:
   spawner=q(handle);vptr=q(head);method=q(read('chain-spawner-v70-'+str(idx),vptr+0x70,8));rv=method-B;si['virtual70RVA']=hex(rv);si['vtable']=hex(vptr)
   if rv not in [0x391d4bc,0x391d91c]:si['stopped']='unknown virtual70 method'
   elif not any(lo<=method and method+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges):si['stopped']='method not executable'
   else:
    code=read('chain-spawner-v70-source-'+str(idx),method,64);assert code==data(rv,64)
    if rv==0x391d91c:
     target=q(read('chain-spawner-thunk-cell-'+str(idx),B+0x4b5a8a8,8));tr=target-B;si['thunkCellTargetRVA']=hex(tr)
     if tr!=0x391d928:si['stopped']='unknown known-thunk target'
     else:assert read('chain-spawner-thunk-target-source-'+str(idx),target,64)==data(tr,64)
    if 'stopped'not in si:
     meta=read('chain-spawner-meta48-'+str(idx),spawner+0x48,0x30);si.update(metaRawHex=meta.hex(),cfg=u(meta),type=u(meta,8),difficulty=u(meta,0x2c))
 trHeader=read('chain-tracked-header-'+str(idx),ptr+0x58,32);trCount=u(trHeader,0x1c);trCap=u(trHeader,0x18);row['trackedHeader']=dict(data=hex(q(trHeader)),count=trCount,capacity=trCap,rawHex=trHeader.hex())
 if not(0<=trCount<=trCap<=65536 and trCount in[0,1]):row['trackedStopped']='unexpected vector count/capacity'
 elif trCount==0:row['trackedStopped']='empty list'
 else:
  wrapperHandle=read('chain-tracked-wrapper-handle-'+str(idx),q(trHeader),24);wi=handleInfo(wrapperHandle);row['wrapper']=wi;wh,stop=generationHeader('chain-tracked-wrapper-'+str(idx),wrapperHandle)
  if stop:wi['stopped']=stop
  else:
   actorHandle=read('chain-wrapper-actor-handle10-'+str(idx),q(wrapperHandle)+0x10,16);ai=handleInfo(actorHandle);row['actor']=ai;ah,stop=generationHeader('chain-tracked-actor-'+str(idx),actorHandle)
   if stop:ai['stopped']=stop
   else:
    meta=read('chain-actor-meta50-'+str(idx),q(actorHandle)+0x50,0x30);ai.update(metaRawHex=meta.hex(),cfg=u(meta),type=u(meta,8),difficulty=u(meta,0x2c))
 actorChains.append(row)
mapInfo['actorChains']=actorChains
mapInfo['actorChainQualification']='Exact23 source-bound group/spawner/tracked-wrapper/ActorRoot chain only; conditional stops; no Slot/Entity/context follows, no nativeID-only asset join.'


assert len(actorChains)==1;jag=actorChains[0];assert jag.get('actor',{}).get('cfg')==266008 and jag['actor']['generation']==81
group=int(jag['group'],16);assert read('jungle-group-selection-source36b2870',B+0x36b2870,0xb0)==data(0x36b2870,0xb0)
childHeader=read('jungle-group-child-vector38',group+0x38,32);selectedHeader=read('jungle-group-selection-vector80',group+0x80,32);snapshot=read('jungle-group-tracked74-pending78',group+0x74,8)
selectionInfo=dict(group=hex(group),groupGeneration=jag['groupGeneration'],children=dict(data=hex(q(childHeader)),count=u(childHeader,0x1c),capacity=u(childHeader,0x18),rawHex=childHeader.hex()),selection=dict(data=hex(q(selectedHeader)),count=u(selectedHeader,0x1c),capacity=u(selectedHeader,0x18),rawHex=selectedHeader.hex()),tracked74=u(snapshot),pending78=u(snapshot,4),qualification='Currentselectionheaders/indicesonly; no childhandles/pointees/callbackinvocation or completionhistory inferred.')
ch=selectionInfo['children'];sel=selectionInfo['selection']
if ch['count']>ch['capacity']or sel['count']>sel['capacity']:selectionInfo['stopped']='invalidcount/capacity'
elif sel['count']>16:selectionInfo['stopped']='selectioncountoutsidecapturebound'
elif sel['count']==0:selectionInfo['indices']=[]
else:
 raw=read('jungle-group-selection-indices',q(selectedHeader),sel['count']*4);selectionInfo.update(indices=list(struct.unpack('<'+'i'*sel['count'],raw)),indicesRawHex=raw.hex())
mapInfo['jungleGroupSelectionHeaders']=selectionInfo
for r,n in [(0x3931b60,0xb0),(0x3931204,64),(0x2d2aa6c,64)]:assert read('EventManager-layout-source-'+hex(r),B+r,n)==data(r,n)
manager=q(read('EventManager-root3e8',root+0x3e8,8));profile=dict(pointer=hex(manager),qualification='Header/currentdestructor-layoutcandidateonly; currentwrapper/sourceinherited616layoutandrecord489HEADERONLY; nohistoricalctorinstanceclaim,observerarraysorotherobjects.')
if not manager:profile['stopped']='nullmanager'
else:
 vraw=read('EventManager-current-vptr',manager,8);vptr=q(vraw);header=read('EventManager-header28-through44',manager+0x28,28);array=q(header);count=u(header,0x18);mapping=next((line for lo,hi,perm,line in ranges if lo<=vptr<hi),None);profile.update(vptr=hex(vptr),vptrRawHex=vraw.hex(),vptrMapping=mapping,headerRawHex=header.hex(),array28=hex(array),count40=count,arrayEqualsThis48=array==manager+0x48,countEquals616=count==616,imageVptrExact=vptr==B+0x48ff7f8)
 if not vptr or not any(lo<=vptr and vptr+8<=hi and 'r'in perm for lo,hi,perm,_ in ranges):profile['stopped']='unreadablevtablefirstslot'
 else:
  first=q(read('EventManager-vtable-first-slot',vptr,8));profile['firstTarget']=hex(first)
  assert read('EventManager-wrapper-ctor39b1a24',B+0x39b1a24,0x30)==data(0x39b1a24,0x30)
  if first!=B+0x39b1a68:profile['stopped']='differentwrapperdestructortarget';profile['inlineLayoutCandidateAdmitted']=False
  else:
   assert read('EventManager-wrapper-destructor39b1a68',first,64)==data(0x39b1a68,64);profile.update(firstTargetRVA='0x39b1a68',firstTargetSourceEqual=True,classification='current wrapper destructor with source inherited616 layout',inlineLayoutCandidateAdmitted=profile['arrayEqualsThis48']and profile['countEquals616'])
   if profile['inlineLayoutCandidateAdmitted']:
    assert 14<count;record=read('EventManager-event14-record-header',array+14*72,72);profile['event14']=dict(address=hex(array+14*72),offsetFromManager=array+14*72-manager,rawHex=record.hex(),main=dict(data=hex(q(record)),count=u(record,0x1c),capacity=u(record,0x18)),once=dict(data=hex(q(record,0x20)),count=u(record,0x3c),capacity=u(record,0x38)),qualification='Headeronly, noobserverentry/pointees or dispatchinvocation.')
    for info in[profile['event14']['main'],profile['event14']['once']]:assert info['count']<=info['capacity']<=65536

from native_source_thunk import decode_thunk
for rv,n in[(0x3931834,0x100),(0x3bc1848,64),(0x3bc19e4,28)]:assert read('Event14-selection-source-'+hex(rv),B+rv,n)==data(rv,n)
scan=dict(qualification='Conditional source-role listener selection only; no invocation/delivery/history. Unknown layout stops partial coverage.',visited=[],matches=[])
assert profile.get('inlineLayoutCandidateAdmitted')
r=profile['event14'];main=r['main'];once=r['once'];assert main['count']<=main['capacity']<=256
scan.update(count=main['count'],onceCount=once['count'])
sourceCache={};functorCache={}
def selectedLeaf(fn):
 if fn in sourceCache:return sourceCache[fn]
 route=[];seen=set()
 for hop in range(4):
  if fn in seen:return dict(stopped='thunkCycle',route=route)
  seen.add(fn);rv=fn-B
  if not 0<=rv<0x5000000 or not any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges):return dict(stopped='unknownExecutable',route=route)
  body=read('Event14-callback-source-'+hex(rv),fn,64)
  if body!=data(rv,64):return dict(stopped='sourceMismatch',route=route)
  cell=decode_thunk(rv,body[:12]);route.append(dict(rva=hex(rv),sourceEqual=True))
  if cell is None:
   out=dict(leafRVA=hex(rv),route=route)
   if body[:28]==data(0x3bc19e4,28):out['role']='memberReceiver20Pair50_58'
   elif body[:12]==bytes.fromhex('021040f9e00301aa40001fd6'):out['role']='freeFunction20'
   elif body[:4]==bytes.fromhex('c0035fd6'):out['role']='returnOnly'
   else:out['stopped']='unknownCallbackLayout'
   sourceCache[fn]=out;return out
  fn=q(read('Event14-thunk-cell-'+hex(cell),B+cell,8));route[-1]['cellRVA']=hex(cell);route[-1]['selected']=hex(fn)
 return dict(stopped='thunkBound',route=route)
for idx in range(main['count']):
 entry=int(main['data'],16)+idx*136;flags=read('Event14-entry-flags-'+str(idx),entry+0x85,2);row=dict(index=idx,enabled85=flags[0],flags86=flags[1]);scan['visited'].append(row)
 if not flags[0]:row['skipped']='disabled';continue
 functor=entry+0x18;vt=q(read('Event14-functor-vptr-'+str(idx),functor,8));row['functorVptr']=hex(vt)
 if not vt or not any(lo<=vt+0x10 and vt+0x18<=hi and 'r'in perm for lo,hi,perm,_ in ranges):row['stopped']='null/unmappedFunctorVtable';scan['stopped']=row;break
 if vt not in functorCache:
  fn=q(read('Event14-functor-v10-'+hex(vt),vt+0x10,8));functorCache[vt]=selectedLeaf(fn)
 role=functorCache[vt];row['callback']=role
 if 'stopped'in role:scan['stopped']=dict(index=idx,reason=role['stopped']);break
 if role['role']!='memberReceiver20Pair50_58':row['skipped']=role['role'];continue
 receiverRaw=read('Event14-member-receiver20-'+str(idx),functor+0x20,8);receiver=q(receiverRaw);row['receiver']=hex(receiver)
 if receiver==group:
  full=read('Event14-matching-entry-'+str(idx),entry,136);match=dict(index=idx,rawHex=full.hex(),receiver=hex(receiver),memberPairRawHex=full[0x68:0x78].hex(),ownerGenerationRaw78=u(full,0x78),enabled85=full[0x85],flags86=full[0x86]);scan['matches'].append(match)
scan.update(coverageComplete='stopped'not in scan,visitedCount=len(scan['visited']))
mapInfo['event14ConditionalListenerSelection']=scan;mapInfo['eventManagerProfile']=profile

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
endEntries=b''.join((a.output/('map-group-vector-entries-'+str(o)+'-end.bin')).read_bytes()for o in range(0,552,240));assert endEntries==entries;(a.output/'map-group-vector-full-end.bin').write_bytes(endEntries)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and current BattleLogic Map group vector HEADER ONLY. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),mapGroups=mapInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
