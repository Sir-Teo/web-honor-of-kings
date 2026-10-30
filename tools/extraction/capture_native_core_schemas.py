#!/usr/bin/env python3
"""Read selected existing native class/member descriptors without invoking code."""
import argparse,concurrent.futures,hashlib,json,struct,subprocess,sys
from pathlib import Path
from decode_age_actions import namehash
p=argparse.ArgumentParser();p.add_argument('--registry-map',type=Path,required=True);p.add_argument('--class-name',action='append',required=True);p.add_argument('--names-only',action='store_true');p.add_argument('--adb',required=True);p.add_argument('--serial',required=True);p.add_argument('--package',required=True);p.add_argument('--pid',type=int,required=True);p.add_argument('--output-directory',type=Path,required=True);a=p.parse_args();a.output_directory.mkdir(exist_ok=True,parents=True);mask=0x00ffffffffffffff;base=[sys.executable,str(Path(__file__).with_name('read_android_process_bytes.py')),'--adb',a.adb,'--serial',a.serial,'--package',a.package,'--pid',str(a.pid)]
def read(addr,n):
 assert addr>0 and 0<n<=65536
 f=a.output_directory/f'{addr:x}-{n}.bin';r=f.with_suffix('.bin.json')
 if f.exists()and r.exists():
  b=f.read_bytes();j=json.loads(r.read_text());assert j['pid']==a.pid and j['address']==hex(addr)and j['length']==n and hashlib.sha256(b).hexdigest()==j['sha256'];return b
 subprocess.run(base+['--address',hex(addr),'--length',str(n),'--output',str(f)],check=True,stdout=subprocess.DEVNULL);return f.read_bytes()
def batch(jobs):
 with concurrent.futures.ThreadPoolExecutor(max_workers=4)as pool:return dict(zip(jobs,pool.map(lambda j:read(*j),jobs)))
def string(b,o):
 n,flags=struct.unpack_from('<II',b,o);assert n<=1024
 if not n:return ''
 if flags<2:assert n<=8;return b[o+8:o+8+n].decode()
 return read(struct.unpack_from('<Q',b,o+8)[0]&mask,n).decode()
registry=a.registry_map.read_bytes();table={struct.unpack_from('<I',registry,o)[0]:struct.unpack_from('<Q',registry,o+8)[0]&mask for o in range(0,len(registry),16)};classes=[]
for name in a.class_name:
 h=namehash(name);ptr=table[h];b=read(ptr,224);assert string(b,8)==name and struct.unpack_from('<I',b,24)[0]==h;n=struct.unpack_from('<I',b,0xcc)[0];assert n<=512;array=struct.unpack_from('<Q',b,0xb0)[0]&mask;raw=read(array,n*8)if n else b'';members=[v&mask for v in struct.unpack('<'+'Q'*n,raw)];headers=batch([(m,96)for m in members]);fields=[]
 for m in members:
  d=headers[m,96];typeptr=struct.unpack_from('<Q',d,64)[0]&mask;typename=None
  if typeptr and not a.names_only:
   t=read(typeptr,96);classptr=struct.unpack_from('<Q',t,40)[0]&mask
   if classptr:typename=string(read(classptr,32),8)
  fields.append({'name':string(d,16),'memberPointer':hex(m),'ownerDescriptorPointer':hex(struct.unpack_from('<Q',d,8)[0]&mask),'nativeFieldOffset':struct.unpack_from('<i',d,76)[0],'typeInfoPointer':hex(typeptr),'nativeValueTypeName':typename,'flagsRaw':hex(struct.unpack_from('<I',d,32)[0])})
 classes.append({'name':name,'typeHash':hex(h),'descriptorPointer':hex(ptr),'memberCount':n,'members':fields})
result={'authority':'Passive native reflection class descriptors; no target calls','registryMapSha256':hashlib.sha256(registry).hexdigest(),'classes':classes,'captureDirectory':str(a.output_directory.resolve()),'limits':['Descriptors reflect registered fields only; runtime-only/private fields may be omitted.','Pointers are specific to retained PID/lifetime; reads are not atomic.']};(a.output_directory/'schemas.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps([{c['name']:c['memberCount']}for c in classes]))
