#!/usr/bin/env python3
"""Passively capture exact native AGE template property order from initialized metadata.
No target invocation, ptrace, writes, UI input or process lifecycle changes.
Requires a retained native registry-map snapshot and the same authorized PID.
"""
import argparse,concurrent.futures,hashlib,json,struct,subprocess,sys
from pathlib import Path
from decode_age_actions import namehash
p=argparse.ArgumentParser();p.add_argument('--registry-map',type=Path,required=True);p.add_argument('--program-graph',type=Path,required=True);p.add_argument('--adb',type=Path,required=True);p.add_argument('--serial',required=True);p.add_argument('--package',required=True);p.add_argument('--pid',type=int,required=True);p.add_argument('--output-directory',type=Path,required=True);a=p.parse_args();a.output_directory.mkdir(parents=True,exist_ok=True);base=[sys.executable,str(Path(__file__).with_name('read_android_process_bytes.py')),'--adb',str(a.adb),'--serial',a.serial,'--package',a.package,'--pid',str(a.pid)];mask=0x00ffffffffffffff

def read(addr,n):
 assert addr>0 and 0<n<=65536
 f=a.output_directory/(f'{addr:x}-{n}.bin');receipt=f.with_suffix('.bin.json')
 if f.is_file() and receipt.is_file():
  b=f.read_bytes();j=json.loads(receipt.read_text());assert j['pid']==a.pid and j['package']==a.package and j['serial']==a.serial and j['address']==hex(addr) and j['length']==n and j['sha256']==hashlib.sha256(b).hexdigest();return b
 subprocess.run(base+['--address',hex(addr),'--length',str(n),'--output',str(f)],check=True,stdout=subprocess.DEVNULL);return f.read_bytes()
def batch(jobs):
 with concurrent.futures.ThreadPoolExecutor(max_workers=4)as pool:return dict(zip(jobs,pool.map(lambda x:read(*x),jobs)))
def cppstring_parts(b,off):
 n,flags=struct.unpack_from('<II',b,off);assert n<=1024
 if not n:return ''
 if flags<2:assert n<=8;return b[off+8:off+8+n].decode('utf8')
 return (struct.unpack_from('<Q',b,off+8)[0]&mask,n)
registry=a.registry_map.read_bytes();assert len(registry)%16==0;byhash={};byaddress={}
for o in range(0,len(registry),16):
 k,unused,v=struct.unpack_from('<IIQ',registry,o)
 if v:byhash[k]=v&mask;byaddress[v&mask]=k
programs=json.loads(a.program_graph.read_text())['programs'];hashes=sorted({int(t['typeHash'],16)for x in programs for t in x['program']['tracks']});jobs=[(byhash[h],32)for h in hashes];headers=batch(jobs);jobs=sorted({q for b in headers.values()if isinstance(q:=cppstring_parts(b,8),tuple)});strings=batch(jobs)if jobs else {}
def string(b,o):v=cppstring_parts(b,o);return strings[v].decode('utf8')if isinstance(v,tuple)else v
classes=[]
for h in hashes:
 addr=byhash[h];name=string(headers[addr,32],8);assert name.startswith('AGE::') and namehash(name)==h;template='AGETemplate::'+name[5:];th=namehash(template);assert th in byhash;classes.append({'eventTypeHash':hex(h),'eventClass':name,'eventDescriptorPointer':hex(addr),'templateClass':template,'templateTypeHash':hex(th),'templateDescriptorPointer':hex(byhash[th])})
print(json.dumps({'stage':'class names','selectedClasses':len(classes)}),flush=True)
jobs=[(int(x['templateDescriptorPointer'],16),224)for x in classes];templates=batch(jobs);jobs=sorted({q for b in templates.values()if isinstance(q:=cppstring_parts(b,8),tuple)});strings.update(batch(jobs)if jobs else {})
arrays={}
for x in classes:
 b=templates[int(x['templateDescriptorPointer'],16),224];assert string(b,8)==x['templateClass'];ptr=struct.unpack_from('<Q',b,0xb0)[0]&mask;n=struct.unpack_from('<I',b,0xcc)[0];assert 0<=n<=256,(x['templateClass'],n);x['propertyCount']=n;arrays[x['templateClass']]=(ptr,n*8)
rawarrays=batch(sorted(q for q in set(arrays.values())if q[1]));rawarrays.update({q:b''for q in set(arrays.values())if not q[1]});members={}
for x in classes:
 arr=rawarrays[arrays[x['templateClass']]];pointers=[q&mask for q in struct.unpack('<'+'Q'*x['propertyCount'],arr)];members[x['templateClass']]=pointers
jobs=sorted({(q,96)for qs in members.values()for q in qs});memberheaders=batch(jobs);jobs=sorted({q for b in memberheaders.values()if isinstance(q:=cppstring_parts(b,16),tuple)});strings.update(batch(jobs)if jobs else {})
print(json.dumps({'stage':'members','uniqueMembers':len(memberheaders),'classes':len(classes)}),flush=True)
typeptrs=sorted({struct.unpack_from('<Q',b,64)[0]&mask for b in memberheaders.values()if struct.unpack_from('<Q',b,64)[0]});types=batch([(q,96)for q in typeptrs]);typeclasses={}
for (ptr,n),b in types.items():
 candidate=struct.unpack_from('<Q',b,40)[0]&mask
 if candidate:typeclasses[ptr]=candidate
classjobs=sorted({(q,32)for q in typeclasses.values()});typeclassheaders=batch(classjobs)
classstrings=sorted({q for b in typeclassheaders.values()if isinstance(q:=cppstring_parts(b,8),tuple)});strings.update(batch(classstrings)if classstrings else {})
typenames={}
for ptr,cp in typeclasses.items():
 b=typeclassheaders[cp,32];name=string(b,8);h=struct.unpack_from('<I',b,24)[0];assert namehash(name)==h,(name,hex(h),hex(namehash(name)));typenames[ptr]={'nativeValueTypeName':name,'nativeValueTypeHash':hex(h),'nativeValueTypeDescriptorPointer':hex(cp)}

for x in classes:
 props=[]
 for index,ptr in enumerate(members[x['templateClass']]):
  b=memberheaders[ptr,96];props.append({'propertyIndex':index,'name':string(b,16),'memberPointer':hex(ptr),'ownerDescriptorPointer':hex(struct.unpack_from('<Q',b,8)[0]&mask),'memberTypeInfoPointer':hex(struct.unpack_from('<Q',b,64)[0]&mask),'nativeFieldOffset':struct.unpack_from('<i',b,76)[0],'flagsRaw':hex(struct.unpack_from('<I',b,32)[0])})
 for prop in props:prop.update(typenames.get(int(prop['memberTypeInfoPointer'],16),{}))
 x['properties']=props
out={'authority':'Passive native reflection tables reached by opcode250 handler; exact emitted member order','registryMapSha256':hashlib.sha256(registry).hexdigest(),'sourceProgramGraphSha256':hashlib.sha256(a.program_graph.read_bytes()).hexdigest(),'classes':classes,'captureDirectory':str(a.output_directory.resolve()),'limits':['Same selected PID/lifetime as the retained registry map is required.','Reads are not an atomic snapshot.','Native value-type labels follow the member TypeInfo associated-class pointer; omitted defaults and execution algorithms are not inferred.','No target functions were invoked.']};f=a.output_directory/'schemas.json';f.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'output':str(f),'classes':len(classes),'properties':sum(x['propertyCount']for x in classes),'uniqueTypeInfoRecords':len(types)}))
