"""Original ARM64 world validator/projector loops with explicit provider fixtures; host only."""
from pathlib import Path
import sys,json,struct,hashlib
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data,rel
RANGES=[('Bound validator entry',0x2a12a40,0x58),('Provider validation conjunction',0x2a115d8,0xa4),('Provider projection arbitration',0x2a11d60,0x1d4),('Candidate query and refresh',0x2a134a8,0xe0),('Provider refresh',0x2a1375c,0x74),('Provider count reset',0x2a10d8c,0x20)]
def run(kind,providers,current=(0,0,0),destination=(100,0,0)):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,r,n in RANGES:
  for page in range(r&~4095,(r+n+4095)&~4095,4096):pages.add(page)
 for page in pages|{0x4aaa000,0x4b4f000,0x49b0000}:u.mem_map(page,4096)
 u.mem_map(0x100000,4096);u.mem_map(0x200000,0x20000);u.mem_map(0x300000,0x10000)
 for _,r,n in RANGES:u.mem_write(r,data(r,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 RET,PREP,ACCEPT,PROJECT=0x100000,0x100010,0x100020,0x100030
 for r in [RET,PREP,ACCEPT,PROJECT]:u.mem_write(r,bytes.fromhex('c0035fd6'))
 S,ROWS,OUT,CUR,DEST,ENTITY,VT,ZERO,HOLDER=0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x207000,0x208000
 Q(0x4aaac30,PREP);Q(0x4aaaa00,0x2a115d8);Q(0x4b4fbf0,PROJECT);Q(0x49b0038,HOLDER);Q(HOLDER,ZERO)
 Q(VT+0x70,ACCEPT);Q(S+0x10,ROWS);W(S+0x2c,len(providers));outbefore=(777,888,999)
 point=lambda a,v:u.mem_write(a,struct.pack('<iiiBBxx',*v,0,1))
 point(CUR,current);point(DEST,destination);point(OUT,outbefore);calls=[];objects={}
 for i,p in enumerate(providers):
  obj=0x209000+i*0x100;objects[obj]=i;Q(ROWS+i*24,obj if p.get('present',True)else 0);W(ROWS+i*24+8,7);Q(obj,VT);W(obj+12,7 if p.get('generationMatches',True)else 8)
 def hook(uc,pc,size,_):
  if pc==PREP:
   calls.append({'call':'refresh','radius':uc.reg_read(UC_ARM64_REG_W2),'candidateAddressCorrect':uc.reg_read(UC_ARM64_REG_X1)==DEST});uc.reg_write(UC_ARM64_REG_W0,0)
  if pc==ACCEPT:
   i=objects[uc.reg_read(UC_ARM64_REG_X0)];p=providers[i];candidate=uc.reg_read(UC_ARM64_REG_X2);phase='current'if candidate==CUR else'destination';calls.append({'call':'accept','provider':i,'phase':phase,'mode':uc.reg_read(UC_ARM64_REG_W3)});uc.reg_write(UC_ARM64_REG_W0,int(p.get('currentAccepted',True)if phase=='current'else p.get('destinationAccepted',True)))
  if pc==PROJECT:
   i=objects[uc.reg_read(UC_ARM64_REG_X0)];p=providers[i];calls.append({'call':'project','provider':i,'mode':uc.reg_read(UC_ARM64_REG_W4)});result=p.get('projectedPoint')
   if result is not None:point(uc.reg_read(UC_ARM64_REG_X1),result)
   uc.reg_write(UC_ARM64_REG_W0,int(result is not None))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_LR,RET);u.reg_write(UC_ARM64_REG_X0,S)
 if kind=='validate':
  u.reg_write(UC_ARM64_REG_X1,ENTITY);u.reg_write(UC_ARM64_REG_X2,DEST);u.reg_write(UC_ARM64_REG_W3,1);entry=0x2a12a40
 else:
  u.reg_write(UC_ARM64_REG_X1,OUT);u.reg_write(UC_ARM64_REG_X2,ENTITY);u.reg_write(UC_ARM64_REG_X3,CUR);u.reg_write(UC_ARM64_REG_X4,DEST);entry=0x2a11d60
 u.emu_start(entry,RET,count=100000)
 return {'kind':kind,'providers':providers,'current':list(current),'destination':list(destination),'outputBefore':list(outbefore),'nativeResult':bool(u.reg_read(UC_ARM64_REG_W0)&1),'nativeOutputPoint':list(struct.unpack('<iii',u.mem_read(OUT,12))),'calls':calls}
fixtures=[]
for ps in [[],[{'destinationAccepted':True}],[{'destinationAccepted':False}],[{'present':False,'destinationAccepted':False},{'generationMatches':False,'destinationAccepted':False},{'destinationAccepted':True}],[{'destinationAccepted':False},{'destinationAccepted':True}]]:fixtures.append(run('validate',ps))
for ps in [[],[{'currentAccepted':False,'destinationAccepted':False}],[{'currentAccepted':True,'destinationAccepted':True}],[{'currentAccepted':True,'destinationAccepted':False,'projectedPoint':[80,4,0]}],[{'destinationAccepted':False,'projectedPoint':[80,4,0]},{'destinationAccepted':False,'projectedPoint':[30,9,0]}],[{'destinationAccepted':False,'projectedPoint':[30,4,0]},{'destinationAccepted':False,'projectedPoint':[-30,8,0]}],[{'destinationAccepted':False,'projectedPoint':[30,4,0]},{'destinationAccepted':False,'projectedPoint':None},{'destinationAccepted':False,'projectedPoint':[10,0,0]}]]:fixtures.append(run('project',ps))
# Native32 subtraction and signed64 comparison, beyond Number's exact-square range.
fixtures.append(run('project',[{'destinationAccepted':False,'projectedPoint':[-2147483648,0,2147483647]},{'destinationAccepted':False,'projectedPoint':[2147483647,0,-2147483648]}],(2147483647,0,2147483647)))
fixtures.append(run('project',[{'destinationAccepted':False,'projectedPoint':[1,0,1]},{'destinationAccepted':False,'projectedPoint':[-2147483648,9,-2147483648]}]))
fixtures.append(run('project',[{'present':False,'projectedPoint':None},{'generationMatches':False,'projectedPoint':None},{'destinationAccepted':False,'projectedPoint':[20,6,0]}]))
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
proof={'schemaVersion':1,'scope':'Installed world service validator and projection provider loops, with actual provider geometry and region refresh supplied as explicit fixture inputs. Not actual TLS dispatch or native geometry replay.','installedReceiverProof':'/reference/native-combat/arthur-s1-installed-receivers.json','nativeInputs':{'move12ValidatorFlags':[0,1],'validatorMode':1,'refreshRadius':1000,'projectorProviderMode':1},'findings':['Validator2a12a40 refreshes the candidate provider list through2a134a8 with radius1000 before calling conjunction2a115d8. Retained null provider-array pointers do not imply a true candidate validation result.','Conjunction skips null/stale handles, calls valid provider virtual70 in order, and returns false on the first false result; empty/all-skipped list returns true.','Projection2a11d60 skips providers that reject current or accept destination. Eligible providers supply a projected point through3872c90; the aggregate chooses the first nearest XZ result using native32 differences and signed64 squared sums.','An eligible provider projection failure immediately writes current to output and returns true, skipping remaining providers. No eligible provider returns false and leaves output untouched.'],'emulation':{'engine':'Unicorn ARM64 host only','targetInvocations':0,'actual':['Whole validator entry2a12a40','Whole conjunction2a115d8','Whole projection arbitration2a11d60'],'stubs':['Candidate provider refresh2a134a8 supplies the explicitly declared fixture list; region lookup and mutation are not emulated.','Provider virtual70 returns explicit geometry predicates.','Provider helper3872c90 returns explicit projection success/point.'],'fixtures':fixtures},'remaining':['Actual target-thread TLS-selected world service is unresolved.','Actual candidate region query, provider registration/list refresh and provider geometry remain unresolved.','Both fallback services share implementation and retained null provider-array pointers, but their region-owner objects differ and candidate-dependent refreshed provider inputs cannot be assumed identical.','Grounding/height, frame conversions, observer callbacks and outer Leave remain separate.'],'code':[{'label':label,'rva':hex(r),'length':n,'sha256':hashlib.sha256(data(r,n)).hexdigest(),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(data(r,n),r)]}for label,r,n in RANGES]}
retained=REF/'recovered/arthur-solo/commit-receiver-1029-w';alternatives=[]
for idx in [0,1]:
 rb=(retained/f'fallback-{idx}-root.bin').read_bytes();sb=(retained/f'fallback-{idx}-service.bin').read_bytes();alternatives.append({'fallbackIndex':idx,'worldRegionOwner10':hex(struct.unpack_from('<Q',rb,0x10)[0]&0xffffffffffffff),'serviceProviderArray10':hex(struct.unpack_from('<Q',sb,0x10)[0]&0xffffffffffffff),'serviceCount2c':'Not captured in retained20-byte service prefix','rootBytesSha256':hashlib.sha256(rb).hexdigest(),'servicePrefixSha256':hashlib.sha256(sb).hexdigest()})
proof['retainedFallbackInputComparison']={'directory':str(retained),'alternatives':alternatives,'conclusion':'Implementation identity is shared, but world-region owner objects differ. Candidate-dependent refreshed provider inputs must be resolved separately unless shared data is positively proved; no actual TLS selection or provider result is inferred.'}
proof['sourceSlots']={hex(k):hex(rel[k])for k in [0x4aaac30,0x4aaaa00,0x4aaac50,0x4aaa908,0x4b4fbf0,0x4b2d5c0,0x4ab6d18]}
path=ROOT/'public/reference/native-combat/world-point-provider-loops.json';path.write_text(json.dumps(proof,indent=2)+'\n');print(path);print(hashlib.sha256(path.read_bytes()).hexdigest())
