#!/usr/bin/env python3
"""Bounded passive source-selected primary key0 mesh/node arrays; no native calls."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
from elftools.elf.elffile import ELFFile
ap=argparse.ArgumentParser();ap.add_argument('--prefix',required=True);ap.add_argument('--pid',type=int,required=True);ap.add_argument('--gamecore-bias',type=lambda s:int(s,0),required=True);ap.add_argument('--expected-root',type=lambda s:int(s,0),required=True);ap.add_argument('--expected-host',type=lambda s:int(s,0),required=True);ap.add_argument('--expected-generation',type=int,required=True);ap.add_argument('--expected-hero',type=int,required=True);a=ap.parse_args();assert a.prefix.replace('-','').isalnum()
repo=Path(__file__).resolve().parents[2];rec=Path('/Users/teodev/Developer/hok-reference/recovered');out=rec/'native-navigation';out.mkdir(exist_ok=True);assert not any(out.glob(a.prefix+'*'));adb='/Users/teodev/Developer/hok-reference/android-runtime/sdk/platform-tools/adb';gc=a.gamecore_bias;receipts=[];q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0xffffffffffffff;w=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def r(addr,n,label):
 assert addr>0x100000000 and 0<n<=1048576;p=out/(a.prefix+'-'+label+'.bin');subprocess.run([sys.executable,str(repo/'tools/extraction/read_android_process_bytes.py'),'--adb',adb,'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(a.pid),'--address',hex(addr),'--length',str(n),'--output',str(p)],check=True,stdout=subprocess.DEVNULL);b=p.read_bytes();j=json.loads(p.with_suffix('.bin.json').read_text());assert len(b)==n and hashlib.sha256(b).hexdigest()==j['sha256'];receipts.append(j);return b
maps=subprocess.check_output([adb,'-s','emulator-5554','exec-out',f'su 0 cat /proc/{a.pid}/maps']);(out/(a.prefix+'-maps')).write_bytes(maps)
with (rec/'gamecore-live-executable/libGameCore-live-code.so').open('rb')as f:
 e=ELFFile(f)
 for rv,n in [(0x23878c0,0x80),(0x35bbe4c,0x64),(0x4346f1c,0x114)]:
  seg=next(x for x in e.iter_segments()if x['p_type']=='PT_LOAD'and x['p_vaddr']<=rv<rv+n<=x['p_vaddr']+x['p_filesz']);f.seek(seg['p_offset']+rv-seg['p_vaddr']);expected=f.read(n);assert r(gc+rv,n,'source-code-'+hex(rv))==expected
rootcell=r(gc+0x4c00f50,8,'rootcell');assert q(rootcell)==a.expected_root
root=a.expected_root;rh=r(root+0x2c8,8,'root-context');ctx=q(rh);player=q(r(ctx+0xa8,8,'player-cell'));hosth=r(player+0xe0,16,'host-handle');assert q(hosth)==a.expected_host and w(hosth,8)==a.expected_generation
hh=r(a.expected_host,0x310,'host-head');assert w(hh,12)==a.expected_generation and w(hh,0x50)==a.expected_hero
world=q(r(root+0x280,8,'world-cell'));navh=r(world+0x70,24,'navigation-handle');nav=q(navh);nb=r(nav,0xe0,'navigation-head');assert nb[12:16]==navh[8:12] and w(nb,0x74)==0
entity=q(hh,0x2f0);eb=r(entity,0x1f0,'entity');assert eb[12:16]==hh[0x2f8:0x2fc] and eb[0xe4]==eb[0xe7]==0 and eb[0xf4]==1
primary=q(nb,0x10);ph=r(primary,0x30,'primary-head');assert ph[12:16]==nb[0x18:0x1c];n=w(ph,0x2c);assert 0<n<=16
entries=r(q(ph,0x10),n*32,'primary-entries');matches=[entries[i:i+32]for i in range(0,len(entries),32)if w(entries,i)==0];assert len(matches)==1;mh=matches[0][8:32];mesh=q(mh);mb=r(mesh,0x208,'mesh-head');assert mb[12:16]==mh[8:12]
arrays={}
for name,off,stride in [('vertices',0x10,12),('indices',0x30,4),('nodes',0x158,68)]:
 count=w(mb,off+0x1c);assert 0<count<=20000;assert count*stride<=1048576;data=r(q(mb,off),count*stride,name);arrays[name]={'address':hex(q(mb,off)),'count':count,'stride':stride,'sha256':hashlib.sha256(data).hexdigest()}
assert arrays['nodes']['count']*3==arrays['indices']['count']
for name,off,stride in [('vertices',0x10,12),('indices',0x30,4),('nodes',0x158,68)]:
 data=r(q(mb,off),arrays[name]['count']*stride,name+'-end');assert hashlib.sha256(data).hexdigest()==arrays[name]['sha256']
headerRechecks=[]
for obj,old,label in [(mesh,mb,'mesh-head'),(primary,ph,'primary-head'),(nav,nb,'navigation-head')]:
 end=r(obj,len(old),label+'-end');assert end[:8]==old[:8]and end[12:]==old[12:];headerRechecks.append({'label':label,'onlyReferenceCount8MayDiffer':True,'referenceCountBefore':w(old,8),'referenceCountAfter':w(end,8)})
assert r(gc+0x4c00f50,8,'rootcell-end')==rootcell and r(player+0xe0,16,'host-handle-end')==hosth
result={'authority':'Bounded passive typed primary key0 arrays with end-rereads; no query/target call or atomic execution observation','pid':a.pid,'gameCoreBias':hex(gc),'root':hex(root),'host':hex(a.expected_host),'hero':a.expected_hero,'generation':a.expected_generation,'world':hex(world),'navigation':hex(nav),'primary':hex(primary),'mesh':hex(mesh),'meshGeneration':w(mh,8),'includeMask':w(eb,0x1e0),'regionMask':w(eb,0x1e8),'meshFrame':mb[0x1f8],'meshLocalFlag':mb[0x1f9],'arrays':arrays,'headerRechecks':headerRechecks,'receipts':receipts,'mapsSha256':hashlib.sha256(maps).hexdigest(),'limits':['Solo Practice current source identity, not plain-PvP selection or query result.','Non-atomic reads; used bytes compare equal at endpoints.']};(out/(a.prefix+'-summary.json')).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='receipts'}))
