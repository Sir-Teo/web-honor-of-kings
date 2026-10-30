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
assert any(lo<=ptr and ptr+count*32<=hi and 'r'in p for lo,hi,p,_ in ranges)
chunks=[]
for offset in range(0,count*32,256):chunks.append(read('activeMap87-entries-'+str(offset),ptr+offset,min(256,count*32-offset)))
rawEntries=b''.join(chunks);assert len(rawEntries)==2784
(a.output/'activeMap87-full2784.bin').write_bytes(rawEntries)
info['activeMap']['entriesSHA256']=sha(rawEntries)
info['activeMap']['entries']=[dict(index=index,rawHex=rawEntries[index*32:(index+1)*32].hex(),opaqueFirst8Hex=rawEntries[index*32:index*32+8].hex(),rawTaggedActionPointer=hex(struct.unpack_from('<Q',rawEntries,index*32+8)[0]),actionPointer=hex(q(rawEntries,index*32+8)),storedActionGeneration=u(rawEntries,index*32+16))for index in range(count)]
info['activeMap']['qualification']='Exactly87 raw32B entries only. Sourceupdate bindsActionpointer+8 andstoredgeneration+10hex. No Actionpointee/header/gen/class/resource/actors read fromtheseentries.'


headers=[]
for e in info['activeMap']['entries']:
 index=e['index'];ap=int(e['actionPointer'],16);item=dict(index=index,rawTaggedPointer=e['rawTaggedActionPointer'],pointer=e['actionPointer'],storedGeneration=e['storedActionGeneration'])
 if not ap:item['stopped']='null pointer'
 elif not any(lo<=ap and ap+16<=hi and 'r'in permissions for lo,hi,permissions,_ in ranges):item['stopped']='first16 not readable/mapped'
 else:
  hb=read('Action-first16-'+str(index),ap,16);item.update(rawHeaderHex=hb.hex(),rawVtablePointer=hex(struct.unpack_from('<Q',hb)[0]),vtablePointer=hex(q(hb)),rawRefWord8=u(hb,8),actualGeneration=u(hb,12),generationMatches=u(hb,12)==e['storedActionGeneration'])
  if not item['generationMatches']:item['stopped']='generation mismatch; no further follow'
 headers.append(item)
info['activeMap']['first16Headers']=headers
info['activeMap']['qualification']='Exact87mapentries plusfirst16 pernon-null mappedAction only. vtablepointer is opaque; no vtablepointee/class/function/resource/actor/context fields followed fromcandidateheaders.'

# One source-derived shared metadata getter; no descriptor or candidate vtable bodies.
shared=q(ah);rv=method('shared-Action-v18',shared,0x18,[0x2d2514c,0x2d25158]);leaf=rv
if rv==0x2d25158:
 fp=q(read('shared-Action-class-thunk4ad02d0',B+0x4ad02d0,8));assert fp==B+0x2d2514c;assert read('shared-Action-class-leaf',fp,12)==data(0x2d2514c,12);leaf=0x2d2514c
assert read('shared-Action-actor-accessor-source',B+0x2d272a8,104)==data(0x2d272a8,104)
roleRows=[]
for h in headers:
 rr=dict(index=h['index'],action=h['pointer'],generation=h['storedGeneration'])
 if h.get('stopped'):rr['stopped']=h['stopped'];roleRows.append(rr);continue
 if int(h['vtablePointer'],16)!=shared:rr['stopped']='vtable differs from admitted shared Action family';roleRows.append(rr);continue
 ap=int(h['pointer'],16);packed=u(read('Action-actorControl170-'+str(h['index']),ap+0x170,4));size=packed&0x7fff;mode=packed>>30;rr.update(rawControl=packed,count=size,mode=mode)
 if size<2:rr['skipped']='fewer than two actor refs'
 elif size>8:rr['stopped']='count exceeds admitted8'
 elif mode not in[0,1]:rr['stopped']='unadmitted packed mode'
 else:
  if mode==0:ar=ap+0x174
  else:ar=q(read('Action-actorRemote174-'+str(h['index']),ap+0x174,8))
  rr['storage']=hex(ar)
  if not ar or not any(lo<=ar and ar+48<=hi and 'r'in permissions for lo,hi,permissions,_ in ranges):rr['stopped']='first two refs unreadable'
  else:
   refs=read('Action-actorRefs01-'+str(h['index']),ar,48);rr['refs']=[]
   for index in[0,1]:
    raw=refs[index*24:(index+1)*24];pair=dict(roleIndex=index,rawHex=raw.hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',raw)[0]),pointer=hex(q(raw)),generation=u(raw,8));pair['matches']=('Jaguar81'if q(raw)==jag and u(raw,8)==u(jh,12)else'host169gen14'if q(raw)==host and u(raw,8)==u(hh,8)else'otherOrNullUnfollowed');rr['refs'].append(pair)
   rr['matchesJaguarToHostRoles']=rr['refs'][0]['matches']=='Jaguar81'and rr['refs'][1]['matches']=='host169gen14'
 roleRows.append(rr)
info['activeMap']['actorRoleSelection']=dict(sharedVtable=hex(shared),actualClassGetterRVA=hex(rv),classLeafRVA=hex(leaf),rows=roleRows,compatibleIndices=[r['index']for r in roleRows if r.get('matchesJaguarToHostRoles')],qualification='Only first two raw refs from admitted2..8 sourcepacked count/mode. No refpointees, resources, other Actionfields or program/child/ancestry attribution.')

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
endRaw=b''.join((a.output/('activeMap87-entries-'+str(offset)+'-end.bin')).read_bytes()for offset in range(0,2784,256));assert endRaw==rawEntries;(a.output/'activeMap87-full2784-end.bin').write_bytes(endRaw)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='IA E source-role pass: fresh87headers/sharedActionv18 +packed170/174/firsttwo rawrefs only. Noactorpointees/resources/contexts/candidateclocks/UI/calls/hooks/writes.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),manager=info,jag=hex(jag),jagGeneration=u(jh,12),skill20631=hex(use),skillGeneration=u(uh,12),action=hex(action),actionGeneration=u(ah,12),rateRawPair=list(struct.unpack_from('<qq',rate,8)),actionCurrent148=u(clock,4),stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
