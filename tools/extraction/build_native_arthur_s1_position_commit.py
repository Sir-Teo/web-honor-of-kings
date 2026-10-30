"""Accepted native candidate→common position receiver host chain, no target writes."""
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
def fixture(current,candidate,lockY):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,a,n in ranges:
  for p in range(a&~4095,(a+n+4095)&~4095,4096):pages.add(p)
 for p in pages|{0x4bdd000,0x4b5b000,0x4a54000,0x4b52000}:u.mem_map(p,4096)
 u.mem_map(0x100000,4096);u.mem_map(0x200000,0x10000);u.mem_map(0x300000,0x10000)
 for _,a,n in ranges:u.mem_write(a,raw(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));N=0x200000;O=0x201000;TR=0x202000;VT=0x203000;P=0x204000;C=0x205000;META=0x206000;CELL=0x207000;RET=0x100000;YES=0x100010;NO=0x100020;POST=0x100030
 for a in[RET,YES,NO,POST]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4bdde48,YES),(0x4b5b320,NO),(0x4a54c30,NO),(0x4bdde30,0x40fded8),(0x4b523f8,0x389aa50),(0x4b52448,0x389aa8c),(0x4b52358,0x3899fcc),(0x4b52418,0x389aa68),(0x4b52468,0x389aa9c),(0x4b52378,POST)]:Q(a,v)
 Q(N,O);Q(O+0x30,TR);u.mem_write(O+0xf3,bytes([int(lockY)]));Q(TR,VT);Q(VT+0x138,0x389a7e4);Q(TR+0x60,P);u.mem_write(P,struct.pack('<3iBB',*current,0,1));u.mem_write(C,struct.pack('<3iBB',*candidate,0,1));events=[]
 def hook(uc,a,n,_):
  if a in[YES,NO]:uc.reg_write(UC_ARM64_REG_W0,int(a==YES))
  if a==POST:events.append('position-change-notification')
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,N);u.reg_write(UC_ARM64_REG_W1,0);u.reg_write(UC_ARM64_REG_W2,1);u.reg_write(UC_ARM64_REG_X3,P);u.reg_write(UC_ARM64_REG_X4,C);u.reg_write(UC_ARM64_REG_X5,CELL);u.reg_write(UC_ARM64_REG_X6,META);u.reg_write(UC_ARM64_REG_LR,RET);
 try:u.emu_start(0x40fe684,RET,count=10000)
 except UcError:print('failedPC',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 return {'current':dict(zip('xyz',current)),'candidate':dict(zip('xyz',candidate)),'resolvedOwnerLockYFlag':lockY,'nativePositionAfter':dict(zip('xyz',struct.unpack('<3i',u.mem_read(P,12)))),'nativeReturn':u.reg_read(UC_ARM64_REG_W0),'notifications':events}
fixtures=[fixture(a,b,c)for a,b,c in[((0,0,0),(990,0,0),False),((0,0,0),(594,0,792),False),((100,50,200),(1090,100,200),False),((100,50,200),(1090,100,200),True),((100,0,200),(100,0,200),False)]]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);proof={'schemaVersion':1,'scope':'Supplied accepted native candidate→physical storage common receiver, notnavigation validity oractualArthur installation.','dependencies':{str(p.relative_to(root)):sha(p.read_bytes())for p in[out/'arthur-s1-dash-step.json',out/'angela-s1-spawn-space.json']},'chain':['MoveActor380e274→40fe684 validatescandidate through40fe138. Acceptedtrue branch skips410156c fallbackprojection.','SelectedIgnoreCollision1argument enablesmetadata/groundlookup; fixtureadmitscallbackdoesnotmutatecandidate.','40fe730→40fded8: whenownerF3true preserveincomingcurrentY; otherwiseusecandidateXYZ.','Directcurrenttransformselection owner28mode0→owner30handle; virtual138→admittedcommonreceiver389a7e4.','Samecell path→3899fcc→389aa9c writescandidateXYZ topositionpointer*object60; subsequentnotification isseparate. Getter389aa8creadssamestorage.'],'admissions':['ActualcandidatealreadyresolvedafterforceProject/navigation/flushconstraints; source40fe138acceptstrue','Ground/metadataqueryleavecandidateunchanged; originalMoveActorflags/callbackscopesuccessful','Initializedsamecell/integerframe; admittedcommontransformreceiverfamily andvalidowner/handle','Nooverrides/poststorecallbacks alternewposition; frameconversionbranchandindexedtransformmode excluded','OwnerF3lockYflagresolvedinput, notassumedglobaldefault'],'emulation':{'engine':'UnicornARM64hostonly','targetInvocations':0,'actual':['Complete40fe684acceptedbranch','Complete40fded8positionhandoff','Samecellvirtual138/389a7e4','Nativepositionequality/store','Nativeunchangedframehelper'],'stubs':['40fe138pointvalidatorreturnstrue suppliedadmission','Metadataqueryreturns0; groundcallbackfalsewithoutpointmutation','Post-position notificationrecordswithoutcallbackmutation'],'fixtures':fixtures},'remaining':['410156cforceprojection/Navgeometry actualalgorithmsunclosed','2383d24/2383444postdisplacement constraintoutputsremaincallerresolved','MoveActorLeave can reproject/correctposition dependingruntimeflags; statuscompletiondoesnotestablishunchangedpose','NoactualArthurcurrentstateorinstalledcommonreceiverobservationclaimed'],'code':[{'label':l,'rva':hex(a),'length':n,'sha256':sha(raw(a,n)),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(raw(a,n),a)]}for l,a,n in ranges]}
p=out/'arthur-s1-position-commit.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()),fixtures)
