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

assert u(fb,0x14)==4156 and u(fb,0x38)==274296

def follow(label,raw):
 ptr=q(raw);assert ptr
 h=read(label+'-header16',ptr,16);assert u(h,12)==u(raw,8)
 return ptr,h

def method(label,vptr,off,allowed,n=12):
 fn=q(read(label+'-cell',vptr+off,8));rv=fn-B;assert rv in allowed,(label,hex(rv));assert any(lo<=fn and fn+n<=hi and 'x'in p for lo,hi,p,_ in ranges)
 assert read(label+'-source',fn,n)==data(rv,n);return rv
for rv,n in [(0x2d26670,32),(0x3502cb8,88),(0x350291c,32),(0x3502594,12),(0x35025a0,12),(0x3502424,20),(0x2d0ef14,108),(0x2d2b52c,24),(0x2d2514c,24)]:assert read('manager-role-source-'+hex(rv),B+rv,n)==data(rv,n)
battle=q(read('root-battle3b8',root+0x3b8,8));m,mh=follow('Map',read('Battle-Map88',battle+0x88,16));vh=read('Map-group140',m+0x140,32);assert u(vh,0x1c)<=u(vh,0x18) and 2<u(vh,0x1c)<=64
g,gh=follow('selectedGroup2',read('Map-group2-entry',q(vh)+2*24,24));method('group-C8',q(gh),0xc8,[0x36b77d0],64);method('group-D8',q(gh),0xd8,[0x36b8498],64)
sp=read('group-spawner198',g+0x198,32);assert u(sp,0x1c)==1 and u(sp,0x18)>=1;spawner,sph=follow('Spawner',read('Spawner-embeddedHandle',q(sp)+0x1a8,16));method('Spawner-v70',q(sph),0x70,[0x391d4bc],64);sm=read('Spawner-Meta48',spawner+0x48,0x30);assert u(sm)==266008 and u(sm,8)==1
tr=read('group-tracked58',g+0x58,32);assert u(tr,0x1c)==1 and u(tr,0x18)>=1;wrapper,wh=follow('trackedWrapper',read('trackedWrapper-entry0',q(tr),24));jag,jh=follow('ownedJag',read('trackedWrapper-actor10',wrapper+0x10,16));meta=read('Jag-Meta50',jag+0x50,0x30);assert u(meta)==266008 and u(meta,8)==1
skill,skh=follow('Jag-Skill',read('Jag-Skill170',jag+0x170,16));method('SkillComponent-v90',q(skh),0x90,[0x36842bc],64)
use,uh=follow('Jag-currentUse78',read('Skill-currentUse78',skill+0x78,16));rv=method('currentUse-v18',q(uh),0x18,[0x2d2b52c,0x2d2b538]);assert rv==0x2d2b52c
rp=q(read('currentUse-row88',use+0x88,8));row=read('currentUse-rowID',rp,16);assert u(row)==20631
action,ah=follow('currentUse-Action28',read('currentUse-ActionHandle28',use+0x28,16));rv=method('Action-v18',q(ah),0x18,[0x2d2514c,0x2d25158]);assert rv==0x2d2514c
rate=read('Action-raw108-rate110-length120',action+0x108,32);clock=read('Action-depth144-current148',action+0x144,8);assert u(rate)==66 and struct.unpack_from('<qq',rate,8)==(10000,10000)and u(rate,0x18)==1700 and u(clock)==0 and u(clock,4)==1254
mgr=q(read('root-ActionManager460',root+0x460,8));assert mgr
mh=read('ActionManager-header16',mgr,16);vp=q(mh);classrv=method('ActionManager-class-v18',vp,0x18,[0x3502594,0x35025a0]);classleaf=classrv
if classrv==0x35025a0:
 leaf=q(read('ActionManager-class-thunk4b23f80',B+0x4b23f80,8));assert leaf==B+0x3502594;assert read('ActionManager-class-leaf',leaf,12)==data(0x3502594,12);classleaf=0x3502594
# Current original update dispatch confirms the source header consumer, no invocation.
fn=q(read('ActionManager-update-cell4b23fd0',B+0x4b23fd0,8));assert fn==B+0x3502c18;assert read('ActionManager-update-source',fn,64)==data(0x3502c18,64)
v=read('ActionManager-activeMap80-header32',mgr+0x80,32);count=u(v,0x1c);cap=u(v,0x18);ptr=q(v);assert count<=cap
info=dict(pointer=hex(mgr),vtable=hex(vp),rawHeaderWordC=u(mh,12),classGetterRVA=hex(classrv),classLeafRVA=hex(classleaf),classAdmission='Current actual getter matches source constructor-vtable family48a9e30+18; originalroot460 and currentupdatecell/fieldconsumers bindrole. No historical constructor execution claimed.',activeMap=dict(data=hex(ptr),count=count,capacity=cap,rawHex=v.hex(),storageReadable=bool(ptr and any(lo<=ptr and ptr+count*32<=hi and 'r'in p for lo,hi,p,_ in ranges)),generation='No map generation field is source-bound in this32B header; none inferred.',qualification='Header only, no entry read. root460 is raw manager pointer with no invented storedgeneration/root468 handle.'))


assert count==87 and cap==128 and ptr==0x6ee615bc4c
entry=read('candidate67-map-entry',ptr+67*32,32);candidate=q(entry,8);candidateGen=u(entry,16);assert candidate==0x6ee74d6458 and candidateGen==6386
ch=read('candidate67-header16',candidate,16);assert u(ch,12)==candidateGen and q(ch)==q(ah)
classrv=method('candidate67-sharedAction-v18',q(ch),0x18,[0x2d2514c],12)
assert read('candidate67-actorAccessor-source',B+0x2d272a8,104)==data(0x2d272a8,104)
packed=u(read('candidate67-actorControl170',candidate+0x170,4));actorCount=packed&0x7fff;actorMode=packed>>30;assert 2<=actorCount<=8 and actorMode in[0,1]
ar=candidate+0x174 if actorMode==0 else q(read('candidate67-actorData174',candidate+0x174,8));refs=read('candidate67-roles01',ar,48);assert q(refs)==jag and u(refs,8)==u(jh,12)and q(refs,24)==host and u(refs,32)==u(hh,8)
# Typed Resource layout: original Action.Bind stores the incoming handle at18/20,
# checks Resource+C, then dereferences Resource+10 at2d26a80. Same fresh root
# Resource family is a structural class/role guard, NOT a guessed Resource.v18.
assert read('Resource-ActionBind-source',B+0x2d269c4,224)==data(0x2d269c4,224)
assert read('Resource-Template10-consumer-source',B+0x2d26a6c,52)==data(0x2d26a6c,52)
rootResource,rootRH=follow('root20631-Resource',read('root20631-ResourceHandle18',action+0x18,16))
resourceRaw=read('candidate67-ResourceHandle18',candidate+0x18,16);resource,rh=follow('candidate67-Resource',resourceRaw);assert q(rh)==q(rootRH),'Resource vtable differs from fresh typed root family'
ci=dict(index=67,action=hex(candidate),actionGeneration=candidateGen,actualActionClassGetter=hex(classrv),actorRolesRawHex=refs.hex(),actorCount=actorCount,actorMode=actorMode,resource=dict(pointer=hex(resource),storedGeneration=u(resourceRaw,8),actualGeneration=u(rh,12),vtable=hex(q(rh)),sameFreshRootResourceFamily=True,rootResourcePointer=hex(rootResource),rootResourceVtable=hex(q(rootRH)),layoutAdmission='Exact same fresh typed-root Resource vtable family plus original Action.Bind handle/gen and Resource+10 consumer. No guessed Resource.v18/descriptor/classname; no constructor-history claim.'))
raw=read('candidate67-raw108-rate110-length120',candidate+0x108,32);cl=read('candidate67-raw144-current148',candidate+0x144,8);ci.update(raw108=u(raw),signedRate110_118=list(struct.unpack_from('<qq',raw,8)),length120=u(raw,0x18),rawUpdateDepth144=u(cl),current148=u(cl,4),flags230=read('candidate67-flags230-23b',candidate+0x230,12).hex())
tmpl=q(read('candidate67-Resource-Template10',resource+0x10,8));tb=read('candidate67-Template-header70',tmpl,0x70);ci['resource'].update(template=hex(tmpl),unscaledLength8=u(tb,8),nameHash10=hex(struct.unpack_from('<Q',tb,0x10)[0]),trackCount3c=u(tb,0x3c),rawTemplateHeaderHex=tb.hex())
info['candidate67']=ci

assert read('candidate67-track-register-source2d27144',B+0x2d27144,0x78)==data(0x2d27144,0x78)
append=q(read('candidate67-track-vector-append-cell4ab5f78',B+0x4ab5f78,8));assert append==B+0x2b03010
assert read('candidate67-track-vector-append-source',append,0xb4)==data(0x2b03010,0xb4)
assert read('candidate67-track-vector-append-tail-source',B+0x2b031d8,0x34)==data(0x2b031d8,0x34)
tvh=read('candidate67-classicTracks190-header32',candidate+0x190,32);tc=u(tvh,0x1c);tcap=u(tvh,0x18);td=q(tvh);assert tc<=12 and tc<=tcap
ci['runtimeClassicTracks']=dict(headerAddress=hex(candidate+0x190),rawHex=tvh.hex(),data=hex(td),count=tc,capacity=tcap,elementStride24=24,readableFullDeclaredStorage=bool(td and any(lo<=td and td+tc*24<=hi and 'r'in permissions for lo,hi,permissions,_ in ranges)),encoding='Classic vector, direct mapped data0, capacity18/count1c; NOTpacked eventvector. Pointertag rawretained, canonicalqpath only.',qualification='Header ONLY. No entries or Track objects followed. Source2d27144 registers TrackID74 andappends190; helper2b03010 readsheadercount/cap and24B stride. It is not a GetTrack lookup.')

assert tc==12 and tcap==12 and ci['runtimeClassicTracks']['readableFullDeclaredStorage']
assert read('Track-constructor-source2d1f1c4',B+0x2d1f1c4,0x94)==data(0x2d1f1c4,0x94)
assert read('Track-getter-leaf-source2d1f1ac',B+0x2d1f1ac,12)==data(0x2d1f1ac,12)
trackBytes=b''.join(read('candidate67-trackHandles-'+str(o),td+o,min(256,288-o))for o in range(0,288,256));(a.output/'candidate67-trackHandles-full288.bin').write_bytes(trackBytes)
trackHeaders=[];classMemo={}
for index in range(12):
 raw=trackBytes[index*24:(index+1)*24];tp=q(raw);tg=u(raw,8);ti=dict(vectorIndex=index,rawHandleHex=raw.hex(),pointer=hex(tp),storedGeneration=tg)
 if not tp or not any(lo<=tp and tp+16<=hi and 'r'in permissions for lo,hi,permissions,_ in ranges):ti['stopped']='null or unmapped first16'
 else:
  th=read('candidate67-Track-header16-'+str(index),tp,16);ti.update(rawHeaderHex=th.hex(),actualGeneration=u(th,12),vtable=hex(q(th)))
  if u(th,12)!=tg:ti['stopped']='generation mismatch'
  else:
   tv=q(th)
   if tv not in classMemo:
    cm=dict(vtable=hex(tv))
    if not any(lo<=tv+0x18 and tv+0x20<=hi and 'r'in permissions for lo,hi,permissions,_ in ranges):cm['stopped']='v18 slot unreadable'
    else:
     get=q(read('candidate67-Track-v18-'+str(index),tv+0x18,8));gr=get-B;cm['actualGetterRVA']=hex(gr)
     if gr not in[0x2d1f1ac,0x2d1f1b8]:cm['stopped']='unknown Track class getter'
     elif not any(lo<=get and get+12<=hi and 'x'in permissions for lo,hi,permissions,_ in ranges):cm['stopped']='getter not executable'
     else:
      assert read('candidate67-Track-getter-source-'+str(index),get,12)==data(gr,12)
      if gr==0x2d1f1b8:
       gl=q(read('candidate67-Track-getter-cell4acfda0-'+str(index),B+0x4acfda0,8));assert gl==B+0x2d1f1ac;assert read('candidate67-Track-getter-leaf-'+str(index),gl,12)==data(0x2d1f1ac,12)
      cm.update(sourceFamily='AGE::Track original473c530 v18→2d1f1b8→4acfda0→2d1f1ac',sourceLayoutAdmitted=True)
    classMemo[tv]=cm
   ti['class']=classMemo[tv]
   if ti['class'].get('stopped'):ti['stopped']=ti['class']['stopped']
   else:ti['TrackID74']=u(read('candidate67-Track-ID74-'+str(index),tp+0x74,4))
 trackHeaders.append(ti)
ci['runtimeClassicTracks']['typedHeaders']=trackHeaders

for sourceRva,sourceLength in[(0x283e158,0xbc),(0x2d1f35c,16),(0x2d20308,0x60),(0x283e20c,0x50),(0x283cba0,12),(0x283cc04,0x20),(0x283e3f0,0x28)]:assert read('selectedTrack-template-source-'+hex(sourceRva),B+sourceRva,sourceLength)==data(sourceRva,sourceLength)
selected=[]
for ti in trackHeaders:
 if ti.get('TrackID74')not in[1,8,9]:continue
 if ti.get('stopped'):selected.append(dict(ID=ti.get('TrackID74'),stopped=ti['stopped']));continue
 tp=int(ti['pointer'],16);owner=read('selectedTrack-owner50-'+str(ti['TrackID74']),tp+0x50,16);assert q(owner)==candidate and u(owner,8)==candidateGen
 rawTemplate=read('selectedTrack-Template10-'+str(ti['TrackID74']),tp+0x10,8);template=q(rawTemplate);si=dict(ID=ti['TrackID74'],runtimeTrack=hex(tp),generation=ti['actualGeneration'],ownerRawHex=owner.hex(),ownerMatchesCandidate67=True,template=hex(template),rawTemplatePointerHex=rawTemplate.hex())
 if not template or not any(lo<=template and template+0x70<=hi and 'r'in permissions for lo,hi,permissions,_ in ranges):si['stopped']='TrackTemplate header unmapped/null'
 else:
  tt=read('selectedTrack-TemplateHeader70-'+str(ti['TrackID74']),template,0x70);cond=u(tt,8);si.update(rawHeaderHex=tt.hex(),opaqueVtable=hex(q(tt)),conditionControl8=cond,conditionCount=cond&0x7fff,conditionMode=cond>>30,eventArray28=hex(q(tt,0x28)),eventCapacity40=u(tt,0x40),eventCount44=u(tt,0x44),rawWord54=u(tt,0x54),extraCondition58Raw=hex(struct.unpack_from('<Q',tt,0x58)[0]),flags6e=tt[0x6e],enabledTemplate6f=tt[0x6f],layoutAdmission='OriginalTrackfactory283e120 assignsAction50/gen58 andbinds suppliedAGETemplateTrackvia2d1f35c to runtime10. Original factory readsTemplate44/28 events; conditionchecker reads8/C packedconditions. This source-role layout doesnotguessvtableclass orinvokegetter.')
  if si['eventCount44']!=1 or si['conditionCount']>16 or si['conditionMode']not in[0,1]:si['stopped']='unexpected source-compatible template shape; nofollow'
 selected.append(si)
ci['selectedTrackTemplateHeaders']=selected

for sourceRva,sourceLength in[(0x2d1f36c,0x30),(0x2d1ffe0,0x28),(0x2d20008,0x20),(0x2d1f6ac,0x20),(0x2d26f20,0x2c)]:assert read('runtimeFlag-source-'+hex(sourceRva),B+sourceRva,sourceLength)==data(sourceRva,sourceLength)
single=q(read('runtimeFlag-singleEvent-cell4acfde0',B+0x4acfde0,8));assert single==B+0x2d1f39c;assert read('runtimeFlag-singleEvent-source',single,64)==data(0x2d1f39c,64)
flagRows=[]
for st in selected:
 rr=dict(ID=st['ID'],runtimeTrack=st['runtimeTrack'],generation=st['generation'])
 if st.get('stopped'):rr['stopped']=st['stopped'];flagRows.append(rr);continue
 tp=int(st['runtimeTrack'],16);control=u(read('runtimeFlag-eventControl18-ID'+str(st['ID']),tp+0x18,4));countRuntime=control&0x7fff;modeRuntime=control>>30;flags=read('runtimeFlag-79-7C-ID'+str(st['ID']),tp+0x79,4);rr.update(eventControlRaw=control,eventCountRuntime=countRuntime,eventModeRuntime=modeRuntime,flagsRawHex=flags.hex(),raw79=flags[0],raw7A=flags[1],raw7B=flags[2],raw7C=flags[3])
 if countRuntime!=1:rr['stopped']='runtime eventcount not1;7C left uninterpreted'
 elif modeRuntime not in[0,1]:rr['stopped']='unadmitted runtimeeventstorage mode;7C left uninterpreted'
 else:rr['sourceSemantics']=dict(enabledInput79=flags[0],storedStartArgumentLowBit7A=flags[1],startActive7B=flags[2],singleEventUpdateProcessedMarker7C=flags[3],qualification='7A initialized1 byReset, not standalonebranchproof.7C follows sourceEventvB0return, not acceptedSkillFunc/HPadmission. No eventhandle/class/context followed.')
 flagRows.append(rr)
ci['selectedRuntimeFlags']=flagRows

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
endTrackRaw=b''.join((a.output/('candidate67-trackHandles-'+str(o)+'-end.bin')).read_bytes()for o in range(0,288,256));assert endTrackRaw==trackBytes;(a.output/'candidate67-trackHandles-full288-end.bin').write_bytes(endTrackRaw)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='IA E onlyIDs1/8/9 runtime18control and79..7C4B, priorowner/class/templates andsourceguarded. No eventhandles/conditionarrays/SSF/context/HPreadsfollow/UI/unpause/calls/hooks/writes.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),manager=info,jag=hex(jag),jagGeneration=u(jh,12),skill20631=hex(use),skillGeneration=u(uh,12),action=hex(action),actionGeneration=u(ah,12),rateRawPair=list(struct.unpack_from('<qq',rate,8)),actionCurrent148=u(clock,4),stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
