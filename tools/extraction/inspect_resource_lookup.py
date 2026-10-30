#!/usr/bin/env python3
"""Static provider-route evidence and independent logical-path hash calibration.

This does not execute a target or accept an unverified resource-path join.
"""
import argparse,hashlib,json,struct
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('recovered',type=Path);p.add_argument('actorinfo',type=Path);p.add_argument('output',type=Path);a=p.parse_args();cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
def binary(name):
 path=a.recovered/name;data=path.read_bytes();e=ELFFile(path.open('rb'));return path,data,e
def disasm(entry,address,size):
 _,_,elf=entry;section=elf.get_section_by_name('.text');start=address-section['sh_addr'];return [{'rva':hex(i.address),'op':i.mnemonic+' '+i.op_str}for i in cs.disasm(section.data()[start:start+size],address)]
def relocations(elf):return {r['r_offset']:r['r_addend']for s in elf.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()}
def text(elf,va):
 for s in elf.iter_sections():
  if s['sh_addr']<=va<s['sh_addr']+s['sh_size']:return s.data()[va-s['sh_addr']:].split(b'\0')[0].decode()
 raise ValueError('String address outside ELF')
entries={name:binary(name)for name in ['libunity-valid.so','libil2cpp-valid.so','libQtsResourcesVolumePlugin-valid.so','libQtsVFS-valid.so']};unity=entries['libunity-valid.so'];rel=relocations(unity[2]);icalls=[]
for i in range(44):
 name=text(unity[2],rel[0x1c230d0+i*8]);target=rel[0x1c23230+i*8]
 if '::Load'in name or '::SetPrefixPaths'in name or '::SetPathRemap'in name:icalls.append({'name':name,'namesCell':hex(0x1c230d0+i*8),'functionsCell':hex(0x1c23230+i*8),'targetRva':hex(target)})
assert next(x for x in icalls if x['name'].endswith('::Load'))['targetRva']=='0xb193a0'
targets={142:'ea5b79401862003c',166:'0a30856978a5dc73',169:'8da9b96f7ffe1494'};inverse=pow(33,-1,2**32);oracles=[]
for h in json.loads(a.actorinfo.read_text())['heroes']:
 if h['heroId']not in targets:continue
 path=h['artPrefabLod'][4].lower();state=struct.unpack('<I',bytes.fromhex(targets[h['heroId']])[:4])[0]
 for byte in path.encode()[::-1]:state=((state^byte)*inverse)&0xffffffff
 oracles.append({'heroId':h['heroId'],'logicalPrefabPath':h['artPrefabLod'][4],'artifactObjectRegistryKey':targets[h['heroId']],'requiredForwardStateBeforeLogicalPath':hex(state)})
assert len(oracles)==3 and all(x['requiredForwardStateBeforeLogicalPath']=='0x4565fb53'for x in oracles)
qt=entries['libQtsResourcesVolumePlugin-valid.so'];qt_rel=relocations(qt[2]);assert qt_rel[0x95d38]==0x1d860
report={'schema':1,'sourceBinaries':{name:{'path':str(x[0]),'sha256':hashlib.sha256(x[1]).hexdigest()}for name,x in entries.items()},'actorInfoSource':{'path':str(a.actorinfo),'sha256':hashlib.sha256(a.actorinfo.read_bytes()).hexdigest()},'icallBindings':icalls,'providerRoute':[{'binary':'libil2cpp-valid.so','rva':'0xbf7344c','operation':'Resolve Unity.IO.ResVolume.ResourcesVolume::Load(System.String,System.Type,System.Boolean,System.UInt64)'},{'binary':'libunity-valid.so','rva':'0xb193a0','operation':'Marshal path then call 0x16aece8'},{'binary':'libunity-valid.so','rva':'0x16aece8','operation':'Lowercase ASCII, normalize backslash, call provider at volume+0xe0, virtual slot+0x18'},{'binary':'libQtsResourcesVolumePlugin-valid.so','rva':'0x1d860','operation':'If actual provider is Qts callbacks, vtable cell0x95d38 identifies GetRange'},{'binary':'libQtsResourcesVolumePlugin-valid.so','rva':'0x1c1ec','operation':'ResInfoDB iterator calls22564 hash and queries callback context DB+0x38'},{'binary':'libQtsResourcesVolumePlugin-valid.so','rva':'0x20dd8','operation':'Hash callback initialized with exported name VFS_CalcHashCode64'}],'logicalPathCalibration':oracles,'limits':['The actual provider instance/vtable and physical d9 ResEntriesDB binding still need confirmation.','Seven independent logical prefab oracles (three retained here) agree on a required forward prefix state, but this does not disclose or prove a canonical prefix string.','A common source-path prefix rewrite can also explain the shared state. No low32-only candidate is promoted to an exact resource association.'],'focusedInstructions':{'il2cppIcallResolver':disasm(entries['libil2cpp-valid.so'],0xbf7344c,132),'unityLoadWrapper':disasm(unity,0xb193f8,132),'unityProviderDispatch':disasm(unity,0x16aefc0,48),'qtsGetRange':disasm(qt,0x1d860,56),'qtsIteratorHash':disasm(qt,0x1c1ec,112),'qtsHashExportLookup':disasm(qt,0x20dc8,72)}}
a.output.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'icalls':len(icalls),'oracles':len(oracles),'output':str(a.output)}))
