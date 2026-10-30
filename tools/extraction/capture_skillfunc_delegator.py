#!/usr/bin/env python3
"""Passively read bounded registered SkillFunc method/attribute records."""
import argparse,concurrent.futures,hashlib,json,struct,subprocess,sys
from pathlib import Path
from decode_age_actions import namehash
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);p.add_argument('--class-name',required=True);p.add_argument('--output-directory',type=Path,required=True);a=p.parse_args();a.output_directory.mkdir(exist_ok=True,parents=True);mask=0x00ffffffffffffff
base=[sys.executable,str(Path(__file__).with_name('read_android_process_bytes.py')),'--adb',str(a.reference/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236']
def read(addr,n):
 assert addr and 0<n<=65536;f=a.output_directory/f'{addr:x}-{n}.bin';j=f.with_suffix('.bin.json')
 if not(f.exists()and j.exists()):subprocess.run(base+['--address',hex(addr),'--length',str(n),'--output',str(f)],check=True,stdout=subprocess.DEVNULL)
 b=f.read_bytes();r=json.loads(j.read_text());assert r['address']==hex(addr)and len(b)==r['length']==n and hashlib.sha256(b).hexdigest()==r['sha256'];return b
b=(a.reference/'android-runtime/age-native-class-registry-map.bin').read_bytes();reg={struct.unpack_from('<I',b,o)[0]:struct.unpack_from('<Q',b,o+8)[0]&mask for o in range(0,len(b),16)};ptr=reg[namehash(a.class_name)];desc=read(ptr,384);assert struct.unpack_from('<I',desc,24)[0]==namehash(a.class_name);array=struct.unpack_from('<Q',desc,240)[0]&mask;n=struct.unpack_from('<I',desc,268)[0];assert n<=512;methods=[x&mask for x in struct.unpack('<'+'Q'*n,read(array,n*8))]
with concurrent.futures.ThreadPoolExecutor(max_workers=4)as pool:bs=list(pool.map(lambda p:read(p,128),methods))
attrs=[struct.unpack_from('<Q',b,36)[0]&mask for b in bs];assert all(attrs)
with concurrent.futures.ThreadPoolExecutor(max_workers=4)as pool:ab=list(pool.map(lambda p:read(p,16),attrs))
rows=[]
for i,(mp,b,ap,attr)in enumerate(zip(methods,bs,attrs,ab)):
 assert struct.unpack_from('<I',attr,8)[0]==1
 rows.append({'methodIndex':i,'descriptor':hex(mp),'attribute':hex(ap),'functionType':struct.unpack_from('<I',attr,12)[0],'callback':hex(struct.unpack_from('<Q',b,104)[0]),'callbackRva':hex(struct.unpack_from('<Q',b,104)[0]-0x72faec6000)})
out={'authority':'Passive registered native method/attribute records; no target invocation','className':a.class_name,'classDescriptor':hex(ptr),'methodCount':n,'methods':rows,'captureDirectory':str(a.output_directory.resolve())};(a.output_directory/'methods.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'methods':n,'function55':[r for r in rows if r['functionType']==55]}))
