"""Selected self equality and buff-layer stages; other aggregate filters not emulated."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data

def fixture(layers,same=True,aggregate=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2c55000,0x4000),(0x4ac6000,4096),(0x4ad0000,4096),(0x22cc000,0x2000),(0x2fd9000,4096),(0x4a4e000,4096),(0x4a4a000,4096),(0x4aec000,4096),(0x10f8000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in [(0x2c55ca0,0x40),(0x2c56eb8,0x12c),(0x22cc51c,0x9c),(0x2fd9f08,0x6c),(0x22cd330,0x90)]:u.mem_write(a,data(a,n))
 if aggregate:
  from elftools.elf.elffile import ELFFile
  image=REF/'recovered/gamecore-live-executable/libGameCore-live-code.so'
  u.mem_write(0x2c55000,data(0x2c55000,0x4000))
  with image.open('rb')as f:
   for sec in ELFFile(f).iter_sections():
    if sec['sh_type']=='SHT_RELA':
     for r in sec.iter_relocations():
      if 0x4ac6e00<=r['r_offset']<0x4ac6f60:u.mem_write(r['r_offset'],struct.pack('<Q',r['r_addend']))
 jump=REF/'recovered/angela-passive-mark/s2-filter-comparator-jump.bin';u.mem_write(0x10f8ac5,jump.read_bytes())
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));ret=0x100000;noop=ret+16;u.mem_write(noop,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4a4e9c8,noop),(0x4a4a9b8,0x22cc51c),(0x4aec210,0x2fd9f08),(0x4a4aa18,0x22cd330)]:Q(a,v)
 c=0x200000;t=0x201000;selfref=0x202000;candidate=0x202100;actor=0x203000;buff=0x204000;entries=0x205000;context=0x206000
 Q(c,t);Q(selfref,actor);Q(candidate,actor if same else actor+0x800);Q(actor+0x200,buff);Q(buff+0x48,entries);Q(entries,context)
 for a in [selfref+8,candidate+8,actor+0xc,buff+0xc,actor+0x208,entries+8,context+0xc]:W(a,7)
 W(buff+0x64,1 if layers else 0);W(context+0x10,169920);W(context+0x70,layers);B(t+0x113,1);B(t+0x120,1);W(t+0xc0,169920);W(t+0xc4,5);W(t+0xc8,3)
 if aggregate:
  # Remaining selected template flags use source constructor defaults.
  B(t+0x111,1);B(t+0x112,1);W(t+0xdc,-1);W(t+0xec,-1);W(t+0xf4,3)
  Q(0x4ad0920,0x207000) # explicit empty global fallback-handle input
  for r,v in [(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,selfref),(UC_ARM64_REG_X2,candidate),(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
  equality=same
 else:
  for r,v in [(UC_ARM64_REG_X0,t+0x113),(UC_ARM64_REG_X19,c),(UC_ARM64_REG_X20,candidate),(UC_ARM64_REG_X21,selfref)]:u.reg_write(r,v)
  u.emu_start(0x2c55ca0,0x2c55ce0,count=1000)
  equality=bool(u.mem_read(c+0x2e,1)[0])
  for r,v in [(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,candidate),(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 # Different candidate is a valid separate actor withoutbuff; queryreturnsfalse.
 if not same:W(actor+0x80c,7)
 u.emu_start(0x2c559c4 if aggregate else 0x2c56eb8,ret,count=10000)
 return {'preparedSelfAndCandidateSame':same,'matching169920Layers':layers,'selfStageResult':equality,'selectedStagesResult':bool(u.mem_read(c+0x2e,1)[0])}
def main():
 fs=[fixture(n,s)for s in [True,False]for n in range(5)];assert [f['selectedStagesResult']for f in fs]==[False,False,False,True,True]+[False]*5
 deps=[]
 for name in ['hou-yi-passive.json','angela-s2-passive-mark-gate.json','angela-s1-fly-admission.json']:
  p=ROOT/'public/reference/native-combat'/name
  if not p.exists():p=ROOT/'public/reference/native-projectiles'/name
  if p.exists():deps.append({'url':'/'+str(p.relative_to(ROOT/'public')),'sha256':sha(p.read_bytes())})
 proof={'schemaVersion':1,'scope':'Prepared original P1E2 self equality plusbuff169920 signed>=3 stages; not universal aggregate admission','codeVersion':'12.1.1.6','dependencies':deps,'sourceStages':{'self':'bOnlySelf113 true;2c55ca4..cdc requires valid self handle then compares candidate pointerandgeneration exactly. It writes component2e equality result.','buff':'2c56eb8 reads literal120=true,C0=169920,C4=5,C8=3,no reference overrides.22cc51c validatescandidateActor/Buff200 handles;2fd9f08 scans firstmatchingvalidcontext and returns70layers,missing0.22cd330 operator5 is signed>=. Failedcheck clears2e;passdoesnotrestorefalse.','ordering':'Selfstage occursbeforeaggregate helpercall2c565e8 to4ac6eb0. ELFrelocationbinds2c56eb8 but freshslotbindingstillseparate; helperfixtures invokeactualbodydirectly.','remainingAggregate':'Other optionalfilterstages/overrides andtailfilters mustnotrejectorrestore. Thisproofdoesnotemulatewholeaggregate; itdoesnotturnpresentlayersintoautomaticcastadmission.'},'fixtures':fs,'code':[{'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex()}for a,n in [(0x2c55ca0,0x40),(0x2c56eb8,0x12c),(0x22cc51c,0x9c),(0x2fd9f08,0x6c),(0x22cd330,0x90),(0x2c565d8,0x18)]],'fixtureContract':{'originalARM64':True,'selfSliceEntry':'literalbOnlySelfalreadyloadedtrue;preparedvalidselfhandle','onlyCallStub':'debugno-op','queryCountComparator':'originalinstructions plusretainedinitializedjumpbytes','targetCalls':0,'wholeAggregate':False},'limits':['Thisdoesnotestablishsame-tickselfcombineorderingor synchronouschildinstallation.','Firstmatchingcontextreturn is sourcebehavior, notsumofindependentstackobjects.','Actualgen/actor/contextownership andoverrides remain callerinputs.']}
 p=ROOT/'public/reference/native-combat/hou-yi-passive-gate.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(p,sha(p.read_bytes()))
if __name__=='__main__':main()
