"""Selected valid-destination MoveActor correction branch, isolated host replay."""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import *
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');f=(ref/'recovered/gamecore-live-executable/libGameCore-live-code.so').open('rb');e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];sha=lambda b:hashlib.sha256(b).hexdigest()
def raw(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
ranges=[('Complete correction branch carrier',0x381221c,0x1050),('Accepted point correction carrier',0x41017d0,0x280)]
def fixture(current,destination,height):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,a,n in ranges:
  pages.update(range(a&~4095,(a+n+4095)&~4095,4096))
 slots={0x4a4e9c8:'noop',0x4a43a88:'singleton',0x4b3bd80:'singleton',0x4b2cd40:'false',0x4a54000+0xb08:'true',0x4a54000+0xc00:'height',0x4a4ea08:'noop',0x4a4e9e8:'false',0x4bdde48:'true',0x4b5b320:'false',0x4a54c40:'noop',0x4bddf18:0x41017d0}
 pages.update(k&~4095 for k in slots);pages.update([0x49af000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x207000,0x208000,0x300000])
 direct={0x2283534:'false',0x222c9a0:'noop',0x380ea0c:'false',0x2de303c:'dimension',0x257f3a8:'commit'};pages.update(k&~4095 for k in direct)
 for p in pages:u.mem_map(p,4096)
 for _,a,n in ranges:u.mem_write(a,raw(a,n))
 Q=lambda p,v:u.mem_write(p,struct.pack('<Q',v));W=lambda p,v:u.mem_write(p,struct.pack('<I',v&0xffffffff));vec=lambda p,v:u.mem_write(p,struct.pack('<iiiBB',*v,0,1));C=0x200000;T=0x201000;A=0x202000;X=0x203000;S=0x204000;V=0x205000;G=0x206000;OBJ=0x207000;RET=0x100000
 stubs={k:0x100010+i*0x10 for i,k in enumerate(['noop','singleton','false','true','height','dimension','commit'])};calls=[]
 for p in list(stubs.values())+[RET]:u.mem_write(p,bytes.fromhex('c0035fd6'))
 for p,v in slots.items():Q(p,stubs[v]if isinstance(v,str)else v)
 for p in direct:u.mem_write(p,bytes.fromhex('c0035fd6'))
 Q(C,T);Q(C+0xe8,A);Q(A+0x2f0,0x208000);W(0x208000+0x1e0,129);vec(C+0x94,destination);vec(C+0x120,current);vec(C+0x40,current);Q(A+0x250,X);Q(OBJ,OBJ);Q(0x49afff0,G);Q(G,S);Q(S,S);Q(S+0x298,V);Q(V,V+0x100);Q(V+0x100+0x228,stubs['noop']);W(X+0xb0,0)
 def hook(uc,p,size,_):
  key=next((k for k,v in stubs.items()if v==p),None)or direct.get(p)
  if key=='singleton':uc.reg_write(UC_ARM64_REG_X0,OBJ)
  elif key=='false':uc.reg_write(UC_ARM64_REG_X0,0)
  elif key=='true':uc.reg_write(UC_ARM64_REG_X0,1)
  elif key=='height':W(uc.reg_read(UC_ARM64_REG_X3),height);calls.append({'kind':'height','point':list(struct.unpack('<iii',bytes(u.mem_read(uc.reg_read(UC_ARM64_REG_X1),12))))})
  elif key=='commit':calls.append({'kind':'physicalCommitRequest','point':list(struct.unpack('<iii',bytes(u.mem_read(uc.reg_read(UC_ARM64_REG_X1),12)))),'flag':uc.reg_read(UC_ARM64_REG_W2)})
  elif key=='dimension':calls.append({'kind':'dimensionChange','value':uc.reg_read(UC_ARM64_REG_W1)})
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,C);u.reg_write(UC_ARM64_REG_SP,0x300ff0);u.reg_write(UC_ARM64_REG_LR,RET)
 try:u.emu_start(0x381221c,RET,count=5000)
 except UcError as ex:raise RuntimeError(f'pc={u.reg_read(UC_ARM64_REG_PC):x} {ex}')
 return {'current':current,'destination':destination,'resolvedHeight':height,'contextDestinationAfter':list(struct.unpack('<iii',bytes(u.mem_read(C+0x94,12)))),'calls':calls}
fixtures=[fixture(*v)for v in[((0,0,0),(9000,0,0),0),((4000,0,100),(9000,0,100),55),((-100,4,200),(-300,8,900),-30)]]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);proof={'schemaVersion':1,'scope':'Conditional valid-destination branch of381221c, source request to physical setter; not admission of all ordinary leaves.','guards':{'contextFlags':'190=191=1a8=CD=C4=0; contextType8=0; no field refs; template170false, moveTypea8=0.','scope':'Dimension-space lookup35bcb7c returnsfalse; current dimension2283534=0; destination same initialized native frame.','geometry':'237f228 accepts context94 destination;2384940 height resolved input;41017d0 accepted40fe138 branch and23854ec leaves destination unchanged.','receiver':'Direct actor current transform; parent28null. Frame/service/dimension callbacks nonmutating. All outer MoveActorLeave guards/path reaching381221c remain separate.'},'finding':'Selected valid-destination branch resolves height into context94 and issues257f3a8 physicalCommitRequest of that destination even if current position is short of it. This is a conditional end correction, not proof of200ms physical arrival.','route':['381221c→381247c→38125c4→3812608→38127cc (selected flags/type/defaults)','381282c validatesdestination,381285c resolvesheight,3812a30 updatestransformbaseheight andservicecallback','3812a98→41017d0 acceptedpoint branch returnsdestination afterunchangedgrounding','3812e5c storescorrectedcontext94;2de303c requestsdimension;257f3a8 requestsphysicalcommit flagfalse'],'emulation':{'engine':'Unicorn ARM64 host only','targetInvocations':0,'actual':['381221c entire selected branch control/arithmetic','41017d0 accepted point branch'],'stubs':['Dimension-space lookupfalse; currentdimension0','Valid-destination andpoint-validator returntrue (explicit admissions)','Heightquery writes supplied height','Metadata0/grounding unchanged','Frame/service/log callbacks nonmutating','380ea0c selected predicatefalse resolved admission','2de303c dimensionchange and257f3a8 commit record requests only; no actor execution'],'fixtures':fixtures},'remaining':['Need bind outer C5/1a6/1a7 controller route reaching this branch for an actual Arthur context.','Invalid destination or validation/projection false cases use further navigation algorithms, not this helper.','Actual installed transform/setter separately admitted by position-commit ledger; no actualArthur receiver observed.'],'code':[{'label':l,'rva':hex(a),'length':n,'sha256':sha(raw(a,n)),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(raw(a,n),a)]}for l,a,n in ranges]}
p=root/'public/reference/native-combat/arthur-s1-leave-position.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()),fixtures)
