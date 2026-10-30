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

from elftools.elf.elffile import ELFFile
lib=REF/'recovered/libil2cpp-valid.so';lf=lib.open('rb');ilELF=ELFFile(lf);ilSegments=[dict(seg.header)for seg in ilELF.iter_segments()if seg['p_type']=='PT_LOAD']
def ilSource(r,n):
 seg=next(seg for seg in ilSegments if seg['p_vaddr']<=r and r+n<=seg['p_vaddr']+seg['p_filesz']);lf.seek(r-seg['p_vaddr']+seg['p_offset']);return lf.read(n)
biasCandidates=[]
for line in mp.decode().splitlines():
 f=line.split()
 if line.endswith('/app_libs/libil2cpp.so')and f[2]=='00000000':
  ib=int(f[0].split('-')[0],16)
  if any(lo<=ib+0x68c7d34 and ib+0x68c7de8<=hi and 'x'in perm for lo,hi,perm,_ in ranges):biasCandidates.append(ib)
assert len(biasCandidates)==1;IL=biasCandidates[0]
for r,n in [(0x53f97f8,0x78),(0x68c7d34,0xb4),(0x68c7d70,24)]:assert read('HUD-IL-source-'+hex(r),IL+r,n)==ilSource(r,n)

for r,n in[(0xd6490b0,0x90),(0x6988998,0x20),(0x6988978,0x20)]:assert read('HUD-mode-source-'+hex(r),IL+r,n)==ilSource(r,n)
def readable(p,n):return p and any(lo<=p and p+n<=hi and 'r'in perm for lo,hi,perm,_ in ranges)
def nextPointer(label,address):
 if not readable(address,8):return 0
 return q(read(label,address,8))
def className(label,obj):
 if not readable(obj,8):return None,None
 cls=nextPointer(label+'-object-class',obj)
 if not readable(cls,0x30):return cls,None
 ch=read(label+'-class-header',cls,0x30);np=q(ch,0x10)
 if not readable(np,96):return cls,None
 name=read(label+'-class-name',np,96).split(b'\0')[0].decode('utf-8',errors='replace');return cls,name
modeInfo=dict(ilBias=hex(IL),qualification='Source-selectedexistingmanagedBattleLogic/CLevelContextinputs only. No getter/initializer/hotfixorHUDrenderinvocation; nativeRoot400contextisdistinct.')
fn=nextPointer('HUD-mode-singleton-installed-cellECFA120',IL+0xecfa120);modeInfo['singletonTargetRVA']=hex(fn-IL)
if fn!=IL+0xd6490b0:modeInfo['stopped']='differentinstalledsingletongetter'
else:
 mi=nextPointer('HUD-mode-singleton-MethodInfoF200518',IL+0xf200518);modeInfo['methodInfo']=hex(mi)
 if not readable(mi,0x28):modeInfo['stopped']='null/encoded/unreadableMethodInfo'
 else:
  mh=read('HUD-mode-singleton-methodinfo-header',mi,0x28);decl=q(mh,0x20);rgctx=nextPointer('HUD-mode-singleton-declaring-RGCTX',decl+0xc0 if decl else 0);targetClass=nextPointer('HUD-mode-singleton-RGCTX-entry10',rgctx+0x10 if rgctx else 0);statics=nextPointer('HUD-mode-singleton-static-fieldsB8',targetClass+0xb8 if targetClass else 0);instance=nextPointer('HUD-mode-existing-BattleLogic-instance',statics);modeInfo.update(declaringClass=hex(decl),rgctx=hex(rgctx),targetClass=hex(targetClass),staticFields=hex(statics),instance=hex(instance))
  if not instance:modeInfo['stopped']='null/encoded/unreadableexistingsingletonchain'
  else:
   bc,bn=className('HUD-mode-BattleLogic',instance);modeInfo.update(instanceClass=hex(bc or 0),instanceClassName=bn)
   if bn!='BattleLogic':modeInfo['stopped']='existinginstancenotBattleLogic'
   else:
    context=nextPointer('HUD-mode-current-context108',instance+0x108);cc,cn=className('HUD-mode-CLevelContext',context);modeInfo.update(context=hex(context),contextClass=hex(cc or 0),contextClassName=cn)
    if cn!='CLevelContext':modeInfo['stopped']='contextnotCLevelContext'
    else:
     w=read('HUD-mode-context5cc',context+0x5cc,4);a600=read('HUD-mode-context600',context+0x600,1)[0];a618=read('HUD-mode-context618',context+0x618,1)[0];modeInfo.update(word5cc=u(w),byte600=a600,byte618=a618,sourceMengJingPredicate=u(w)==0x15f94,sourceSoulGrowPredicate=bool(a600 or a618),qualification='Exacttypedmanagedsourcegetterinputs/predicatesonly. No actualvirtual/hotfixdispatchorHUDselectionhistoryclaim; no initializer called.')
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and typed existing managed HUD context source gate inputs only. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),HUDModeGates=modeInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
