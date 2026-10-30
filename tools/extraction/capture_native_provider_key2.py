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

for r,n in [(0x264a620,0x64),(0x264a080,0x6c),(0x3683ef4,0x18)]:assert read('provider-registry-source-'+hex(r),B+r,n)==data(r,n)
for cellRVA,target in [(0x4a77fe8,0x264a620),(0x4a77fb0,0x264a080)]:assert q(read('provider-registry-installed-cell-'+hex(cellRVA),B+cellRVA,8))==B+target
registry=q(read('root-provider-registry430',root+0x430,8));providerInfo=dict(pointer=hex(registry),qualification='Rawglobalregistry/header only; no root438generation invented, no entries/providerfollow.')
if not registry:providerInfo['stopped']='nullregistry'
else:
 header=read('provider-registry-header10',registry+0x10,32);cap=u(header,0x18);n=u(header,0x1c);assert 0<=n<=cap<=65536 and n<=256;providerInfo.update(data=hex(q(header)),count=n,capacity=cap,headerRawHex=header.hex())

providerSelection=dict(key=2,qualification='Atmosttwo key reads and exactselected32B entry/providerheader/virtual78 only; no othermethods or invocation.')
if providerInfo.get('count')!=2:providerSelection['stopped']='unexpected admittedheadercount'
else:
 arr=int(providerInfo['data'],16);lo=0;hi=providerInfo['count'];path=[];found=None
 while lo<hi:
  assert len(path)<2;md=(lo+hi)//2;kb=read('provider-key2-search-key-'+str(md),arr+md*32,4);key=i(kb);path.append(dict(index=md,key=key,comparison='less'if 2<key else 'greater'if key<2 else 'equal'))
  if 2<key:hi=md
  elif key<2:lo=md+1
  else:found=md;break
 providerSelection.update(search=path,foundIndex=found)
 if found is None:providerSelection['stopped']='key2absent'
 else:
  entry=read('provider-key2-selected-entry',arr+found*32,32);assert i(entry)==2;value=entry[8:];ptr=q(value);gen=u(value,8);providerSelection.update(entryRawHex=entry.hex(),valueRawHex=value.hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',value)[0]),pointer=hex(ptr),expectedGeneration=gen)
  if not ptr:providerSelection['stopped']='null provider'
  else:
   head=read('provider-key2-header',ptr,16);providerSelection['actualGeneration']=u(head,12)
   if u(head,12)!=gen:providerSelection['stopped']='stale provider'
   else:
    vp=q(head);fn=q(read('provider-key2-virtual78',vp+0x78,8));rv=fn-B;providerSelection.update(vtable=hex(vp),virtual78=hex(fn),targetRVA=hex(rv))
    if not(0<=rv<0x5000000 and any(lo<=fn and fn+64<=hi and 'x'in perm for lo,hi,perm,_ in ranges)):providerSelection['stopped']='methodnotknownexecutableGameCore'
    else:
     body=read('provider-key2-virtual78-source',fn,64);assert body==data(rv,64);providerSelection['originalSourceEqual']=True
     if rv!=0x2a1baf4:providerSelection['stopped']='differentmethodidentity,noadditionalfollow'
providerInfo['selection']=providerSelection

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and global root430 provider registry HEADER ONLY. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),providerRegistry=providerInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
