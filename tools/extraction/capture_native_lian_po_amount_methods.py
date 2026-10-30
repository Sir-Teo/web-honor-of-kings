#!/usr/bin/env python3
"""Two source-selected AGE schemas through fresh native class-registry binary search."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);a=p.parse_args();assert a.label.startswith('lian-po-amount-methods-')and a.label.replace('-','').isalnum();root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');dest=ref/'recovered/current-tutorial'/a.label;dest.mkdir(exist_ok=False);adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source;from elftools.elf.elffile import ELFFile
 sys.path.insert(0,str(root/'tools/extraction'));from decode_age_actions import namehash
 cmd=[str(adb),'-s','emulator-5554'];pid=3236;package='com.levelinfinite.sgameGlobal.midaspay';maps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);(dest/'maps.txt').write_text(maps)
 for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]:assert any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in maps.splitlines()),name+' identity changed'
 spans=[tuple(int(v,16)for v in line.split()[0].split('-'))for line in maps.splitlines()if'r'in line.split()[1]];captures=[];guards={};cache={};result={'pid':pid,'label':a.label,'authority':'Two exact native metadata families only, guarded source-registry binary search; no target invocation/write/hook/UI or heap scan.'}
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
  tables={}
  for label,rva,n in [('positive-packed-jump',0x10f9e3a,30),('other-packed-jump',0x10f9e58,11)]:tables[label]={'rva':hex(rva),'hex':read(label,BASE+rva,n).hex()}
  for rva,n in[(0x2fead44,0x80),(0x2feb3f4,0x7c)]:assert read('packed-source-'+hex(rva),BASE+rva,n)==source(rva,n)
  classes=[];selected=[]
  for family in ['SGSkill::SkillFuncPropertyDelegator','SGSkill::SkillFuncHurtDelegator']:
   descriptor,tr=lookup(family);desc=read(family.split('::')[-1]+'-descriptor',descriptor,384);assert u(desc,24)==namehash(family)and string(desc,8,family.split('::')[-1])==family;methodcount=u(desc,0x10c);assert 0<methodcount<=256;methodarray=read(family.split('::')[-1]+'-method-array',q(desc,0xf0),methodcount*8);methods=[]
   for idx in range(methodcount):
    address=q(methodarray,idx*8);mb=read(family.split('::')[-1]+'-method-'+str(idx),address,128);attr=q(mb,36);ab=read(family.split('::')[-1]+'-attribute-'+str(idx),attr,16);assert u(ab,8)==1;ft=u(ab,12);callback=q(mb,104);method={'methodIndex':idx,'descriptor':hex(address),'attribute':hex(attr),'functionType':ft,'callback':hex(callback),'callbackRva':hex(callback-BASE)};methods.append(method)
    if ft in[27,58,116]:
     assert BASE<callback<BASE+0x4600000;assert read('callback-'+str(ft),callback,16)==source(callback-BASE,16);selected.append({'family':family,**method})
   classes.append({'className':family,'descriptor':hex(descriptor),'registrySearch':tr,'methodCount':methodcount,'methods':methods});print('Captured',family,methodcount,'methods',flush=True)
  missing=sorted({27,58,116}-{x['functionType']for x in selected})
  result['missingFunctionTypes']=missing
  changed=[]
  for(address,length),(name,b)in list(guards.items()):
   if read('end-'+name,address,length,False)!=b:changed.append(name)
  assert not changed,'Used bytes changed';endmaps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);assert all(any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in endmaps.splitlines())for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]);result.update(classes=classes,selectedMethods=selected,tables=tables,stableUsedBytes=True,changedRanges=changed,host={'root':hex(nativeRoot),'actor':hex(actor),'generation':gen,'cfgId':169},registry={'pointer':hex(registry),'array':hex(array),'count':count,'capacity':capacity},mapsSha256=sha(maps.encode()));print('All selected guards stable',flush=True)
 finally:
  result['captures']=captures;result['limits']=['Sequential passive end equality is not atomic and cannot exclude ABA.','Registered method/function attributes and initialized jump data only; current LianPo execution is not inferred.'];(dest/'schemas.json').write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
