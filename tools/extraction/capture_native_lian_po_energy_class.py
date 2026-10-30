#!/usr/bin/env python3
"""Two source-selected AGE schemas through fresh native class-registry binary search."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);a=p.parse_args();assert a.label.startswith('lian-po-energy-class-')and a.label.replace('-','').isalnum();root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');dest=ref/'recovered/current-tutorial'/a.label;dest.mkdir(exist_ok=False);adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source;from elftools.elf.elffile import ELFFile
 sys.path.insert(0,str(root/'tools/extraction'));from decode_age_actions import namehash
 cmd=[str(adb),'-s','emulator-5554'];pid=3236;package='com.levelinfinite.sgameGlobal.midaspay';maps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);(dest/'maps.txt').write_text(maps)
 for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]:assert any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in maps.splitlines()),name+' identity changed'
 spans=[tuple(int(v,16)for v in line.split()[0].split('-'))for line in maps.splitlines()if'r'in line.split()[1]];captures=[];guards={};cache={};result={'pid':pid,'label':a.label,'authority':'Exact initialized energy factory key3 and matching native class-registry entry/attribute3; no target invocation/write/hook/UI or heap scan.'}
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
  registry=q(read('registry-global',BASE+0x4c00cd8,8));rh=read('registry-header',registry,32);array=q(rh);count=u(rh,0x1c);capacity=u(rh,0x18);assert array and 0<count<=capacity<=65536
  def lookup(name):
   key=namehash(name);lo=0;hi=count;found=None;trace=[]
   for _ in range(18):
    if lo>=hi:break
    mid=(lo+hi)//2;record=read('registry-entry-'+str(mid),array+16*mid,16);h=u(record);trace.append(mid)
    if key<h:hi=mid
    elif h<key:lo=mid+1
    else:found=(mid,record);break
   assert found,'Exact native registry class missing';mid,record=found
   if mid:assert u(read('registry-entry-'+str(mid-1),array+16*(mid-1),16))<key
   if mid+1<count:assert key<u(read('registry-entry-'+str(mid+1),array+16*(mid+1),16))
   return q(record,8),trace
  def string(b,o,label):
   n=u(b,o);flags=u(b,o+4);assert n<=512
   if n==0:return ''
   if flags<2:assert n<=8;return b[o+8:o+8+n].decode()
   return read(label+'-string',q(b,o+8),n+1)[:-1].decode()
  for rva,n in[(0x21f4c58,0x38),(0x2b3e06c,0x6c),(0x2b3eab4,0xb0)]:assert read('factory-source-'+hex(rva),BASE+rva,n)==source(rva,n)
  factory=q(read('energy-factory-cell',BASE+0x4d6ec98,8));assert factory,'Factory is uninitialized; no call allowed'
  fh=read('energy-factory-header',factory,32);fa=q(fh);fn=u(fh,0x1c);fc=u(fh,0x18);assert fa and 0<fn<=fc<=64
  lo=0;hi=fn;match=None;trace=[]
  for _ in range(7):
   if lo>=hi:break
   mid=(lo+hi)//2;entry=read('energy-factory-entry-'+str(mid),fa+16*mid,16);value=struct.unpack_from('<i',entry)[0];trace.append(mid)
   if 3<value:hi=mid
   elif value<3:lo=mid+1
   else:match=entry;break
  assert match,'No registered factory key3'
  descriptor=q(match,8);desc=read('energy-descriptor',descriptor,384);family=string(desc,8,'energy');assert u(desc,24)==namehash(family);registered,tr=lookup(family);assert registered==descriptor
  attrs=q(desc,0x114);ab=read('energy-attribute',attrs,16);assert u(ab,8)==1 and u(ab,12)==3
  classes=[{'className':family,'descriptor':hex(descriptor),'registrySearch':tr,'factorySearch':trace,'attributeType':3,'attributeHex':ab.hex(),'factoryTailHex':desc[0x150:0x170].hex()}];selected=[];tables={}
  result['constructorPointers']={}
  for slot in [0x4b6f190,0x49e7310,0x4b7a090,0x4a06080,0x4a06090]:
   data=read('constructor-pointer-'+hex(slot),BASE+slot,16 if slot==0x49e7310 else 8);value=q(data);assert BASE<value<BASE+0x4600000
   assert read('constructor-code-'+hex(value-BASE),value,32)==source(value-BASE,32)
   result['constructorPointers'][hex(slot)]={'rawHex':data.hex(),'targetRva':hex(value-BASE)}
  result['energyFactory']={'pointer':hex(factory),'array':hex(fa),'count':fn,'capacity':fc,'key':3}
  result['missingFunctionTypes']=[]
  changed=[]
  for(address,length),(name,b)in list(guards.items()):
   if read('end-'+name,address,length,False)!=b:changed.append(name)
  assert not changed,'Used bytes changed';endmaps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);assert all(any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in endmaps.splitlines())for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]);result.update(classes=classes,selectedMethods=selected,tables=tables,stableUsedBytes=True,changedRanges=changed,host={'root':hex(nativeRoot),'actor':hex(actor),'generation':gen,'cfgId':169},registry={'pointer':hex(registry),'array':hex(array),'count':count,'capacity':capacity},mapsSha256=sha(maps.encode()));print('All selected guards stable',flush=True)
 finally:
  result['captures']=captures;result['limits']=['Sequential passive end equality is not atomic and cannot exclude ABA.','Registered method/function attributes and initialized jump data only; current LianPo execution is not inferred.'];(dest/'schemas.json').write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
