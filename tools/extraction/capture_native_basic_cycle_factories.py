#!/usr/bin/env python3
"""Exact registered ChangeSkill descriptor factories; passive read only, no battle required."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);a=p.parse_args();assert a.label.startswith('source-basic-cycle-')and a.label.replace('-','').isalnum()
 root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/current-tutorial';adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source
 maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat','/proc/3236/maps'],text=True)
 for bias,name in [(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]:assert any(l.startswith(f'{bias:x}-')and l.endswith('/'+name)for l in maps.splitlines()),'Module identity changed'
 guards=[];captures=[];result={'authority':'Exact source typed descriptor factory tails; bounded passive procfs reads only, no invocation/write/hook/scan.','pid':3236}
 def read(name,address,length,end=False):
  assert 0<length<=256 and 0<address<0x1000000000000
  path=out/(a.label+'-'+name+'.bin');assert not path.exists(),'Unique label required'
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(address),'--length',str(length),'--output',str(path)],check=True,stdout=subprocess.DEVNULL)
  b=path.read_bytes();r=json.loads(path.with_suffix('.bin.json').read_text());assert len(b)==length and hashlib.sha256(b).hexdigest()==r['sha256'];captures.append({'name':name,'receipt':r})
  if not end:guards.append((name,address,b))
  return b
 try:
  assert read('code-guard',BASE+0x22c3024,0x1c)==source(0x22c3024,0x1c),'Code changed'
  result['rootPointer']=hex(q(read('root-cell',BASE+0x4c00f50,8)))
  for kind,address,name,hashValue in [('event',0x7373c7e950,b'AGE::ChangeSkillTriggerTick',0xb693893c),('template',0x7373dbed50,b'AGETemplate::ChangeSkillTriggerTick',0xf38a6963)]:
   b=read(kind+'-header',address,32);assert u(b,0x18)==hashValue and u(b,8)==len(name),'Typed descriptor changed'
   assert read(kind+'-name',q(b,0x10),len(name)+1)==name+b'\0','Descriptor name mismatch'
   read(kind+'-factory',address+0x150,32)
  assert read('constructor-default-code',BASE+0x28e30e4,0x60)==source(0x28e30e4,0x60),'Constructor differs'
  read('constructor-bool-literal',BASE+0x10f4680,8)
  changes=[]
  for name,address,b in guards[:]:
   if read('end-'+name,address,len(b),True)!=b:changes.append(name)
  result['changedRanges']=changes;result['stableUsedBytes']=not changes;assert not changes,'Used bytes changed'
 finally:
  result['captures']=captures;result['limits']=['Sequential equality is not an atomic snapshot and cannot exclude ABA.','No current battle actor or active ChangeSkill event is admitted; root may be null.'];path=out/(a.label+'.json');assert not path.exists();path.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
