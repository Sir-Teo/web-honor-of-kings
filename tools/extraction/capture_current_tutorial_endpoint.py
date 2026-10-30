#!/usr/bin/env python3
"""Resolve the current tutorial host through retained source-backed handles.
Passive bounded procfs reads only. No target calls, writes, input or lifecycle changes.
"""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
p=argparse.ArgumentParser();p.add_argument('--label',required=True);p.add_argument('--expected-hero',type=int,required=True);p.add_argument('--pid',type=int,default=3236);a=p.parse_args()
assert a.label.replace('-','').isalnum() and a.pid>0
ref=Path('/Users/teodev/Developer/hok-reference');outdir=ref/'recovered/current-tutorial';outdir.mkdir(parents=True,exist_ok=True)
adb=ref/'android-runtime/sdk/platform-tools/adb';package='com.levelinfinite.sgameGlobal.midaspay';base=0x72faec6000;captures=[]
maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat',f'/proc/{a.pid}/maps'],text=True)
assert any(line.startswith(f'{base:x}-')and line.endswith('/libGameCore.so')for line in maps.splitlines()),'Revalidate source load bias before capture'
def read(name,address,length):
 f=outdir/(a.label+'-'+name+'.bin');assert not f.exists(),'Use a fresh capture label'
 subprocess.run([sys.executable,str(Path(__file__).with_name('read_android_process_bytes.py')),'--adb',str(adb),'--serial','emulator-5554','--package',package,'--pid',str(a.pid),'--address',hex(address),'--length',str(length),'--output',str(f)],check=True,stdout=subprocess.DEVNULL)
 data=f.read_bytes();receipt=json.loads(f.with_suffix('.bin.json').read_text());assert hashlib.sha256(data).hexdigest()==receipt['sha256'];captures.append({'name':name,'receipt':receipt});return data
def q(data,offset=0):return struct.unpack_from('<Q',data,offset)[0]&0x00ffffffffffffff
def u(data,offset):return struct.unpack_from('<I',data,offset)[0]
root=q(read('root-cell',base+0x4c00f50,8));assert root
rootbytes=read('root-fields',root,0x400);context=q(rootbytes,0x2c8);assert context
host=q(read('host-context',context,0xc0),0xa8);assert host
hostbytes=read('host-player',host,0x100);actor=q(hostbytes,0xe0);generation=u(hostbytes,0xe8);assert actor
frame=q(rootbytes,0x3a0);assert frame
begin=read('frame-begin',frame,0xb0)
actorbytes=read('host-actor',actor,0x400);assert u(actorbytes,0xc)==generation and u(actorbytes,0x50)==a.expected_hero and u(actorbytes,0x58)==0
entity=q(actorbytes,0x2f0);entitybytes=read('entity',entity,0x140);assert u(entitybytes,0x28)==1,'Only retained indexed physical-transform family admitted'
container=q(entitybytes,0x48);array=read('transform-container',container,0x90);index=0
if u(array,0x50):index=struct.unpack_from('<H',read('transform-index',q(array,0x30),4),2)[0]
entry=read('transform-entry',q(array,0x10)+index*24,24);transform=q(entry);transformbytes=read('physical-transform',transform,0xc0);assert u(transformbytes,0xc)==u(entry,8)
positionpointer=q(transformbytes,0x60);position=read('raw-position',positionpointer,16);end=read('frame-end',frame,0xb0)
xyz=struct.unpack_from('<3i',position)
result={'authority':'Current source-backed host-handle traversal; passive non-atomic existing-process endpoint only','label':a.label,'pid':a.pid,'root':hex(root),'actor':hex(actor),'generation':generation,'configId':u(actorbytes,0x50),'actorType':u(actorbytes,0x58),'frameSynchr':hex(frame),'physicalTransform':hex(transform),'positionPointer':hex(positionpointer),'positionRawInt3':xyz,'representationBytes':list(position[12:]),'normalizedFlagD':bool(position[13]),'frameBracket':[u(begin,0x5c),u(end,0x5c)],'clock80Bracket':[u(begin,0x80),u(end,0x80)],'interval58':[u(begin,0x58),u(end,0x58)],'sourceBinding':'Retained GetHostActorNode root+2c8/context+a8/HostPlayer+e0 handle and indexed physical-transform getter; see docs/native-attack-metrics.md. ActorType4 remaps excluded.','limits':['Several sequential reads span frames; no atomic snapshot.','Code/source APK12.1.1.6 with startup-patched tutorial assets; no ordinary PvP baseline inferred.','Packed coordinate representation retained; no unproved absolute world/cell conversion.','Host-player bytes remain outside the served web project; no account fields are decoded or published.'],'captures':captures}
destination=outdir/(a.label+'.json');destination.write_text(json.dumps(result,indent=2)+'\n');print(destination);print(json.dumps({k:v for k,v in result.items()if k!='captures'}))
