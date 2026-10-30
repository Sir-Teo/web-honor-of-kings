#!/usr/bin/env python3
"""Bounded registered gameplay offsets/native level flag. Passive reads only."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);a=p.parse_args();assert a.label.startswith('structure-counter-gates-')and a.label.replace('-','').isalnum();root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');dest=ref/'recovered/current-tutorial'/a.label;dest.mkdir(exist_ok=False);adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source;from elftools.elf.elffile import ELFFile
 sys.path.insert(0,str(root/'tools/extraction'));from decode_age_actions import namehash
 cmd=[str(adb),'-s','emulator-5554'];pid=3236;package='com.levelinfinite.sgameGlobal.midaspay';maps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);(dest/'maps.txt').write_text(maps)
 for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]:assert any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in maps.splitlines()),name+' identity changed'
 spans=[tuple(int(v,16)for v in line.split()[0].split('-'))for line in maps.splitlines()if'r'in line.split()[1]];captures=[];guards={};cache={};result={'pid':pid,'label':a.label,'authority':'Registered ResDT_LevelGamePlayInfo offsets and exact native e4 producer/selector only; no target invocation/write/hook/UI or heap scan.'}
 def read(name,address,length,guard=True):
  assert address and 0<length<=131072 and any(lo<=address and address+length<=hi for lo,hi in spans),'Read outside bounded readable mapping'
  if(address,length)in cache and guard:return cache[address,length]
  path=dest/(f'{len(captures):03d}-'+name+'.bin');subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package',package,'--pid',str(pid),'--address',hex(address),'--length',str(length),'--output',str(path)],check=True,stdout=subprocess.DEVNULL);b=path.read_bytes();receipt=json.loads(path.with_suffix('.bin.json').read_text());assert sha(b)==receipt['sha256'];captures.append({'name':name,'receipt':receipt})
  if guard:guards[address,length]=(name,b);cache[address,length]=b
  return b
 sha=lambda b:hashlib.sha256(b).hexdigest()
 try:
  for rva,n in[(0x3c51e94,0x7c),(0x25cae60,0x6c),(0x3f3dd64,0xb4)]:assert read('source-'+hex(rva),BASE+rva,n)==source(rva,n),'Native source differs'
  nativeRoot=q(read('root-cell',BASE+0x4c00f50,8));assert nativeRoot;context=q(read('root-context',nativeRoot+0x2c8,8));host=q(read('host-node',context+0xa8,8));handle=read('host-handle',host+0xe0,16);actor=q(handle);gen=u(handle,8);assert gen==14;assert u(read('actor-generation',actor+0xc,4))==gen;assert struct.unpack('<3I',read('actor-cfg-type',actor+0x50,12))==(169,0,0)
  il=0x714e820000;ilRva=0x53f2314
  assert any(int(line.split()[0].split('-')[0],16)<=il+ilRva<il+ilRva+32<=int(line.split()[0].split('-')[1],16) and 'x'in line.split()[1] and line.endswith('/libil2cpp.so')for line in maps.splitlines())
  with (ref/'recovered/libil2cpp-valid.so').open('rb')as file:
   elf=ELFFile(file);seg=next(x for x in elf.iter_segments()if x['p_type']=='PT_LOAD'and x['p_vaddr']<=ilRva<ilRva+32<=x['p_vaddr']+x['p_filesz']);file.seek(seg['p_offset']+ilRva-seg['p_vaddr']);expectedIl=file.read(32)
  assert read('il2cpp-named-pvp-loader-guard',il+ilRva,32)==expectedIl,'IL2CPP source/code identity changed'
  name='ForbidTowerWarmerNode';desc=0x7373aebdd0
  hdr=read('forbid-tower-node-descriptor',desc,224);assert u(hdr,24)==namehash(name)
  n,flags=struct.unpack_from('<2I',hdr,8);assert n==len(name)and flags>=2
  assert read('forbid-tower-node-name',q(hdr,16),n).decode()==name
  tail=read('forbid-tower-node-factory-tail',desc+0x150,32)
  result['forbidTowerNode']=dict(name=name,descriptor=hex(desc),headerHex=hdr.hex(),tailHex=tail.hex())
  for rva,nbytes in[(0x3377fd8,0x80),(0x3378074,0xe4),(0x3e0c36c,0xac)]:assert read('source-'+hex(rva),BASE+rva,nbytes)==source(rva,nbytes)
  handle=read('root-logic-manager-handle',nativeRoot+0x3b8,16);manager=q(handle);assert manager
  mh=read('logic-manager-header',manager,32);assert u(mh,12)==u(handle,8)
  vt=q(mh);vhead=read('logic-manager-vtable',vt,32);getter=q(vhead,24);assert BASE<=getter<BASE+0x4800000
  code=read('logic-manager-class-getter',getter,16);assert code==source(getter-BASE,16)
  assert getter-BASE==0x3e0375c,'Unexpected logic manager classgetter'
  klass=q(read('logic-manager-class-pointer',BASE+0x4c03330,8));kh=read('logic-manager-class-descriptor',klass,224)
  kn,kflags=struct.unpack_from('<2I',kh,8);assert 0<kn<=128 and kflags>=2
  kname=read('logic-manager-class-name',q(kh,16),kn).decode();assert u(kh,24)==namehash(kname)
  registry=json.loads((ref/'recovered/native-class-name-index/names.json').read_bytes());assert any(x['name']==kname and int(x['descriptor'],16)==klass for x in registry['classes'])
  result['logicManagerClass']=dict(name=kname,descriptor=hex(klass),headerHex=kh.hex())
  flag=read('logic-manager-3a0',manager+0x3a0,1)
  result['logicManager']=dict(pointer=hex(manager),generation=u(handle,8),headerHex=mh.hex(),vtable=hex(vt),vtableHex=vhead.hex(),classGetterRva=hex(getter-BASE),classGetterHex=code.hex(),forceCountOneByte=flag[0])
  tables={}
  changed=[]
  for(address,length),(name,b)in list(guards.items()):
   if read('end-'+name,address,length,False)!=b:changed.append(name)
  assert not changed,'Used bytes changed';endmaps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);assert all(any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in endmaps.splitlines())for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]);result.update(tables=tables,stableUsedBytes=True,changedRanges=changed,host={'root':hex(nativeRoot),'actor':hex(actor),'generation':gen,'cfgId':169},mapsSha256=sha(maps.encode()));print('All selected guards stable',flush=True)
 finally:
  result['captures']=captures;result['limits']=['Sequential passive end equality is not atomic and cannot exclude ABA.','Configured field offsets and current native e4 observation only; current Solo context does not establish ordinary PvP mode selection.'];(dest/'schemas.json').write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
