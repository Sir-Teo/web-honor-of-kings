#!/usr/bin/env python3
"""Fresh source-only NavMesh consumer/constant receipts; no target execution."""
from pathlib import Path
import argparse,hashlib,json,subprocess,sys
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--prefix',required=True);a=p.parse_args();assert a.prefix.replace('-','').isalnum()
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/native-navigation';out.mkdir(exist_ok=True);assert not any(out.glob(a.prefix+'*'));adb=str(ref/'android-runtime/sdk/platform-tools/adb');base=0x72faec6000;rows=[]
def maps(label):
 z=subprocess.check_output([adb,'-s','emulator-5554','shell','su','0','cat','/proc/3236/maps'],text=True);assert any(x.startswith(f'{base:x}-')and x.endswith('/libGameCore.so')for x in z.splitlines());(out/(a.prefix+'-'+label+'.maps')).write_text(z)
def r(rv,n,label):
 f=out/(a.prefix+'-'+label+'.bin');subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',adb,'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(base+rv),'--length',str(n),'--output',str(f)],check=True,stdout=subprocess.DEVNULL);b=f.read_bytes();j=json.loads(f.with_suffix('.bin.json').read_text());assert hashlib.sha256(b).hexdigest()==j['sha256'];rows.append({'label':label,'rva':hex(rv),'receipt':j});return b
maps('before');file=ref/'recovered/gamecore-live-executable/libGameCore-live-code.so'
with file.open('rb')as f:
 e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD']
 for label,rv,n in [('navmesh-dom-parser',0x35f6e88,0xb94),('navmesh-constructor',0x35f7e8c,0x40),('height-query-selection',0x35b3e24,0x100),('snavmesh-query-bounds',0x3df9d84,0x5c)]:
  b=r(rv,n,label);s=next(x for x in ss if x['p_vaddr']<=rv<rv+n<=x['p_vaddr']+x['p_filesz']);f.seek(s['p_offset']+rv-s['p_vaddr']);assert b==f.read(n);assert r(rv,n,label+'-end')==b
for label,rv,n,expected in [('layerFlags-name',0x10e57fc,8,b'layerFla'),('validForAll-name',0x10434fc,8,b'validFor'),('extraNavMesh-name',0x104faa3,8,b'extraNav'),('wallNavMesh-name',0x10a29d1,8,b'wallNavM')]:
 b=r(rv,n,label);assert b==expected,(label,b);assert r(rv,n,label+'-end')==b
maps('after');f=out/(a.prefix+'-summary.json');f.write_text(json.dumps({'authority':'Source-only bounded passive source code/literal equality; no native calls/writes/hooks/UI','rows':rows},indent=2)+'\n');print(f)
