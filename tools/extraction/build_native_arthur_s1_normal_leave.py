"""Bounded HitTriggerDuration leave-worker gate; host only, no target invocation."""
from pathlib import Path
import struct,json,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');image=ref/'recovered/gamecore-live-executable/libGameCore-live-code.so';f=image.open('rb');e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];sha=lambda b:hashlib.sha256(b).hexdigest()
def raw(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
a=0x2f485a4;n=0xc4;code=raw(a,n)
def fixture(leave):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [a&~4095,0x4a4e000,0x4ae5000,0x100000,0x200000,0x201000,0x300000]:u.mem_map(p,4096)
 u.mem_write(a,code);Q=lambda p,x:u.mem_write(p,struct.pack('<Q',x));C=0x200000;T=0x201000;LOGGER=0x100010;WORKER=0x100020
 for p in [LOGGER,WORKER]:u.mem_write(p,bytes.fromhex('c0035fd6'))
 Q(0x4a4e9c8,LOGGER);Q(0x4ae51b8,WORKER);Q(C+0xc8,T);u.mem_write(T+0x2a3,bytes([int(leave)]));calls=[]
 def hook(uc,p,size,_):
  if p==WORKER:calls.append({'context':hex(uc.reg_read(UC_ARM64_REG_X0)),'reference':hex(uc.reg_read(UC_ARM64_REG_X1)),'forceLeaveArgument':uc.reg_read(UC_ARM64_REG_W2)})
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,C);u.reg_write(UC_ARM64_REG_X1,0x200800);u.reg_write(UC_ARM64_REG_SP,0x300ff0);u.emu_start(a,0x2f48668,count=200)
 return {'ordinaryContextD0':0,'fieldReferenceFlags2c3':0,'bTriggerWhenLeave':leave,'workerCalls':calls,'stoppedBeforeFurtherCleanup':True}
fixtures=[fixture(False),fixture(True)];cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
proof={'schemaVersion':1,'scope':'Selected ordinary A4 HitTriggerDuration leave-worker gate only. Not complete receiver lifecycle or candidate dispatch.','dependencies':{'public/reference/native-combat/arthur-s1-runtime.json':sha((root/'public/reference/native-combat/arthur-s1-runtime.json').read_bytes())},'sourceImage':{'path':str(image),'sha256':sha(image.read_bytes())},'route':{'eventLeave':'2f571e8→2f57194→2f485a4(context+38), then common result publication2af3474','ordinaryGate':'contextD0=0 and template2c3 sign bit clear read template2a3 bTriggerWhenLeave directly; false branches to2f48668 without worker2f4f4f4; true invokes worker with w2=1.','selectedDefault':'Existing arthur-s1-runtime.json binds template bTriggerWhenLeave omitted/defaultfalse through native ctor3512cec clear294..2a3/property159. No field-reference override admitted.','normalClock':'Fresh ordinary active Duration.Update interval1000 permits first normal query in A4 own-clock300..600; leave does not add this worker under selected false gate.'},'limitations':['The fixture stops at2f48668 before further cleanup; callbacks behind other flags are not executed or claimed absent.','Actual receiver entry/setup, collisions, candidate availability, result publication, forced dispatch and event skipping remain independent.','A4 actual actor receiver is not observed in current HouYi runtime.','No complete Game dash or normal-hit adapter is supplied.'],'emulation':{'engine':'Unicorn ARM64 host only','targetInvocations':0,'actual':'Native ordinary leave gate instructions','stubs':['232dbd8 instrumentation logger returns without mutation','2f4f4f4 records arguments rather than performing hits'],'fixtures':fixtures},'code':{'rva':hex(a),'length':n,'sha256':sha(code),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(code,a)]}}
p=root/'public/reference/native-combat/arthur-s1-normal-leave.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()),fixtures)
