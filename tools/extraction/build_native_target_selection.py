#!/usr/bin/env python3
"""Retained source contract for passive current target-intent diagnostic."""
import hashlib,json,sys
from pathlib import Path
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered')
from angela_death_static import read,e
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest();cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
regions=[('hero-mode-handle',0x35a5dd0,0x14),('mode-getter-consumer',0x27763ac,0x84),('manual-intent-setter-getter',0x2fc1f44,0x80),('manual-intent-actor-lookup',0x2fc5e7c,0x90),('selected-intent-setter',0x2fc65dc,0x90),('default-mode-constructor',0x2fc666c,0x30),('mode-selection-event',0x2fc62d4,0x6c),('actor-id-lookup',0x3dd4f08,0x90),('actor-id-map-search',0x3dcce0c,0xa0),('actor-map-physical-count-insertion',0x3dccc0c,0x40),('constructor-relocation-bridge',0x1f6be8c,0x18),('relocation-map-consumer',0x1f4ad78,0x208)]
rels={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
slots={0x4b2bb08:0x35a5dd0,0x4aeae30:0x2fc1fbc,0x4aeae10:0x2fc1f44,0x4aeb1d0:0x2fc65dc,0x4bb7ac0:0x3dd4f08,0x4bb76b8:0x3dcce0c,0x4aeb1a0:0x2fc62d4}
for k,v in slots.items():assert rels[k]==v
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import UC_ARM64_REG_SP,UC_ARM64_REG_X30,UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X3,UC_ARM64_REG_W0
import struct
uc=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for address,length in [(0x3dcc000,0x1000),(0x100000,0x1000),(0x200000,0x5000)]:uc.mem_map(address,length)
uc.mem_write(0x3dcce0c,read(0x3dcce0c,0xa0));fixtures=[]
for wrapped in [False,True]:
 for target in [0,7,20,99]:
  uc.mem_write(0x200000,bytes(0x5000));header=bytearray(0x44);struct.pack_into('<Q',header,0,0x201000);struct.pack_into('<I',header,0x1c,5 if wrapped else 3);struct.pack_into('<Q',header,0x20,0x202000);struct.pack_into('<I',header,0x3c,3);struct.pack_into('<I',header,0x40,int(wrapped));uc.mem_write(0x200000,bytes(header))
  indices=[0,2,4]if wrapped else[0,1,2]
  for j,(index,key)in enumerate(zip(indices,[7,20,42])):
   uc.mem_write(0x201000+index*32,struct.pack('<I',key));uc.mem_write(0x202000+j*4,struct.pack('<I',index-j))
  uc.mem_write(0x203000,struct.pack('<I',target));uc.reg_write(UC_ARM64_REG_SP,0x204ff0);uc.reg_write(UC_ARM64_REG_X30,0x100000)
  for register,value in [(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x203000),(UC_ARM64_REG_X2,0x203008),(UC_ARM64_REG_X3,0x20300c)]:uc.reg_write(register,value)
  uc.emu_start(0x3dcce0c,0x100000,count=500);found=bool(uc.reg_read(UC_ARM64_REG_W0));index=struct.unpack('<I',uc.mem_read(0x20300c,4))[0];assert found==(target in[7,20,42]);assert not found or index==[7,20,42].index(target)
  fixtures.append({'wrapped':wrapped,'targetId':target,'found':found,'logicalIndex':index,'keys':[7,20,42],'physicalIndices':indices})

script='tools/extraction/capture_native_target_selection.py';identity='public/reference/native-combat/valueproperty-runtime-identity.json'
p={'schemaVersion':1,'authority':'Verified retained native executable source; diagnostic has no native invocation, writes, hooks, UI or heap scans.','derivedExecutableSha256':'6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40','collector':{'path':script,'sha256':sha((root/script).read_bytes())},'identityDependency':{'path':identity,'sha256':sha((root/identity).read_bytes())},'code':[{'name':n,'rva':hex(a),'length':l,'sha256':sha(read(a,l)),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(read(a,l),a)]}for n,a,l in regions],'dispatchSlots':{hex(k):hex(v)for k,v in slots.items()},'nativeSearchHostFixtures':fixtures,'sourceContract':{'hostController':'ActorRoot158/gen160; valid controller virtual1d8 must resolve exact35a5dd0 or its35a5dd8 dispatch trampoline, returning controller418 handle.','modeIdentity':'Only DefaultAttackMode constructor4772360 original-key relocation, baseOffset0, exactly one field0 and conditional-bit3-clear direct replacement. Other mode layouts stop.','manualIntent':'Getter2fc1fbc reads48; setter2fc1f44 emits ownerActor34/object ID and target ID. Historical4c is separate.','selectedIntent':'2fc65dc changes1f0, emits virtualc8→2fc6334→4aeb1a0→2fc62d4;1e8 is independently recorded. Neither ID alone establishes action recipient.','actorManager':'Root388 map2e70;3dcce0c unsigned binary search uses1c count when40zero,3c count otherwise. Wrapped mid maps to mid+array20[mid] modulo32; physical storage count1c bounds diagnostics. Entrystride32,key0,handle8,gen16;verifyActorRootc generation and34 objectID.','bracket':'Reread every used source slot/code range, map header/search/remap entry, mode/control handle and actor header; frames/clock separately reported. Equality is sequential/non-atomic.'},'admission':{'sourceTargetIntentIdentityDiagnostic':True,'hudHighlightEquivalence':False,'currentSkillRecipient':False,'damageAttribution':False,'enemyEffectiveStats':False},'limits':['Compiled method dispatch must agree with guarded current method slot; unknown overrides stop.','Relocation is checked for one named constructor family; global replacement alias uniqueness is not asserted.','Current selected intent may be zero, absent or stale/invalid; no nearest-actor or UI-name fallback.','No native tutorial/PvP equivalence or attack/hit success is inferred.']}
(root/'public/reference/native-combat/current-target-selection.json').write_text(json.dumps(p,indent=2)+'\n');print(sha((root/'public/reference/native-combat/current-target-selection.json').read_bytes()))
