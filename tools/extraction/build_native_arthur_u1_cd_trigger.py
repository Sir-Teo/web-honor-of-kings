"""Original default SkillCDTrigger template and context-slot request stage."""
from pathlib import Path
import sys,json,struct,hashlib
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data,rel
from unicorn import *
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def fixture(index=3,contextValid=True,slotValid=True,ready=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x28e4000,4096),(0x1f6b000,4096),(0x2e2c000,8192),(0x4ada000,4096),(0x4a4e000,4096),(0x49b0000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x28e4264,data(0x28e4264,0x90));u.mem_write(0x2e2cb24,data(0x2e2cb24,0x524));u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));ret=0x100000;noop=ret+16;record=ret+32
 for a in[ret,noop,record]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));T=0x200000;E=0x201000;C=0x202000;S=0x203000;CD=0x204000;IN=0x205000;KEY=0x206000
 u.mem_write(T,b'\xcc'*0x80)
 for r,v in[(UC_ARM64_REG_X0,T),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x28e4264,ret,count=1000);defaults=bytes(u.mem_read(T+0x48,0x1f));assert struct.unpack_from('<i',defaults)[0]==-1 and defaults[4:]==bytes(0x1b);W(T+0x48,0)
 Q(E+0x10,T);Q(E+0x50,C);Q(E+0x68,IN);W(E+0x70,7);W(IN+12,7 if contextValid else 8);W(IN+0xc8,index);Q(C+0xc0+index*24,S);W(C+0xc8+index*24,8);W(S+12,8 if slotValid else 9);W(S+8,10);u.mem_write(S+0x35,bytes([int(ready)]));Q(S+0xf8,CD);Q(0x49b0400,KEY);Q(0x4a4e9c8,noop);Q(0x4ada198,0x2e2cb78);u.mem_map(0x4ac6000,4096);Q(0x4ac62d0,record);calls=[]
 def hook(c,a,n,d):
  if a==record:calls.append(dict(cdPointer=hex(c.reg_read(UC_ARM64_REG_X0)),w1=c.reg_read(UC_ARM64_REG_W1),ratioW2=c.reg_read(UC_ARM64_REG_W2),elapsedW3=c.reg_read(UC_ARM64_REG_W3),overrideW4=c.reg_read(UC_ARM64_REG_W4),specifiedCfgW5=c.reg_read(UC_ARM64_REG_W5)))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,E),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2e2cb24,ret,count=10000);return dict(input=dict(contextSlotC8=index,contextGenerationValid=contextValid,slotGenerationValid=slotValid,slotReady=ready),templateDefaultsHex=defaults.hex(),requests=calls)
fixtures=[fixture(*a)for a in[(3,True,True,True),(3,True,True,False),(3,False,True,True),(3,True,False,True),(0,True,True,True),(1,True,True,True),(2,True,True,True)]]
CC=Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo/u1-cdtrigger-descriptor-1029-cc');cc=json.loads((CC/'summary.json').read_bytes());assert cc['stableUsedBytes']and cc['usedMappingsEqual'];assert rel[0x4753240]==0x2e2cb18 and rel[0x4ada178]==0x2e2c8b0 and rel[0x4ada188]==0x2e2cb24 and rel[0x4ada198]==0x2e2cb78 and rel[0x49feeb0]==0x28e4264
p=dict(scope='ActualU1root7 default cooldown event, constructor and selectedcontext-slot request; not wholecachemodifiers/callbackapplication.',captures=[dict(directory=str(CC),summarySha256=sha((CC/'summary.json').read_bytes()))],bindings={hex(a):hex(rel[a])for a in[0x4753240,0x4ada178,0x4ada188,0x4ada198,0x49feeb0,0x4ac62d0]},fixtures=fixtures,findings=['Root7SkillCDTriggerTicktarget0/start0/normalflags entersfirstpositiveordinaryrootpass, beforestop-only18 wouldeverrun','AuthenticatedTemplateType2fc50d24/name makers→constructor28e4264: targetdefault−1 overridden0; omittedratio0/useSlotfalse/repeatedfalse/chargingfalse/override0/specifiedCfg0','Originalevententer2e2c8b0 resolvesactor0/validSkillComponent andActionbagkey49b0070 context, thennormalfalseuseSlotTypeselects2e2cb24','2e2cb24validcontext+c8 selectsthatSkillComponent slot; original2e2cb78 callsCDStart4ac62d0 withW1..W5all0 underdefaults','forbidRepeateddefaultfalse meansslotReady itselfdoesnotblockthiseventrequest; upstreamskillacceptanceisseparate','CDStartW5=0 usesalreadypreparedcachedCD; ordinaryfullCDStartarithmeticbeforelatercallbacksobeysseparateproof.'],limits=['Targetactor0/SkillComponent/contextbagadmissions explicit; wholeevententeractorlookup/bagVariantprovidersnotexecutedhere.','Actualcontextslot3runtimecapture joinedseparatelyafterproofbuild; no unqualifiedallactor3assumption.','RequestrecorderstubsCDStart call; actualCDStartarithmetic/normalUIcountdown inindependentproofs.','No nativecalls/hooks/writes/UI insidefixtures.'],engine='HostUnicorn originaltemplateconstructor+wholecontext-dispatch/sharedrequestworker',code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())for a,n in[(0x28e4220,0x10),(0x28e422c,0x10),(0x28e4264,0x90),(0x2e2c8b0,0x268),(0x2e2cb24,0x524),(0x2c48d6c,0x128)]]);out=R/'public/reference/native-combat/arthur-u1-cd-trigger.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),fixtures)
