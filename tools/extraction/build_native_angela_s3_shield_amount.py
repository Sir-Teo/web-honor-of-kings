"""Successor: original shield packet + ordinary calculator under explicit prepared inputs.
No target execution, Game edit, or claim of live final-shield parity.
"""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
i32=lambda v:(v+2**31)%2**32-2**31
regions=[(0x413b514,0x33c),(0x412ffa8,0x980),(0x4130dfc,0x160),(0x4130f5c,0x160),(0x40d46cc,12),
 (0x3000ffc,0xc4),(0x3001118,0x1a8),(0x2c7b2f4,0xb0),
 (0x2eac5f0,0x7f4),(0x2fea76c,0x220),(0x2fea98c,0x378),(0x2ff164c,0x14c),(0x2fe5038,0x70),(0x2fead04,0x40)]

def fixture(rank,ap,fields=None):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def write(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 def Q(a,v):write(a,struct.pack('<Q',v))
 def W(a,v):write(a,struct.pack('<I',v&0xffffffff))
 def readW(a):return struct.unpack('<i',u.mem_read(a,4))[0]
 for a,n in regions:write(a,data(a,n))
 for a,n in [(0x100000,4096),(0x200000,0x20000),(0x300000,0x10000)]:write(a,bytes(n))
 for p in [0x4aec000,0x4a4e000,0x4aeb000,0x4ac4000,0x4add000,0x4bdc000,0x4ac8000,0x49b0000,0x4c01000,0x4bda000,0x4a93000,0x4b35000]:write(p,bytes(4096))
 for a,v in rel.items():
  if a&~4095 in pages:Q(a,v)
 write(0x10f9e63,(REF/'recovered/arthur-s1-amount-numerator-jump.bin').read_bytes())
 write(0x10f9fbc,(REF/'android-runtime/skill-amount-outer-denominator-table.bin').read_bytes())
 write(0x10f4028,data(0x10f4028,8));write(0x10f9bc5,(REF/'recovered/arthur-s1-lifecycle/growth-selector.bin').read_bytes())
 RET=0x100000;ZERO=RET+16;SNAP=RET+32;PARAM=RET+48;SET=RET+64
 for a in [RET,ZERO,SNAP,PARAM,SET]:write(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4a4e9c8,ZERO),(0x4a4e9c0,ZERO),(0x4a4e9e8,ZERO),(0x4a4ea60,ZERO),
 (0x4aeb6c0,ZERO),(0x4aeb690,ZERO),(0x4ac4b28,ZERO),(0x4aecae0,ZERO),(0x4aecaf0,ZERO),(0x4aecac0,ZERO),
 (0x4ac8d30,SNAP),(0x4addec8,0x2eaccdc),(0x4bdc6b0,SET),(0x4bdc630,ZERO),(0x4a93330,ZERO),
 (0x4ac8d40,0x2c7b2f4),(0x4aed808,0x3001118),(0x4aeccc0,0x2fead04),(0x4aecad0,0x2fe5038),
 (0x4aecca0,0x2fea76c),(0x4bdadb0,0x40d46cc),(0x4adde80,0x2eac5f0),(0x4adde90,0x2eacb4c),(0x4addea0,0x2eacb94),(0x4addeb0,0x2eacba8),(0x4b35b08,PARAM)]:Q(a,v)
 C=0x200000;A=0x201000;CONFIG=0x202000;BUFF=0x203000;ROW=0x204000;OWNER=0x205000;WRAP=0x206000;PROPERTY=0x207000
 Q(0x49b0038,0x208000);Q(0x208000,0x208100)
 for off in [0,0x18]:Q(C+off,A);W(C+off+8,7)
 W(A+0xc,7);W(A+8,10);Q(A+0x1a0,OWNER);Q(A+0x188,WRAP);W(A+0x190,7);W(WRAP+0xc,7);Q(WRAP+0x810,PROPERTY)
 Q(A+0x200,0x209000);Q(0x209088,0x209100)
 Q(C+0x30,CONFIG);Q(C+0x168,BUFF);Q(BUFF+0xb0,ROW)
 source=json.loads((ROOT/'public/reference/native-combat/angela-s3-self-effect.json').read_bytes())
 row=bytes.fromhex(source['combine']['rowHex']);assert row[0x39b]==0 and source['combine']['parameters'][17]==source['combine']['growth'][17]==0
 write(ROW,row);W(BUFF+0xc,7);W(C+0x170,7);W(BUFF+0x70,1)
 W(CONFIG+0xc8,3);Q(A+0x170,0x20a000);W(A+0x178,7);W(0x20a00c,7);W(0x20b00c,7);W(0x20b010,rank)
 for i,v in enumerate(source['combine']['parameters']):W(C+0x68+i*4,v)
 for i,v in enumerate(source['combine']['growth']):W(C+0xb4+i*4,v)
 # Ref-release helpers used by the original growth getter, no deletion with retained refs.
 for a in [0x2c470f0,0x2d2d5f8]:write(a,bytes.fromhex('c0035fd6'))
 observed=[];requestedSlots=[];packet={}
 for off,val in (fields or {}).items():W(PROPERTY+int(off,16),((val&0xffffffff)<<13 | (val&0xffffffff)>>19)&0xffffffff)
 def hook(uc,a,n,_):
  if a==ZERO:uc.reg_write(UC_ARM64_REG_W0,0)
  elif a==SNAP:
   dest=uc.reg_read(UC_ARM64_REG_X0);W(dest+0x10,ap)
  elif a==PARAM:
   requestedSlots.append(uc.reg_read(UC_ARM64_REG_W1));dest=uc.reg_read(UC_ARM64_REG_X8);Q(dest,0x20b000);W(dest+8,7)
  elif a==0x2eaccdc:observed.append(uc.reg_read(UC_ARM64_REG_W1))
  elif a==0x2fea76c:
   p=uc.reg_read(UC_ARM64_REG_X1)
   packet.update({hex(o):readW(p+o)for o in [0x80,0x100,0x104,0x108,0x10c,0x154,0x158]})
 u.hook_add(UC_HOOK_CODE,hook)
 def run(addr,x0,w1):
  if addr==0x413b514:
   Q(0x49b0d98,0x208000);W(0x20c000,0);W(0x20c004,0);Q(0x20c100,0x20c000);Q(0x20c108,2)
   u.reg_write(UC_ARM64_REG_X1,C);u.reg_write(UC_ARM64_REG_X2,0);u.reg_write(UC_ARM64_REG_X3,0x20c100)
  for r,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_W1,w1),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
  if addr==0x413b514:u.reg_write(UC_ARM64_REG_X1,C)
  try:u.emu_start(addr,RET,count=30000)
  except UcError as e:raise RuntimeError(f'{hex(addr)} failed at {hex(u.reg_read(UC_ARM64_REG_PC))}')from e
  assert u.reg_read(UC_ARM64_REG_PC)==RET
  return i32(u.reg_read(UC_ARM64_REG_W0))
 amount=run(0x412ffa8,C,3);modified=run(0x4130dfc,C+0x18,amount);packed=run(0x413b514,C,0);reduced=run(0x4130f5c,C,i32(modified+packed));assert packed==0
 return dict(preparedRank=rank,preparedEffectiveAP=ap,decodedPropertyFields=fields or {},packet=packet,parameterRequests=observed,requestedSlotIndices=requestedSlots,commonPacketAmount=amount,propertyModifiedAmount=modified,zeroPackedContribution=packed,emptyReductionListAmount=reduced)

if __name__=='__main__':
 fixtures=[fixture(r,a)for r,a in [(1,0),(2,0),(3,0),(1,1),(1,99),(2,100),(3,1000),(1,-99),(1,250000),(1,1000000)]]
 for f in fixtures:
  base=850+450*(f['preparedRank']-1)+int(f['preparedEffectiveAP']*8800/10000)
  expected=int(i32(int(i32(base*10000)/10000)*10000)/10000)
  assert f['commonPacketAmount']==expected,(f,expected)
  assert f['propertyModifiedAmount']==f['emptyReductionListAmount']==expected
 fixtures += [fixture(2,100,{'54':100,'60':5000,'58':25,'64':2000,'5c':10000,'70':1000}),fixture(1,0,{'64':2000,'5c':10000,'70':0}),fixture(1,0,{'64':1000,'5c':10000,'70':2000})]
 dependency=ROOT/'public/reference/native-combat/angela-s3-self-effect.json'
 bindings={a:rel[a]for a in [0x4be02f8,0x4be0288,0x4be02a0,0x4be02a8,0x4be04c8,0x4aecca0,0x4bdadb0]}
 proof=dict(schemaVersion=1,scope='Prepared ordinary Angela142310 shield packet and modifier arithmetic; no complete live shield consumer parity.',
  dependency=dict(path=str(dependency.relative_to(ROOT)),sha256=sha(dependency.read_bytes())),
  growthPolicyDependency=dict(path='public/reference/native-combat/angela-growth-policy.json',sha256=sha((ROOT/'public/reference/native-combat/angela-growth-policy.json').read_bytes())),
  nativeImageSha256=sha((REF/'recovered/gamecore-live-executable/libGameCore-live-code.so').read_bytes()),
  bindings={hex(a):hex(v)for a,v in bindings.items()},fixtures=fixtures,
  code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),instructions=dis(a,n))for a,n in regions+[(0x4132370,0x12c)]],
  actual=['Complete original412ffa8 normal packet path including3000ffc/3001118 constructor and2c7b2f4 snapshot initialization','Complete ordinary calculator2fea76c with original coefficient helpers','Original parameter reader2eaccdc and growth path2eac5f0/2eacb94/2eacba8','Complete4130dfc and actual rotate decoder40d46cc','Complete4130f5c with prepared empty contextual reduction list','Complete413b514 with source zero tuple [SSFf8,Param17]'],
  prepared=['Actual row142310 copied into prepared execution context; original parameter reader and growth getter execute with supplied originating slot3 handle, level, and zero adjustment flags','Snapshot provider supplies effective integer AP at snapshot+10; no live actor provider observation','Zero optional source/context metadata, zero keyed packet fields, neutral ordinary coefficients; logging/map setters stubbed','No active function201 reduction contexts'],
  findings=['Packet flat104 is850+450*(resolved rank-1), AP80 is supplied integer effectiveAP, coefficient10c is8800. Ordinary AP term truncates signed product/10000.',
   '412ffa8 applies two further signed low32 product/10000 stages even with neutral10000 factors. Large artificial AP values expose overflow; unbounded mathematical formula is not equivalent.',
   '4130dfc reads encoded source property-wrapper slot810 fields54/60/58/64/5c/70, then adds its computed modification to raw amount; allzero contribution preserves raw amount.',
   '413b514 receives source zero tuple [growth17,parameter17], skips each zero word before property/layer resolution and returns0. Caller adds0 before reduction.',
   '4130f5c returns its input with an empty function201 reduction list. Populated list parity is outside these fixtures.'],
  unknown=['Full4131ed4 context admission and shield setter arbitration; nonzero/override packed modifiers remain outside this amount baseline','Live effectiveAP snapshot and originating learned-slot rank for a particular session','Default property field construction and active modifier membership; neutral fixture is a declared prepared policy','Depletion and independent SuperArmor lifetime are handled separately'],
  generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())))
 out=ROOT/'public/reference/native-combat/angela-s3-shield-amount.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
