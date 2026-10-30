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

for r,n in [(0x3880758,24),(0x391df78,0x24),(0x388093c,40),(0x3cdd028,0xe0),(0x3cdd0b4,0x4c),(0x3cdca64,0x54),(0x39174c4,0x60)]:assert read('receiver-source-'+hex(r),B+r,n)==data(r,n)
objid=u(read('host-object-id30',host+0x30,4));assert objid
cell=q(read('actor-message-global49b0378',B+0x49b0378,8));holder=q(read('actor-message-holder',cell,8));manager=q(read('actor-message-manager-cell',holder,8));mh=read('actor-message-manager-header',manager,0x60)
selected=dict(virtualObjectID=objid,globalCell=hex(cell),manager=hex(manager),passiveGuardQualification='Vector bounds and recipient generation checks are stronger than native dispatcher, which does not perform these checks before virtual48.')
if objid>=1000000000:
 index=objid-1000000000;arr=q(mh,8);capacity=u(mh,0x20);count=u(mh,0x24);selected.update(route='high',index=index,count=count,capacity=capacity)
else:
 owner=q(mh,0x48);assert owner;oh=read('cached-low-owner-header',owner,0x38);assert u(oh,12)==u(mh,0x50)
 index=objid;arr=q(oh,0x18);capacity=u(oh,0x30);count=u(oh,0x34);selected.update(route='low-cached',owner=hex(owner),ownerGeneration=u(oh,12),index=index,count=count,capacity=capacity)
assert 0<=index<count<=capacity and capacity<=1000000
entry=read('selected-recipient-handle',arr+index*24,24);recipient=q(entry);assert recipient
rh=read('selected-recipient-header',recipient,0x30);assert u(rh,12)==u(entry,8)
vt=q(rh);slot48=q(read('selected-recipient-virtual48',vt+0x48,8));code=read('selected-recipient-virtual48-source',slot48,0x80)
rv=slot48-B;equal=None
if 0<=rv<0x5000000:equal=code==data(rv,len(code));assert equal
selected.update(entryAddress=hex(arr+index*24),recipient=hex(recipient),recipientGeneration=u(rh,12),vtable=hex(vt),virtual48=hex(slot48),virtual48GameCoreRVA=hex(rv)if 0<=rv<0x5000000 else None,originalSourceEqual=equal)

for r,n in [(0x3905d28,0x30),(0x2dcd2d4,0x30),(0x410fa80,0x28)]:assert read('state-route-source-'+hex(r),B+r,n)==data(r,n)
for label,r,target in [('message12-component-slot',0x4ad7310,0x2dcd2d4),('state-change-slot',0x4bdedc8,0x410fa80)]:assert q(read(label,B+r,8))==B+target
ch=read('recipient-component-handle28',recipient+0x28,24);component=q(ch);stateInfo=dict(component=hex(component),expectedGeneration=u(ch,8))
if not component:stateInfo['stopped']='null component'
else:
 cb=read('component-header',component,0x40);stateInfo['actualGeneration']=u(cb,12)
 if u(cb,12)!=u(ch,8):stateInfo['stopped']='stale component'
 else:
  cv=q(cb);read('component-virtual28',cv+0x28,8);state=q(cb,0x28);stateInfo['stateObject']=hex(state);stateInfo['stateAliasesRecipient']=state==recipient
  if not state:stateInfo['stopped']='null state object'
  else:
   sb=read('state-object-header',state,16);sv=q(sb);stateInfo['stateByte9']=sb[9];stateInfo['stateGeneration']=u(sb,12)
   fun=q(read('state-object-virtual28',sv+0x28,8));code=read('state-object-virtual28-source',fun,0x80);fr=fun-B;stateInfo['virtual28']=hex(fun);stateInfo['virtual28GameCoreRVA']=hex(fr)if 0<=fr<0x5000000 else None
   if 0<=fr<0x5000000:assert code==data(fr,len(code));stateInfo['originalSourceEqual']=True
selected['message12State']=stateInfo

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and selected current-host ActorMessage receiver; no all-owner traversal. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),selected=selected,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
