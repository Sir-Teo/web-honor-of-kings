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

from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
for r,n in [(0x2f4b050,0x80),(0x358ae9c,0xac)]:assert read('indexed-query-source-'+hex(r),B+r,n)==data(r,n)
assert read('Entity-activation-source392cc98',B+0x392cc98,0x70)==data(0x392cc98,0x70)
eh=read('host-logical-entity-handle2f0',host+0x2f0,24);entity=q(eh);assert entity
entityHead=read('logical-entity-header',entity,0x78);assert u(entityHead,12)==u(eh,8)
mode=u(entityHead,0x60);queryShape=dict(entity=hex(entity),entityGeneration=u(eh,8),queryMode60=mode)
shandle=None
if mode==0:shandle=entityHead[0x68:0x78]
elif mode==1:
 containerHandle=read('query-indexed-container-handle80',entity+0x80,24);container=q(containerHandle)
 queryShape.update(container=hex(container),containerExpectedGeneration=u(containerHandle,8))
 if not container:queryShape['stopped']='null indexed container'
 else:
  cb=read('query-indexed-container-header',container,0x58)
  if u(cb,12)!=u(containerHandle,8):queryShape['stopped']='stale indexed container'
  else:
   index=0;selector=q(cb,0x30)
   if u(cb,0x50)!=0:
    assert selector;index=struct.unpack('<H',read('query-index-selector-u16',selector+2,2))[0]
   queryShape.update(containerGeneration=u(cb,12),selector=hex(selector),selectorFlag50=u(cb,0x50),index=index,indexCaptureGuard='index<32 only; no native count asserted')
   if index>=32:queryShape['stopped']='capture-only index limit'
   else:shandle=read('query-indexed-selected-shape-handle',q(cb,0x10)+index*24,24)
else:queryShape['stopped']='unsupported query mode'
if shandle is not None:
 shape=q(shandle);queryShape.update(pointer=hex(shape),expectedGeneration=u(shandle,8))
 if not shape:queryShape['stopped']='null query shape'
 else:
  sh=read('query-shape-owner-header',shape,0x28);queryShape['actualGeneration']=u(sh,12)
  if u(sh,12)!=u(shandle,8):queryShape['stopped']='stale query shape'
  elif q(sh,0x18)!=entity or u(sh,0x20)!=u(eh,8):queryShape['stopped']='query shape owner mismatch'
  else:
   vptr=q(sh);fn=q(read('query-shape-kind-virtualA0',vptr+0xa0,8));code=read('query-shape-kind-source',fn,16);rv=fn-B;assert 0<=rv<0x5000000 and code==data(rv,len(code));ins=list(Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(code,rv));constant2=len(ins)>=2 and ins[0].mnemonic=='mov'and ins[0].op_str=='w0, #2'and ins[1].mnemonic=='ret'
   queryShape.update(kindMethodRVA=hex(rv),constant2Source=constant2)
   if not constant2:queryShape['stopped']='kind not source constant2'
   else:
    sb=read('query-sphere-fields',shape,0x90);queryShape.update(flags30=u(sb,0x30),ratio34=i(sb,0x34),localCenter38=[i(sb,o)for o in [0x38,0x3c,0x40]],raw84=i(sb,0x84),effective88=i(sb,0x88),qualification='Current query-selected final fields only, not constructor/default causal equivalence.')
scene=q(entityHead,0x10);sceneInfo=dict(pointer=hex(scene))
if not scene:sceneInfo['stopped']='null activation scene'
else:
 sceneHead=read('activation-scene-header',scene,24);sv=q(sceneHead);fn=q(read('activation-scene-virtual78',sv+0x78,8));code=read('activation-scene-virtual78-source',fn,128);rv=fn-B;assert 0<=rv<0x5000000 and code==data(rv,len(code));sceneInfo.update(vtable=hex(sv),virtual78RVA=hex(rv),originalSourceEqual=True,qualification='Installed source method only, no current activation invocation observed.')
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and current host query-selected shape and activation scene method. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),queryShape=queryShape,scene=sceneInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
