#!/usr/bin/env python3
"""Bounded registered gameplay offsets/native level flag. Passive reads only."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);a=p.parse_args();assert a.label.startswith('structure-context-flags-')and a.label.replace('-','').isalnum();root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');dest=ref/'recovered/current-tutorial'/a.label;dest.mkdir(exist_ok=False);adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source;from elftools.elf.elffile import ELFFile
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
  # IL2CPP metadata registration is the previously source-bound field-offset table.
  count=u(read('registered-field-offset-count',0x714e820000+0xefd0d18,8));assert count==58029
  arr=q(read('registered-field-offset-array',0x714e820000+0xefd0d20,8))
  ptr=q(read('gameplay-field-offset-pointer',arr+13426*8,8))
  meta=(ref/'recovered/global-metadata-o0.dat').read_bytes();to=struct.unpack_from('<I',meta,160)[0];t=struct.unpack_from('<8I8i8H2I',meta,to+13426*88)
  offsets=read('gameplay-field-offsets',ptr,t[18]*4);vals=struct.unpack('<'+'i'*t[18],offsets)
  layout=json.loads((ref/'recovered/camera-pvp-common-layout.json').read_bytes());gl=next(x for x in layout['dependentLayouts']if x['name']=='ResDT_LevelGamePlayInfo')
  checks=[]
  for f in gl['fields']:
   actual=vals[f['metadataFieldIndex']-t[8]];assert actual==f['offset']+8
   checks.append(dict(name=f['name'],rawOffset=f['offset'],registeredOffset=actual))
  tables={'selectorJump':dict(rva='0x10fa95d',hex=read('context-kind-selector-jump',BASE+0x10fa95d,12).hex()),'registeredGameplayOffsets':checks}
  for rva,n in[(0x36a66a0,16),(0x36a7de4,0x1f0),(0x36a8738,0x6c),(0x36a88f8,0x28),(0x3dd0584,0x29c)]:assert read('source-'+hex(rva),BASE+rva,n)==source(rva,n)
  alias=q(read('pvp-kind1-static-alias',BASE+0x49b1658,8));assert alias==BASE+0x4b2ffd8
  table=q(read('pvp-kind1-table-pointer',alias,8));header=read('pvp-kind1-table-header',table,0x40)
  result['pvpKind1StaticHeader']=dict(pointer=hex(table),hex=header.hex())
  assert u(header,0x20)==4,'Unexpected kind1 static table id'
  data=q(header,0x30);size=u(header,0x38);expected=(ref/'volume-0/2bacdc9d1922ec69.bin').read_bytes();assert size==len(expected)
  resident=read('pvp-kind1-resident',data,size);assert resident==expected,'Kind1 table differs from retained source'
  result['pvpKind1StaticHeader'].update(tableId=4,fullResidentEquality=True,sourceSha256=sha(expected))
  level=q(read('root-level-context',nativeRoot+0x400,8));assert level
  result['nativeContextObservation']=dict(pointer=hex(level),e4=read('native-context-e4',level+0xe4,1)[0],rawContext54And58=list(struct.unpack('<2I',read('native-context-54-58',level+0x54,8))))
  changed=[]
  for(address,length),(name,b)in list(guards.items()):
   if read('end-'+name,address,length,False)!=b:changed.append(name)
  assert not changed,'Used bytes changed';endmaps=subprocess.check_output(cmd+['shell','su','0','cat',f'/proc/{pid}/maps'],text=True);assert all(any(s.startswith(f'{bias:x}-')and s.endswith('/'+name)for s in endmaps.splitlines())for bias,name in[(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]);result.update(tables=tables,stableUsedBytes=True,changedRanges=changed,host={'root':hex(nativeRoot),'actor':hex(actor),'generation':gen,'cfgId':169},mapsSha256=sha(maps.encode()));print('All selected guards stable',flush=True)
 finally:
  result['captures']=captures;result['limits']=['Sequential passive end equality is not atomic and cannot exclude ABA.','Configured field offsets and current native e4 observation only; current Solo context does not establish ordinary PvP mode selection.'];(dest/'schemas.json').write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
