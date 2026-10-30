"""Whole original ordinary update+regen pulse; supplied getter values, no live calls."""
from pathlib import Path
import json,sys,struct,hashlib
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
sha=lambda b:hashlib.sha256(b).hexdigest();C=REF/'recovered/arthur-solo/regen-inputs-1029-cn';cap=json.loads((C/'summary.json').read_bytes());assert cap['stableUsedBytes']and cap['usedMappingsEqual'];v=cap['originAndRegenEvidence']['regen'];assert v['methods']['0x90']=='0x2fcbebc'and v['methods']['0x100']=='0x2fd0a28'
def fixture(acc,delta,state,hp,prop):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x2fcb000,0x2fd0000,0x4a4e000,0x4aeb000,0x4ac4000,0x49af000,0x600000,0x620000,0x630000]:u.mem_map(a,4096)
 u.mem_write(0x2fcbebc,data(0x2fcbebc,0x9c));u.mem_write(0x2fd0a28,data(0x2fd0a28,0xbc));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a in[0x620000,0x620010,0x620020,0x620030]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(0x4a4e9c8,0x620000);Q(0x4aeb690,0x620010);Q(0x4ac4b48,0x620020);Q(0x4aeb6a0,0x620030);Q(0x49affe0,0x600900);Q(0x600000,0x600800);Q(0x600800+0x100,0x2fd0a28);Q(0x600000+0x10,0x600200);Q(0x600200+0x158,0x600400);W(0x600400+0x50,state);W(0x600000+0xb0,acc);Q(0x600000+0x420,0x600600);out=[]
 def hook(c,a,n,_):
  if a==0x620010:c.reg_write(UC_ARM64_REG_W0,hp&0xffffffff)
  if a==0x620020:assert c.reg_read(UC_ARM64_REG_X0)==0x600600;c.reg_write(UC_ARM64_REG_W0,prop&0xffffffff)
  if a==0x620030:
   vals=[c.reg_read(r)for r in[UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4]];out.append(dict(desiredHP=struct.unpack('<i',struct.pack('<I',vals[0]))[0],w2=vals[1],w3=vals[2],w4=vals[3]))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,val in[(UC_ARM64_REG_X0,0x600000),(UC_ARM64_REG_W1,delta&0xffffffff),(UC_ARM64_REG_SP,0x630f00),(UC_ARM64_REG_LR,0x620040)]:u.reg_write(r,val)
 u.emu_start(0x2fcbebc,0x620040,count=2000)
 return dict(input=dict(accumulatorMs=acc,actorDeltaMs=delta,controlState=state,currentHP=hp,property16=prop),result=dict(accumulatorMs=struct.unpack('<i',u.mem_read(0x600000+0xb0,4))[0],request=out[0]if out else None))
fixtures=[fixture(*x)for x in[(0,66,4,500,55),(4934,66,4,500,55),(4999,1,4,500,55),(4999,0,4,500,55),(4999,66,1,500,55),(10000,66,4,500,55),(0,15000,4,500,55),(4934,66,24,500,55),(4934,66,28,500,55),(4934,66,4,2147483647,55),(2147483647,66,4,500,55),(0,5000,4,0,-5)]]
proof=dict(helperSha256=sha((ROOT/'src/native-hero-regeneration.ts').read_bytes()),ptLoadAddendumSha256=sha((C/'pt-load-addendum.json').read_bytes()),schemaVersion=1,scope='Ordinary hero ValueProperty regeneration clock and direct HP setter request; no fountain or setter side-effect closure.',capture=dict(directory=str(C),summarySha256=sha((C/'summary.json').read_bytes()),binding=v),source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in[(0x38770c4,0x18),(0x3877144,0x28),(0x2fcbebc,0x9c),(0x2fd0a28,0xbc),(0x2a1c638,0x18),(0x2fd0fe4,0x24)]],fixtures=fixtures,contract=dict(clock='ActorRoot.Update preserves selected callerW1, validates188 owner, calls actualValuePropertyvirtual90 withsameW1; original2fcbebc forwards unchanged tovirtual100 actual2fd0a28. Ordinary fixed66 nativeActor microphase supplies66. No Actionrate multiplier.',pulse='State1 clearsB0. Otherstates add signed32delta; signed>=5000 triggersONE directHPsetterrequest(currentHP+Property16) then subtracts5000 ONCE. Backlog remains; no whileloop and no continuousdivideby5000.',stat='RawHero166 iBaseHPAdd55/raw60 and iHPAddLvlup36496/raw64 copytoStatic28/2c. Propertyinit2fd0fe4 selectsID16 andfunction4; actualproperty16callback2fcf254. Current property value and actualsetter admission remain separate inputs here.',setter='2fcc214 invokedW2/W3/W4zero,X5defaultglobal. Not type3healingpacket. ExistingfinalHPsetter mustadmit hooks/override/maxcap; pulseclockconsumesperiod evenifsetterrejects.'),limits=['Currentpairedreads are sequential, not atomicsnapshot; unrelatedwholemapschanged butusedmappingsequal.', 'This proof has supplied currentHP/Property16 getter results and setter recorder. It does not establish full modifier-derived amount or applied HP.', 'No fountain admission/effect recovered. Ordinaryregen does not itself test atbase/distance/outofcombat.', 'Different2fd5028 threshold1000 implementation is excluded: actualcurrentvirtual100=2fd0a28.', 'No Game changes or native calls/hooks/writes/UI.'])
out=ROOT/'public/reference/native-combat/hero-regeneration.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
