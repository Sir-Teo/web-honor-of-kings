"""Indexed/direct physical storage with explicit separate ground outputs; host-only."""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import *
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=root/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest();f=(ref/'recovered/gamecore-live-executable/libGameCore-live-code.so').open('rb');e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];r={q['r_offset']:q['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for q in s.iter_relocations()}
def raw(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
ranges=[('Accepted vsprojectedcandidate dispatch',0x40fe684,0x234),('Physicalposition receiver selection',0x40fded8,0x1a8),('Common-cellreceiver',0x389a7e4,0xb8),('Commonposition change/store/notify',0x3899fcc,0xcc),('Position getter',0x389aa50,0xc),('Position getterleaf',0x389aa8c,8),('Position storethunk',0x389aa68,0xc),('Position storeleaf',0x389aa9c,0x18),('Commonframe unchanged',0x222c9a0,0x138)]
def fixture(current,candidate,lockY,mode,ground_height,ground_success,height_seed,material_seed):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,a,n in ranges:
  for p in range(a&~4095,(a+n+4095)&~4095,4096):pages.add(p)
 for p in pages|{0x4bdd000,0x4b5b000,0x4a54000,0x4b52000}:u.mem_map(p,4096)
 u.mem_map(0x100000,4096);u.mem_map(0x200000,0x10000);u.mem_map(0x300000,0x10000)
 for _,a,n in ranges:u.mem_write(a,raw(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));N=0x200000;O=0x201000;TR=0x202000;VT=0x203000;P=0x204000;C=0x205000;META=0x206000;CELL=0x207000;RET=0x100000;YES=0x100010;NO=0x100020;POST=0x100030;GROUND=0x100040
 for a in[RET,YES,NO,POST,GROUND]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4bdde48,YES),(0x4b5b320,NO),(0x4a54c30,GROUND),(0x4bdde30,0x40fded8),(0x4b523f8,0x389aa50),(0x4b52448,0x389aa8c),(0x4b52358,0x3899fcc),(0x4b52418,0x389aa68),(0x4b52468,0x389aa9c),(0x4b52378,POST)]:Q(a,v)
 Q(N,O);W(O+0x28,mode);Q(O+0x30,TR);W(TR+0xb0,17);
 if mode:
  PROP=0x208000;ELEMENT=0x209000;Q(O+0x48,PROP);W(PROP+0x50,0);Q(PROP+0x10,ELEMENT);Q(ELEMENT,TR)
 u.mem_write(O+0xf3,bytes([int(lockY)]));Q(TR,VT);Q(VT+0x138,0x389a7e4);Q(TR+0x60,P);u.mem_write(P,struct.pack('<3iBB',*current,0,1));u.mem_write(C,struct.pack('<3iBB',*candidate,0,1));W(META,height_seed);u.mem_write(CELL,bytes([material_seed]));events=[]
 def hook(uc,a,n,_):
  if a in[YES,NO]:uc.reg_write(UC_ARM64_REG_W0,int(a==YES))
  if a==POST:events.append('position-change-notification')
  if a==GROUND:
   W(uc.reg_read(UC_ARM64_REG_X1),ground_height);uc.mem_write(uc.reg_read(UC_ARM64_REG_X2),b'\x00');uc.reg_write(UC_ARM64_REG_W0,int(ground_success))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,N);u.reg_write(UC_ARM64_REG_W1,0);u.reg_write(UC_ARM64_REG_W2,1);u.reg_write(UC_ARM64_REG_X3,P);u.reg_write(UC_ARM64_REG_X4,C);u.reg_write(UC_ARM64_REG_X5,CELL);u.reg_write(UC_ARM64_REG_X6,META);u.reg_write(UC_ARM64_REG_LR,RET);
 try:u.emu_start(0x40fe684,RET,count=10000)
 except UcError:print('failedPC',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 return {'current':dict(zip('xyz',current)),'candidate':dict(zip('xyz',candidate)),'resolvedOwnerLockYFlag':lockY,'nativePositionAfter':dict(zip('xyz',struct.unpack('<3i',u.mem_read(P,12)))),'nativeReturn':u.reg_read(UC_ARM64_REG_W0),'entityMode':mode,'groundHeightProvider':ground_height,'groundAccepted':ground_success,'previousTransformB0':17,'callerHeightSeed':height_seed,'callerMaterialSeed':material_seed,'callerHeightAfter':struct.unpack('<i',u.mem_read(META,4))[0],'callerMaterialAfter':u.mem_read(CELL,1)[0],'storedTransformB0':struct.unpack('<i',u.mem_read(TR+0xb0,4))[0],'notifications':events}


fixtures=[fixture((100,37,200),(1090,99,200),lock,mode,height,ok,seed,27)for mode in[0,1]for lock in[False,True]for height in[0,50]for ok in[False,True]for seed in[0,23]]
proof={'schemaVersion':1,'scope':'Original40fe684 accepted world branch with actual ground BOOL and explicit caller output seeds; not height-provider geometry or live ActorRoot getterbinding.','dependencies':[{'url':'/reference/native-combat/arthur-indexed-position-store.json','sha256':sha((out/'arthur-indexed-position-store.json').read_bytes())},{'url':'/reference/native-combat/arthur-position-ground-outcome.json','sha256':sha((out/'arthur-position-ground-outcome.json').read_bytes())}],'emulation':{'targetInvocations':0,'fixtures':fixtures,'providers':['Worldvalidatortrue','Groundcallbackexplicitheight/meta0 and BOOL','Nonmutating positionnotification recorder']},'findings':['Physical candidateXYZ is stored even when the ground callback returnsfalse.','Falsecallback preserves caller X5 material and X6 height outputs; B0 is updated from the preserved height, not previousB0 and not the ignored callback output.','Truecallback replaces X5/X6 with returned material0/height, and B0 uses that height.','MoveActor source380dcb4 seeds sp30 height from actual transformA8(rawB0); source380dd10 seeds sp14 material/frame. Those exact current getterinputs remain caller obligations.'],'code':[{'rva':hex(a),'length':n,'sha256':sha(raw(a,n)),'bytesHex':raw(a,n).hex()}for _,a,n in ranges]};p=out/'arthur-position-ground-output-seeds.json';p.write_text(json.dumps(proof,indent=2)+'\n');(root/'src/native-arthur-ground-output-seeds-profile.ts').write_text('export const NATIVE_ARTHUR_GROUND_OUTPUT_SEEDS_SOURCE='+json.dumps({'url':'/reference/native-combat/arthur-position-ground-output-seeds.json','sha256':sha(p.read_bytes())},separators=(',',':'))+' as const;\n');print(json.dumps({'fixtures':len(fixtures),'sha256':sha(p.read_bytes())}))
