"""Original conditional slow-suppression and generic exit fixtures. No target execution."""
import struct,json
from build_native_hou_yi_s2_slow import data,ROOT,REF,sha
from unicorn import *
from unicorn.arm64_const import *
def exit_generic(amount,resistance,old,saved):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x430e000,0x3000),(0x4a4e000,4096),(0x4bee000,4096),(0x4add000,4096),(0x4ac4000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x430ed80,data(0x430ed80,0x6c0))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));read=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 ret=0x100000;hot=ret+16;amt=ret+32;param=ret+48;remove=ret+64;noop=ret+80
 for a in [ret,hot,amt,param,remove,noop]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4a4e9e8,hot),(0x4a4e9c0,noop),(0x4bee310,amt),(0x4addec8,param),(0x4ac4c78,remove),(0x200000,0x201000),(0x201188,0x202000),(0x2023d8,0x203000)]:Q(a,v)
 W(0x200008,7);W(0x20100c,7);W(0x203064,old);W(0x200114,saved);W(0x200110,2);out=[]
 def hook(c,a,n,d):
  if a==hot:c.reg_write(UC_ARM64_REG_W0,0)
  elif a==amt:c.reg_write(UC_ARM64_REG_W0,amount&0xffffffff)
  elif a==param:c.reg_write(UC_ARM64_REG_W0,1)
  elif a==remove:
   p=c.reg_read(UC_ARM64_REG_X1);v=read(p);out.append(v);W(0x203064,read(0x203064)+v)
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,15),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_W3,0),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_W5,resistance),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x430ed80,ret,count=10000);return{'sourceAmount':amount,'resistanceProperty44':resistance,'previousPercent64':old,'savedApplied':saved,'addArguments':out,'nextPercent64':read(0x203064)}

def suppressed(counter,bypass):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2e8e000,4096),(0x4bed000,4096),(0x200000,4096),(0x300000,4096),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2e8ec7c,data(0x2e8ec7c,0x58));u.mem_write(0x100010,bytes.fromhex('c0035fd6'));u.mem_write(0x4bedfe8,struct.pack('<Q',0x100010));u.mem_write(0x20010c,struct.pack('<i',counter))
 def hook(c,a,n,d):
  if a==0x100010:c.reg_write(UC_ARM64_REG_W0,int(bypass))
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x200800),(UC_ARM64_REG_W2,7),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,v)
 u.emu_start(0x2e8ec7c,0x100000,count=10000);return{'counter10c':counter,'contextBypass':bypass,'suppressed':bool(u.reg_read(UC_ARM64_REG_W0))}
if __name__=='__main__':
 r=REF/'recovered/hou-yi-s2-slow';captures={}
 for name in ['slow-controller-predicate-slot','slow-immune-consumer-slot']:
  b=(r/(name+'.bin')).read_bytes();j=json.loads((r/(name+'.bin.json')).read_text());assert sha(b)==j['sha256']and b==(r/(name+'-end.bin')).read_bytes();captures[name]={'receipt':j,'hex':b.hex(),'endReceipt':json.loads((r/(name+'-end.bin.json')).read_text())}
 suppression=[suppressed(c,b)for c in[0,1,-1]for b in[False,True]];assert[q['suppressed']for q in suppression]==[False,False,True,False,True,False]
 exits=[exit_generic(*q)for q in[(1250,0,-1250,1250),(2500,9000,-1250,1250),(2500,0,-1062,1062),(1250,0,-2300,2500)]]
 assert all(q['addArguments']==[q['savedApplied']]and q['nextPercent64']==q['previousPercent64']+q['savedApplied']for q in exits)
 code=[]
 for name,a,n in [('handler snapshots and dispatcher',0x430f9b0,0x34),('controller slot6 predicate',0x3597eec,0x58),('state7 counter predicate',0x2e8ec7c,0x58),('generic enter/exit percentage branches',0x430f010,0xe8),('generic saved amount accumulation',0x430f0e8,0x10),('ordinary percent add',0x2c2fcb0,0x60)]:
  b=data(a,n);code.append({'name':name,'rva':hex(a),'byteLength':n,'bytesHex':b.hex(),'sha256':sha(b)})
 deps={}
 for name in['hou-yi-s2-slow.json','hou-yi-s2-slow-duration.json']:
  p=ROOT/'public/reference/native-combat'/name;deps[name]={'path':str(p.relative_to(ROOT)),'sha256':sha(p.read_bytes())}
 proof={'schemaVersion':1,'scope':'Prepared ordinary suppression counter and saved percentage exit arithmetic; not full BuffContext lifecycle','codeVersion':'12.1.1.6','dependencies':deps,'captures':captures,'code':code,'suppression':{'chain':'430f9cc calls4b2b030→3597eec withtype7 andSSF168 current buffcontext; controller handle slot6 (array+90)→4add0f0→2e8ec7c.','counterOffset':'unit+2c+7*32=10c','formula':'!contextBypass && counter10c!=0','clearState':'Counter0 makesfalse regardless contextBypass. No selected live counter or installed unit claimed.','bypass':'4bedfe8 result remains an explicit input; its context/default policy isnotinferred.','snapshot':'Handler saves predicate result inits per-context snapshot; generic property mutation isskipped ifset. Actual snapshot object/lifetime remainsqualified.'},'exit':{'genericState':2,'field':'SSF114 records sum ofappliedamounts after successful genericmutation.','consumer':'430f084..b4 foradd=false/state2/param0nonzero passes pointerSSF114 to4ac4c78(addpercentage), notthenewlycomputedamount. Selected ordinarybyte94true addition is2c2fcb8 ADDW.','notRecomputedOnExit':True,'conditions':['same admitted effect owns this saved appliedamount','previous mutation occurred andwasnotimmune','ordinarypercentmodebyte94true','one admitted exit invocation; no duplicate/reentrant lifecycle claim'],'remaining':'Selected SkillFuncDuration native leave dispatch andsnapshot restore/reapplication ordering stillneedsfulljoin.'},'suppressionFixtures':suppression,'exitFixtures':exits,'fixtureContract':{'engine':'Host Unicorn originalARM64','suppressionStubs':['Context bypass predicate supplied asfalse/true'], 'exitStubs':['Hotfixfalse, caller-supplied amount,selectedparam0=1','Native add-percent call argument isrecorded; ordinaryADDW arithmetic separatelypinned, no compoundmode claimed'],'targetCalls':0},'completeSlowLifecycleAdmitted':False}
 out=ROOT/'public/reference/native-combat/hou-yi-s2-slow-state.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({'path':str(out),'sha256':sha(out.read_bytes()),'suppressionFixtures':len(suppression),'exitFixtures':len(exits)}))
