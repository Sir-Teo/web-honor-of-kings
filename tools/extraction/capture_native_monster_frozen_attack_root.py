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
frame=q(read('frame-pointer',root+0x3a0,16));read('frame-generation',frame+12,4)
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
for entryRow in [r for r in valid if r['index']==2]:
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

assert u(fb,0x14)==4156 and u(fb,0x38)==274296 and not fb[0]
jag=[r for r in actorChains if r['index']==2][0];assert jag['actor']['cfg']==266008 and jag['actor']['type']==1
jagRoot=int(jag['actor']['pointer'],16);jagGen=jag['actor']['generation']
for rv,n in [(0x2fd18cc,48),(0x40d46cc,12),(0x2fcb4a8,24),(0x389aa8c,8),(0x2d0ef14,108),(0x2fa942c,104),(0x2fa68b4,128),(0x2d2b52c,24),(0x36843c4,80)]:assert read('preflight-source-'+hex(rv),B+rv,n)==data(rv,n)
def follow(label,raw):
 h,stop=generationHeader(label,raw)
 info=handleInfo(raw);info['stopped']=stop
 if h:info.update(actualGeneration=u(h,12),vtable=hex(q(h)))
 return (q(raw) if h else None),info

def method(label,vptr,offset,allowed=None,n=12):
 fn=q(read(label+'-cell',vptr+offset,8));rv=fn-B
 assert any(lo<=fn and fn+n<=hi and 'x'in p for lo,hi,p,_ in ranges)
 body=read(label+'-source',fn,n);assert body==data(rv,n)
 out=dict(rva=hex(rv),sourceEqual=True)
 if allowed is not None and rv not in allowed:out['stopped']='unexpected method'
 return out

def classguard(label,obj,leaf,thunk,cell):
 vp=q(read(label+'-vptr',obj,8));mi=method(label+'-v18',vp,0x18,[leaf,thunk]);assert 'stopped'not in mi
 if int(mi['rva'],16)==thunk:
  target=q(read(label+'-thunk-cell',B+cell,8));assert target==B+leaf;assert read(label+'-class-leaf',target,12)==data(leaf,12)
 return mi

baseline=[]
for label,actor,gen in [('host',host,u(hh,8)),('jag',jagRoot,jagGen)]:
 info=dict(actor=hex(actor),generation=gen)
 value,vi=follow(label+'-ValueProperty',read(label+'-ValueProperty188',actor+0x188,16));info['value']=vi
 if value:
  vi['class']=classguard(label+'-ValueProperty',value,0x2fcb4a8,0x2fcb4b4,0x4aeb5a0)
  owner=read(label+'-ValueProperty-owner',value+0x10,16);assert q(owner)==actor and u(owner,8)==gen
  word=u(read(label+'-encoded-currentHP-B8',value+0xb8,4));info.update(encodedHP=word,currentHP=dec(word))
 entity,ei=follow(label+'-Entity',read(label+'-Entity2f0',actor+0x2f0,16));info['entity']=ei
 if entity:
  mode=u(read(label+'-Entity-transformMode28',entity+0x28,4));ei['mode28']=mode
  if mode==0:th=read(label+'-inlineTransform30',entity+0x30,24)
  elif mode==1:
   prop=q(read(label+'-Entity-property48',entity+0x48,8));pb=read(label+'-transform-property',prop,0x58);idx=0
   if u(pb,0x50):idx=__import__('struct').unpack_from('<H',read(label+'-selector30',q(pb,0x30),4),2)[0]
   ei.update(property=hex(prop),selectedIndex=idx);assert idx<32
   th=read(label+'-selectedTransformHandle',q(pb,0x10)+idx*24,24)
  else:raise AssertionError('unknown Transform mode')
  tf,ti=follow(label+'-Transform',th);ei['transform']=ti
  if tf:
   own=read(label+'-Transform-owner10',tf+0x10,16);assert q(own)==entity and u(own,8)==ei['actualGeneration']
   pointptr=q(read(label+'-Transform-current60',tf+0x60,8));point=read(label+'-physical-point',pointptr,16);info.update(physicalPosition=list(struct.unpack_from('<iii',point)),pointRawHex=point.hex())
 baseline.append(info)

skill,si=follow('jag-SkillComponent',read('jag-Skill170',jagRoot+0x170,16));attack=dict(skill=si)
if skill:
 si['virtual78']=method('jag-SkillComponent-v78',int(si['vtable'],16),0x78,n=64)
 si['virtual90']=method('jag-SkillComponent-v90',int(si['vtable'],16),0x90,n=64)
 slot,sl=follow('jag-Slot0',read('jag-Slot0-C0',skill+0xc0,24));attack['slot0']=sl
 if slot:
  sl['virtual68']=method('jag-Slot0-v68',int(sl['vtable'],16),0x68,[0x2faab84],64);assert 'stopped'not in sl['virtual68']
  sl['objectIndexA8']=u(read('jag-Slot0-objectIndexA8',slot+0xa8,4));assert sl['objectIndexA8']==0
  sl['ready35']=read('jag-Slot0-ready35',slot+0x35,1)[0]
  override,oi=follow('jag-Slot0-override',read('jag-Slot0-override1e0',slot+0x1e0,16));base,bi=follow('jag-Slot0-base',read('jag-Slot0-baseE0',slot+0xe0,16));sl.update(override=oi,base=bi,selected='override'if override else'base')
  selected=override or base
  if selected:
   ci=classguard('jag-selected-Skill',selected,0x2d2b52c,0x2d2b538,0x4ad0710);sl['selectedClass']=ci
   rp=q(read('jag-Slot0-selected-row88',selected+0x88,8));sl['selectedRow']=hex(rp)
   if rp:rh=read('jag-Slot0-selected-row-header',rp,16);sl.update(skillID=u(rh),rowHeaderHex=rh.hex())
 use,ui=follow('jag-currentUse78',read('jag-Skill-currentUse78',skill+0x78,16));attack['currentUse']=ui
 if use:
  ui['class']=classguard('jag-currentUse',use,0x2d2b52c,0x2d2b538,0x4ad0710)
  action,ai=follow('jag-activeAction',read('jag-currentUse-Action28',use+0x28,16));ui['action']=ai
  if action:
   ai['class']=classguard('jag-currentAction',action,0x2d2514c,0x2d25158,0x4ad02d0)
   assert read('frozen-Action-bind-source',B+0x2d269c4,100)==data(0x2d269c4,100)
   assert read('frozen-Action-actors-source',B+0x2d272a8,104)==data(0x2d272a8,104)
   raw=read('frozen-Action-clock108-rate110-length120',action+0x108,0x20);clocks=read('frozen-Action-depth144-current148',action+0x144,8)
   ai.update(raw108=u(raw),rate110_118=list(struct.unpack_from('<qq',raw,8)),length120=u(raw,0x18),depth144=u(clocks),current148=u(clocks,4),flags230=read('frozen-Action-flags230',action+0x230,12).hex())
   resource,ri=follow('frozen-Resource',read('frozen-Action-Resource18',action+0x18,16));ai['resource']=ri
   if resource:
    tm=q(read('frozen-Resource-template10',resource+0x10,8));tb=read('frozen-template-header70',tm,0x70);ri.update(template=hex(tm),authoredLength8=u(tb,8),nameHash10=hex(struct.unpack_from('<Q',tb,0x10)[0]),trackCount3c=u(tb,0x3c))
   flags=u(read('frozen-Action-actorPacked170',action+0x170,4));count=flags&0x7fff;mode=flags>>30;ai['actorVector']=dict(rawWord=flags,count=count,mode=mode)
   assert 2<=count<=8
   ar=action+0x174 if mode==0 else q(read('frozen-Action-actorData174',action+0x174,8));ai['actorRefs']=[]
   for index in [0,1]:
    rawHandle=read('frozen-Action-actor'+str(index),ar+index*24,24);ptr,ref=follow('frozen-Action-actor'+str(index),rawHandle);ref['index']=index
    if ptr:ref['matches']=('Jaguar'if ptr==jagRoot and ref['actualGeneration']==jagGen else'host169'if ptr==host and ref['actualGeneration']==u(hh,8)else'unmatched')
    ai['actorRefs'].append(ref)

# Read-only screenshot bracketed by all used identities and paused Frame.
png=subprocess.check_output(adb+['exec-out','screencap','-p'],timeout=10);assert png[:8]==b'\x89PNG\r\n\x1a\n';(a.output/'paused-HUD.png').write_bytes(png);dimensions=list(struct.unpack('>II',png[16:24]))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='IA phaseD frozen current20631 root paired source/ownership/rate capture only. No child-manager, cadence, further input/unpause/restore/calls/hooks/processwrites.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),frame5c=u(fb,0x14),logical80=u(fb,0x38),frameRunning48=bool(fb[0]),ownedJag=jag,baseline=baseline,attack=attack,screenshotDimensions=dimensions,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
