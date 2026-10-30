"""Zero-XZ early Enter result and whole outer Leave publication, no physical correction."""
import json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data

def fixture(validActor=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v));ret=0x100000;noop=ret+16;pub=ret+32
 for a,n in[(0x380ebc0,0xdc8),(0x381f920,0x80),(0x380f988,0x168),(0x381f980,0x1c),(0x2af3474,0x50)]:put(a,data(a,n))
 for a in[ret,noop,pub]:put(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4a4e9c8,noop),(0x4b4ae78,0x380ebc0),(0x4ab5280,0x2af3474),(0x4b4ae88,0x380f988),(0x4b4b4c0,0x381f980),(0x4ad04c0,pub)]:Q(a,v)
 jump=(REF/'recovered/arthur-s1-moveactor-result-jump.bin').read_bytes();put(0x10fab38,jump);put(0x200000,bytes(65536));put(0x300000,bytes(4096))
 E=0x200000;C=E+0x38;T=0x201000;VT=0x202000;A=0x203000;handle=0x204000;actor=0x205000
 for a,v in[(E,VT),(VT+0xf8,0x381f990),(C,T),(handle,A),(C+0xe8,actor)]:Q(a,v)
 W(C+0xf0,7);W(actor+0xc,7 if validActor else 8);put(C+0x1a4,b'\1\1');put(C+0xcc,b'\0');events=[];physicalCalls=[]
 def hook(c,a,n,_):
  if a==pub:events.append(dict(value=c.reg_read(UC_ARM64_REG_W2),valid=c.reg_read(UC_ARM64_REG_W3),flag16=c.reg_read(UC_ARM64_REG_W4)))
  if a in[0x381221c,0x380f194,0x3818490]:physicalCalls.append(hex(a))
 u.hook_add(UC_HOOK_CODE,hook);before=bytes(u.mem_read(C,0x220))
 for start in[0x2af3474,0x381f920]:
  for r,v in[(UC_ARM64_REG_X0,E),(UC_ARM64_REG_X1,handle),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
  u.emu_start(start,ret,count=10000)
 return dict(validActorGeneration=validActor,completed1a4=True,skip1a5=True,CC=False,publications=events,physicalOrCommonCleanupCalls=physicalCalls,allContextBytesUnchanged=before==bytes(u.mem_read(C,0x220)))
fs=[fixture(v)for v in[True,False]];assert all(f['publications']==[dict(value=1,valid=1,flag16=0)]*2 and not f['physicalOrCommonCleanupCalls']and f['allContextBytesUnchanged']for f in fs)
folder=ROOT/'public/reference/native-combat';jump=(REF/'recovered/arthur-s1-moveactor-result-jump.bin').read_bytes();proof=dict(schemaVersion=1,scope='Literal checkType0 zero-Enter completion publication and outer Leave1a5skip, no normal CC/protection admission',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in['arthur-move12-enter-extensions','arthur-s1-dash-completion']],fixtures=fs,jumpTable=dict(rva='0x10fab38',bytesHex=jump.hex(),sha256=sha(jump)),code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)))for n,a,l in [('Whole context Leave',0x380ebc0,0xdc8),('Whole outer event Leavewrapper',0x381f920,0x80),('Whole MoveActor result checkType',0x380f988,0x168),('Result virtual thunks',0x381f980,0x1c),('Common event result publication',0x2af3474,0x50)]],contract=dict(result='Literal checkType0 reads1a4 independently of1a5/CC. Zero initializer priorproof sets1a4true/1a5true andleavesCCfalse. Original commonpublication emitsvalue1,valid1,flag160.',leave='380ebc0 checkscontextE8generationthen1a5; if1a5true jumps380f7e8epilogue. It performsno commoncleanup,no381221cphysicalcorrection,no380f194completionoverwrite. Invalidactor alsoearlyreturns. Outer381f920 STILLcalls2af3474aftercontextLeavereturn,republishingstoredtrue.',notProtected='Zero earlyEnter branch hasno resolvedCC/94navigationcontract. Parent canretain currentpose andcompletiontrue untilDuration leave thenmark eventended withoutdestination correction, underactualsameevent/resultpublicationadmission.'),fixtureContract=dict(targetCalls=0,originalWholeOuterContextLeaveAndResultMethods=True,publicationRecorderOnly=True,debugNoop=True,contextBytesComparedBeforeAfter=True),limits=['Caller mustadmitactualzero-XZ initializer andnonmutatingcompletioncallback frompriorproof;notanyother1a5failure.', 'Actual AGE event enter/update publication scheduling,conditionalresultdirtypropagation andactoridentity remaincallerowned;fixtureinvokes selectedpublication directly.', 'OthercheckTypes,templateoverrides,actualgenericC0eventcleanup/destruction andnetworkeventcallbacks remainoutsidehelper.'])
p=folder/'arthur-move12-zero-leave.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-move12-zero-leave-profile.ts').write_text('export const NATIVE_ARTHUR_MOVE12_ZERO_LEAVE_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-move12-zero-leave.json',sha256=digest))+' as const;\n');print(digest)
