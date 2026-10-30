#!/usr/bin/env python3
"""Two source-selected AGE schemas through fresh native class-registry binary search."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);a=p.parse_args();assert a.label.startswith('hou-yi-s1-bezier-')and a.label.replace('-','').isalnum();root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');dest=ref/'recovered/current-tutorial'/a.label;dest.mkdir(exist_ok=False);adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source;from elftools.elf.elffile import ELFFile
 sys.path.insert(0,str(root/'tools/extraction'));from decode_age_actions import namehash
 cmd=[str(adb),'-s','emulator-5554'];pid=3236;package='com.levelinfinite.sgameGlobal.midaspay';maps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);(dest/'maps.txt').write_text(maps)
 for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]:assert any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in maps.splitlines()),name+' identity changed'
 spans=[tuple(int(v,16)for v in line.split()[0].split('-'))for line in maps.splitlines()if'r'in line.split()[1]];captures=[];guards={};cache={};result={'pid':pid,'label':a.label,'authority':'Two exact Bezier classes, constructor literals and source-selected90degree angle entries; guarded source-registry binary search; no target invocation/write/hook/UI or heap scan.'}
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
  classes=[];selected=[];tables={}
  for family in ['AGE::BezierBulletDuration','AGETemplate::BezierBulletDuration']:
   descriptor,tr=lookup(family);desc=read(family+'-descriptor',descriptor,384);assert u(desc,24)==namehash(family)and string(desc,8,family)==family
   factoryOffset=0x150 if family.startswith('AGETemplate::')else 0x160
   callback=q(desc,factoryOffset);assert BASE<callback<BASE+0x4600000;assert read(family+'-factory-prefix',callback,32)==source(callback-BASE,32)
   classes.append({'className':family,'descriptor':hex(descriptor),'registrySearch':tr,'factoryOffset':hex(factoryOffset),'factoryRva':hex(callback-BASE),'factoryTailHex':desc[0x150:0x170].hex()})
  
  for rva,n in [(0x287b490,0xe0)]:
   assert read('source-'+hex(rva),BASE+rva,n)==source(rva,n),'Template constructor differs'
  result['literals']={hex(rva):read('literal-'+hex(rva),BASE+rva,16).hex() for rva in [0x102db10,0x102dd80]}
  for rva,n in [(0x3ff1c24,0x20),(0x4335124,0xd8),(0x434fc04,0x60)]:
   assert read('source-'+hex(rva),BASE+rva,n)==source(rva,n),'Angle producer differs'
  multiplier=struct.unpack('<i',read('angle-index-multiplier',BASE+0x4d51c40,4))[0]
  index=(int(multiplier*(90*31416)/(1800000*62832)))&4095
  trig=[]
  for alias in [0x49b1870,0x49b1878]:
   holder=q(read('trig-holder-'+hex(alias),BASE+alias,8));table=q(read('trig-table-'+hex(alias),holder,8));v=struct.unpack('<i',read('trig-entry-'+hex(alias),table+4*index,4))[0];trig.append({'aliasRva':hex(alias),'holder':hex(holder),'table':hex(table),'value':v})
  result['angle90']={'multiplier':multiplier,'index':index,'entries':trig,'denominator':10000}
  result['missingFunctionTypes']=[]
  changed=[]
  for(address,length),(name,b)in list(guards.items()):
   if read('end-'+name,address,length,False)!=b:changed.append(name)
  assert not changed,'Used bytes changed';endmaps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);assert all(any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in endmaps.splitlines())for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]);result.update(classes=classes,selectedMethods=selected,tables=tables,stableUsedBytes=True,changedRanges=changed,host={'root':hex(nativeRoot),'actor':hex(actor),'generation':gen,'cfgId':169},registry={'pointer':hex(registry),'array':hex(array),'count':count,'capacity':capacity},mapsSha256=sha(maps.encode()));print('All selected guards stable',flush=True)
 finally:
  result['captures']=captures;result['limits']=['Sequential passive end equality is not atomic and cannot exclude ABA.','Registered method/function attributes and initialized jump data only; current Hou Yi Bezier execution is not inferred.'];(dest/'schemas.json').write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
