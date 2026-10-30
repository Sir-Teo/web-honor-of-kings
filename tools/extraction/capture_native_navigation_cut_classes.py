#!/usr/bin/env python3
"""Exact source-selected cut class factories; passive metadata/code only, no instance scan."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def main():
 p=argparse.ArgumentParser();p.add_argument('--prefix',required=True);a=p.parse_args();assert a.prefix.startswith('nav-cut-source-')and a.prefix.replace('-','').isalnum()
 root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/native-navigation';adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source
 maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat','/proc/3236/maps'],text=True);assert any(l.startswith(f'{BASE:x}-')and l.endswith('/libGameCore.so')for l in maps.splitlines());mp=out/(a.prefix+'.maps');assert not mp.exists();mp.write_text(maps)
 guards=[];caps=[];result={'authority':'Narrow exact typed navigation cut descriptor/factory source reads only; no target invocation/write/hook/input/heap scan.','pid':3236}
 def read(name,address,length,end=False):
  assert 0<address<0x1000000000000 and 0<length<=256
  path=out/(a.prefix+'-'+name+'.bin');assert not path.exists();subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(address),'--length',str(length),'--output',str(path)],check=True,stdout=subprocess.DEVNULL);b=path.read_bytes();r=json.loads(path.with_suffix('.bin.json').read_text());assert len(b)==length and hashlib.sha256(b).hexdigest()==r['sha256'];caps.append({'name':name,'receipt':r})
  if not end:guards.append((name,address,b))
  return b
 try:
  assert read('navmesh-constructor-code',BASE+0x35f7e8c,0x40)==source(0x35f7e8c,0x40)
  for label,address,name,hashValue in [('component',0x7373cedd10,b'NavMeshCut',0xcd61c34a),('cut',0x7373c54410,b'Physics::SNavMeshCut',0xc60c504),('after-process',0x7373c50a50,b'Physics::NavMeshCutAfterCutMeshProcess',0x767a718e)]:
   h=read(label+'-header',address,32);assert u(h,8)==len(name)and u(h,0x18)==hashValue;assert read(label+'-name',q(h,0x10),len(name)+1)==name+b'\0';read(label+'-factory-tail',address+0x150,32)
  changed=[]
  for name,address,b in guards[:]:
   if read('end-'+name,address,len(b),True)!=b:changed.append(name)
  result.update(stableUsedBytes=not changed,changedRanges=changed);assert not changed
 finally:
  result['captures']=caps;result['limits']=['Metadata/source binding only; no active cut instance or mutation event observed.','Sequential byte equality cannot exclude intermediate/ABA changes.'];p=out/(a.prefix+'.json');assert not p.exists();p.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
