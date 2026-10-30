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
lib=REF/'recovered/libil2cpp-valid.so';lf=lib.open('rb');elf=ELFFile(lf);segments=[dict(seg.header)for seg in elf.iter_segments()if seg['p_type']=='PT_LOAD']
def ilsource(r,n):
 seg=next(seg for seg in segments if seg['p_vaddr']<=r and r+n<=seg['p_vaddr']+seg['p_filesz']);lf.seek(r-seg['p_vaddr']+seg['p_offset']);return lf.read(n)
candidates=[]
for line in mp.decode().splitlines():
 f=line.split()
 if line.endswith('/app_libs/libil2cpp.so')and f[2]=='00000000':
  addr=int(f[0].split('-')[0],16)
  if any(lo<=addr+0x53f97f8 and addr+0x53f9870<=hi and 'x'in perms for lo,hi,perms,_ in ranges):candidates.append(addr)
assert len(candidates)==1;IL=candidates[0]
for r,n in [(0x53f97f8,0x78),(0x3cbd264,0x3c)]:assert read('il-source-'+hex(r),IL+r,n)==ilsource(r,n)
assert q(read('il-codegen-callback-slot',IL+0xf7c8d38,8))==IL+0x3cbd264
assert q(read('il-code-registration-installed',IL+0xf7c9e58,8))==IL+0xefd0c40
assert q(read('il-metadata-registration-installed',IL+0xf7c9e60,8))==IL+0xefd0cc8
assert q(read('il-secondary-metadata-registration',IL+0xf7ca320,8))==IL+0xefd0cc8
reg=read('il-registration-fields-c0-f8',IL+0xefd0c40+0xc0,0x38)
fieldCount=q(reg,0x18);fieldPointers=q(reg,0x20);sizeCount=q(reg,0x28);sizePointers=q(reg,0x30);assert fieldCount==sizeCount==58029
old=(REF/'android-runtime/il2cpp-registrations.bin').read_bytes();assert len(old)==384 and q(old,0xd8)==fieldCount and q(old,0xe8)==sizeCount
ptr=read('il-field-offset-pointer-index13302',fieldPointers+13302*8,8);offsetsPointer=q(ptr);assert offsetsPointer
raw=read('ResSkillPassiveCfgInfo-field-offsets23',offsetsPointer,23*4);offsets=list(struct.unpack('<23i',raw));assert all(0<=v<4096 for v in offsets)
moduleRows=[]
for receipt in receipts:
 r=int(receipt['address'],16)-IL;n=receipt['length']
 if 0<=r<0x10000000:
  seg=next((seg for seg in segments if seg['p_vaddr']<=r and r+n<=seg['p_vaddr']+seg['p_memsz']),None)
  if seg:moduleRows.append(dict(name=receipt['name'],rva=hex(r),length=n,sha256=receipt['sha256'],PTLOAD=dict(vaddr=hex(seg['p_vaddr']),filesz=seg['p_filesz'],memsz=seg['p_memsz'],flags=seg['p_flags']),fileBacked=r+n<=seg['p_vaddr']+seg['p_filesz']))
registration=dict(ilBias=hex(IL),executableBiasCandidates=[hex(v)for v in candidates],registrationBlockRVA='0xefd0c40',metadataRegistrationRVA='0xefd0cc8',association='Fresh original registration callback/source plus installed primary/secondary registration cells equal source-defined BSS addresses.',fieldOffsetsCount=fieldCount,fieldOffsetPointers=hex(fieldPointers),typeDefSizesCount=sizeCount,typeDefSizesPointers=hex(sizePointers),typeDefIndex=13302,fieldOffsetsPointer=hex(offsetsPointer),fieldOffsets=offsets,retainedRegistrationSHA256=sha(old),retainedCountsEqual=True,moduleReceiptsPTLOAD=moduleRows,limits=['23 indexed offsets only; metadata naming/index supplied by retained original metadata association.','No optional nativeTypePtrs followed; no type layout/cause inference or target call.','BSS spans admitted by PT_LOAD memsz; no assumption of file-backed initialization.'])
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and named IL registration and exact ResSkillPassiveCfgInfo23 field offsets. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),registration=registration,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
