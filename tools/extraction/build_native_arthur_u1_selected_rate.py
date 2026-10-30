"""Current U1 nonzero context rate admission; host-only original selected ARM branch."""
from pathlib import Path
import sys,json,hashlib,struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
sha=lambda b:hashlib.sha256(b).hexdigest();C=REF/'recovered/arthur-solo/u1-rate-alternate-1029-cm';capture=json.loads((C/'summary.json').read_text());assert capture['stableUsedBytes']and capture['usedMappingsEqual'];v=capture['rateOwnerEvidence'];assert v['executionContext']==v['skillUseContext']and v['executionRateC8']==3 and v['config64']==0 and v['actionRatio']==[10000,10000]
def fixture(c8,c64,aux):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x2d2b000,0x2d2c000,0x4ad0000,0x4a4e000,0x49b0000,0x4bb1000,0x600000,0x620000,0x630000]:u.mem_map(a,4096)
 u.mem_write(0x2d2b9f4,data(0x2d2b9f4,0x19c));u.mem_write(0x2d2c7a8,data(0x2d2c7a8,0x1c));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a in[0x620000,0x620010,0x620020]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(0x4ad0750,0x2d2b9f4);Q(0x4a4e9c8,0x620000);Q(0x4bb1038,0x620010);Q(0x4ad0500,0x620020)
 Q(0x600000+0x28,0x600100);W(0x600000+0x30,17);W(0x600100+12,17);Q(0x600000+0x88,0x600200);Q(0x600300,0x600400);Q(0x600400+0x170,0x600500);W(0x600500+0x44,1);Q(0x600500+0x28,0x600600);Q(0x600600,0x600700)
 calls=[];outs=[];trace=[]
 def hook(c,a,n,_):
  trace.append(a)
  if a==0x620010:calls.append(dict(skillType=c.reg_read(UC_ARM64_REG_W1),contextC8=c.reg_read(UC_ARM64_REG_W2),flag=c.reg_read(UC_ARM64_REG_W3)));c.reg_write(UC_ARM64_REG_W0,aux&0xffffffff)
  if a==0x620020:outs.append(list(struct.unpack('<qq',c.mem_read(c.reg_read(UC_ARM64_REG_X1),16))))
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,val in[(UC_ARM64_REG_X0,0x600000),(UC_ARM64_REG_X1,0x600300),(UC_ARM64_REG_W2,c8),(UC_ARM64_REG_W3,c64&0xffffffff),(UC_ARM64_REG_SP,0x630f00),(UC_ARM64_REG_LR,0x620030)]:u.reg_write(reg,val)
 u.emu_start(0x2d2c7a8,0x620030,count=1000);assert len(outs)==1 and len(calls)==1 and 0x2d2bac0 in trace and 0x2d2ba4c not in trace
 return dict(input=dict(contextC8=c8,config64=c64,auxiliary150=aux),ratio=outs[0],auxiliaryCall=calls[0],propertyRateBranchEntered=False)
fixtures=[fixture(c8,c64,aux)for c8,c64 in[(1,-1),(3,0),(7,0)]for aux in[0,100,-100,2147483647]]
code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in[(0x2d29510,8),(0x2d2a30c,0x2c),(0x2d2c7a8,0x28),(0x2d2b9f4,0x19c),(0x2f8edb4,0x28)]]
p=dict(schemaVersion=1,scope='Selected current patched-runtime U1 nonzero-C8/config64zero rate and explicit prepared alternate producer. Supersedes zero-C8 as current U1 admission only.',capture=dict(path=str(C),summarySha256=sha((C/'summary.json').read_bytes()),ptLoadAddendumSha256=sha((C/'pt-load-addendum.json').read_bytes()),evidence=v,currentAction=capture['currentAction'],generation=capture['currentActionGeneration'],frame=capture['samples'][0],stableUsedBytes=True,usedMappingsEqual=True,mapsEqual=capture['mapsEqual']),source=code,fixtures=fixtures,contract=dict(owner='Current config+48 handle and typed Actionbag input context are SAME generation-valid object. C8=3. Static adapter2f8edb4 copying input54 is another source path, not proof every current context has different class/owner.',route='Commonstart reads selected config48 contextC8 intoW2; actual configvirtualA8=2d2c7a8 chooses4ad0750=2d2b9f4 when nonzero. W3=config64=0. 2d2ba44<1 sets10000 at2d2bac0 and skips P18/P27. Auxiliary150 receives contextC8 as W2; its signed32return adds to10000 before setter.',installed='Action110/118 observed10000/10000 under pausedroot594/gen13601. Getter returns exactlythisfrozen selected ratio; no proofauxcallbackreturn or absenceoflatemutations.'),limits=['Current native runtime is patched variant, not every original12.1.1.6 or ordinary5v5 installation. Browser explicitly chooses this observed route.', 'Prepared alternate helper requires nonzeroC8 and signedconfig64<1; auxiliary callback output supplied, no inventedzero.', 'Installed ratio capture is qualified current state, not its complete historical producer or everyfuturecast. Slot duration override, minimumsetter and late mutations remain unclosed.', 'Earlier ordinary zeroC8/P18 helpers remain valid isolated prepared arithmetic, not currentU1 installedbehavior.', 'Host fixtures execute original full nonzero alternate routine and dispatch. Log callback inert, auxiliary result supplied and setter recorded; no native target calls or writes.'])
helper=ROOT/'src/native-arthur-u1-selected-rate.ts';p['helper']=dict(path=str(helper.relative_to(ROOT)),sha256=sha(helper.read_bytes()));out=ROOT/'public/reference/native-combat/arthur-u1-selected-rate.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()))
