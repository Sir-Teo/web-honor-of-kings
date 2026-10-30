#!/usr/bin/env python3
"""Read only two source-selected existing navigation descriptors and finite members.
No registry/heap scan, target call/write/hook/UI, or gameplay state assumption.
"""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
from elftools.elf.elffile import ELFFile
ap=argparse.ArgumentParser();ap.add_argument('--prefix',required=True);a=ap.parse_args();assert a.prefix.replace('-','').isalnum()
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/native-navigation';out.mkdir(exist_ok=True);assert not any(out.glob(a.prefix+'*'));base=0x72faec6000;mask=0xffffffffffffff;receipts=[]
adb=str(ref/'android-runtime/sdk/platform-tools/adb');maps=subprocess.check_output([adb,'-s','emulator-5554','shell','su','0','cat','/proc/3236/maps'],text=True);assert any(x.startswith(f'{base:x}-')and x.endswith('/libGameCore.so')for x in maps.splitlines());(out/(a.prefix+'-maps.txt')).write_text(maps)
def r(addr,n,name):
 assert addr and 0<n<=4096
 p=out/(a.prefix+'-'+name+'.bin');subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',adb,'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(addr),'--length',str(n),'--output',str(p)],check=True,stdout=subprocess.DEVNULL);b=p.read_bytes();j=json.loads(p.with_suffix('.bin.json').read_text());assert hashlib.sha256(b).hexdigest()==j['sha256'];receipts.append(j);return b
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&mask
w=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def string(b,o,label):
 n,flags=struct.unpack_from('<II',b,o);assert n<=256
 if not n:return ''
 return(b[o+8:o+8+n]if flags<2 else r(q(b,o+8),n,label)).decode()
image=ref/'recovered/gamecore-live-executable/libGameCore-live-code.so';code=[]
with image.open('rb')as f:
 e=ELFFile(f);segments=[dict(x.header)for x in e.iter_segments()if x['p_type']=='PT_LOAD']
 for name,rv,n in [('snavmesh-descriptor-getter',0x3df6dcc,0x9c),('navmesh-descriptor-getter',0x35f6614,0x70)]:
  b=r(base+rv,n,name);s=next(s for s in segments if s['p_vaddr']<=rv<rv+n<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+rv-s['p_vaddr']);assert b==f.read(n);code.append({'rva':hex(rv),'length':n,'sha256':hashlib.sha256(b).hexdigest()})
rows=[]
for label,cell,expected in [('snavmesh',0x4c017e0,'Physics::SNavMesh'),('navmesh',0x4d6c028,'NavMesh')]:
 cb=r(base+cell,8,label+'-cell');ptr=q(cb);assert ptr;h=r(ptr,0x168,label+'-descriptor');actual=string(h,8,label+'-name');assert actual==expected,(actual,expected);count=w(h,0xcc);assert count<=64;array=q(h,0xb0);ab=r(array,count*8,label+'-members')if count else b'';fields=[]
 for i in range(count):
  mp=q(ab,i*8);mh=r(mp,96,label+'-member-'+str(i));nm=string(mh,16,label+'-member-name-'+str(i));fields.append({'name':nm,'offset':struct.unpack_from('<i',mh,76)[0],'member':hex(mp),'owner':hex(q(mh,8)),'typeInfo':hex(q(mh,64)),'flags':hex(w(mh,32))})
 assert r(base+cell,8,label+'-cell-end')==cb and r(ptr,0x168,label+'-descriptor-end')==h
 rows.append({'name':actual,'descriptor':hex(ptr),'fields':fields})
result={'authority':'Source getter-selected passive existing class descriptors; no target calls/writes/hooks/UI/heap scan','pid':3236,'loadBias':hex(base),'sourceCode':code,'schemas':rows,'receipts':receipts,'limits':['Metadata schema observation does not establish installed scene instances, native load execution or active query flags.']};(out/(a.prefix+'-summary.json')).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
