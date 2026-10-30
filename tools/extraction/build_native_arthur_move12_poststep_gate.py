"""Replay the original Move12 post-step gate and bind its captured C5/1ac seam."""
from pathlib import Path
import json, hashlib, struct
from elftools.elf.elffile import ELFFile
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_LITTLE_ENDIAN
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import UC_ARM64_REG_X19, UC_ARM64_REG_SP
repo=Path(__file__).resolve().parents[2]
ref=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
elf_path=ref/'recovered/gamecore-live-executable/libGameCore-live-code.so'
f=elf_path.open('rb');elf=ELFFile(f)
entry=0x380dd18;end=0x380debc
seg=next(s for s in elf.iter_segments()if s['p_type']=='PT_LOAD' and s['p_vaddr']<=entry and end<=s['p_vaddr']+s['p_filesz'])
f.seek(entry-seg['p_vaddr']+seg['p_offset']);code=f.read(end-entry)
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
def fixture(c5,special,delta):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(entry&~4095,4096);u.mem_write(entry,code);u.mem_map(0x200000,4096);u.mem_map(0x300000,4096)
 context=0x200000;stack=0x300000+0x800
 u.mem_write(context+0xc5,bytes([c5]));u.mem_write(context+0x1ac,bytes([special]));u.mem_write(stack+0x18,struct.pack('<iii',*delta))
 trace=[]
 def observe(uc,pc,size,_):
  trace.append(pc)
  if pc in [0x380de08,0x380deb8]:uc.emu_stop()
 u.hook_add(UC_HOOK_CODE,observe);u.reg_write(UC_ARM64_REG_X19,context);u.reg_write(UC_ARM64_REG_SP,stack);u.emu_start(entry,0,count=100)
 assert trace[-1]in[0x380de08,0x380deb8]
 return dict(ignoreCollisionC5=bool(c5),special1ac=bool(special),requestedDeltaRaw=dict(zip('xyz',delta)),navigationRequested=trace[-1]==0x380de08,ignoreCollisionAfter=bool(u.mem_read(context+0xc5,1)[0]),deltaAfter=list(struct.unpack('<iii',bytes(u.mem_read(stack+0x18,12)))),visited=[hex(x)for x in trace])
fixtures=[fixture(c,s,d)for c,s,d in[(0,0,(480,0,0)),(1,0,(480,0,0)),(1,0,(-300,0,400)),(0,1,(480,0,0)),(1,1,(0,0,0)),(1,1,(0,37,0))]]
destination_entry=0x380d958;destination_end=0x380da88
f.seek(destination_entry-seg['p_vaddr']+seg['p_offset']);destination_code=f.read(destination_end-destination_entry)
def destination_fixture(previous_c5):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(entry&~4095,4096);u.mem_write(destination_entry,destination_code)
 u.mem_map(0x200000,0x4000);u.mem_map(0x300000,4096);u.mem_map(0x4bdd000,4096);u.mem_map(0x100000,4096)
 context=0x200000;actor=0x201000;template=0x202000;stack=0x300800;validator=0x100000
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));Q(context,template);Q(context+0xe8,actor);Q(0x4bdde48,validator)
 u.mem_write(validator,bytes.fromhex('20008052c0035fd6'));u.mem_write(context+0xc5,bytes([previous_c5]));u.mem_write(context+0x1ac,b'\x01')
 u.mem_write(stack+0x50,struct.pack('<iiiBB',100,0,200,0,1));calls=[]
 def observe(uc,pc,size,_):
  if pc==validator:
   from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_W2,UC_ARM64_REG_W3
   calls.append(dict(entityWrapper=hex(uc.reg_read(UC_ARM64_REG_X0)),candidate=list(struct.unpack('<iii',bytes(uc.mem_read(uc.reg_read(UC_ARM64_REG_X1),12)))),flags=[uc.reg_read(UC_ARM64_REG_W2),uc.reg_read(UC_ARM64_REG_W3)]))
  if pc==0x380da84:uc.emu_stop()
 u.hook_add(UC_HOOK_CODE,observe);u.reg_write(UC_ARM64_REG_X19,context);u.reg_write(UC_ARM64_REG_SP,stack);u.emu_start(destination_entry,0,count=100)
 assert len(calls)==1
 return dict(previousC5=bool(previous_c5),ignoreCollisionAfter=bool(u.mem_read(context+0xc5,1)[0]),special1acAfter=bool(u.mem_read(context+0x1ac,1)[0]),destination=list(struct.unpack('<iii',bytes(u.mem_read(context+0x94,12)))),calls=calls)
destination_fixtures=[destination_fixture(0),destination_fixture(1)]
cap=ref/'recovered/arthur-solo/action-move12-1029-p';summary=json.loads((cap/'summary.json').read_text());a=(cap/'move12-event-0.bin').read_bytes();b=(cap/'move12-event-0-end.bin').read_bytes();receipt=next(x for x in summary['receipts']if x['name']=='move12-event-0')
assert a==b and sha(a)==receipt['sha256'] and len(a)==receipt['length'] and all(summary[k]for k in['stableUsedBytes','mapsEqual','usedMappingsEqual'])
assert a[0x38+0xc5]==1 and a[0x38+0x1ac]==0
p={'schemaVersion':1,'scope':'Original Move12 post-step ordinary-navigation gate and positive destination flag producer; not destination projection, position commit or general special1ac correction.','source':{'entry':hex(entry),'navigationEntry':hex(0x380de08),'skipNavigationEntry':hex(0x380deb8),'finding':'C5nonzero/1aczero branches directly to candidate assembly, skipping2383d24. C5zero requests ordinary post-step navigation. C5nonzero/1acnonzero takes separate direction-projection logic; zeroXZ clearsC5 and enters navigation.','limits':['No claim that1ac is globallyzero; the guarded snapshot and separately admitted positive destination branch supply it.','PositiveXZ/special1ac correction remains unsupported by the new helper.','Skipping2383d24 does not skip destination force projection, area validation, groundmetadata, lockY, setter, notifications or Leave.']},'capturedContext':{'directory':str(cap),'summarySha256':sha((cap/'summary.json').read_bytes()),'eventReceipt':receipt,'contextOffset':56,'ignoreCollisionC5':1,'special1ac':0,'stableUsedBytes':True,'mapsEqual':True,'usedMappingsEqual':True,'qualification':'Historical accepted75ms Move12 context. Later ground/grid/receiver captures are separate guarded observations, not one atomic state.'},'execution':{'engine':'UnicornARM64 host-only','targetInvocations':0,'stubs':[],'boundary':'Execution stops at original branch destinations before either downstream path executes.','fixtures':fixtures},'positiveDestinationProducer':{'actual':'Original380d958..380d9dc stores destination, clears1ac and preservesC5 on world validator true.','suppliedProvider':'Validator returntrue is supplied explicitly, with flags0/0 recorded; no geometry is claimed by this fixture.','fixtures':destination_fixtures,'code':{'rva':hex(destination_entry),'length':len(destination_code),'sha256':sha(destination_code),'bytesHex':destination_code.hex()}},'code':{'rva':hex(entry),'length':len(code),'sha256':sha(code),'bytesHex':code.hex(),'instructions':[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in cs.disasm(code,entry)]}}
out=repo/'public/reference/native-combat/arthur-move12-poststep-gate.json';out.write_text(json.dumps(p,indent=2)+'\n')
profile=repo/'src/native-arthur-move12-poststep-gate-profile.ts';profile.write_text('export const NATIVE_ARTHUR_MOVE12_POSTSTEP_GATE_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-move12-poststep-gate.json',sha256=sha(out.read_bytes())),separators=(',',':'))+' as const;\n')
print('Saved',out,'with',len(fixtures),'original ARM64 gate fixtures')
