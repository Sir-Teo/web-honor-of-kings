"""Bounded SGW basic-command ingress and deferred controller route; no target calls."""
import json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
p=REF/'recovered/libil2cpp-valid.so';il=p.read_bytes()
with p.open('rb')as f:segs=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def managed(a,n):
 s=next(s for s in segs if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return il[o:o+n]
r=REF/'recovered/basic-input-route';caps={}
for name in ['command-table-cell','command60-entry','command60-handler-slot','command60-body-slot','command60-frame-factory-slot','command60-frame-pool','command60-frame-placement-slot','command60-frame-actual-ctor-cell','command60-frame-vtable','command60-frame-exec-slot','command60-controller-slot','component258-owner-init-slot']:
 b=(r/(name+'.bin')).read_bytes();j=json.loads((r/(name+'.bin.json')).read_text());assert sha(b)==j['sha256']and b==(r/(name+'-end.bin')).read_bytes();caps[name]={'receipt':j,'hex':b.hex(),'endReceipt':json.loads((r/(name+'-end.bin.json')).read_text())}
base=0x72faec6000
for name,offset,want in [('command60-entry',0,0x3eb7008),('command60-handler-slot',0,0x3eb6f00),('command60-body-slot',0,0x3eaa714),('command60-frame-actual-ctor-cell',0,0x2279f14),('command60-frame-exec-slot',0,0x2279e38),('command60-controller-slot',0,0x3589c5c),('component258-owner-init-slot',0,0x2be5c10)]:assert struct.unpack_from('<Q',bytes.fromhex(caps[name]['hex']),offset)[0]-base==want
assert struct.unpack_from('<Q',bytes.fromhex(caps['command60-frame-vtable']['hex']),0x68)[0]-base==0x2279f08
def packet(args):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x4de5000,4096),(0x3eb6000,8192),(0x4bbf000,4096),(0x200000,4096),(0x300000,4096),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x4de51a0,managed(0x4de51a0,16));u.mem_write(0x3eb6f00,data(0x3eb6f00,0x114));u.mem_write(0x100010,bytes.fromhex('c0035fd6'));u.mem_write(0x4bbf338,struct.pack('<Q',0x100010))
 for reg,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W22,args[0]),(UC_ARM64_REG_W21,args[1]),(UC_ARM64_REG_W19,args[2]),(UC_ARM64_REG_W20,args[3])]:u.reg_write(reg,v)
 u.emu_start(0x4de51a0,0x4de51b0,count=100);raw=bytes(u.mem_read(0x200000,20));assert struct.unpack_from('<I',raw)[0]==60;u.mem_write(0x200100,struct.pack('<Q',0x200004));out=[]
 def hook(c,a,n,d):
  if a==0x100010:out.extend(c.reg_read(k)&0xffffffff for k in[UC_ARM64_REG_W0,UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3])
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_X0,0x200100),(UC_ARM64_REG_W1,1),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,v)
 u.emu_start(0x3eb6f00,0x100000,count=1000);assert out==[args[0]&0xffffffff,args[1]&0xffffffff,args[2]&255,args[3]&0xffffffff];return{'inputArgsUnsigned':args,'packetHex':raw.hex(),'decodedArgsUnsigned':out,'readerAdvancedBytes':16}
fixtures=[packet(q)for q in[(0,1,0,0),(123,456,1,789),(2147483647,4294967295,255,2147483648)]]
code=[]
for name,a,n in [('command decoder',0x3eb6f00,0x114),('defer to frame command132',0x3eaa714,0xb8),('frame object factory',0x39bc2b8,0xac),('actual frame placement',0x3a6ba34,0x20),('actual constructor',0x2279f14,0x74),('frame execution',0x2279e38,0xd0),('controller command acceptance',0x3589c5c,0x2d0),('component258 owner factoryselection',0x2be5c10,0xc0)]:
 b=data(a,n);code.append({'name':name,'module':'GameCore','rva':hex(a),'bytesHex':b.hex(),'sha256':sha(b)})
for name,a,n in [('named SGW packet writer',0x4de50c8,0x16c),('button manager frame command construction',0x62e4cc4,0x4c)]:
 b=managed(a,n);code.append({'name':name,'module':'IL2CPP','rva':hex(a),'bytesHex':b.hex(),'sha256':sha(b)})
dep=ROOT/'public/reference/native-combat/attack-metric-profile.json';proof={'schemaVersion':1,'scope':'Positive named SGW command ingress/deferred basic-controller branch; ordinary UI producer and actual range-request path remain unclosed','codeVersion':'12.1.1.6','dependency':{'path':str(dep.relative_to(ROOT)),'sha256':sha(dep.read_bytes())},'il2cppSha256':sha(il),'captures':caps,'code':code,'packetFixtures':fixtures,'fixtureContract':{'packetBufferInitiallyZero':True,'trailingPaddingBytesUnclaimed':True,'originalInstructionsInHostUnicorn':True,'noTargetCalls':True},'chain':['Named SGW.PushUseCommonAttackCmd4de50c8 writesopcode60 thenoriginalfourparameters asint32,int32,byte,int32; exactpacketordering/reordering ishostvalidated.','Fresh commandtable4dc24c8 entry60→3eb7008→4bbfb18=3eb6f00→4bbf338=3eaa714. Fastdecoder preserves allfourparameters; compresseddecoder remains a separateformat branch.','3eaa714 allocates32byteframeobjectvia4b6c370, writesfirsttwoargs+10/+14,kindbyte+18=132,modebyte+19,finalint+1c, thensubmitsit toFrameSynchr root3a0 via4b27180. Exactqueue/schedulersemantics areunreconstructed; no immediate rangepredicate invoked inthisretainedbody.','Actualfactory39bc2b8 usespool49e2670→3a6ba48→4b75198=3a6ba34. Correctplacementdata49fc360→2279f14 installsvtable457d2d8. Adjacent49fc370 wasexcluded asdestructor/neighbor evidence; itisnotthisconstructor.','Framevirtual68→2279f08→4a460c0=2279e38. It looksupPlayerCenter root3d0 usingframe+14, validatesplayer+d8actor, thenactor158controller receivesframeexecutioncontext,modebyte19,finalint1c via4b2a2e0=3589c5c.','Controller3589c5c handlesmode4/5 specially. Othermodes followstate/command gates, thenvalidSkillComponent258 handlevirtual70 fornonzero modeorvirtual78 formode0; itdoesnotdirectlycall358f274 inthisretainedbody.','SkillComponent initialization36838dc/368d588 installs258 via4ac1908=2be5c10; ActorType0/4 choosesfactory4b71de8,others4b71dd8. Exactderivedcomponent anddownstream requestselection remainunboundhere.'],'boundaries':['Named CSkillButtonManager.SendUseCommonAttack62e4940 builds stSkillFrameCmdSendParam andeventroute; exactordinary UI→SGW60 callback connection wasnotjoined.','SGW.OnClickNormalAttackBtn usesseparateopcode232; itsname alonedoesnotmakeitgameplaycommand60.','Do notapply request20percent/radius allowance tosearch. Source20percentgate358f274 vsdirect3689814 requestselection remainsseparate.','No live root/actor/context inferred; allreads passive,pointerbracketed; no targetfunction invoked.','No ordinary inputmode enumvalue/parametersemanticnames guessed from Wregisterusage.']}
p=ROOT/'public/reference/native-combat/basic-input-route.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({'path':str(p),'sha256':sha(p.read_bytes()),'fixtures':len(fixtures),'ordinaryUIToRangeGateJoined':False}))
