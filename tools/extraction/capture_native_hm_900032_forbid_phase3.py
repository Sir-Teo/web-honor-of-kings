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

for rv,n in[(0x2faab84,64),(0x2fa68b4,64),(0x2f455ac,64),(0x2fd7240,0xa8)]:assert read('fresh-born-source-'+hex(rv),B+rv,n)==data(rv,n)
rows=[r for r in actorChains if r['index']==2];assert len(rows)==1;jag=rows[0];assert jag.get('actor',{}).get('cfg')==266008 and jag['actor']['type']==1
jagRoot=int(jag['actor']['pointer'],16);jagGen=jag['actor']['generation'];fresh=dict(actor=hex(jagRoot),actorGeneration=jagGen,qualification='Fresh owned Jaguar current primitive request/action/Buff headers only. No inferred first-spawn instant or delivery history.')
def follow(label,raw):
 hb,stop=generationHeader(label,raw)
 if stop:return None,dict(rawHandleHex=raw.hex(),stopped=stop)
 return q(raw),dict(rawHandleHex=raw.hex(),pointer=hex(q(raw)),generation=u(raw,8),headerRawHex=hb.hex())
sh=read('fresh-Jag-Skill170',jagRoot+0x170,16);sk,si=follow('fresh-Jag-Skill',sh);fresh['skill']=si
if sk:
 mx=i(read('fresh-Jag-Skill-max410',sk+0x410,4));si['max410SignedRaw']=mx
 if mx>=1:
  slot,sl=follow('fresh-Jag-Slot1',read('fresh-Jag-Slot1-handle',sk+0xd8,24));si['slot1']=sl
  if slot:
   index=u(read('fresh-Jag-Slot1-indexA8',slot+0xa8,4));sl['indexA8']=index
   if index==1:
    vh=read('fresh-Jag-Slot1-passive128',slot+0x128,32);count=u(vh,0x1c);cap=u(vh,0x18);sl['passiveVector']=dict(data=hex(q(vh)),count=count,capacity=cap,rawHex=vh.hex())
    if count==1 and count<=cap:
     ctx,ci=follow('fresh-Jag-PassiveContext',read('fresh-Jag-PassiveContext-entry',q(vh),24));sl['context']=ci
     if ctx:
      cfg=u(read('fresh-Jag-PassiveContext-ID10',ctx+0x10,4));ci['ID10']=cfg
      if cfg==50028:
       ci['namePairRaw18']=read('fresh-Jag-PassiveContext-name18',ctx+0x18,16).hex();action,ai=follow('fresh-Jag-R0Action',read('fresh-Jag-Context-Action28',ctx+0x28,24));ci['action']=ai
       executionRaw=read('fresh-Jag-Context-execution48',ctx+0x48,24);ci['execution48RawHex']=executionRaw.hex()
       event,ei=follow('fresh-Jag-TimeEvent',read('fresh-Jag-Context-Event90',ctx+0x90,24));ci['event']=ei
       if event:
        ei.update(requestCountCC=u(read('fresh-Jag-TimeEvent-countCC',event+0xcc,4)),elapsedD0=u(read('fresh-Jag-TimeEvent-elapsedD0',event+0xd0,4)))
       if action:
        ai.update(rate110RawHex=read('fresh-Jag-R0Action-rate110',action+0x110,16).hex(),length120=u(read('fresh-Jag-R0Action-length120',action+0x120,4)),depth144=u(read('fresh-Jag-R0Action-depth144',action+0x144,4)),local148=u(read('fresh-Jag-R0Action-local148',action+0x148,4)),flags230RawHex=read('fresh-Jag-R0Action-flags230',action+0x230,12).hex())
        track=read('fresh-Jag-R0Action-trackVector190',action+0x190,32);ai['tracks']=dict(data=hex(q(track)),count=u(track,0x1c),capacity=u(track,0x18),rawHex=track.hex())
    else:sl['stopped']='passiveCountNotOneOrInvalid'
   else:sl['stopped']='slotIndexNotOne'
buff,bi=follow('fresh-Jag-BuffComponent',read('fresh-Jag-BuffComponent200',jagRoot+0x200,16));fresh['buffComponent']=bi
if buff:
 bv=read('fresh-Jag-BuffComponent-active48',buff+0x48,32);bi['activeVector']=dict(data=hex(q(bv)),count=u(bv,0x1c),capacity=u(bv,0x18),rawHex=bv.hex())
mapInfo['freshJagBornPhase1']=fresh

from native_source_thunk import decode_thunk
assert not fb[0] and u(fb,0x14)==428 and u(fb,0x38)==28248
for rv,n in[(0x2d28c8c,0x60),(0x2d272a8,64),(0x2d27144,64),(0x283e290,0x160),(0x2fd7240,0xa8),(0x36af39c,64),(0x36b0880,0x40)]:
 for off in range(0,n,256):assert read('HMphase2-source-'+hex(rv+off),B+rv+off,min(256,n-off))==data(rv+off,min(256,n-off))
phase2=dict(qualification='Exact HM source-owned sole R0 track/event and sole active900032 context headers only. No calls/history/birthtimestamp inference; no PassiveContext70 layout applied to Buff.')
def methodLeaf(label,vptr,offset,allowed):
 fn=q(read(label+'-cell',vptr+offset,8));route=[]
 for hop in range(3):
  rv=fn-B
  if not(0<=rv<0x5000000 and any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges)):return None,dict(stopped='nullOrUnknownExecutable',route=route)
  code=read(label+'-source-'+str(hop),fn,64)
  if code!=data(rv,64):return None,dict(stopped='sourceMismatch',route=route)
  route.append(dict(rva=hex(rv),sourceEqual=True));cell=decode_thunk(rv,code[:12])
  if cell is None:
   result=dict(leafRVA=hex(rv),route=route)
   if rv not in allowed:result['stopped']='unexpectedSourceMethod';return None,result
   return rv,result
  fn=q(read(label+'-thunk-cell-'+hex(cell),B+cell,8));route[-1].update(cellRVA=hex(cell),selected=hex(fn))
 return None,dict(stopped='thunkBound',route=route)
ci=si.get('slot1',{}).get('context',{});ai=ci.get('action',{});bi=fresh.get('buffComponent',{})
if ci.get('ID10')!=50028 or ai.get('generation')!=193 or 'stopped'in ai:phase2['R0stopped']='HMcurrent50028ActionNotValid193'
else:
 action=int(ai['pointer'],16);vh=ai['tracks'];r0=dict(action=hex(action),generation=ai['generation']);phase2['R0']=r0
 if vh['count']!=1 or vh['count']>vh['capacity']:r0['stopped']='notSoleTrack'
 else:
  track,ti=follow('HM-R0-soleTrack',read('HM-R0-trackHandle0',int(vh['data'],16),24));r0['track']=ti
  if track:
   trackID=u(read('HM-R0-track-ID74',track+0x74,4));ti['ID74']=trackID
   if trackID!=0:ti['stopped']='trackIDNotZero'
   else:
    owner=read('HM-R0-track-action50',track+0x50,24);ownerMatches=q(owner)==action and u(owner,8)==ai['generation'];ti.update(actionHandleRaw50=owner.hex(),actionMatches=ownerMatches)
    if not ownerMatches:ti['stopped']='trackActionOwnerMismatch'
    else:
     ti.update(timePair68RawHex=read('HM-R0-track-time68',track+0x68,8).hex(),flags78RawHex=read('HM-R0-track-flags78',track+0x78,4).hex());packed=read('HM-R0-track-packedEvents18',track+0x18,32);word=u(packed);ecount=word&0x7fff;external=word>>30;ti['packedEvents']=dict(rawHex=packed.hex(),absoluteTrack18Word=hex(word),count=ecount,mode=external)
     if ecount!=1:ti['stopped']='eventCountNotOne'
     else:
      dataAddr=track+0x1c if external==0 else q(read('HM-R0-events-external-pointer1C',track+0x1c,8));ti['packedEvents']['selectedAddress']=hex(dataAddr)
      if not dataAddr:ti['stopped']='nullEventStorage'
      else:
       event,ei=follow('HM-R0-runtimeEvent',read('HM-R0-runtimeEvent-handle0',dataAddr,24));ti['event']=ei
       if event:
        rv,mr=methodLeaf('HM-R0-event-v98',q(bytes.fromhex(ei['headerRawHex'])),0x98,{0x2a33a64});ei['virtual98']=mr
        if rv is not None:
         template=read('HM-R0-event-template10',event+0x10,8);trackPtr=read('HM-R0-event-track18',event+0x18,8);ei.update(templatePointerRaw10=template.hex(),template=hex(q(template)),trackPointerRaw18=trackPtr.hex(),trackPointerMatches=q(trackPtr)==track,startDuration30RawHex=read('HM-R0-event-start-duration30',event+0x30,8).hex(),flags40RawHex=read('HM-R0-event-flags40',event+0x40,4).hex())
        else:ei['stopped']='v98ClassMethodMismatch'
if 'stopped'in bi:phase2['BuffStopped']='BuffComponentInvalid'
else:
 bv=bi['activeVector'];buffInfo=dict(component=bi['pointer'],componentGeneration=bi['generation']);phase2['Buff']=buffInfo
 if bv['count']!=1 or bv['count']>bv['capacity']:buffInfo['stopped']='notSoleActiveBuff'
 else:
  buff,bc=follow('HM-activeBuffContext',read('HM-activeBuff-handle0',int(bv['data'],16),24));buffInfo['context']=bc
  if buff:
   cfg=u(read('HM-activeBuff-ID10',buff+0x10,4));bc['ID10']=cfg
   if cfg!=900032:bc['stopped']='BuffIDNot900032'
   else:
    rv,guard=methodLeaf('HM-BuffContext-v18',q(bytes.fromhex(bc['headerRawHex'])),0x18,{0x36aab2c});bc['classGuard']=guard
    if rv is None:bc['stopped']='BuffClassGetterNotAdmitted'
    else:
     bc.update(durationOverride78=u(read('HM-BuffContext-durationOverride78',buff+0x78,4)),immediate60=read('HM-BuffContext-immediate60',buff+0x60,1)[0]);row=q(read('HM-BuffContext-rowB0',buff+0xb0,8));bc['rowPointer']=hex(row)
     if not row:bc['stopped']='nullBuffRow'
     else:
      rowHead=read('HM-BuffContext-row-first16',row,16);bc.update(rowFirst16Hex=rowHead.hex(),rowID=u(rowHead))
      if u(rowHead)!=900032:bc['stopped']='rowIDNot900032'
      else:
       ba,bai=follow('HM-BuffAction',read('HM-BuffContext-Action28',buff+0x28,24));bc['action']=bai
       if ba:
        bai.update(rate110RawHex=read('HM-BuffAction-rate110',ba+0x110,16).hex(),length120=u(read('HM-BuffAction-length120',ba+0x120,4)),depth144=u(read('HM-BuffAction-depth144',ba+0x144,4)),local148=u(read('HM-BuffAction-local148',ba+0x148,4)),flags230RawHex=read('HM-BuffAction-flags230',ba+0x230,12).hex());tv=read('HM-BuffAction-trackVector190',ba+0x190,32);bai['tracks']=dict(data=hex(q(tv)),count=u(tv,0x1c),capacity=u(tv,0x18),rawHex=tv.hex())
       be,bei=follow('HM-BuffExecution',read('HM-BuffContext-Execution48',buff+0x48,24));bc['execution']=bei
       if be:
        own=read('HM-BuffExecution-owner118',be+0x118,24);src=read('HM-BuffExecution-source130',be+0x130,24);bei.update(ownerRaw118=own.hex(),sourceRaw130=src.hex(),ownerMatchesFreshJag=q(own)==jagRoot and u(own,8)==jagGen,sourceMatchesFreshJag=q(src)==jagRoot and u(src,8)==jagGen)
        if not(bei['ownerMatchesFreshJag']and bei['sourceMatchesFreshJag']):bei['stopped']='executionOwnerOrSourceMismatch'
mapInfo['HMphase2']=phase2

for rv,n in[(0x2e84a48,0x60),(0x2e7f67c,0x80),(0x2e8048c,0x80),(0x2e7fb30,0x18),(0x358e244,0x64),(0x2e824f8,0x74),(0x2e834f8,0x5c)]:assert read('HMphase3-source-'+hex(rv),B+rv,n)==data(rv,n)
phase3=dict(qualification='Sole current900032 Forbid runtime/template/fullrow and optional saved-owner controller NET counters. No invocation/causal exclusivity/history/birthtime or cleanup proof.')
assert phase2.get('Buff',{}).get('context',{}).get('ID10')==900032
bc=phase2['Buff']['context'];assert bc['classGuard'].get('leafRVA')=='0x36aab2c'and bc.get('generation')==116 and bc.get('rowID')==900032
row=int(bc['rowPointer'],16);fullrow=b''.join(read('HM900032-row-'+str(off),row+off,min(256,1048-off))for off in range(0,1048,256));assert len(fullrow)==1048 and u(fullrow)==900032;(a.output/'HM900032-fullrow1048.bin').write_bytes(fullrow);phase3['row']=dict(pointer=hex(row),ID=u(fullrow),length=1048,sha256=sha(fullrow))
bai=bc.get('action',{});assert bai.get('generation')==194 and 'stopped'not in bai
ba=int(bai['pointer'],16);tv=bai['tracks'];phase3['buffAction']=dict(pointer=hex(ba),generation=bai['generation'],trackVector=tv)
if tv['count']!=1 or tv['count']>tv['capacity']:phase3['stopped']='unexpectedBuffTrackCount'
else:
 track,ti=follow('HM900032-soleTrack',read('HM900032-trackHandle0',int(tv['data'],16),24));phase3['track']=ti
 if track:
  ti['ID74']=u(read('HM900032-track-ID74',track+0x74,4));owner=read('HM900032-track-owner50',track+0x50,24);ti.update(actionHandleRaw50=owner.hex(),actionMatches=q(owner)==ba and u(owner,8)==bai['generation'])
  if not ti['actionMatches']:ti['stopped']='trackActionMismatch'
  else:
   packed=read('HM900032-track-packedEvents18',track+0x18,32);word=u(packed);ecount=word&0x7fff;mode=word>>30;ti['packedEvents']=dict(rawHex=packed.hex(),absoluteTrack18Word=hex(word),count=ecount,mode=mode)
   if ecount!=1:ti['stopped']='unexpectedBuffEventCount'
   else:
    storage=track+0x1c if mode==0 else q(read('HM900032-track-externalEvents1c',track+0x1c,8));ti['packedEvents']['selectedAddress']=hex(storage)
    if not storage:ti['stopped']='nullEventStorage'
    else:
     event,ei=follow('HM900032-ForbidEvent',read('HM900032-eventHandle0',storage,24));ti['event']=ei
     if event:
      vp=q(bytes.fromhex(ei['headerRawHex']));enter,em=methodLeaf('HM900032-event-vB0',vp,0xb0,{0x2e7f67c});leave,lm=methodLeaf('HM900032-event-vC0',vp,0xc0,{0x2e8048c});ei.update(enter=em,leave=lm)
      if enter is None or leave is None:ei['stopped']='ForbidRuntimeMethodIdentityMismatch'
      else:
       raw=read('HM900032-event-template10',event+0x10,8);template=q(raw);ei.update(templatePointerRaw10=raw.hex(),template=hex(template),startDuration30RawHex=read('HM900032-event-startDuration30',event+0x30,8).hex());saved=read('HM900032-event-savedActor38',event+0x38,24);ei.update(savedActorRaw38=saved.hex(),savedActorMatchesFreshJag=q(saved)==jagRoot and u(saved,8)==jagGen)
       if not template or not any(lo<=template and template+0xf8<=hi and 'r'in perm for lo,hi,perm,_ in ranges):ei['stopped']='nullOrUnmappedForbidTemplate'
       else:
        body=read('HM900032-ForbidTemplate-f8',template,0xf8);ei.update(templateRawHex=body.hex(),templateSHA256=sha(body),runtimeClassInfoPointer18=hex(q(body,0x18)),qualification='Current actualB0/C0 source identity binds Forbid runtime; template248B retained. RuntimeClassInfo pointer18 is not templatebody and not followed.')
       if not ei['savedActorMatchesFreshJag']:ei['controllerStopped']='savedActorNotFreshJag'
       else:
        controller,ctrl=follow('HM900032-savedActor-Controller',read('HM900032-savedActor-Controller158',jagRoot+0x158,16));ei['controller']=ctrl
        if controller:
         fn=q(read('HM900032-counter-increment-cell4b2a750',B+0x4b2a750,8));rv=fn-B;ctrl['incrementMethodRVA']=hex(rv)
         if rv!=0x358e244 or not any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges):ctrl['stopped']='counterIncrementSelectorMismatch'
         else:
          assert read('HM900032-counter-increment-source',fn,64)==data(rv,64);move=read('HM900032-controller-counter240',controller+0x240,4);rotate=read('HM900032-controller-counter250',controller+0x250,4);tail=read('HM900032-controller-counters26c-278',controller+0x26c,16);ctrl.update(netCountersRaw240=move.hex(),netCountersRaw250=rotate.hex(),netCountersRaw26c278=tail.hex(),netCountersBySourceId={'1':i(move),'5':i(rotate),'12':i(tail),'13':i(tail,4),'14':i(tail,8),'15':i(tail,12)},qualification='Current NET signed32 counters only; other contributors not excluded; no attribution solely to this event or future cleanup inferred.')
mapInfo['HMphase3']=phase3

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
endEntries=b''.join((a.output/('map-group-vector-entries-'+str(o)+'-end.bin')).read_bytes()for o in range(0,552,240));assert endEntries==entries;(a.output/'map-group-vector-full-end.bin').write_bytes(endEntries)
endRow=b''.join((a.output/('HM900032-row-'+str(off)+'-end.bin')).read_bytes()for off in range(0,1048,256));assert endRow==fullrow;(a.output/'HM900032-fullrow1048-end.bin').write_bytes(endRow)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and current BattleLogic Map group vector HEADER ONLY. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),mapGroups=mapInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
