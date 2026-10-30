#!/usr/bin/env python3
"""Passively retain executable PT_LOAD bytes; derive an ELF copy outside the web repo.
The output is a non-atomic code snapshot, not a complete process or heap dump.
"""
import argparse,concurrent.futures,datetime,hashlib,json,struct,subprocess,sys
from pathlib import Path
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--adb',type=Path,required=True);p.add_argument('--serial',required=True);p.add_argument('--package',required=True);p.add_argument('--pid',type=int,required=True);p.add_argument('--load-bias',type=lambda x:int(x,0),required=True);p.add_argument('--module-name',required=True);p.add_argument('--output-directory',type=Path,required=True);a=p.parse_args();a.output_directory.mkdir(parents=True,exist_ok=True);sha=lambda x:hashlib.sha256(x).hexdigest();adb=[str(a.adb),'-s',a.serial]
assert str(a.pid)in subprocess.check_output(adb+['shell','pidof',a.package],text=True).split()
def maps():return subprocess.check_output(adb+['shell','su','0','cat',f'/proc/{a.pid}/maps'])
before=maps();(a.output_directory/'maps-before.txt').write_bytes(before);selected=[]
for line in before.decode().splitlines():
 q=line.split()
 if q[-1].endswith('/'+a.module_name):
  lo,hi=[int(x,16)for x in q[0].split('-')];selected.append((lo,hi,q[1],int(q[2],16),line))
assert selected and any(lo==a.load_bias and off==0 for lo,hi,flags,off,line in selected)
source=a.source.read_bytes();segments=[]
with a.source.open('rb')as f:
 for i,s in enumerate(ELFFile(f).iter_segments()):
  if s['p_type']=='PT_LOAD'and s['p_flags']&1:
   lo=a.load_bias+s['p_vaddr'];hi=lo+s['p_filesz'];assert any(x<=lo and hi<=y and 'x'in flags for x,y,flags,off,line in selected),(hex(lo),hex(hi))
   segments.append({'programHeaderIndex':i,'rva':s['p_vaddr'],'fileOffset':s['p_offset'],'length':s['p_filesz']})
jobs=[]
for s in segments:
 for off in range(0,s['length'],1048576):jobs.append((s,off,min(1048576,s['length']-off)))
def capture(job):
 s,off,n=job;addr=a.load_bias+s['rva']+off;f=a.output_directory/f'code-rva-{s["rva"]+off:x}-{n}.bin';receipt=f.with_suffix('.bin.json')
 if f.exists()and receipt.exists():
  b=f.read_bytes();r=json.loads(receipt.read_text());assert r['pid']==a.pid and r['package']==a.package and r['serial']==a.serial and r['address']==hex(addr)and r['length']==n and r['sha256']==sha(b)
 else:
  subprocess.run([sys.executable,str(Path(__file__).with_name('read_android_process_bytes.py')),'--adb',str(a.adb),'--serial',a.serial,'--package',a.package,'--pid',str(a.pid),'--address',hex(addr),'--length',str(n),'--output',str(f)],check=True,stdout=subprocess.DEVNULL);b=f.read_bytes();r=json.loads(receipt.read_text())
 return s['fileOffset']+off,b,{'rva':hex(s['rva']+off),'fileOffset':s['fileOffset']+off,'receipt':r,'sourceSliceSha256':sha(source[s['fileOffset']+off:s['fileOffset']+off+n]),'changedBytesFromSource':sum(x!=y for x,y in zip(b,source[s['fileOffset']+off:s['fileOffset']+off+n]))}
with concurrent.futures.ThreadPoolExecutor(max_workers=4)as pool:parts=list(pool.map(capture,jobs))
derived=bytearray(source)
for off,b,r in parts:derived[off:off+len(b)]=b
out=a.output_directory/'libGameCore-live-code.so';out.write_bytes(derived);after=maps();(a.output_directory/'maps-after.txt').write_bytes(after);assert [x for x in before.decode().splitlines()if x.split()[-1].endswith('/'+a.module_name)]==[x for x in after.decode().splitlines()if x.split()[-1].endswith('/'+a.module_name)],'Selected executable module mappings changed during capture'
ledger={'authority':'Passive existing-process executable-image reads only; no target invocation, writes, UI or process lifecycle changes','pid':a.pid,'package':a.package,'serial':a.serial,'loadBias':hex(a.load_bias),'sourceElf':str(a.source.resolve()),'sourceSha256':sha(source),'derivedElf':str(out.resolve()),'derivedSha256':sha(derived),'mapsBeforeSha256':sha(before),'mapsAfterSha256':sha(after),'completeMapsIdentical':before==after,'selectedModuleMapsIdentical':True,'selectedModuleMappings':[x[-1]for x in selected],'segments':segments,'chunks':[r for off,b,r in parts],'capturedExecutableBytes':sum(len(b)for off,b,r in parts),'changedExecutableBytesFromSource':sum(r['changedBytesFromSource']for off,b,r in parts),'captureReceiptTimeRangeUtc':[min(r['receipt']['timeUtc']for off,b,r in parts),max(r['receipt']['timeUtc']for off,b,r in parts)],'mappingObservationTimeUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'mappingObservationQualification':'Mapping checks occur during this generator run. Cached chunk receipts may predate these checks; inspect individual receipt times.','limits':['Sequential and parallel chunk reads are not an atomic snapshot. Executable bytes may change during capture.','Only executable PT_LOAD file-backed bytes are replaced in the derived ELF. Other segments remain source ELF bytes and may be encrypted, unrelocated or inconsistent with runtime.','Runtime-only mappings, data, heap, managed state and anonymous JIT pages are excluded.','Matching memory mappings do not prove an active battle or executed coverage.']};(a.output_directory/'manifest.json').write_text(json.dumps(ledger,indent=2)+'\n');print(json.dumps({'derivedElf':str(out),'executableBytes':ledger['capturedExecutableBytes'],'chunks':len(parts),'sha256':ledger['derivedSha256']}))
