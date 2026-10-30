"""Typed behavior-resource supplier, not an Entity shape installer."""
import json,hashlib,sys,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REC/'angela-s3-particle-transform'));import core_code as c
from native_source_thunk import resolve
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_SP,UC_ARM64_REG_LR
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(c.b)=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
p=REC/'arthur-solo/current-agent-initializer-target-1029-es/summary.json';b=p.read_bytes();assert sha(b)=='eeccdfd071ba0fe8ed9ff2c4280f7633b8d8391da1d2746ddf8d06b05ff3233c'
d=json.loads(b);assert d['stableUsedBytes']and d['usedMappingsEqual']and d['hostGeneration']==2393 and d['frame5c']==273465
sp=REC/'attack-actorinfo-schema/schemas.json';schema=json.loads(sp.read_bytes());info=next(x for x in schema['classes']if x['name']=='CActorInfo');field=next(x for x in info['members']if x['name']=='BtResourcePath');assert field['nativeFieldOffset']==0xe8
names=[]
for address,value in [(0x109b9db,b'behaviac::ObjAgent\0'),(0x10656c1,b'BaseAgent\0')]:
 raw=c.data(address,len(value));assert raw==value;names.append(dict(rva=hex(address),bytesHex=raw.hex(),sha256=sha(raw),value=value[:-1].decode()))
code=[]
for label,a,n in [('ObjAgent native descriptor and base declaration',0x2cfc988,0x9c),('BaseAgent native descriptor',0x27e04e8,0x94),('ObjAgent constructor',0x2cfca3c,0xa4),('ObjAgent virtual88 initialization',0x2cfd01c,0x174),('Actual current inline80 forwarder',0x3b0ce2c,0xc),('Original source resource supplier whole body',0x2cfccec,0x324),('BaseAgent C8 initialization consumer',0x27e0674,0x64),('BaseAgent resource-load forwarder',0x27cffe0,0x40),('BaseAgent resource manager consumer prefix',0x27d0e9c,0x9c),('Creation notification28 byte producer',0x3dd4608,0x3c),('Message28 selected receiver byte consumer',0x39018dc,0xc)]:
 raw=c.data(a,n);code.append(dict(label=label,rva=hex(a),length=n,sha256=sha(raw),bytesHex=raw.hex(),assembly=c.dis(a,n)))
chain=resolve(0x2cfd010);assert chain['leafRva']=='0x2cfccec'and chain['steps'][0]['cellRva']=='0x4ace030'
# Whole source supplier, prepared ordinary context only. External helper stub is explicit.
fixtures=[]
for mode in ['valid','null-asset','stale-asset','empty-path']:
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2cfc000,0x2000),(0x49af000,4096),(0x4a4c000,4096),(0x200000,0x6000),(0x300000,4096),(0x100000,4096)]:u.mem_map(a,n)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v))
 u.mem_write(0x2cfccec,c.data(0x2cfccec,0x324));Q(0x49afff0,0x200000);Q(0x200000,0x200100);Q(0x200100,0x201000)
 Q(0x202000,0x203000);Q(0x2030b0,0 if mode=='null-asset'else 0x204000);W(0x2030b8,7);W(0x20400c,8 if mode=='stale-asset'else 7)
 pair=(0,0)if mode=='empty-path'else(0x205000,0x39)
 Q(0x2040e8,pair[0]);Q(0x2040f0,pair[1]);Q(0x4a4c9b8,0x100010)
 u.mem_write(0x100010,bytes.fromhex('000080d2c0035fd6')) # isolated helper stub returns null
 for r,v in [(UC_ARM64_REG_X0,0x202000),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2cfccec,0x100000,count=2000)
 result=(u.reg_read(UC_ARM64_REG_X0),u.reg_read(UC_ARM64_REG_X1));expected=pair if mode in ['valid','empty-path']else(0,0);assert result==expected
 fixtures.append(dict(mode=mode,returnedPair=[hex(x)for x in result],expectedPair=[hex(x)for x in expected]))
# Same actual retained message table as prior proofs; no new live read.
tp=REC/'arthur-solo/current-actor-message-table-1029-dw/actor-message-jump-table10fae60.bin';t=tp.read_bytes();assert len(t)==108 and 0x3900f88+4*struct.unpack_from('<H',t,54)[0]==0x39018dc
proof=dict(schemaVersion=1,authority='Typed original descriptor/field declarations, accepted current callback identity and isolated original ARM64 ordinary-branch fixtures. No collision installer promotion.',nativeImageSha256=sha(c.b),passiveDependency=dict(path=str(p),sha256=sha(b),stableUsedBytes=d['stableUsedBytes'],usedMappingsEqual=d['usedMappingsEqual'],wholeMapsEqual=d['mapsEqual'],observations={k:v for k,v in d.items()if k not in ['receipts','changedRanges']}),schema=dict(path=str(sp),sha256=sha(sp.read_bytes()),owner='CActorInfo',field=field),nativeTypeNames=names,sourceThunkChain=chain,code=code,fixtures=dict(authority='Whole original2cfccec supplier body; prepared root400=NULL bypasses mode branches; external4a4c9b8 helper stub explicitly returnsNULL. No actual target call or current selected branch claim.',cases=fixtures),message28=dict(actualTablePath=str(tp),sha256=sha(t),index=27,selectedBranchRva='0x39018dc',meaning='Sourceproducer setsbyte4; selectedreceiver copiesbyte0→recipient220, thencleanup. No geometry packet established.'),findings=[
'Original descriptorgetter2cfc988 gives native type name behaviac::ObjAgent and size188; factory/constructor/vtable chain identifies ActorRoot128 assigned component as this source type, downstream original slots remaining qualified.',
'Actual current root520 inline80 virtual10 selects3b0ce2c; its explicit+20 target selects2cfd010. Exact original thunk4ace030 points2cfccec. Current downstream cell4ace030 has not been sampled here.',
'Ordinary2cfce18..64 validates ActorRootB0/B8 asset handle and returns itsE8/F0 pair. The native registered CActorInfo fieldE8 is BtResourcePath. Other earlier/later level and mode branches can substitute different supplier values; no current gate or override admission.',
'ObjAgent initializer2cfd14c..180 stores callback pair atC8 and invokes BaseAgent initializer27e0674, which passes+C8 into behavior resource loader chain27cfad8/27cffe0/27d0e9c. This is positive behavior-resource role; Entity/shape geometry causality is not established.',
'ActorMessage28 source/actual selected handler carries onebyte state; it is not a direct collisionType/center/size transfer in these exact inspected branches.'
],admission=dict(agentResourceSupplierRoleEstablished=True,ordinaryBtResourcePathBranchEstablished=True,currentOrdinaryBranchObserved=False,currentResourceResultCaptured=False,actorInfoBodyInstallerEstablished=False,newRuntimeHelper=False,targetCalls=0,targetWrites=0,newLiveReads=0),limits=['No universal absence of behavior graph geometry effects: downstream graph execution remains separate.','Source descriptor and relocation identity do not prove current pooled instance or historical constructor execution.','The supplier jump table10f99b9 and level/mode override branch choices are not decoded from uncaptured static rodata.','Only the prepared ordinary branch is fixture-tested; helper stubbing is explicit and is not a claim about native helper effects.'])
out=ROOT/'public/reference/native-combat/actor-agent-resource-role.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),'4 ordinary original supplier fixtures pass')
