#!/usr/bin/env python3
"""Bounded passive reads from the existing reference process, never stale PIDs."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys,datetime
p=argparse.ArgumentParser();p.add_argument('--serial',default='emulator-5554');p.add_argument('--output-directory',type=Path,required=True);a=p.parse_args()
REF=Path('/Users/teodev/Developer/hok-reference');ADB=REF/'android-runtime/sdk/platform-tools/adb'
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
sha=lambda b:hashlib.sha256(b).hexdigest();package='com.levelinfinite.sgameGlobal.midaspay'
def adb(*args):return subprocess.check_output([str(ADB),'-s',a.serial,*args],stderr=subprocess.PIPE)
assert adb('get-state').strip()==b'device'
pid=adb('shell','pidof',package).decode().strip();assert pid.isdigit(),pid
before=adb('exec-out','su','0','cat',f'/proc/{pid}/maps');mappings=[]
for line in before.decode().splitlines():
 parts=line.split();lo,hi=[int(v,16)for v in parts[0].split('-')];mappings.append(dict(start=lo,end=hi,permissions=parts[1],offset=int(parts[2],16),line=line))
module=[r for r in mappings if '/app_libs/libGameCore.so' in r['line']];base=next(r['start']for r in module if r['offset']==0)
assert len(module)>=4 and all(r['start']>=base for r in module)
rows=[];used=[];mask=0xffffffffffffff
def read(name,address,length):
 region=next(r for r in mappings if r['start']<=address and address+length<=r['end'] and r['permissions'][0]=='r')
 raw=adb('exec-out','su','0','dd',f'if=/proc/{pid}/mem','bs=1',f'skip={address}',f'count={length}','status=none');assert len(raw)==length,(name,len(raw),length)
 rows.append((name,raw));used.append((name,address,length,region['line']));return raw
def q(raw,offset=0):return struct.unpack_from('<Q',raw,offset)[0]&mask
for name,rva,length in [('initial-recovery-source',0x2389050,128),('completed-recovery-source',0x23893f0,128),('forward-query-source',0x237fe1c,64)]:assert read(name,base+rva,length)==data(rva,length),(name,'source byte mismatch')
radii=read('recovery-radii',base+0x4c01878,8);values=struct.unpack('<2i',radii);assert all(0<=n<=100000 for n in values),values
owner=q(read('physics-owner',base+0x4d6d438,8));handle=read('physics-static-members-handle',owner+0xa0,16);obj=q(handle);assert obj
header=read('physics-static-members',obj,32);assert struct.unpack_from('<I',header,12)[0]==struct.unpack_from('<I',handle,8)[0]
scalars=struct.unpack_from('<4i',header,16);assert scalars==(4000,2000,4000,2000),scalars
for name,address,length,_ in list(used):assert read(name+'-end',address,length)==dict(rows)[name],(name,'changed bytes')
after=adb('exec-out','su','0','cat',f'/proc/{pid}/maps');assert adb('shell','pidof',package).decode().strip()==pid
afterLines=set(after.decode().splitlines());assert all(region in afterLines for _,_,_,region in used)
assert not a.output_directory.exists(),'New capture directory required';a.output_directory.mkdir(parents=True)
receipts=[]
for name,raw in rows:
 path=a.output_directory/(name+'.bin');path.write_bytes(raw);receipts.append(dict(name=name,path=str(path.resolve()),bytes=len(raw),sha256=sha(raw)))
(a.output_directory/'maps-before.txt').write_bytes(before);(a.output_directory/'maps-after.txt').write_bytes(after)
report=dict(schemaVersion=1,authority='Passive procfs reads of the currently resolved existing target process in an isolated restored reference AVD. No app function, hook, process memory write or UI input.',
 timeUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),serial=a.serial,package=package,pid=int(pid),base=hex(base),
 recovery=dict(rva='0x4c01878',radiusA=values[0],radiusB=values[1]),physicsStaticMembers=dict(pointer=hex(obj),generation=struct.unpack_from('<I',header,12)[0],extensionRatio=scalars[0],extensionCap=scalars[1],optimizedRatio=scalars[2],optimizedCap=scalars[3]),
 usedMappingsStable=True,allUsedBytesStable=True,completeMapsEqual=before==after,mapsBeforeSha256=sha(before),mapsAfterSha256=sha(after),receipts=receipts,
 limits=['This is a restored reference VM snapshot; module code and initialized scalar owner are checked, but no fresh game input or active Flash slot is observed.','Reads are sequential, not an atomic snapshot; every used byte and mapping was reread.','Source ABI matches the three used native code ranges only; no universal module or resource-version equality is inferred.'],
 collector=dict(path='tools/extraction/capture_native_flash_recovery_radii.py',sha256=sha(Path(__file__).read_bytes())))
(a.output_directory/'capture.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(dict(path=str(a.output_directory/'capture.json'),pid=int(pid),base=hex(base),radii=values,physicsScalars=scalars,usedStable=True)))
