#!/usr/bin/env python3
"""New guarded passive MethodInfo/consumer GOT receipt; never invokes target code."""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,sys,time
REF=Path('/Users/teodev/Developer/hok-reference');PKG='com.levelinfinite.sgameGlobal.midaspay'
SLOTS=[('packet1219',0xf26dc08,0x5da6c08),('fight54',0xf239200,0x658ac3c),('watch54',0xf22fa90,0x6555bb8),('death54',0xf217a00,0x6548cb0),('skillButtonTimer',0xf2579c8,0x62f771c)]
GOTS=[0xe9f5880,0xecfa120,0xe9cfef8,0xecd9d98,0xe9d1070,0xea23f88,0xe9aea90,0xecf9f58,0xe9d6270,0xe979f80,0xe9f6e18,0xe9f71d8,0xe9f6e10,0xe9f6e00,0xea5d698,0xea5d6c8,0xea5d5c8,0xec34338,0xe9c8630,0xecf5260,0xe9c3908]
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--serial',required=True);ap.add_argument('--output',required=True,type=Path);ap.add_argument('--adb',type=Path,default=REF/'android-runtime/sdk/platform-tools/adb');a=ap.parse_args();assert not a.output.exists()
 adb=[str(a.adb),'-s',a.serial];run=lambda *s:subprocess.check_output(adb+list(s),timeout=10)
 def pidof():
  s=run('shell','pidof',PKG).decode().strip();assert s.isdecimal(),'Expected one already running reference PID';return int(s)
 pid=pidof();maps=lambda:run('exec-out',f'su 0 cat /proc/{pid}/maps');before=maps()
 def parse(b):
  out=[]
  for line in b.decode().splitlines():
   f=line.split();lo,hi=map(lambda x:int(x,16),f[0].split('-'));out.append((lo,hi,f[1],int(f[2],16),line))
  return out
 ranges=parse(before);biases=[r[0]for r in ranges if r[3]==0 and r[4].endswith('/app_libs/libil2cpp.so') and any(m[0]<=r[0]+0x5da6c08<m[1] and 'x' in m[2] and m[4].endswith('/app_libs/libil2cpp.so') for m in ranges)];assert len(biases)==1,'Cannot identify current libil2cpp bias';B=biases[0]
 a.output.mkdir(parents=True);(a.output/'maps-start.txt').write_bytes(before)
 sha=lambda b:hashlib.sha256(b).hexdigest();ptr=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
 sys.path.insert(0,str(REF/'recovered/basic-input-route'));from core_il2cpp import data
 guards=[];receipts=[]
 def mapping(address,n,rs=ranges,perm='r'):return next((r for r in rs if r[0]<=address and address+n<=r[1] and perm in r[2]),None)
 def read(name,address,n,guard=True):
  mp=mapping(address,n);assert 0<n<=256 and mp,(name,hex(address),n)
  block=1
  while block<4096 and address%(block*2)==0 and n%(block*2)==0:block*=2
  utc=datetime.datetime.now(datetime.timezone.utc).isoformat();t=time.monotonic_ns();b=run('exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs={block} skip={address//block} count={n//block} 2>/dev/null'");end=time.monotonic_ns();assert len(b)==n
  r=dict(authority='Passive existing reference procfs read; no target invocation/write/UI',serial=a.serial,package=PKG,pid=pid,name=name,address=hex(address),length=n,sha256=sha(b),beforeUtc=utc,monotonicBeforeNs=t,monotonicAfterNs=end,mapping=mp[4]);(a.output/(name+'.bin')).write_bytes(b);(a.output/(name+'.bin.json')).write_text(json.dumps(r,indent=2)+'\n');receipts.append(r)
  if guard:guards.append((name,address,b))
  return b
 def code(name,address):
  if not mapping(address,32,perm='x'):return dict(pointer=hex(address),unreadableExecutable=True)
  b=read(name,address,32);rva=address-B
  try:equal=b==data(rva,32)
  except StopIteration:equal=None
  return dict(pointer=hex(address),rva=hex(rva),retainedSourceEqual=equal,sha256=sha(b))
 slots=[]
 for label,rva,expected in SLOTS:
  raw=read(label+'-slot',B+rva,8);pointer=ptr(raw);item=dict(name=label,slotRva=hex(rva),pointer=hex(pointer),expectedMethodRva=hex(expected))
  if mapping(pointer,0x50):
   body=read(label+'-methodinfo',pointer,0x50);item['method0']=code(label+'-method0-code',ptr(body));item['method8']=code(label+'-method8-code',ptr(body,8));name=ptr(body,0x18)
   if mapping(name,64):item['metadataName']=read(label+'-name',name,64).split(b'\0')[0].decode('utf8','replace')
  else:item['unresolvedMethodInfo']=True
  slots.append(item)
 gots=[]
 for rva in GOTS:
  target=ptr(read('got-'+hex(rva),B+rva,8));gots.append(dict(slotRva=hex(rva),target=code('got-'+hex(rva)+'-code',target)))
 changed=[]
 for name,address,b in list(guards):
  if read(name+'-end',address,len(b),False)!=b:changed.append(name)
 after=maps();endpid=pidof();endranges=parse(after);usedmaps=all(mapping(addr,len(b),endranges) and mapping(addr,len(b),endranges)[4]==mapping(addr,len(b))[4]for _,addr,b in guards)
 (a.output/'maps-end.txt').write_bytes(after)
 out=dict(schemaVersion=1,scope='Existing isolated restored reference process; bounded passive IL2CPP method slots and consumer GOTs only',collector=dict(path=str(Path(__file__).resolve()),sha256=sha(Path(__file__).read_bytes())),serial=a.serial,package=PKG,pid=pid,endPid=endpid,bias=hex(B),slots=slots,gots=gots,stableUsedBytes=not changed,changedRanges=changed,pidEqual=pid==endpid,usedMappingsEqual=usedmaps,mapsEqual=before==after,receipts=receipts,limits=['No target callback invocation, initialization, UI, hooks, process write, restart or launch.','Sequential paired reads are not atomic; unresolved encoded MethodInfo slots remain unresolved.','Expected addresses are comparison candidates, never substituted for observed pointers.'])
 (a.output/'summary.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items()if k!='receipts'},indent=2));assert out['stableUsedBytes']and out['pidEqual']and out['usedMappingsEqual']
if __name__=='__main__':main()
