"""Original ARM64 center-search predicate fixtures, independent of attack-start/hit logic."""
import json,struct,random
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
profilePath=ROOT/'public/reference/native-combat/attack-metric-profile.json';profile=json.loads(profilePath.read_text());capture=REF/'android-runtime/field-offsets/attack-distance-a.bin';b=capture.read_bytes();receipt=json.loads(capture.with_suffix('.bin.json').read_text());assert sha(b)==receipt['sha256']=='ce7a3613f20f2e07ea4fd26680d20061cb0a2a373d202548d2c5e8a9f9225587';assert int(receipt['address'],16)-0x72faec6000==0x3728c50
code=b[:0xe4];assert code==data(0x3728c50,0xe4)
def native(a,b,r):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p,n in[(0x3728000,4096),(0x200000,0x10000),(0x300000,4096),(0x100000,4096)]:u.mem_map(p,n)
 u.mem_write(0x3728c50,code);ret=0x100000;getter=ret+16;u.mem_write(getter,bytes.fromhex('c0035fd6'));Q=lambda p,v:u.mem_write(p,struct.pack('<Q',v));W=lambda p,v:u.mem_write(p,struct.pack('<I',v&0xffffffff));vt=0x202000;Q(vt+0x90,getter)
 for handle,actor,tr,pos,point in [(0x200000,0x203000,0x204000,0x205000,a),(0x201000,0x206000,0x207000,0x208000,b)]:
  Q(handle,actor);Q(actor+0x250,tr);Q(tr,vt);Q(tr+0x60,pos);u.mem_write(pos,struct.pack('<3i',*point))
 def hook(c,p,n,d):
  if p==getter:c.reg_write(UC_ARM64_REG_X0,struct.unpack('<Q',c.mem_read(c.reg_read(UC_ARM64_REG_X0)+0x60,8))[0])
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x201000),(UC_ARM64_REG_W2,r&0xffffffff),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x3728c50,ret,count=10000);return bool(u.reg_read(UC_ARM64_REG_W0))
def s32(n):return(n+2**31)%2**32-2**31
ranges=sorted({p['basicSkill']['iMaxAttackDistance']for p in profile['heroes'].values()}|{p['basicSkill']['iMaxAttackDistance']for p in profile['minions'].values()});cases=[]
for r in ranges:
 cases += [([0,0,0],[r,0,0],r),([0,0,0],[r+1,0,0],r),([123,0,-789],[123,2147483647,-789-r],r),([0,0,0],[r-1,0,1],r),([0,0,0],[r,0,1],r)]
cases += [([0,0,0],[0,1,0],0),([0,0,0],[3,0,4],5),([0,0,0],[3,0,5],5),([0,0,0],[3,0,4],-5),([-2147483648,0,0],[2147483647,0,0],1),([-2147483648,0,-2147483648],[0,0,0],2147483647),([2147483647,0,2147483647],[0,0,0],2147483647),([0,0,0],[-2147483648,0,-2147483648],-2147483648)]
rng=random.Random(3728)
for i in range(80):cases.append(([rng.randint(-2**31,2**31-1)for _ in range(3)],[rng.randint(-2**31,2**31-1)for _ in range(3)],rng.randint(-2**31,2**31-1)))
fixtures=[]
for a,b,r in cases:
 dx=s32(a[0]-b[0]);dz=s32(a[2]-b[2]);distance=dx*dx+dz*dz;want=r*r>=distance;actual=native(a,b,r);assert actual==want
 fixtures.append({'originRaw':a,'candidateRaw':b,'effectiveSlotRangeRaw':r,'wrappedDeltaX':dx,'wrappedDeltaZ':dz,'deltaWrapped':dx!=a[0]-b[0]or dz!=a[2]-b[2],'distanceSquaredUnsigned':str(distance),'rangeSquaredUnsigned':str(r*r),'inSearchReach':actual})
proof={'schemaVersion':1,'scope':'Final common native search center predicate only; attack-start/execution/hit gates and surrounding eligibility are separate','codeVersion':'12.1.1.6','dependency':{'path':str(profilePath.relative_to(ROOT)),'sha256':sha(profilePath.read_bytes())},'sourceConfiguredRanges':{k:v['basicSkill']['iMaxAttackDistance']for k,v in profile['heroes'].items()},'capture':{'receipt':receipt,'codeBytesHex':code.hex(),'codeSha256':sha(code),'rva':'0x3728c50','bytes':len(code)},'arithmetic':{'pointInputs':'Prepared signed32 XYZ from valid actor transform virtual90 incommon native frame; Y ignored','delta':'SUBW wraps signed32 independently forX/Z','squares':'SMULL signed32 range anddelta components→64bit; SMADDL sumsdelta squares','comparison':'unsigned rangeSquared>=distanceSquared (inclusive)','fullDomain':'Each delta square<=2^62; sum<=2^63, no64bit sum overflow. Rawcoordinate subtraction maywrap; exact lowlevelhelper reproducesit, ordinaryguard rejectsit.','ordinaryGuard':'Both points signed32; range0..INT32_MAX; commonFrame=true; mathematical X/Z differences mustfit signed32. Effective slotrange iscallerprovided inclany nativeextensions/overrides.'},'fixtures':fixtures,'fixtureContract':{'engine':'Originalcomplete3728c50 ARM64 inhostUnicorn','stubs':['Each transformvirtual90 returnsanexplicitprepared nativepositionpointer'],'actualActorState':False,'targetCalls':0},'limits':['Passingthispredicate alone doesnotadmit targetteam/state/visibility/type/priority/LOS orcast-start.','No targetcollisionradius isadded; separateMoveToCommonAttackTargetWithRange andrequest routesretain their own geometry/contextpolicy.','No Unity→raw quantization orcell/parenttransform conversion inferred.','Configuredranges arebaseinputs, notunconditional effective slotranges.','Negative rawrange isa validmachine control that gets squared, butisrejected byordinarysearch-reachwrapper.']}
p=ROOT/'public/reference/native-combat/attack-search-reach.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({'path':str(p),'sha256':sha(p.read_bytes()),'fixtures':len(fixtures),'ranges':ranges}))
