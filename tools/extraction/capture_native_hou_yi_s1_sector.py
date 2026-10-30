#!/usr/bin/env python3
"""Exact source Sector200 angle row under fresh source and host guards."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);a=p.parse_args();assert a.label.startswith('hou-yi-s1-sector-')and a.label.replace('-','').isalnum();root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');dest=ref/'recovered/current-tutorial'/a.label;dest.mkdir(exist_ok=False);adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source;from elftools.elf.elffile import ELFFile
 sys.path.insert(0,str(root/'tools/extraction'));from decode_age_actions import namehash
 cmd=[str(adb),'-s','emulator-5554'];pid=3236;package='com.levelinfinite.sgameGlobal.midaspay';maps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);(dest/'maps.txt').write_text(maps)
 for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]:assert any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in maps.splitlines()),name+' identity changed'
 spans=[tuple(int(v,16)for v in line.split()[0].split('-'))for line in maps.splitlines()if'r'in line.split()[1]];captures=[];guards={};cache={};result={'pid':pid,'label':a.label,'authority':'One exact initialized Sector200 angle row and its source consumer only; no target invocation/write/hook/UI or heap scan.'}
 def read(name,address,length,guard=True):
  assert address and 0<length<=4096 and any(lo<=address and address+length<=hi for lo,hi in spans),'Read outside bounded readable mapping'
  if(address,length)in cache and guard:return cache[address,length]
  path=dest/(f'{len(captures):03d}-'+name+'.bin');subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package',package,'--pid',str(pid),'--address',hex(address),'--length',str(length),'--output',str(path)],check=True,stdout=subprocess.DEVNULL);b=path.read_bytes();receipt=json.loads(path.with_suffix('.bin.json').read_text());assert sha(b)==receipt['sha256'];captures.append({'name':name,'receipt':receipt})
  if guard:guards[address,length]=(name,b);cache[address,length]=b
  return b
 sha=lambda b:hashlib.sha256(b).hexdigest()
 try:
  for rva,n in[(0x3c51e94,0x7c),(0x25cae60,0x6c),(0x3f3dd64,0xb4)]:assert read('source-'+hex(rva),BASE+rva,n)==source(rva,n),'Native source differs'
  nativeRoot=q(read('root-cell',BASE+0x4c00f50,8));assert nativeRoot;context=q(read('root-context',nativeRoot+0x2c8,8));host=q(read('host-node',context+0xa8,8));handle=read('host-handle',host+0xe0,16);actor=q(handle);gen=u(handle,8);assert gen==14;assert u(read('actor-generation',actor+0xc,4))==gen;assert struct.unpack('<3I',read('actor-cfg-type',actor+0x50,12))==(169,0,0)
  tables={}
  aliases=read('angle-array-aliases',BASE+0x49b1870,16);sinCell=q(aliases);cosCell=q(aliases,8);assert sinCell and cosCell
  sinArray=q(read('sine-array-pointer',sinCell,8));cosArray=q(read('cosine-array-pointer',cosCell,8));assert sinArray and cosArray
  for label,address,n in [('angle-index-constant',BASE+0x4d51c40,4),('sector-sin1137',sinArray+1137*4,4),('sector-cos1137',cosArray+1137*4,4)]:tables[label]={'address':hex(address),'hex':read(label,address,n).hex()}
  for rva,n in[(0x3890a08,0x1ec),(0x434fc04,0x60),(0x3ff1c24,0x20)]:assert read('sector-source-'+hex(rva),BASE+rva,n)==source(rva,n)
  classes=[];selected=[]
  changed=[]
  for(address,length),(name,b)in list(guards.items()):
   if read('end-'+name,address,length,False)!=b:changed.append(name)
  assert not changed,'Used bytes changed';endmaps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);assert all(any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in endmaps.splitlines())for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]);result.update(tables=tables,stableUsedBytes=True,changedRanges=changed,host={'root':hex(nativeRoot),'actor':hex(actor),'generation':gen,'cfgId':169},mapsSha256=sha(maps.encode()));print('All selected guards stable',flush=True)
 finally:
  result['captures']=captures;result['limits']=['Sequential passive end equality is not atomic and cannot exclude ABA.','Initialized Sector200 angle row only; current S1 execution is not inferred.'];(dest/'schemas.json').write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
