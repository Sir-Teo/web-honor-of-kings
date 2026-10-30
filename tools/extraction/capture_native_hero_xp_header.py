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
for rv,n in[(0x2fcb7fc,0x18),(0x2fcd428,0x38),(0x2fcd504,0x24),(0x2f7299c,0x60),(0x2f713c0,0x18),(0x40d46cc,12),(0x36a720c,8)]:assert read('HeroXP-source-'+hex(rv),B+rv,n)==data(rv,n)
def follow(label,raw):
 ptr=q(raw);info=dict(rawHandleHex=raw.hex(),pointer=hex(ptr),storedGeneration=u(raw,8))
 if not ptr or not any(lo<=ptr and ptr+16<=hi and 'r'in perm for lo,hi,perm,_ in ranges):info['stopped']='nullOrUnreadableHeader';return None,info
 head=read(label+'-first16',ptr,16);info.update(headerRawHex=head.hex(),actualGeneration=u(head,12),vtable=hex(q(head)))
 if u(head,12)!=u(raw,8):info['stopped']='generationMismatch';return None,info
 return ptr,info
value,vi=follow('HeroXP-ValueProperty',read('HeroXP-host-ValueProperty188',host+0x188,16));heroInfo=dict(value=vi,qualification='Owned169 encoded HeroProperty five scalar words only; no setter/getter invocation, derivedcallbacks or XP grant.')
if value:
 owner=read('HeroXP-ValueProperty-owner10',value+0x10,16);vi['ownerMatchesHost']=q(owner)==host and u(owner,8)==u(hh,8)
 if not vi['ownerMatchesHost']:vi['stopped']='ValuePropertyOwnerMismatch'
 else:
  hero,hi=follow('HeroXP-HeroProperty',read('HeroXP-ValueProperty-HeroProperty78',value+0x78,16));heroInfo['heroProperty']=hi
  if hero:
   vp=int(hi['vtable'],16);fn=q(read('HeroXP-HeroProperty-v18-cell',vp+0x18,8));rv=fn-B;hi['virtual18RVA']=hex(rv)
   if rv not in[0x2f713c0,0x2f713cc]:hi['stopped']='classGetterMismatch'
   else:
    assert read('HeroXP-HeroProperty-v18-source',fn,12)==data(rv,12)
    if rv==0x2f713cc:
     leaf=q(read('HeroXP-HeroProperty-class-cell4ae6d78',B+0x4ae6d78,8));hi['classLeafRVA']=hex(leaf-B)
     if leaf-B!=0x2f713c0:hi['stopped']='classThunkMismatch'
     else:assert read('HeroXP-HeroProperty-class-leaf-source',leaf,12)==data(0x2f713c0,12)
    if 'stopped'not in hi:
     own=read('HeroXP-HeroProperty-owner10',hero+0x10,16);hi['ownerMatchesHost']=q(own)==host and u(own,8)==u(hh,8)
     if not hi['ownerMatchesHost']:hi['stopped']='HeroPropertyOwnerMismatch'
     else:
      decoder=q(read('HeroXP-decoder-cell4bdadb0',B+0x4bdadb0,8));hi['decoderRVA']=hex(decoder-B)
      if decoder-B!=0x40d46cc:hi['stopped']='decoderSelectorMismatch'
      else:
       assert read('HeroXP-decoder-selected-source',decoder,12)==data(0x40d46cc,12);encoded=read('HeroXP-HeroProperty-encoded28-38',hero+0x28,20);names=['level28','cap2c','XP30','threshold34','priorAggregate38'];hi.update(encodedRawHex=encoded.hex(),encodedWords=list(struct.unpack('<5I',encoded)),decodedROR13=dict(zip(names,[dec(v)for v in struct.unpack('<5I',encoded)])))
growth=dict(qualification='Source-owned root400 argument/handle/gen and installed direct E7 getter route only; no independent class-name/descriptor identity or growthcallback execution.')
ctx,ch=follow('HeroXP-root400-context',read('HeroXP-root400-handle',root+0x400,16));growth['context']=ch
if ctx:
 getter=q(read('HeroXP-growth-getter-cell4b37608',B+0x4b37608,8));growth['getterRVA']=hex(getter-B)
 if getter-B!=0x36a720c:growth['stopped']='growthGetterMismatch'
 else:assert read('HeroXP-growth-getter-selected-source',getter,8)==data(0x36a720c,8);growth['rawE7']=read('HeroXP-context-growthE7',ctx+0xe7,1)[0];growth['sourceRouteAdmitted']=True
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only owned169 HeroXP scalar header and source-owned growth E7 gate only. No UI/functions/hooks/writes/tablebody/groupkey.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),heroXPHeader=heroInfo,growthGate=growth,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
