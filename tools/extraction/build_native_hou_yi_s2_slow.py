"""Retain a bounded, conditional ordinary slow registration/modifier proof. No target calls."""
import sys,struct,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
REF=Path("/Users/teodev/Developer/hok-reference")
sha=lambda b:hashlib.sha256(b).hexdigest()
from elftools.elf.elffile import ELFFile
lib=REF/'recovered/gamecore-live-executable/libGameCore-live-code.so';blob=lib.read_bytes();manifest=json.loads((lib.parent/'manifest.json').read_text());assert sha(blob)==manifest['derivedSha256']
with lib.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
from unicorn import *
from unicorn.arm64_const import *
def generic(amount,resistance,old):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x430e000,0x3000),(0x4a4e000,4096),(0x4bee000,4096),(0x4add000,4096),(0x4ac4000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x430ed80,data(0x430ed80,0x6c0))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));read=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 ret=0x100000;hot=ret+16;amt=ret+32;param=ret+48;remove=ret+64;noop=ret+80
 for a in [ret,hot,amt,param,remove,noop]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4a4e9e8,hot),(0x4a4e9c0,noop),(0x4bee310,amt),(0x4addec8,param),(0x4ac4c88,remove),(0x200000,0x201000),(0x201188,0x202000),(0x2023d8,0x203000)]:Q(a,v)
 W(0x200008,7);W(0x20100c,7);W(0x203064,old);out=[]
 def hook(c,a,n,d):
  if a==hot:c.reg_write(UC_ARM64_REG_W0,0)
  elif a==amt:c.reg_write(UC_ARM64_REG_W0,amount&0xffffffff)
  elif a==param:c.reg_write(UC_ARM64_REG_W0,1)
  elif a==remove:
   p=c.reg_read(UC_ARM64_REG_X1);v=read(p);out.append(v);W(0x203064,read(0x203064)-v)
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,15),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_W3,0),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_W5,resistance),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x430ed80,ret,count=10000);return{'sourceAmount':amount,'resistanceProperty44':resistance,'previousPercent64':old,'removeArguments':out,'nextPercent64':read(0x203064)}
if __name__=='__main__':
 r=REF/'recovered/hou-yi-s2-slow'
 captures={}
 for name in ['handler6-attribute','handler6-additional-types','manager-dispatch-slots','manager-global','slow-resistance-getter-slot','slow-controller-predicate-slot','manager-registration-code','register-slot','function-dispatch-actual-slots']:
  b=(r/(name+'.bin')).read_bytes();j=json.loads((r/(name+'.bin.json')).read_text());assert sha(b)==j['sha256']
  end=(r/(name+'-end.bin')).read_bytes();assert b==end
  captures[name]={'receipt':j,'hex':b.hex(),'endReceipt':json.loads((r/(name+'-end.bin.json')).read_text())}
 attr=bytes.fromhex(captures['handler6-attribute']['hex']);assert struct.unpack_from('<I',attr,12)[0]==6 and struct.unpack_from('<I',attr,44)[0]==1
 assert bytes.fromhex(captures['handler6-additional-types']['hex'])==struct.pack('<I',7)
 assert bytes.fromhex(captures['manager-registration-code']['hex'])==data(0x220ff9c,0x200)
 assert struct.unpack('<Q',bytes.fromhex(captures['register-slot']['hex']))[0]-0x72faec6000==0x22103a8
 fixtures=[generic(a,r,o)for a,r,o in [(1250,0,0),(2500,0,200),(1250,1500,200),(1250,10000,0),(2500,3333,-400),(1250,1,0)]]
 code=[]
 for name,start,length in [('registration primary/extras',0x2210100,0x4c),('register callback record',0x22103a8,0xd4),('slow type and dispatch',0x430f728,0x5c),('resistance snapshot getter',0x2fcc958,0x18),('handler generic dispatch',0x430fd0c,0x2c),('generic resistance and percent branch',0x430ef00,0x1f8),('ordinary percent subtract',0x2c2fe5c,0x60)]:
  b=data(start,length);code.append({'name':name,'rva':hex(start),'byteLength':length,'sha256':sha(b),'bytesHex':b.hex()})
 deps={}
 for name in ['hou-yi-s2.json','initial-movement-speed.json']:
  p=ROOT/'public/reference/native-combat'/name;deps[name]={'path':str(p.relative_to(ROOT)),'sha256':sha(p.read_bytes())}
 proof={'schemaVersion':1,'scope':'Conditional ordinary type7 registration and percentage accumulator contribution; not complete slow activation or lifetime','codeVersion':'12.1.1.6','dependencies':deps,'captures':captures,'code':code,'registration':{'primaryType':6,'additionalTypes':[7],'callback':'430ffe4→4bee340→430f6e8','source':'2210100 registers attribute+c;2210114..144 loops attribute+10 array/count+2c, registering the same method descriptor for each extra.','liveManagerWasNull':True,'selectedBattleDispatchObserved':False},'modifier':{'sourceCombineIds':[169290,169291],'property':15,'selectorParam0':1,'baseAmount':1250,'growthPerResolvedLevel':250,'sourceRowDurationRaw':2000,'authoredAgeDurationMs':5000,'snapshotResistanceProperty':44,'resistanceEnum':'RES_PROPERTY_DEMOVESPEEDRATIO','resistanceGetter':'4aeb700→2fcc958 reads wrapper960, ordinary effective getter4ac4b48','genericConsumer':'430fd14 reads saved resistance into w5, param9 extra factor w3 is0 in these rows;430fd20..34 passes property15/add=false to430ed80. Param0=1 selects4ac4c88→2c2fd28.','percent64OrdinaryMode':'Property15 initializer ninthbool=false yields byte94=true;2c2fe5c..68 subtracts applied amount from old percent accumulator.','formula':'amount=1250+250*(resolvedOrdinarySlotLevel−1); if resistance>0 then amount=trunc(signed32(amount*signed32(10000−resistance))/10000); percent64=old−amount (signed32).','downstream':'Ordinary movement aggregation applies percent after flat additions and before movement controller floor; this helper does not install or remove effects.'},'fixtures':fixtures,'fixtureContract':{'engine':'Host Unicorn original430ed80 instructions','stubs':['hotfix probe false','caller-supplied already-resolved amount','selected param0=1','native percent-removal call recorded; selected byte94=true subtraction separately pinned in original source'],'actualActors':False,'targetCalls':0},'remaining':['Function7 state0 controller predicate3597eec may suppress property mutation; its concrete selected immunity/context state is not admitted.','Old/new active slowdown context and exit/arbitration snapshots at SSF48/168 remain unported.','Param10=11002 is a separately triggered buff Actions/Buff/Jiansu, not an inferred unique slow group.','Combine2000ms andAGE5000ms are distinct; selected buff/action lifetime and reapplication/expiry must be bound before a timer port.','SpawnObject2/3 frozen TargetPos, forward and common-frame source resolution still requires its own proof.','No active cast observed; runtime resource patch7 remains separate from retained original6 rows.']}
 out=ROOT/'public/reference/native-combat/hou-yi-s2-slow.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({'path':str(out),'sha256':sha(out.read_bytes()),'fixtures':len(fixtures),'completeSlowLifecycleAdmitted':False}))
