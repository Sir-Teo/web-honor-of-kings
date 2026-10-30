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
    assert 489<count;record=read('EventManager-event489-record-header',array+489*72,72);profile['event489']=dict(address=hex(array+489*72),offsetFromManager=array+489*72-manager,rawHex=record.hex(),main=dict(data=hex(q(record)),count=u(record,0x1c),capacity=u(record,0x18)),once=dict(data=hex(q(record,0x20)),count=u(record,0x3c),capacity=u(record,0x38)),qualification='Headeronly, noobserverentry/pointees or dispatchinvocation.')
    for info in[profile['event489']['main'],profile['event489']['once']]:assert info['count']<=info['capacity']<=65536


cells=[];allMatch=True
for cellRVA,expected in[(0x4b5b660,0x3931570),(0x4b5b6b0,0x3931834),(0x4b5b680,0x39316a8),(0x4b5b6c0,0x3931a30),(0x4b5b690,0x39316f4),(0x4b5b6a0,0x3931740)]:
 fn=q(read('EventNotify-installed-cell-'+hex(cellRVA),B+cellRVA,8));rv=fn-B;match=rv==expected;cells.append(dict(cellRVA=hex(cellRVA),actualTargetRVA=hex(rv),expectedTargetRVA=hex(expected),matchesSourceSelector=match));allMatch=allMatch and match
for r,n in[(0x3931570,0xa0),(0x3931740,64)]:assert read('EventNotify-selected-source-'+hex(r),B+r,n)==data(r,n)
profile['notifyDispatchSource']=dict(cells=cells,defaultSourceSelectorsAdmitted=allMatch,qualification='Module/sourceidentityonly, no EventNotifyinvocation or observer/entryfollow.')

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and EventManager pointer/vptr/inline616 header candidate only. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),eventManagerProfile=profile,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
