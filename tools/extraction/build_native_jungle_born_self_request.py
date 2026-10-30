"""R0 literal actor0/Self1 route and probability constructor constants."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
cp=REF/'recovered/arthur-solo/hittrigger-constants-1029-eg';cb=(cp/'summary.json').read_bytes();pt=(cp/'pt-load-addendum.json').read_bytes()
assert sha(cb)=='5b619932a88116045ddd2f11141e2036dd4dc4506d3efa841dd4f30fd81b4b9c' and sha(pt)=='b858be89389b947e142f8c16ceca7d37da6bdfce1ba0fe5c572bc570e9052a24'
cap=json.loads(cb);assert cap['stableUsedBytes']and cap['usedMappingsEqual']
for r in cap['receipts']:
 b=(cp/(r['name']+'.bin')).read_bytes();assert len(b)==r['length']and sha(b)==r['sha256']
first=(cp/'HitTriggerTick-defaults102e150.bin').read_bytes();second=(cp/'HitTriggerTick-defaults102bd70.bin').read_bytes();assert struct.unpack('<4i',first)==(100,100,100,0)and struct.unpack('<4i',second)==(0,0,100,100)
def dispatch():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x28ea000,4096),(0x36e7000,4096),(0x2d27000,4096),(0x22bc000,4096),(0x102e000,4096),(0x102b000,4096),(0x49b0000,4096),(0x4ad0000,4096),(0x4aec000,4096),(0x4a49000,4096),(0x100000,4096),(0x200000,65536),(0x300000,8192)]:u.mem_map(a,n)
 for a,n in[(0x28eab18,0x90),(0x36e7104,0xac),(0x2d272a8,0x68),(0x36e7984,0x4a0),(0x22bc788,0x1b8)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 template=0x200000;event=0x201000;action=0x202000;actionref=0x203000;source=0x204000;other=0x205000;buff=0x206000;parent=0x207000
 u.mem_write(0x102e150,first);u.mem_write(0x102bd70,second);Q(0x49b0068,0x208000);Q(0x208000,0x209000)
 u.reg_write(UC_ARM64_REG_X19,template);u.emu_start(0x28eab18,0x28eaba8,count=100)
 defaults=dict(selfIds=list(struct.unpack('<3i',u.mem_read(template+0x68,12))),probabilities=list(struct.unpack('<3i',u.mem_read(template+0x78,12))),choose=u.mem_read(template+0xda,1)[0])
 W(template+0x58,0);W(template+0x68,900032);Q(event+0x10,template);Q(actionref,action);W(action+0x170,2)
 for a,v in[(action+0x174,source),(action+0x18c,other),(source+0x200,buff),(0x4ad03f0,0x2d272a8),(0x4a49800,0x22bc788),(0x4a49808,0x22bc91c),(0x4aec330,0x100010)]:Q(a,v)
 for a,v in[(action+0x17c,7),(source+0xc,7),(source+8,2),(action+0x194,8),(other+0xc,8),(source+0x208,9),(buff+0xc,9)]:W(a,v)
 sp=0x301000;u.reg_write(UC_ARM64_REG_SP,sp);u.reg_write(UC_ARM64_REG_X19,event);u.reg_write(UC_ARM64_REG_X20,actionref);u.reg_write(UC_ARM64_REG_X26,sp+0x220)
 u.emu_start(0x36e7104,0x36e71b0,count=100)
 selected=u.reg_read(UC_ARM64_REG_X22);assert selected==source
 calls=[];u.mem_write(0x100010,bytes.fromhex('c0035fd6'))
 def hook(c,a,n,_):
  if a==0x100010:
   h=c.reg_read(UC_ARM64_REG_X1);calls.append(dict(buffComponent=hex(c.reg_read(UC_ARM64_REG_X0)),actorHandlePointer=hex(struct.unpack('<Q',u.mem_read(h,8))[0]),combineId=c.reg_read(UC_ARM64_REG_W3),tag=c.reg_read(UC_ARM64_REG_W4),layerArgument=c.reg_read(UC_ARM64_REG_W5),extra=c.reg_read(UC_ARM64_REG_W6)))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X24,parent);u.reg_write(UC_ARM64_REG_W21,0);u.emu_start(0x36e7984,0x36e7e24,count=1000)
 return dict(defaults=defaults,sourceActor=hex(source),differentActor1=hex(other),selectedTarget0=hex(selected),selfWrapperCalls=calls)
def positive_gate(cid,valid=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2fdb000,4096),(0x4a4e000,4096),(0x4aec000,4096),(0x100000,4096),(0x200000,65536),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2fdb874,data(0x2fdb874,0x318));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a,v in[(0x4a4ea58,0x100010),(0x4aec480,0x100020),(0x201000,0x202000),(0x203000,0x204000)]:Q(a,v)
 for a,v in[(0x201008,7),(0x20200c,7 if valid else 8),(0x203008,9),(0x20400c,9),(0x205000,cid)]:W(a,v)
 for a in[0x100010,0x100020]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 calls=[]
 def h(c,a,n,_):
  if a==0x100020:calls.append(dict(combineId=struct.unpack('<i',u.mem_read(c.reg_read(UC_ARM64_REG_X3),4))[0],targetHandle=hex(c.reg_read(UC_ARM64_REG_X1)),parentHandle=hex(c.reg_read(UC_ARM64_REG_X2))));c.emu_stop()
 u.hook_add(UC_HOOK_CODE,h)
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x201000),(UC_ARM64_REG_X2,0x203000),(UC_ARM64_REG_X3,0x206000),(UC_ARM64_REG_X4,0x205000),(UC_ARM64_REG_X5,0x207000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2fdb874,0x100000,count=1000)
 return dict(combineId=cid,validTarget=valid,allocatorRequests=calls)
f=dispatch();assert [c['combineId']for c in f['selfWrapperCalls']]==[900032,0,0];assert all(c['actorHandlePointer']==f['sourceActor']for c in f['selfWrapperCalls'])
gates=[positive_gate(*q)for q in[(900032,True),(0,True),(900032,False)]];assert [len(f['allocatorRequests'])for f in gates]==[1,0,0]
rs=[(0x28eab18,0x90),(0x36e7104,0xac),(0x2d272a8,0x68),(0x36e7984,0x4a0),(0x22bc788,0x1b8),(0x2fdb874,0x318)]
proof=dict(schemaVersion=1,authority='Original R0 literal actor0 lookup, Self dispatcher/probability gate, positive-ID/valid-parent guard; allocator endpoint recorded, not activated.',capture=dict(directory=str(cp),summarySha256=sha(cb),ptLoadSha256=sha(pt),summary=cap,ptLoad=json.loads(pt)),dispatcherFixture=f,wrapperGateFixtures=gates,source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in rs],facts=['Authenticated constructor constants install Self probabilities[100,100,100], Self IDs[0,0,0], bSkillCombineChoosefalse. R0 overrides targetId0 and Self1=900032.','Original literal actor0 getter chooses source even when Actionactor1 differs; validBuffComponent200/gen208 required by prefix.','Original22bc788 returns−1 without RNG because allprobabilities100;22bc91c admits eachSelfindex. Dispatcher callsSelfwrapper for[900032,0,0], alltoactor0 BuffComponent, notcandidateTarget84.','Original2fdb874 checks target/parent generation handles and ID>=1 before allocator4aec480. ZeroIDs and invalid target do not request allocation.'],contract=dict(targetCalls=0,constructor='Selected original constructor write range; unrelated template48 defaults suppliedzero and not used by testedSelfbranch.',dispatcher='Upstream exposure/layer/sight/parent-context bag setup not executed; actual provided parent/layer argument and validactor/BuffComponent required. Selfwrapper endpoints only recordrequests.',inner='Whole actual guard path to allocator endpoint; no native BuffContext allocation/readmission/activation.'),limits=['No whole HitTriggerTick semantic claim: exposure and other upstream callbacks, actual Tick0 delivery and full parent execution context remain required.','No successful900032 overlay/Action installation/currentforbidstate inferred from allocatorrequest.','Actualsource50028 event/controller installation and freshAction startup remain separate.','No RNGdraw is invented on all100 branch; non100 probability routes unported.'])
out=ROOT/'public/reference/native-entities/jungle-born-self-request.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
