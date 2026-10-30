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
slots=[]
for r in [0xf2dbbe0,0xf2dbbc8,0xf2dbbd0,0xf2dbc00,0xf2dbbd8]:
 seg=next(seg for seg in ilSegments if seg['p_vaddr']<=r and r+8<=seg['p_vaddr']+seg['p_memsz']);raw=read('HUD-IL-literal-slot-'+hex(r),IL+r,8);value=struct.unpack('<Q',raw)[0];candidate=q(raw);mapping=next((line for lo,hi,perm,line in ranges if lo<=candidate<hi),None);slots.append(dict(rva=hex(r),rawHex=raw.hex(),rawValue=hex(value),untaggedCandidate=hex(candidate),candidateMapping=mapping,PTLOAD=dict(vaddr=hex(seg['p_vaddr']),filesz=seg['p_filesz'],memsz=seg['p_memsz']),fileBacked=r+8<=seg['p_vaddr']+seg['p_filesz']))
literalInfo=dict(ilBias=hex(IL),executableBiasCandidates=[hex(v)for v in biasCandidates],slots=slots,qualification='Rawusage cells only. No managedString/type/token decoding, no pointer dereference or HUD rendering observation.')

for r,n in [(0xcc3b610,0x24),(0xcc43a90,8),(0xcc44550,0x38)]:assert read('HUD-String-source-'+hex(r),IL+r,n)==ilSource(r,n)
def spanReadable(ptr,n):return ptr and any(lo<=ptr and ptr+n<=hi and 'r'in perm for lo,hi,perm,_ in ranges)
classes={};strings=[]
for slotInfo in slots:
 r=int(slotInfo['rva'],16);ptr=int(slotInfo['untaggedCandidate'],16);row=dict(slotRVA=hex(r),pointer=hex(ptr))
 if not spanReadable(ptr,8):row['stopped']='null/unreadableobjectclass'
 else:
  objectClass=q(read('HUD-literal-'+hex(r)+'-object-class',ptr,8));row['classPointer']=hex(objectClass)
  if not spanReadable(objectClass,0x30):row['stopped']='unreadableclassheader'
  else:
   if objectClass not in classes:
    ch=read('HUD-String-class-header-'+hex(objectClass),objectClass,0x30);np=q(ch,0x10);ci=dict(pointer=hex(objectClass),namePointer=hex(np))
    if not spanReadable(np,96):ci['stopped']='unreadableclassname'
    else:
     nb=read('HUD-String-class-name-'+hex(objectClass),np,96);ci['name']=nb.split(b'\0')[0].decode('utf-8',errors='replace')
    classes[objectClass]=ci
   ci=classes[objectClass];row['className']=ci.get('name')
   if ci.get('name')!='String':row['stopped']='classnotexactString'
   elif not spanReadable(ptr,12):row['stopped']='unreadableStringheader'
   else:
    sh=read('HUD-literal-'+hex(r)+'-String-header',ptr,12);length=i(sh,8);row['length']=length
    if not 0<=length<=256:row['stopped']='lengthoutsidecapturebound'
    elif length and not spanReadable(ptr+12,length*2):row['stopped']='unreadablecharspan'
    else:
     parts=[]
     for offset in range(0,length*2,256):parts.append(read('HUD-literal-'+hex(r)+'-chars-'+str(offset),ptr+12+offset,min(256,length*2-offset)))
     payload=b''.join(parts);row.update(value=payload.decode('utf-16le'),charsRawHex=payload.hex(),charsSHA256=sha(payload))
 strings.append(row)
literalInfo.update(strings=strings,classes=list(classes.values()),qualification='Five source-consumed compactmanagedStringliterals afterexactClassnameStringadmission, length<=256 andchars+c. Namespace/layoutfieldsbeyondcnamehelpernotfollowed; no HUD rendering/selectionhistoryclaim.')

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only current paused anchor and five exact IL HUD literal usage cells, raw values only. No target calls/hooks/writes/UI.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),ilLiteralSlots=literalInfo,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items() if k!='receipts'},indent=2))
