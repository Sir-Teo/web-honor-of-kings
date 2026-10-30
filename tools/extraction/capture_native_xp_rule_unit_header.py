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

assert u(fb,0x14)==428 and u(fb,0x38)==28248 and not fb[0]
for rv,n in[(0x2ce1020,0x48),(0x26af65c,0x18),(0x26b02d0,0x80),(0x26b0c94,0x80),(0x26b0cf4,0x28),(0x36a53d0,8),(0x36a720c,8),(0x2fcd504,0x24)]:assert read('XPUnit-source-'+hex(rv),B+rv,n)==data(rv,n)
unitInfo=dict(qualification='Selected entry3 unit class/vector/remap headers ONLY; no vectorentries,rowpointers or sourcecurve selection claim.')
battle=q(read('XPUnit-root-BattleLogic3b8',root+0x3b8,8));unitInfo['battleLogic']=hex(battle)
if not battle:unitInfo['stopped']='nullBattleLogic'
else:
 collection=q(read('XPUnit-BattleLogic-collectionB8',battle+0xb8,8));unitInfo['collection']=hex(collection)
 if not collection:unitInfo['stopped']='nullCollection'
 else:
  h=read('XPUnit-collection-header30',collection,0x30);arr=q(h,0x10);count=u(h,0x2c);cap=u(h,0x28);unitInfo['collectionHeader']=dict(rawHex=h.hex(),data10=hex(arr),count2c=count,capacity28=cap)
  if not(4<=count<=64 and count<=cap):unitInfo['stopped']='countCapacityNotAdmitted;fallbackNotFollowed'
  elif not arr or not any(lo<=arr and arr+96<=hi and 'r'in perm for lo,hi,perm,_ in ranges):unitInfo['stopped']='entry3StorageUnreadable'
  else:
   raw=read('XPUnit-entry3-handle',arr+3*24,24);unit=q(raw);gen=u(raw,8);unitInfo['entry3']=dict(rawHex=raw.hex(),pointer=hex(unit),generation=gen,qualification='Entry generation/readability checks stronger than facade.')
   if not unit:unitInfo['stopped']='nullUnit'
   else:
    head=read('XPUnit-unit-first16',unit,16);vp=q(head);unitInfo['unit']=dict(headerRawHex=head.hex(),vtable=hex(vp),generation=u(head,12))
    if u(head,12)!=gen:unitInfo['stopped']='unitGenerationMismatch'
    else:
     fn=q(read('XPUnit-v18-cell',vp+0x18,8));rv=fn-B;unitInfo['unit']['virtual18RVA']=hex(rv)
     if rv not in[0x26af65c,0x26af668]:unitInfo['stopped']='classGetterMismatch'
     else:
      assert read('XPUnit-v18-source',fn,12)==data(rv,12)
      if rv==0x26af668:
       leaf=q(read('XPUnit-class-cell4a7dd98',B+0x4a7dd98,8));unitInfo['unit']['classLeafRVA']=hex(leaf-B)
       if leaf-B!=0x26af65c:unitInfo['stopped']='classThunkMismatch'
       else:assert read('XPUnit-class-leaf-source',leaf,12)==data(0x26af65c,12)
      if 'stopped'not in unitInfo:
       vector=read('XPUnit-rule-vector10-header20',unit+0x10,32);flag=read('XPUnit-remapFlag30',unit+0x30,1)[0];unitInfo.update(classGetterAdmitted=True,vectorHeader=dict(rawHex=vector.hex(),data10=hex(q(vector)),count2c=u(vector,0x1c),capacity28=u(vector,0x18)),remapFlag30=flag)
contextInfo=dict(qualification='Source-owned root400 handle/gen/installed E7 gate and +10 getter route, no independent CLevelContext class-name claim.')
raw=read('XPUnit-root400-contextHandle',root+0x400,16);ctx=q(raw);contextInfo.update(pointer=hex(ctx),storedGeneration=u(raw,8),rawHandleHex=raw.hex())
if not ctx:contextInfo['stopped']='nullContext'
else:
 head=read('XPUnit-root400-first16',ctx,16);contextInfo['actualGeneration']=u(head,12)
 if u(head,12)!=u(raw,8):contextInfo['stopped']='contextGenerationMismatch'
 else:
  getter=q(read('XPUnit-growth-getter-cell4b37608',B+0x4b37608,8));contextInfo['growthGetterRVA']=hex(getter-B)
  if getter-B!=0x36a720c:contextInfo['stopped']='growthGetterMismatch'
  else:
   assert read('XPUnit-growth-getter-source',getter,8)==data(0x36a720c,8);gate=read('XPUnit-growthE7',ctx+0xe7,1)[0];contextInfo['rawE7']=gate
   if not gate:contextInfo['groupStopped']='sourceGrowthGateFalse'
   else:
    groupGetter=q(read('XPUnit-context-plus10-cell4b370f8',B+0x4b370f8,8));contextInfo['groupGetterRVA']=hex(groupGetter-B)
    if groupGetter-B!=0x36a53d0:contextInfo['groupStopped']='plus10GetterMismatch'
    else:assert read('XPUnit-context-plus10-source',groupGetter,8)==data(0x36a53d0,8);contextInfo['raw98GroupWord']=u(read('XPUnit-context-group98',ctx+0x98,4));contextInfo['sourceRouteAdmitted']=True
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only selected XP unit/vector/remap and source-owned gated group header only; no rows/pointers/fallback/UI/calls/writes.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),xpUnitHeader=unitInfo,sourceContextGroup=contextInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
