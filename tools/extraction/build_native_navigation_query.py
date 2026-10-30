#!/usr/bin/env python3
"""Retain source navigation-query boundary and isolated mask cutblock fixtures."""
from pathlib import Path
import hashlib,json,struct
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import UC_ARM64_REG_X8,UC_ARM64_REG_SP,UC_ARM64_REG_PC
root=Path(__file__).resolve().parents[2]
image=Path('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so')
sha=lambda b:hashlib.sha256(b).hexdigest()
f=image.open('rb');elf=ELFFile(f);segs=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];rel={r['r_offset']:r['r_addend']for s in elf.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()}
def raw(a,n):
 s=next(s for s in segs if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
ranges=[('uniform_walk_query',0x26a19f4,0xa0),('entity_query_fallback',0x40fe284,0x190),('entity_mode_byte',0x40fe080,0x10),('triangle_node_build',0x3df84f0,0x240),('triangle_point_query',0x3df4c64,0x108),('integer_xz_triangle_predicate',0x43472e4,0x130),('conditional_limit_manager_dispatch',0x2a12b10,0x7c),('conditional_limit_collection',0x2a11740,0xcc),('conditional_endpoint_spatial_search',0x2a13588,0x1d4)]
code=[{'name':name,'rva':hex(a),'length':n,'sha256':sha(raw(a,n)),'bytesHex':raw(a,n).hex(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(raw(a,n),a)]}for name,a,n in ranges]
# Execute only captured mask instructions on isolated host memory, stopping before either successor.
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x3df4000,0x2000);u.mem_write(0x3df4d08,raw(0x3df4d08,0x24));u.mem_map(0x100000,0x2000)
fixtures=[]
for flags in [0,1,2,3,4,7,0x80000000,0xffffffff]:
 for inc in [0,1,2,3,0x80000000,0xffffffff]:
  for exc in [0,1,2,3,0x7fffffff,0x80000000,0xffffffff]:
   u.reg_write(UC_ARM64_REG_X8,0x100000);u.reg_write(UC_ARM64_REG_SP,0x101000);u.mem_write(0x100020,struct.pack('<I',flags));u.mem_write(0x101008,struct.pack('<II',exc,inc))
   while True:
    pc=u.reg_read(UC_ARM64_REG_PC)
    if pc in [0x3df4d2c,0x3df4d44]:break
    if pc<0x3df4d08 or pc>0x3df4d28:u.reg_write(UC_ARM64_REG_PC,0x3df4d08)
    u.emu_start(u.reg_read(UC_ARM64_REG_PC),0x3df4d44,count=1)
   fixtures.append({'flags':flags,'include':inc,'exclude':exc,'accepted':u.reg_read(UC_ARM64_REG_PC)==0x3df4d44});u.reg_write(UC_ARM64_REG_PC,0)
p={'schema':1,'authority':'Retained ARM64 source and isolated host cutblock replay; no native invocation or active query observation','dependency':{'url':'/reference/native-navigation/pvp16-lowest-artist-graph.json','sha256':sha((root/'public/reference/native-navigation/pvp16-lowest-artist-graph.json').read_bytes())},'nativeImageSha256':sha(image.read_bytes()),'sourceCode':code,'relocations':{hex(x):hex(rel[x])for x in [0x4bdde38,0x4bdde60,0x4b3bdb0,0x4aaab50,0x4aaac40,0x4aaaa20]},'triangleFlags':{'producer':'3df85c4..86cc builds nodes in SNavMesh+158 with stride68. Node+20 defaults to1; if authored layerFlags SNavMesh+70 has this triangle index, its exact W value replaces1.','consumer':'3df4d08..28 accepts (flags & include)!=0 and (signed32(exclude)<1 or (flags & exclude)==0). Authored layerFlags are bit masks, distinct from regionId and its selection mask. Individual semantic bit names are not established.','radius':'This point predicate has no radius or clearance input.'},'movementBoundary':{'arguments':'26a1a50..90 passes address of ActorRoot+2f0 Physics Entity handle, tagged output/input position refs, output flags ref, bool Entity+e5. Query40fe284 first offers valid Entity+138 extension virtual78; fallback uses PhysicsWorld+128 callback result context+238 virtual78.','receiver':'LimitMoveSceneManager VT46d8ec8+78 has compatible source signature via2a12b10, but context+238 assignment/current type is NOT bound. Its conditional branch builds endpoint spatial candidates then iterates generation-valid handles and invokes their virtual78. First false result stores item+58 in output flags.','frame':'Tagged integer positions retain coordinate frame metadata at bytes12/13. Conditional preprocessing2a13588 distinguishes frames before arithmetic; it must not be reduced to untagged global XZ without admission.'},'admission':{'triangleLayerFlagMaskEstablished':True,'movementQueryArgumentsEstablished':True,'activeReceiverTypeEstablished':False,'primaryNavVsNav2SelectedForWalkEstablished':False,'actorRadiusOrDynamicCutHandlingEstablished':False,'activeNavVID9Established':False},'activeBlocker':'Latest guarded host capture found root cell NULL and independent PhysicsWorld singleton cell NULL. No stale host or prior mesh is admitted as current.','fixtures':fixtures,'fixtureAuthority':'Host Unicorn executes captured3df4d08..28 only on synthetic isolated memory. Neither target process nor game functions are invoked.'}
out=root/'public/reference/native-navigation/query-boundary.json';out.write_text(json.dumps(p,indent=2)+'\n');print(out,sha(out.read_bytes()),len(fixtures))
