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
 if entryRow['index']!=1:continue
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


assert len(actorChains)==1;selectedAzure=actorChains[0];assert selectedAzure['index']==1 and selectedAzure.get('spawner',{}).get('cfg')==266010 and selectedAzure.get('actor',{}).get('cfg')==266010 and selectedAzure['actor'].get('type')==1 and selectedAzure['actor'].get('difficulty')==0
azureRoot=int(selectedAzure['actor']['pointer'],16);azureGen=selectedAzure['actor']['generation'];assert azureRoot==0x6ee8ca7228 and azureGen==76
for r,n in [(0x38770c4,128),(0x36843c4,0x48)]:assert read('azure-skill-source-'+hex(r),B+r,n)==data(r,n)
ash=read('azure-skill-handle170',azureRoot+0x170,16);asp=q(ash);azureSkill=dict(handleRawHex=ash.hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',ash)[0]),pointer=hex(asp),expectedGeneration=u(ash,8))
if not asp:azureSkill['stopped']='null skill'
else:
 ah=read('azure-skill-header',asp,16);azureSkill['actualGeneration']=u(ah,12)
 if u(ah,12)!=u(ash,8):azureSkill['stopped']='stale skill'
 else:
  av=q(ah);azureSkill['vtable']=hex(av);methods=[]
  for offset in [0x78,0x90]:
   fn=q(read('azure-skill-virtual-'+hex(offset),av+offset,8));rv=fn-B;assert 0<=rv<0x5000000 and any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges);body=read('azure-skill-method-'+hex(offset)+'-source',fn,64);assert body==data(rv,64);methods.append(dict(offset=hex(offset),targetRVA=hex(rv),originalSourceEqual=True))
  handles=read('azure-skill-ten-slot-handlesC0',asp+0xc0,240);maximum=struct.unpack('<b',read('azure-skill-signed-max-index410',asp+0x410,1))[0];counters=read('azure-skill-counters2f4-318',asp+0x2f4,40)
  azureSkill.update(methods=methods,signedMaxIndex410=maximum,countersRawHex=counters.hex(),slots=[dict(index=idx,rawHex=handles[idx*24:(idx+1)*24].hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',handles,idx*24)[0]),pointer=hex(q(handles,idx*24)),generation=u(handles,idx*24+8))for idx in range(10)],qualification='Skill header/methods and ten stored slot handles only; Slot pointees/internals not read.')
mapInfo['azureSkill']=azureSkill


for r,n in [(0x351675c,128),(0x3eb3230,128),(0x359dda0,0x24)]:assert read('azure-geometry-source-'+hex(r),B+r,n)==data(r,n)
def typedRootHandle(label,offset):
 h=read(label+'-handle',azureRoot+offset,16);p=q(h);info=dict(rawHex=h.hex(),pointer=hex(p),expectedGeneration=u(h,8))
 if not p:return h,None,dict(info,stopped='null handle')
 hb=read(label+'-header',p,0x30 if label=='azure-controller158' else 16)
 if u(hb,12)!=u(h,8):return h,None,dict(info,actualGeneration=u(hb,12),stopped='stale handle')
 return h,hb,dict(info,actualGeneration=u(hb,12),vtable=hex(q(hb)))
assetHandle,assetHead,assetInfo=typedRootHandle('azure-assetB0',0xb0)
if assetHead is not None:
 b=read('azure-asset-collision-fieldsB0',q(assetHandle)+0xb0,28);assetInfo.update(collisionRawHex=b.hex(),collisionTypeB0=u(b),centerB4=list(struct.unpack_from('<3i',b,4)),sizeC0=list(struct.unpack_from('<3i',b,16)))
entityHandle,entityHead,entityInfo=typedRootHandle('azure-entity2f0',0x2f0)
if entityHead is not None:
 eb=read('azure-entity-query-header90',q(entityHandle),0x90);entityInfo.update(queryHeaderRawHex=eb.hex(),queryMode60=u(eb,0x60),directShape68=hex(q(eb,0x68)),directShapeGen70=u(eb,0x70),indexedContainer80=hex(q(eb,0x80)),indexedContainerGen88=u(eb,0x88),qualification='Header only; direct/indexed container and shape pointers not followed.')
controllerHandle,controllerHead,controllerInfo=typedRootHandle('azure-controller158',0x158)
if controllerHead is not None and (q(controllerHead,0x10)!=azureRoot or u(controllerHead,0x18)!=azureGen):controllerInfo['stopped']='controller owner mismatch';controllerHead=None
if controllerHead is not None:
 controllerInfo['ownerPointer']=hex(q(controllerHead,0x10));controllerInfo['ownerGeneration']=u(controllerHead,0x18)
 fn=q(read('azure-controller-virtual68',q(controllerHead)+0x68,8));rva=fn-B;assert 0<=rva<0x5000000;code=read('azure-controller-virtual68-source',fn,128);assert code==data(rva,128);controllerInfo.update(virtual68RVA=hex(rva),originalSourceEqual=True)
director=q(read('azure-policy-root-director4d8',root+0x4d8,8));policy=q(read('azure-policy-director40',director+0x40,8));ph=read('azure-policy-header',policy,24);vp=q(ph);fn=q(read('azure-policy-virtualC8',vp+0xc8,8));rv=fn-B;assert 0<=rv<0x5000000;code=read('azure-policy-virtualC8-source',fn,128);assert code==data(rv,128);policyInfo=dict(pointer=hex(policy),vtable=hex(vp),virtualC8RVA=hex(rv),originalSourceEqual=True)
recognized=rv==0x2683774
if rv==0x2683784:
 target=q(read('azure-policy-C8-thunk-cell4a7b588',B+0x4a7b588,8));tr=target-B;policyInfo['thunkTargetRVA']=hex(tr)
 if tr==0x2683774:assert read('azure-policy-C8-thunk-target-source',target,64)==data(tr,64);recognized=True
if recognized:
 d=read('azure-policy-D0-headers',policy+0xd0,64);pc=u(d,0x1c);pp=u(d,0x18);sc=u(d,0x3c);sp=u(d,0x38);assert pc<=pp<=1024 and sc<=sp<=1024;policyInfo.update(D0RawHex=d.hex(),primary=dict(data=hex(q(d)),count=pc,capacity=pp),secondary=dict(data=hex(q(d,0x20)),count=sc,capacity=sp),qualification='D0 headers only; no callback entries followed.')
else:policyInfo['stopped']='unrecognized C8 dispatch, noD0 read'
mapInfo['azureGeometryHeaders']=dict(asset=assetInfo,entity=entityInfo,controller=controllerInfo,policy=policyInfo,qualification='Current selectedAzure source-owned endpoints/headers only. No shape/container or policy callbacks followed; startup/history/invocation unclaimed.')


from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
phase2=dict(qualification='Currentdirectqueryshape finalstate and selectedD0key0callbacksource only; no historicalstartup/installerinvocation or staticbaselineequivalenceclaim.')
if entityInfo.get('queryMode60')!=0:phase2['shapeStopped']='querymode not0'
else:
 eb=bytes.fromhex(entityInfo['queryHeaderRawHex']);shape=q(eb,0x68);sg=u(eb,0x70);shapeInfo=dict(pointer=hex(shape),expectedGeneration=sg);phase2['shape']=shapeInfo
 if not shape:shapeInfo['stopped']='null shape'
 else:
  sh=read('azure-query-shape-owner-header',shape,0x28);shapeInfo['actualGeneration']=u(sh,12)
  if u(sh,12)!=sg:shapeInfo['stopped']='stale shape'
  elif q(sh,0x18)!=q(entityHandle)or u(sh,0x20)!=u(entityHandle,8):shapeInfo['stopped']='shapeowner mismatch'
  else:
   shapeInfo.update(owner=hex(q(sh,0x18)),ownerGeneration=u(sh,0x20));vf=q(sh);method=q(read('azure-query-shape-kindA0',vf+0xa0,8));kr=method-B;assert 0<=kr<0x5000000;kb=read('azure-query-shape-kind-source',method,16);assert kb==data(kr,16);ins=list(Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(kb,kr));kind2=len(ins)>1 and ins[0].mnemonic=='mov'and ins[0].op_str=='w0, #2'and ins[1].mnemonic=='ret';shapeInfo.update(kindMethodRVA=hex(kr),sourceConstant2=kind2)
   if not kind2:shapeInfo['stopped']='kind notconstant2'
   else:
    b=read('azure-query-sphere-fields',shape,0x90);shapeInfo.update(flags30=u(b,0x30),ratio34=i(b,0x34),localCenter38=[i(b,o)for o in [0x38,0x3c,0x40]],raw84=i(b,0x84),effective88=i(b,0x88))
assert read('azure-policy-key-search-source2681780',B+0x2681780,0x70)==data(0x2681780,0x70)
if not policyInfo.get('primary'):phase2['policyStopped']='noadmittedD0header'
else:
 n=policyInfo['primary']['count'];assert n==7;arr=int(policyInfo['primary']['data'],16);lo=0;hi=n;path=[];found=None
 while lo<hi:
  md=(lo+hi)//2;keyRaw=read('azure-policy-D0-key-'+str(md),arr+md*116,4);key=i(keyRaw);path.append(dict(index=md,key=key))
  if 0<key:hi=md
  elif key<0:lo=md+1
  else:found=md;break
 selectedPolicy=dict(binarySearchPath=path,foundIndex=found);phase2['D0key0']=selectedPolicy
 if found is None:selectedPolicy['stopped']='key0 absent'
 else:
  entry=read('azure-policy-D0-selected-key0-entry',arr+found*116,116);assert i(entry)==0;vp=q(entry,8);callback=q(read('azure-policy-D0-key0-virtual10',vp+0x10,8));cr=callback-B;assert 0<=cr<0x5000000;code=read('azure-policy-D0-key0-callback-source',callback,128);assert code==data(cr,128);selectedPolicy.update(vtable=hex(vp),callbackRVA=hex(cr),originalSourceEqual=True)
  if cr!=0x3ad62b0:selectedPolicy['targetStopped']='callbacknotadmitted+20forwarder'
  else:
   fn=q(read('azure-policy-D0-key0-forwarded-function20',arr+found*116+8+0x20,8));fr=fn-B;selectedPolicy['rawTarget']=hex(fn)
   if not fn or not any(lo<=fn and fn+128<=hi and 'x'in perm for lo,hi,perm,_ in ranges):selectedPolicy['targetStopped']='null/nonexecutabletarget'
   elif not 0<=fr<0x5000000:selectedPolicy['targetStopped']='unknownmodule'
   else:assert read('azure-policy-D0-key0-forwarded-source',fn,128)==data(fr,128);selectedPolicy.update(forwardedTargetRVA=hex(fr),targetOriginalSourceEqual=True)
mapInfo['azureGeometryPhase2']=phase2

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
endEntries=b''.join((a.output/('map-group-vector-entries-'+str(o)+'-end.bin')).read_bytes()for o in range(0,552,240));assert endEntries==entries;(a.output/'map-group-vector-full-end.bin').write_bytes(endEntries)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and current BattleLogic Map group vector HEADER ONLY. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),mapGroups=mapInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
