"""Exact retained common-frame realtime target-offset block, before nav projection."""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import *
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=root/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest();f=(ref/'recovered/gamecore-live-executable/libGameCore-live-code.so').open('rb');e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];r={q['r_offset']:q['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for q in s.iter_relocations()}
def raw(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
ranges=[('Selected targetoffset block',0x380d7b8,0xe4),('Normalize to signedlength',0x4334f84,0xd8),('Integer sqrt',0x434f9f0,0x4c),('Commonframe subtraction',0x222c664,0x70),('Commonframe addition',0x2223104,0x78),('Commonframe XZ dot',0x222c6d4,0x48)]
def fixture(source,target,offset):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,a,n in ranges:
  for p in range(a&~4095,(a+n+4095)&~4095,4096):pages.add(p)
 for p in pages|{0x4bf1000}:u.mem_map(p,4096)
 # Correct GOTpage is4bf0000 (slot328), separatefrom4bf1000sqrt slot.
 u.mem_map(0x4bf0000,4096);u.mem_map(0x200000,0x10000);u.mem_map(0x300000,0x10000)
 for _,a,n in ranges:u.mem_write(a,raw(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<i',v));C=0x200000;T=0x201000;S=0x202000;SP=0x30f000
 Q(C,T);W(T+0xb4,-1500);W(C+0x3c,offset);Q(0x4bf0328,0x4334f84);Q(0x4bf13a0,0x434f9f0)
 u.mem_write(S,struct.pack('<3iBB',*source,0,1));u.mem_write(SP+0x50,struct.pack('<3iBB',*target,0,1));u.reg_write(UC_ARM64_REG_SP,SP);u.reg_write(UC_ARM64_REG_X19,C);u.reg_write(UC_ARM64_REG_X24,S);u.emu_start(0x380d7b8,0x380d89c,count=10000);got=struct.unpack('<3i',u.mem_read(SP+0x50,12));return {'source':dict(zip('xyz',source)),'target':dict(zip('xyz',target)),'effectiveOffsetRaw':offset,'requestedBeforeProjection':dict(zip('xyz',got))}
fixtures=[fixture(s,t,o)for s,t,o in[((0,0,0),(10000,0,0),-1500),((0,0,0),(1500,0,0),-1500),((0,0,0),(1499,0,0),-1500),((0,0,0),(0,0,0),-1500),((100,0,-200),(3100,0,3800),-1500),((0,0,0),(-3000,0,-4000),-1500),((0,0,0),(3000,4000,0),-1500),((0,0,0),(3000,0,4000),0),((0,0,0),(3000,0,4000),1500),((1000,0,1000),(-1000,0,4000),-1500)]]
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);proof={'schemaVersion':1,'scope':'Ordinary common-frame realtime-target resolvedoffset stage only, before navigation/projection and movementstep. No actual Arthur battle state assumed.','dependencies':{'public/reference/native-combat/arthur-s1-dash-status.json':sha((out/'arthur-s1-dash-status.json').read_bytes())},'sourceBranch':{'moveType':0,'bMoveToRealTimePosition':True,'realTargetEnableDistanceSource':-1500,'effectiveOffsetInput':'Context3c, distinctfromrawtemplateb4 predicate; initialization/effectivevalue mustbesuppliedratherthanassumedidentical.','formula':'delta=wrap32(target−current); normalized=roundSignedNearest(delta*128*effectiveOffset/floorSqrt(sum((delta*128)^2))); candidate=wrap32(target+normalized); ifdotXZ(candidate−current,delta)<1 usecurrent, elsecandidate.','zeroVector':'Normalizezero returnszero; XZdot0selectscurrent.','seam':'Source380d7b8..89c usesloadedtarget/currentphysicalpositions andresolvedcontext3c. Following code mayapplymaxpursuit,forceprojection,flush/nav/collision andposemutation; no final actorpositionclaim.','excludedOtherAGERecordDir':'3817f14 gatesproperty78 bUseOtherAGERecordDir167, omitted/defaultfalse; itisnotselectedordinarydestinationprojection.','next':'ActualtargetMove0 advancement/projectedrequest→Actorphysicalpose→completion1a4 remainsunclosed.','integerAdmission':'Commoninitializedframe, signed32components/offset, scaled squaredlengthfitspositive signed64 andsqrtfitspositive signed32; narrowerthanallnativeoverflowcases.'},'emulation':{'engine':'UnicornARM64hostonly','targetInvocations':0,'calleeStubs':0,'actual':['Exactcallerblock','Signed3Dnormalize','Integersqrt','Commonframeadd/sub','XZdot'],'fixtures':fixtures},'code':[{'label':l,'rva':hex(a),'length':n,'sha256':sha(raw(a,n)),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(raw(a,n),a)]}for l,a,n in ranges]}
p=out/'arthur-s1-target-offset.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()),fixtures)
