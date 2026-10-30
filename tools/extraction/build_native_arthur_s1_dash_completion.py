"""MoveActor ordinary common leave completion publication; no claim of arrival."""
from pathlib import Path
import struct,json,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import *
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=root/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest();f=(ref/'recovered/gamecore-live-executable/libGameCore-live-code.so').open('rb');e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];r={q['r_offset']:q['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for q in s.iter_relocations()}
def raw(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
ranges=[('Common leave completed flag request',0x380f194,0x2c),('Flag setter thencleanup',0x381a8d8,0x10),('MoveActor result',0x380f988,0x168),('Result thunk',0x381f980,0x1c),('Common leave resultpublication',0x2af3474,0x50),('Actual MoveActor leave',0x380ebc0,0xdc8),('MoveActor leavewrapper',0x381f920,0x64)]
def fixture(commonLeave,initialComplete):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,a,n in ranges:
  for p in range(a&~4095,(a+n+4095)&~4095,4096):pages.add(p)
 for p in pages|{0x4b4b000,0x4b4a000,0x4ad0000,0x10fa000}:u.mem_map(p,4096)
 u.mem_map(0x100000,4096);u.mem_map(0x200000,0x10000);u.mem_map(0x300000,0x10000)
 for _,a,n in ranges:u.mem_write(a,raw(a,n))
 u.mem_write(0x10fab38,(ref/'recovered/arthur-s1-moveactor-result-jump.bin').read_bytes());Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));E=0x200000;C=E+0x38;T=0x201000;VT=0x202000;A=0x203000;REF=0x204000;RET=0x100000;NOP=0x100010;PUB=0x100020
 for a in[RET,NOP,PUB]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4b4b098,NOP),(0x4b4b168,0x381a8d8),(0x4b4b218,NOP),(0x4b4b4c0,0x381f980),(0x4b4ae88,0x380f988),(0x4ad04c0,PUB)]:Q(a,v)
 Q(E,VT);Q(VT+0xf8,0x381f990);Q(C,T);u.mem_write(C+0x1a4,bytes([int(initialComplete)]));Q(REF,A);events=[]
 def hook(uc,a,n,_):
  if a==PUB:events.append({'value':uc.reg_read(UC_ARM64_REG_W2),'valid':uc.reg_read(UC_ARM64_REG_W3),'flag16':uc.reg_read(UC_ARM64_REG_W4)})
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0)
 if commonLeave:u.reg_write(UC_ARM64_REG_X20,C);u.emu_start(0x380f194,0x380f1c0,count=1000)
 u.reg_write(UC_ARM64_REG_X0,E);u.reg_write(UC_ARM64_REG_X1,REF);u.reg_write(UC_ARM64_REG_LR,RET);u.emu_start(0x2af3474,RET,count=1000);return {'commonLeaveReached':commonLeave,'initialCompleted':initialComplete,'completedAfter':u.mem_read(C+0x1a4,1)[0],'publications':events}
fixtures=[fixture(c,b)for c,b in[(False,False),(True,False),(True,True)]]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);proof={'schemaVersion':1,'scope':'Completion statusonordinaryvalidcommon MoveActorLeave, distinctfromphysicalarrival.','dependencies':{str(p.relative_to(root)):sha(p.read_bytes())for p in[out/'arthur-s1-offset-producer.json',out/'arthur-s1-dash-step.json',out/'projectile-event-boundary.json',out/'angela-s2-conditional-lifecycle.json']},'sourceBoundary':{'track':12,'start':0,'authoredDuration':200,'within':'Durationeventupdateat<=200inclusive; firststrictcrossing>200invokesleavebeforeactiveupdate. Callerclock/entryadmissionsremainrequired.','normalCommonLeave':'380ebc0requiresvalidcontextE8handle/generation,1a5false,validActorController158handle/generation. Ordinarycleanup/nointerveningcallbackmutation reaches380f194..1bc andcalls381a8d8(true), writingcontext1a4 regardlessofearlierphysicalarrival.','publication':'MoveActorleavewrapper381f920 calls380ebc0 then2af3474→virtualf8→380f988. SourcecheckType0reads1a4 andpublishesboolvalue/valid through2d28134 resulttable. LaterA4conditionaltracksseethisresultunderforwardActiondirtyreevaluationproof.','semantic':'Resulttrue canmeanmovementeventsuccessfullyleft, notthatrawtargetwasreached. Physicaldistancepredicate31andtypepredicates29/30areseparatefromthisbit.','limits':['Noinvalidactor/controller/1a5errorbranchconvertedtosuccess.','NoactualArthurreceiveradmitted; sourceguardedordinarymodelonly.','Commonleavecleanupreceivercallbacks/flags/pool/state changesmustnotmutateexecutionscopebeforepublication.','No claimexact200wallclocktrigger orfinalphysicalpose fromthisstatus.']},'emulation':{'engine':'UnicornARM64hostonly','targetInvocations':0,'actual':['Common leave completioninstructionblock','Nativecompletion1a4store','Native380f988checkType0result','Common2af3474publicationwrapper'],'stubs':['Leavecleanup3818490 andcompletioncleanup381b918 noreceiverexecution','Resulttablepublicationrecordsonly'],'fixtures':fixtures},'code':[{'label':l,'rva':hex(a),'length':n,'sha256':sha(raw(a,n)),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(raw(a,n),a)]}for l,a,n in ranges]}
p=out/'arthur-s1-dash-completion.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()),fixtures)
