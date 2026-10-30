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

assert read('death-callback-source3598454',B+0x3598454,0x64)==data(0x3598454,0x64)
obj=q(read('root-initializer-object520',root+0x520,8));initializer=dict(object=hex(obj),qualification='Registered initializer identity only. No invocation/gates, nested target or geometry causality claim.')
if not obj:initializer['stopped']='null root520 object'
else:
 vp=q(read('death-inline-functor374',obj+0x374,8));initializer['inlineVtable']=hex(vp)
 if not vp:initializer['stopped']='null inline functor vtable'
 else:
  fn=q(read('initializer-inline-virtual10',vp+0x10,8));rv=fn-B;body=read('initializer-callback-source',fn,128);assert 0<=rv<0x5000000 and body==data(rv,len(body));initializer.update(callbackRVA=hex(rv),originalSourceEqual=True)

if obj and initializer.get('callbackRVA'):
 from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
 raw=(a.output/'initializer-callback-source.bin').read_bytes();ins=list(Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(raw,int(initializer['callbackRVA'],16)));admitted=False
 if ins and ins[0].mnemonic=='ldr' and ins[0].op_str.endswith(', [x0, #0x20]'):
  reg=ins[0].op_str.split(',')[0]
  for k in range(1,min(6,len(ins))):
   if ins[k].mnemonic=='br' and ins[k].op_str==reg and all(x.mnemonic=='mov'for x in ins[1:k]):admitted=True;break
 initializer['explicitFreeFunction20Forwarder']=admitted
 if admitted:
  fn=q(read('death-inline-function20',obj+0x374+0x20,8));initializer['forwardedFunction']=hex(fn);rv=fn-B
  if not fn:initializer['forwardStopped']='nullfunction'
  elif not any(lo<=fn and fn+128<=hi and 'x'in perm for lo,hi,perm,_ in ranges):initializer['forwardStopped']='nonexecutabletarget'
  elif not 0<=rv<0x5000000:initializer['forwardStopped']='unknowntargetmodule'
  else:assert read('death-forwarded-function-source',fn,128)==data(rv,128);initializer.update(forwardedRVA=hex(rv),forwardedOriginalSourceEqual=True)
 else:initializer['forwardStopped']='wrappernotexplicit+20freefunctionforwarder'


if initializer.get('forwardedRVA')!='0x2be6ad4':initializer['thunkStopped']='differentforwardedtarget'
else:
 assert read('death-forwarded-thunk2be6ad4-source',B+0x2be6ad4,12)==data(0x2be6ad4,12)
 fn=q(read('death-thunk-installed-cell4ac19b0',B+0x4ac19b0,8));rv=fn-B;initializer['installedThunkCell']=dict(cellRVA='0x4ac19b0',targetRVA=hex(rv))
 if rv!=0x2be6ad0:initializer['installedThunkCell']['stopped']='selectedtargetmismatch'
 elif not any(lo<=fn and fn+16<=hi and 'x'in perm for lo,hi,perm,_ in ranges):initializer['installedThunkCell']['stopped']='notexecutable'
 else:assert read('death-thunk-selected-target-source',fn,16)==data(rv,16);initializer['installedThunkCell']['originalSourceEqual']=True

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and source-bound root520 death callback identity only. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),initializer=initializer,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
