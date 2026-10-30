"""Bounded, unmodified original ARM arithmetic slices; no target execution."""
import hashlib,json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]; REF=Path('/Users/teodev/Developer/hok-reference')
IMAGE=REF/'recovered/gamecore-live-executable/libGameCore-live-code.so'
def source(a,n):
 with IMAGE.open('rb') as f:
  e=ELFFile(f)
  for s in e.iter_segments():
   if s['p_type']=='PT_LOAD' and s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']:
    f.seek(s['p_offset']+a-s['p_vaddr']);return f.read(n)
 raise ValueError(hex(a))
code=source(0x2cdd97c,0xa4)
capture=(REF/'android-runtime/field-offsets/minion-income-share-calc.bin').read_bytes()
assert code==capture[0x94:0x138]
def run(base,count,divide,change,rate):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x2cdd000,0x2000);u.mem_write(0x2cdd97c,code);u.mem_map(0x100000,0x10000)
 W=lambda a,x:u.mem_write(a,struct.pack('<I',x&0xffffffff));Q=lambda a,x:u.mem_write(a,struct.pack('<Q',x))
 sp=0x108000; member=0x101000; rates=0x102000;root=0x103000
 # Original97c uses preindexed +6 to the divide field, rate at divide+6.
 u.mem_write(member+6,struct.pack('<H',divide));W(member+12,rate);W(rates,change);Q(sp+0xc0,root)
 for r,x in [(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_X26,member),(UC_ARM64_REG_X9,rates),(UC_ARM64_REG_W8,0),(UC_ARM64_REG_W20,base),(UC_ARM64_REG_W24,count)]:u.reg_write(r,x)
 u.emu_start(0x2cdd97c,0x2cdd9c4,count=100)
 intermediate=u.reg_read(UC_ARM64_REG_W8);W(sp+0x21c,intermediate)
 #9c4..9cc is the external observer boundary. This fixture resumes after it,
 # explicitly preserving supplied arithmetic word; no callback is executed.
 u.emu_start(0x2cdd9d0,0x2cdda20,count=100)
 out=struct.unpack('<I',u.mem_read(sp+0x218,4))[0]
 expected=((((base*change)&0xffffffff)//10000*rate)&0xffffffff)//10000
 if divide==3:expected=((((base*10000)&0xffffffff)//10000*rate)&0xffffffff)//10000
 if divide==1:expected//=count
 assert out==expected,(base,count,divide,change,rate,out,expected)
 return dict(baseAmountRaw=base,recipientCount=count,divideType=divide,changeRateRaw=change,incomeRateRaw=rate,intermediateRaw=intermediate,shareRaw=out)
cases=[]
for base,count,divide,change,rate in [(101,3,1,10000,10000),(101,3,2,5500,10000),(101,3,2,5500,5000),(199,2,1,8000,2000),(199,2,3,8000,2000),(0xffffffff,5,2,3700,5000),(0x7fffffff,2,1,10000,10000),(99,1,2,10000,2000),(99,1,2,10000,5000),(1,6,1,3700,10000)]:cases.append(run(base,count,divide,change,rate))
override_code=source(0x2cddc38,0x20)
assert override_code==capture[0x350:0x370]
def override(base,count,divide,change,rate,factor,prefix):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x2cdd000,0x2000);u.mem_write(0x2cddc38,override_code);u.mem_map(0x100000,0x10000);sp=0x108000
 def signed64(v):return (v+2**63)%2**64-2**63
 product=signed64(change*base*rate);denominator=10**12*(count if divide==1 else 1)
 u.mem_write(sp+0x30,struct.pack('<q',product));u.mem_write(sp+0x60,struct.pack('<q',denominator));u.mem_write(sp+0x218,struct.pack('<I',prefix));u.reg_write(UC_ARM64_REG_SP,sp);u.reg_write(UC_ARM64_REG_W0,factor&0xffffffff)
 u.emu_start(0x2cddc38,0x2cddc58,count=50);result=struct.unpack('<I',u.mem_read(sp+0x218,4))[0]
 numerator=signed64(product*factor);expected=(abs(numerator)//denominator*(-1 if numerator<0 else 1))&0xffffffff if factor>0 else prefix
 assert result==expected
 return dict(baseAmountRaw=base,recipientCount=count,divideType=divide,changeRateRaw=change,incomeRateRaw=rate,positiveOrNonpositiveGetterRaw=factor,prefixShareRaw=prefix,shareRaw=result)
caller_code=source(0x2ce0b70,0x1c)
caller_capture=(REF/'android-runtime/field-offsets/minion-income-share-policy.bin').read_bytes()
assert caller_code==caller_capture[0x18c:0x1a8]
caller_cases=[]
for member in (2,3,6,12):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x2ce0000,0x2000);u.mem_write(0x2ce0b70,caller_code);u.mem_map(0x100000,0x10000);u.reg_write(UC_ARM64_REG_SP,0x108000);u.reg_write(UC_ARM64_REG_W20,member);u.emu_start(0x2ce0b70,0x2ce0b8c,count=50)
 caller_cases.append(dict(memberChooseType=member,recipientOverrideFlag=u.reg_read(UC_ARM64_REG_W8),separateMember12Flag=u.reg_read(UC_ARM64_REG_W9)))
override_cases=[override(3,2,2,5500,9000,10000,0),override(101,3,1,10000,10000,10000,33),override(101,3,2,5500,5000,0,27),override(101,3,2,5500,5000,-1,27),override(0xffffffff,5,2,3700,5000,0x7fffffff,3)]
sha=lambda b:hashlib.sha256(b).hexdigest()
parent=ROOT/'public/reference/native-entities/income-allocation-reference.json'; d=json.loads(parent.read_text())
rows=[]
for r in d['rows']:
 if r['dwID'] in (401,402,404,418,419,421):
  rows.append({k:r[k] for k in ('dwID','dwSoulID','wTargetType','wIncomeType','IncomeChangeRate')}|{'attackRuleIndex':(2 if r['dwID'] in (404,421) else 0),'ordinaryMembers':r['attackRules'][2 if r['dwID'] in (404,421) else 0]['members'][:2],'ordinaryAttackRows':[{'attackRuleIndex':i,'attackerType':a['bAttakerType'],'members':a['members'][:2]} for i,a in enumerate(r['attackRules']) if (r['dwID'] in (404,421) and i in (1,2,3)) or (r['dwID'] in (402,419) and i==0)]})
out=dict(schemaVersion=1,sourceVersion='Android12.1.1.6',dependency={'path':str(parent.relative_to(ROOT)),'sha256':sha(parent.read_bytes())},source={'start':'0x2cdd97c','endExclusive':'0x2cdda20','sha256':sha(code),'residentCaptureSha256':sha(capture),'residentEqualsOriginal':True},execution={'originalInstructionSlices':[['0x2cdd97c','0x2cdd9c4'],['0x2cdd9d0','0x2cdda20']],'calleeStubs':0,'observerBoundary':'0x2cdd9c4..0x2cdd9cc omitted; prepared observer preserves arithmetic word. Earlier observer0x2cdd940 also caller obligation.','wholePayoutExecuted':False},cases=cases,callerGate={'start':'0x2ce0b70','endExclusive':'0x2ce0b8c','sha256':sha(caller_code),'memberLoad':'0x2ce0be0..0x2ce0be8 loads selected memberChooseType into w20','flagStore':'0x2ce0bac stack+0x10 -> share local+0x290','memberLoadSha256':sha(source(0x2ce0be0,0xc)),'argumentStoreSha256':sha(source(0x2ce0bac,0x18)),'cases':caller_cases},overrideCases=override_cases,overrideSource={'start':'0x2cddc38','endExclusive':'0x2cddc58','sha256':sha(override_code),'getterPreparedNotExecuted':True},selectedSourceRows=rows,limits=['Rule4 chosen browser policy, not observed native mode.','Recipient selection, reward getter and all later modifiers/award setters external.','Ordinary RANGE2 and LAST3 source dispatcher selects override false. Optional per-recipient branch0x2cddc00 reads flag lowbit; positive getter at0x2cddc34 replaces prefix with wrapped64 combined product / (1000000000000 times count iff divide1). Optional separate helper requires exact prepared getter input; getter and flag producer are not executed.','Divide4 contribution excluded.','Zero recipient count exits whole routine at0x2cdd948 before arithmetic.'])
p=ROOT/'public/reference/native-entities/income-share-kernel.json';p.write_text(json.dumps(out,indent=2)+'\n');print(sha(p.read_bytes()),len(cases))
