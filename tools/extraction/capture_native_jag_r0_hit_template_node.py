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


assert len(actorChains)==1;jag=actorChains[0];assert jag.get('spawner',{}).get('cfg')==266008 and jag.get('actor',{}).get('cfg')==266008 and jag['actor'].get('type')==1 and jag['actor'].get('difficulty')==0
jagRoot=int(jag['actor']['pointer'],16);jagGen=jag['actor']['generation'];assert jagRoot==0x6ee8c9fec0 and jagGen==81
for r,n in [(0x38770c4,128),(0x36843c4,0x48),(0x2fa68b4,128),(0x2faab84,128),(0x36a53d0,8)]:assert read('jag-skill-source-'+hex(r),B+r,n)==data(r,n)
h=read('jag-skill-handle170',jagRoot+0x170,16);sp=q(h);jagSkill=dict(handleRawHex=h.hex(),pointer=hex(sp),expectedGeneration=u(h,8))
if not sp:jagSkill['stopped']='null Skill'
else:
 hb=read('jag-skill-header',sp,16);jagSkill['actualGeneration']=u(hb,12)
 if u(hb,12)!=u(h,8):jagSkill['stopped']='stale Skill'
 else:
  vp=q(hb);jagSkill['vtable']=hex(vp);methods=[]
  for offset in [0x78,0x90]:
   fn=q(read('jag-skill-virtual-'+hex(offset),vp+offset,8));rv=fn-B;assert 0<=rv<0x5000000 and any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges);body=read('jag-skill-method-'+hex(offset)+'-source',fn,64);assert body==data(rv,64);methods.append(dict(offset=hex(offset),targetRVA=hex(rv),originalSourceEqual=True))
  slotHandle=read('jag-slot1-handleD8',sp+0xd8,24);slot=q(slotHandle);jagSkill.update(methods=methods,maxIndex410=struct.unpack('<b',read('jag-skill-max410',sp+0x410,1))[0],counter2f8=u(read('jag-skill-counter2f8',sp+0x2f8,4)),slot1=dict(rawHex=slotHandle.hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',slotHandle)[0]),pointer=hex(slot),expectedGeneration=u(slotHandle,8)))
  si=jagSkill['slot1']
  if not slot:si['stopped']='null Slot1'
  else:
   sh=read('jag-slot1-header',slot,16);si['actualGeneration']=u(sh,12)
   if u(sh,12)!=u(slotHandle,8):si['stopped']='stale Slot1'
   else:
    slotIndex=i(read('jag-slot1-indexA8',slot+0xa8,4));v=read('jag-slot1-passive-vector128',slot+0x128,32);n=u(v,0x1c);cap=u(v,0x18);si.update(slotIndexA8=slotIndex,passiveVector=dict(data=hex(q(v)),count=n,capacity=cap,rawHex=v.hex()))
    if slotIndex!=1:si['stopped']='slotIndex mismatch'
    elif not 0<=n<=cap<=65536 or n>1:si['stopped']='unexpected bounded passivevector count'
    else:si['qualification']='ValidSlot1passivevectorHEADERONLY; no context entry or row/event followed.'
levelHandle=read('jag-level-context-handle400',root+0x400,24);level=q(levelHandle);assert level and u(read('jag-level-context-generation',level+12,4))==u(levelHandle,8);difficulty=u(read('jag-level-configured-difficulty5c',level+0x5c,4))
mapInfo['jagSkillHeaders']=jagSkill;mapInfo['currentLevelDifficulty']=dict(context=hex(level),generation=u(levelHandle,8),sourceGetterRVA='0x36a53d0',sourceObjectOffset=16,sourceFieldOffset=0x4c,value=difficulty,qualification='Independent current level field; ActorMeta difficulty0 is not aliased to1.')


for r,n in [(0x2faac9c,128),(0x2f468a8,128)]:assert read('jag-passive-source-'+hex(r),B+r,n)==data(r,n)
passiveInfo=dict(qualification='Single validSlot1passive header, first16B row/event only; no fullrow,eventvtable or callbacks invoked.')
if jagSkill.get('slot1',{}).get('qualification'):
 prefixHandles=[]
 for off in [0xf8,0x150,0xe0,0x1e0]:
  hb=read('jag-slot1-prefix-handle-'+hex(off),slot+off,12);prefixHandles.append(dict(offset=hex(off),rawHex=hb.hex(),pointer=hex(q(hb)),generation=u(hb,8)))
 passiveInfo['prefixHandles']=prefixHandles
 pv=jagSkill['slot1']['passiveVector']
 if pv['count']!=1:passiveInfo['stopped']='passivevector count is not1'
 else:
  handle=read('jag-slot1-passive-entry',int(pv['data'],16),24);ctx=q(handle);passiveInfo.update(entryRawHex=handle.hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',handle)[0]),context=hex(ctx),expectedGeneration=u(handle,8))
  if not ctx:passiveInfo['stopped']='null passivecontext'
  else:
   cb=read('jag-passive-context-header',ctx,0xc8);passiveInfo['actualGeneration']=u(cb,12)
   if u(cb,12)!=u(handle,8):passiveInfo['stopped']='stale passivecontext'
   else:
    owner=q(cb,0x70);ownerGen=u(cb,0x78);passiveInfo.update(ID10=u(cb,0x10),owner=hex(owner),ownerGeneration=ownerGen,slotIndex88=i(cb,0x88),rowA8=hex(q(cb,0xa8)),event90=hex(q(cb,0x90)),eventGeneration98=u(cb,0x98))
    if owner!=jagRoot or ownerGen!=jagGen:passiveInfo['stopped']='passive owner mismatch'
    else:
     row=q(cb,0xa8)
     if not row:passiveInfo['rowStopped']='null row'
     else:
      rb=read('jag-passive-row-first16',row,16);passiveInfo.update(rowFirst16Hex=rb.hex(),rowID0=u(rb),rowSkillTypeC=u(rb,12))
     event=q(cb,0x90)
     if not event:passiveInfo['eventStopped']='null event'
     else:
      eb=read('jag-passive-event-first16',event,16);passiveInfo['eventActualGeneration']=u(eb,12)
      if u(eb,12)!=u(cb,0x98):passiveInfo['eventStopped']='stale event'
      else:passiveInfo.update(eventFirst16Hex=eb.hex(),eventVtableOpaque=hex(q(eb)))
mapInfo['jagPassiveIdentity']=passiveInfo


assert passiveInfo.get('ID10')==50028 and passiveInfo.get('owner')==hex(jagRoot)and passiveInfo.get('ownerGeneration')==jagGen
for r,n in [(0x2d29854,0x24),(0x350462c,0x80),(0x2b502e0,0xc8),(0x2345650,0x80)]:assert read('R0-cache-header-source-'+hex(r),B+r,n)==data(r,n)
manager=q(read('R0-root-ActionManager460',root+0x460,8));cacheInfo=dict(manager=hex(manager),qualification='Managerfirst16B/resourcecachemapHEADERONLY; no buckets/segments/resources/actions lookedup orcalls.')
if not manager:cacheInfo['stopped']='nullActionManager'
elif not any(lo<=manager and manager+16<=hi and 'r'in perm for lo,hi,perm,_ in ranges):cacheInfo['stopped']='unreadableActionManagerheader'
else:
 head=read('R0-ActionManager-first16',manager,16);mapHeader=read('R0-resource-cache-mapA0',manager+0xa0,0x78);cacheInfo.update(headerRawHex=head.hex(),mapRawHex=mapHeader.hex(),bucketCount4=u(mapHeader,4),bucketShift8=u(mapHeader,8),bucketSegmentCapacityC=u(mapHeader,0xc),bucketSegments10=hex(q(mapHeader,0x10)),entryShift30=u(mapHeader,0x30),entrySegmentCapacity34=u(mapHeader,0x34),entrySegments38=hex(q(mapHeader,0x38)))
cell=read('R0-resource-hash-global-cell4a583b8',B+0x4a583b8,8);holder=q(cell);hashInfo=dict(globalRVA='0x4a583b8',holder=hex(holder))
if not holder:hashInfo['stopped']='nullholder'
elif not any(lo<=holder and holder+8<=hi and 'r'in perm for lo,hi,perm,_ in ranges):hashInfo['stopped']='unreadableholder'
else:
 raw=read('R0-resource-hash-holder8',holder,8);fn=q(raw);hashInfo['function']=hex(fn)
 if not fn or not any(lo<=fn and fn+16<=hi and 'x'in perm for lo,hi,perm,_ in ranges):hashInfo['stopped']='null/nonexecutablefunction'
 else:
  body=read('R0-resource-hash-function-source',fn,16);rv=fn-B;hashInfo['functionRVA']=hex(rv)if 0<=rv<0x5000000 else None;hashInfo['sourceBytesHex']=body.hex()
  if 0<=rv<0x5000000:assert body==data(rv,16);hashInfo['originalSourceEqual']=True
  else:hashInfo['qualification']='Executablemappedopaqueothermodule; nooriginalsourceidentityclaim.'
mapInfo['R0ResourceCacheHeader']=cacheInfo;mapInfo['R0ResourceHashGlobal']=hashInfo


for r,n in [(0x351fefc,0x90),(0x291064c,0x64)]:assert read('R0-hash-provider-source-'+hex(r),B+r,n)==data(r,n)
providerHeader=dict(qualification='Actualhashthunkcells/rawsortedmapHEADERONLY; noentries/provider/resourcesfollowed.')
if hashInfo.get('functionRVA')!='0x351ff8c':providerHeader['stopped']='differentcurrenthashcallback'
else:
 cells=[];admitted=True
 for cellRVA,expected in[(0x4b250e0,0x351fefc),(0x4b25140,0x3520450)]:
  fn=q(read('R0-hash-provider-cell-'+hex(cellRVA),B+cellRVA,8));rv=fn-B;row=dict(cellRVA=hex(cellRVA),targetRVA=hex(rv))
  if rv!=expected:row['stopped']='selectedtargetmismatch';admitted=False
  elif not any(lo<=fn and fn+16<=hi and 'x'in perm for lo,hi,perm,_ in ranges):row['stopped']='nonexecutabletarget';admitted=False
  else:assert read('R0-hash-provider-target-'+hex(rv),fn,16)==data(rv,16);row['originalSourceEqual']=True
  cells.append(row)
 providerHeader['cells']=cells
 if not admitted:providerHeader['stopped']='unadmittedselectedhashpath'
 else:
  mapObject=q(read('R0-hash-provider-map-cell4b30038',B+0x4b30038,8));providerHeader['mapObject']=hex(mapObject)
  if not mapObject:providerHeader['stopped']='nullmapobject'
  elif not any(lo<=mapObject and mapObject+32<=hi and 'r'in perm for lo,hi,perm,_ in ranges):providerHeader['stopped']='unreadablemapheader'
  else:
   h=read('R0-hash-provider-map-header',mapObject,32);cap=u(h,0x18);count=u(h,0x1c);providerHeader.update(headerRawHex=h.hex(),data=hex(q(h)),count=count,capacity=cap)
   if count>cap:providerHeader['stopped']='invalidcount/capacity'
mapInfo['R0HashProviderHeader']=providerHeader


assert passiveInfo.get('ID10')==50028 and u(cb,0x18)==0xee4c03c1
selection=dict(query='0xee4c03c1',qualification='Exactunsignedkeylookupfromcurrent50028namepairlow32; boundedvisited16Bentriesonly, norowenumeration/calls/handle-generationinference.')
if providerHeader.get('stopped')or providerHeader.get('count')!=1219 or providerHeader.get('capacity')!=2048:selection['stopped']='unadmittedfreshmapheader'
else:
 arr=int(providerHeader['data'],16);lo=0;hi=providerHeader['count'];path=[];found=None;matched=None;query=0xee4c03c1
 while lo<hi:
  assert len(path)<12;md=(lo+hi)//2;ent=read('R0-hash-key-visit-'+str(md),arr+md*16,16);key=u(ent);path.append(dict(index=md,key=hex(key),rawHex=ent.hex(),comparison='less'if query<key else'greater'if key<query else'equal'))
  if query<key:hi=md
  elif key<query:lo=md+1
  else:found=md;matched=ent;break
 selection.update(path=path,foundIndex=found)
 if matched is None:selection['stopped']='queryabsent'
 else:
  ptr=q(matched,8);selection.update(rawTaggedProviderPointer=hex(struct.unpack_from('<Q',matched,8)[0]),provider=hex(ptr))
  if not ptr:selection['stopped']='nullprovider'
  elif not any(lo<=ptr and ptr+16<=hi and 'r'in perm for lo,hi,perm,_ in ranges):selection['stopped']='unreadableproviderheader'
  else:
   h=read('R0-hash-selected-provider-header',ptr,16);vp=q(h);selection.update(providerHeaderRawHex=h.hex(),vtable=hex(vp))
   if not vp or not any(lo<=vp+0xd8 and vp+0xe0<=hi and 'r'in perm for lo,hi,perm,_ in ranges):selection['stopped']='unreadablevtableD8'
   else:
    fn=q(read('R0-hash-selected-provider-vD8',vp+0xd8,8));rv=fn-B;selection['method']=hex(fn)
    if not fn or not any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges):selection['stopped']='null/nonexecutablemethod'
    elif not 0<=rv<0x5000000:selection['stopped']='methodoutsideknownoriginalGameCore'
    else:assert read('R0-hash-selected-provider-vD8-source',fn,64)==data(rv,64);selection.update(methodRVA=hex(rv),originalSourceEqual=True)
mapInfo['R0SelectedHashProvider']=selection


assert selection.get('methodRVA')=='0x2379fa8'
for r,n in [(0x2379fa8,0xb4),(0x2379e54,0x48)]:assert read('R0-hash-bank-source-'+hex(r),B+r,n)==data(r,n)
provider=int(selection['provider'],16);vp=int(selection['vtable'],16);f0=q(read('R0-hash-selected-provider-vF0',vp+0xf0,8));fr=f0-B;assert 0<=fr<0x5000000 and any(lo<=f0 and f0+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges);assert read('R0-hash-selected-provider-vF0-source',f0,64)==data(fr,64)
selector=q(read('R0-hash-bank-selector-cell4a54690',B+0x4a54690,8));sr=selector-B;assert sr==0x2379e54 and any(lo<=selector and selector+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges);assert read('R0-hash-bank-selector-source',selector,64)==data(sr,64)
p30raw=read('R0-hash-provider-data30',provider+0x30,8);p50raw=read('R0-hash-provider-data50',provider+0x50,8);p30=q(p30raw);p50=q(p50raw);name=struct.unpack_from('<Q',cb,0x18)[0];assert name==0x01402d00ee4c03c1;bits=(name>>32)&3;bankInfo=dict(nameRaw=hex(name),bits32_33=bits,providerF0RVA=hex(fr),bankSelectorRVA=hex(sr),data30=hex(p30),data50=hex(p50),qualification='Currentbank/rawsingleqwordsnapshotonly. NoF0/D8invocation or providerfunction-returnclaim.')
if bits!=0:bankInfo['stopped']='actualnamebankbitsnotrequested0'
else:
 bank=0 if p30 else 1 if p50 else None;bankInfo['bank']=bank
 if bank is None:bankInfo['stopped']='nullbothbanks'
 else:
  base=p30 if bank==0 else p50;offset=name>>38;bankInfo.update(base=hex(base),byteOffset=offset,targetAddress=hex(base+offset))
  if not any(lo<=base<hi and 'r'in perm for lo,hi,perm,_ in ranges):bankInfo['stopped']='unmappedbankbase'
  elif not any(lo<=base+offset and base+offset+8<=hi and 'r'in perm for lo,hi,perm,_ in ranges):bankInfo['stopped']='unmappedexactqword'
  else:
   raw=read('R0-hash-selected-bank-qword',base+offset,8);bankInfo.update(qwordRawHex=raw.hex(),qwordValue=hex(struct.unpack('<Q',raw)[0]),qwordSHA256=sha(raw))
mapInfo['R0HashBankQword']=bankInfo


for start,n in[(0x237a4c0,0x8c),(0x2b502e0,0x160),(0x2b502d8,8)]:
 for off in range(0,n,256):assert read('R0-singlebucket-source-'+hex(start+off),B+start+off,min(256,n-off))==data(start+off,min(256,n-off))
flags=read('R0-provider-F0-flags94-95',provider+0x94,2);lookup=dict(flag94=flags[0],flag95=flags[1],qualification='Singleexactcurrentcachebucket/entrysnapshotonly. NoResourcepointee/chainedentryfollow or lookupinvocation/resultclaim.')
if not(flags[0]==0 or flags[1]!=0):lookup['stopped']='F0loadbranchunadmitted'
elif bankInfo.get('qwordValue')!='0xb02f8052fef7639e':lookup['stopped']='unexpectedcachedqword'
else:
 cm=bytes.fromhex(cacheInfo['mapRawHex']);bc=u(cm,4);bs=u(cm,8);bcap=u(cm,0xc);es=u(cm,0x30);ecap=u(cm,0x34);highwater=u(cm,0x58);lookup.update(highwater58=highwater,bucketCount=bc,bucketShift=bs,entryShift=es)
 if (bc,bs,bcap,es,ecap)!=(2048,8,256,8,256):lookup['stopped']='cacheheaderprofilenotadmitted'
 else:
  h=int(bankInfo['qwordValue'],16);bucket=(h&0xffffffff)&(bc-1);seg=bucket>>bs;offset=bucket&(bcap-1);assert (bucket,seg,offset)==(926,3,158);lookup.update(bucket=bucket,segment=seg,bucketOffset=offset)
  sh=read('R0-singlebucket-segment-header',q(cm,0x10)+seg*24,24);base=q(sh);lookup.update(bucketSegmentRawHex=sh.hex(),bucketData=hex(base))
  if not base or not any(lo<=base+offset*4 and base+offset*4+4<=hi and 'r'in perm for lo,hi,perm,_ in ranges):lookup['stopped']='unmappedbucketcell'
  else:
   raw=read('R0-singlebucket-index',base+offset*4,4);idx=i(raw);lookup['entryIndex']=idx
   if idx==-1:lookup['stopped']='notcached'
   elif idx<0:lookup['stopped']='othernegativeindex'
   elif idx>=highwater:lookup['stopped']='indexoutsidefreshhighwater'
   else:
    entrySeg=idx>>es;entryOff=idx&(ecap-1);eh=read('R0-singleentry-segment-header',q(cm,0x38)+entrySeg*24,24);ebase=q(eh);lookup.update(entrySegment=entrySeg,entryOffset=entryOff,entrySegmentRawHex=eh.hex(),entryData=hex(ebase))
    if not ebase or not any(lo<=ebase+entryOff*52 and ebase+entryOff*52+52<=hi and 'r'in perm for lo,hi,perm,_ in ranges):lookup['stopped']='unmappedexactentry'
    else:
     raw=read('R0-singleentry52',ebase+entryOff*52,52);resource=raw[0x10:0x28];lookup.update(entryRawHex=raw.hex(),key16RawHex=raw[:16].hex(),ResourceHandleRawHex=resource.hex(),ResourcePointerOpaque=hex(q(resource)),ResourceGenerationStored=u(resource,8),storedBucketHash28=hex(struct.unpack_from('<Q',raw,0x28)[0]),next30=i(raw,0x30))
mapInfo['R0SingleCacheBucket']=lookup


for start,n in[(0x2d269c4,0xe4),(0x283e120,0x180),(0x2d2b208,0x84),(0x2d28c8c,0x60)]:
 for off in range(0,n,256):assert read('R0-template-bind-source-'+hex(start+off),B+start+off,min(256,n-off))==data(start+off,min(256,n-off))
resourceInfo=dict(qualification='MatchedcacheResource/template/singletrack/eventtemplate-headeridentityonly. No fullHitTemplate/body/execution/historyclaim.')
if 'ResourceHandleRawHex'not in lookup:resourceInfo['stopped']='noadmittedsinglecacheentry'
else:
 rh=bytes.fromhex(lookup['ResourceHandleRawHex']);resource=q(rh);generation=u(rh,8);resourceInfo.update(pointer=hex(resource),storedGeneration=generation,rawHandleHex=rh.hex())
 if not resource or not any(lo<=resource and resource+16<=hi and 'r'in perm for lo,hi,perm,_ in ranges):resourceInfo['stopped']='null/unmappedResourceheader'
 else:
  head=read('R0-cacheResource-first16',resource,16);resourceInfo['actualGeneration']=u(head,12)
  if u(head,12)!=generation:resourceInfo['stopped']='staleResource'
  else:
   template=q(read('R0-cacheResource-template10',resource+0x10,8));resourceInfo['template']=hex(template)
   if not template:resourceInfo['stopped']='nulltemplate'
   elif not any(lo<=template and template+0x70<=hi and 'r'in perm for lo,hi,perm,_ in ranges):resourceInfo['stopped']='unmappedtemplateheader'
   else:
    th=read('R0-template-header70',template,0x70);duration=u(th,8);tracks=q(th,0x20);trackCount=u(th,0x3c);resourceInfo.update(templateRawHex=th.hex(),duration8=duration,nameHash10=hex(struct.unpack_from('<Q',th,0x10)[0]),trackArray20=hex(tracks),trackCount3c=trackCount,defaultRefParameterTable40RawHex=th[0x40:0x68].hex(),flag68=th[0x68])
    if duration!=500 or trackCount!=1:resourceInfo['trackStopped']='duration/countnot500/1'
    elif not tracks or not any(lo<=tracks and tracks+8<=hi and 'r'in perm for lo,hi,perm,_ in ranges):resourceInfo['trackStopped']='null/unmappedtrackarrayfirstpointer'
    else:
     track=q(read('R0-track-pointer0',tracks,8));resourceInfo['track']=hex(track)
     if not track or not any(lo<=track and track+0x70<=hi and 'r'in perm for lo,hi,perm,_ in ranges):resourceInfo['trackStopped']='null/unmappedtrackheader'
     else:
      tb=read('R0-track-header70',track,0x70);events=q(tb,0x28);count=u(tb,0x44);resourceInfo.update(trackRawHex=tb.hex(),eventArray28=hex(events),eventCount44=count,trackID54=u(tb,0x54),trackFlag6f=tb[0x6f])
      if count!=1:resourceInfo['eventStopped']='eventcountnot1'
      elif not events or not any(lo<=events and events+8<=hi and 'r'in perm for lo,hi,perm,_ in ranges):resourceInfo['eventStopped']='null/unmappedeventarrayfirstpointer'
      else:
       node=q(read('R0-event-node-pointer0',events,8));resourceInfo['eventNode']=hex(node)
       if not node or not any(lo<=node and node+0x20<=hi and 'r'in perm for lo,hi,perm,_ in ranges):resourceInfo['eventStopped']='null/unmappedeventnode'
       else:
        nb=read('R0-event-node-first20',node,0x20);eventTemplate=q(nb,0x18);resourceInfo.update(eventNodeRawHex=nb.hex(),eventTemplate18=hex(eventTemplate))
        if not eventTemplate or not any(lo<=eventTemplate and eventTemplate+16<=hi and 'r'in perm for lo,hi,perm,_ in ranges):resourceInfo['eventTemplateStopped']='null/unmappedeventtemplateheader'
        else:
         et=read('R0-event-template-first16',eventTemplate,16);ev=q(et);resourceInfo.update(eventTemplateFirst16Hex=et.hex(),eventTemplateVtable=hex(ev))
         if not ev or not any(lo<=ev+0x30 and ev+0x38<=hi and 'r'in perm for lo,hi,perm,_ in ranges):resourceInfo['eventTemplateStopped']='unmappedv30cell'
         else:
          fn=q(read('R0-event-template-virtual30',ev+0x30,8));rv=fn-B;resourceInfo['eventTemplateVirtual30']=hex(fn)
          if not(0<=rv<0x5000000 and any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges)):resourceInfo['eventTemplateStopped']='unknown/nonexecutablev30'
          else:assert read('R0-event-template-virtual30-source',fn,64)==data(rv,64);resourceInfo.update(eventTemplateVirtual30RVA=hex(rv),eventTemplateVirtual30SourceEqual=True)
uh=read('R0-Jag-UnityObject-handle2b0',jagRoot+0x2b0,24);unity=q(uh);unityInfo=dict(pointer=hex(unity),storedGeneration=u(uh,8),rawHandleHex=uh.hex(),qualification='Unityheader/ownerhandleonly; Actorpointeesnotfollowed.')
if not unity:unityInfo['stopped']='nullUnityObject'
else:
 un=read('R0-Jag-UnityObject-first16',unity,16);unityInfo['actualGeneration']=u(un,12)
 if u(un,12)!=u(uh,8):unityInfo['stopped']='staleUnityObject'
 else:
  owner=read('R0-Jag-UnityObject-owner38',unity+0x38,24);unityInfo.update(ownerRawHex=owner.hex(),owner=hex(q(owner)),ownerStoredGeneration=u(owner,8),ownerMatchesFreshJag=q(owner)==jagRoot and u(owner,8)==jagGen)
  if not unityInfo['ownerMatchesFreshJag']:unityInfo['stopped']='nestedownerhandle notfreshJagidentity'
mapInfo['R0ResourceTemplateIdentity']=resourceInfo;mapInfo['R0UnityOwnerIdentity']=unityInfo

for rv,n in [(0x283e270,0x24),(0x3c53858,0xc)]:assert read('R0-node-role-source-'+hex(rv),B+rv,n)==data(rv,n)
extension=dict(qualification='EventArray node is authored EventTemplate; node18 is Runtime ClassInfo, distinct from template class. No factory invocation/constructor/object follow.')
node=int(resourceInfo.get('eventNode','0'),16);classInfo=int(resourceInfo.get('eventTemplate18','0'),16)
if node and classInfo and resourceInfo.get('eventTemplateVirtual30RVA')=='0x3c53858':
 nb=read('R0-HitTrigger-template-node100',node,0x100);assert q(nb,0x18)==classInfo
 runtimeHash=u(read('R0-runtime-ClassInfo-hash18',classInfo+0x18,4));size=u(read('R0-runtime-ClassInfo-size24',classInfo+0x24,4));factory=q(read('R0-runtime-ClassInfo-factory160',classInfo+0x160,8));extension.update(node=hex(node),nodeRawHex=nb.hex(),runtimeClassInfo=hex(classInfo),runtimeHash=hex(runtimeHash),runtimeSize=size,factory=hex(factory))
 if runtimeHash!=0x353f4812:extension['stopped']='runtimeClassHashMismatch'
 elif not factory or not any(lo<=factory and factory+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges):extension['stopped']='factoryNullOrNonexecutable'
 elif not 0<=factory-B<0x5000000:extension['stopped']='factoryOutsideOriginalGameCore'
 else:
  assert read('R0-runtime-ClassInfo-factory-source',factory,64)==data(factory-B,64);extension.update(factoryRVA=hex(factory-B),factorySourceEqual=True)
else:extension['stopped']='priorNodeClassInfoRouteNotAdmitted'
mapInfo['R0HitTriggerNodeRuntimeClass']=extension

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
endEntries=b''.join((a.output/('map-group-vector-entries-'+str(o)+'-end.bin')).read_bytes()for o in range(0,552,240));assert endEntries==entries;(a.output/'map-group-vector-full-end.bin').write_bytes(endEntries)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and current BattleLogic Map group vector HEADER ONLY. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),mapGroups=mapInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
