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

for r,n in [(0x397f1c8,0x14),(0x3931570,0x70),(0x3931834,0x30),(0x387ff58,0x38),(0x25e3bd4,0x60),(0x25e2f88,0x60)]:assert read('listener-source-'+hex(r),B+r,n)==data(r,n)
eventManager=q(read('root-event-manager3e8',root+0x3e8,8));em=read('event-manager-header',eventManager,0x30);eventBase=q(em,0x28);record=read('event23-record',eventBase+23*72,72)
director=q(read('root-raw-director4d8',root+0x4d8,8));dh=read('raw-director-header',director,0x30);rawManager=q(dh,0x28);rm=read('raw-manager-header',rawManager,0x10);mapHeader=read('actor-type-map-header10',rawManager+0x10,32)
count=u(mapHeader,0x1c);capacity=u(mapHeader,0x18);assert 0<=count<=capacity and count<=12 and capacity<=1024
actorType=u(read('host-actor-type58',host+0x58,4))
headerInfo=dict(eventManager=hex(eventManager),eventRecordBase=hex(eventBase),event23Record=hex(eventBase+23*72),event23MainCount=u(record,0x1c),event23MainCapacity=u(record,0x18),event23OnceCount=u(record,0x3c),event23OnceCapacity=u(record,0x38),director=hex(director),rawManager=hex(rawManager),actorType=actorType,actorTypeMapData=hex(q(mapHeader)),actorTypeMapCount=count,actorTypeMapCapacity=capacity,qualification='Header-only capture. No callback entries/functors followed; no claim of current creation or event delivery.')

for r,n in [(0x3585e68,0x34),(0x3f71b18,12),(0x3f71e10,12)]:assert read('creation-policy-source-'+hex(r),B+r,n)==data(r,n)
slotResults=[]
for label,r in [('hero-creator',0x4bc72f0),('monster-creator',0x4bc72f8)]:
 fn=q(read(label+'-installed-slot',B+r,8));code=read(label+'-installed-source',fn,128);rv=fn-B;assert 0<=rv<0x5000000 and code==data(rv,len(code));slotResults.append(dict(name=label,slotRVA=hex(r),targetRVA=hex(rv),originalSourceEqual=True))
a8=read('host-flag-a8',host+0xa8,1)[0];policy=q(read('director-policy40',director+0x40,8));ph=read('creation-policy-header',policy,24);pv=q(ph);offset=0xb8 if a8 else 0xc0
fn=q(read('creation-policy-selected-virtual',pv+offset,8));code=read('creation-policy-selected-source',fn,128);rv=fn-B;assert 0<=rv<0x5000000 and code==data(rv,len(code))
headerInfo.update(creatorInstalledSlots=slotResults,policy=dict(hostA8=a8,pointer=hex(policy),vtable=hex(pv),selectedVirtualOffset=hex(offset),selectedTargetRVA=hex(rv),originalSourceEqual=True),qualification='Creation slots and current-host selected policy method identity only. No nested object, data suppliers, callback execution or collider causality claim.')


assert rv==0x2683758
for r,n in [(0x2683758,0x30),(0x2681d78,0x80)]:assert read('policy-dispatch-source-'+hex(r),B+r,n)==data(r,n)
assert q(read('policy-dispatch-installed-slot',B+0x4a7b470,8))==B+0x2681d78
lists=read('creation-policy-callback-headers50',policy+0x50,64)
primaryCount=u(lists,0x1c);primaryCap=u(lists,0x18);secondaryCount=u(lists,0x3c);secondaryCap=u(lists,0x38)
assert 0<=primaryCount<=primaryCap<=1024 and 0<=secondaryCount<=secondaryCap<=1024
headerInfo['policyLists']=dict(primary=dict(data=hex(q(lists)),count=primaryCount,capacity=primaryCap,stride=116),secondary=dict(data=hex(q(lists,0x20)),count=secondaryCount,capacity=secondaryCap,stride=112),qualification='Header-only read; no entries followed or callback invocation.')


assert primaryCount==5 and secondaryCount==0
policyCallbacks=[]
for idx in range(primaryCount):
 entry=read('policy-primary-entry-'+str(idx),q(lists)+idx*116,116);vptr=q(entry,8);fn=q(read('policy-primary-'+str(idx)+'-virtual10',vptr+0x10,8));code=read('policy-primary-'+str(idx)+'-source',fn,128);fr=fn-B;assert 0<=fr<0x5000000 and code==data(fr,len(code));policyCallbacks.append(dict(index=idx,address=hex(q(lists)+idx*116),vtable=hex(vptr),callbackRVA=hex(fr),originalSourceEqual=True))
headerInfo['policyCallbacks']=policyCallbacks
headerInfo['callbackLimits']='Exactly five bounded primaryentries; no nestedtargets followed or callback execution.'

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and source-bound event23 and actor-type callback headers only. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),headers=headerInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
