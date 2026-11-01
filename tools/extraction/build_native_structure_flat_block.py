"""Source flat-block/reduction stages and execution-slot payload join, offline only."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered'))
from angela_death_static import read,e,cs,p as binary
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
rels={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
slots={0x4aecb80:0x2fe6190,0x4aecb70:0x2fe6088,0x4aecb60:0x2fe6048}
for a,b in slots.items():assert rels[a]==b
ranges=[('wholeFlatBlockFunction',0x2fe6190,0x2fe62a4),('wholeReductionFunction',0x2fe6048,0x2fe6088),('wholeIntermediateLimitFunction',0x2fe6088,0x2fe6190),('ordinaryOrganCaller',0x2fe6b58,0x2fe6bec),('secondCaller',0x2feff30,0x2feff88),('slotAndDamageTypePayloadWriter',0x412e5a8,0x412e5c8)]
code=[];ins={}
for label,a,b in ranges:
 raw=read(a,b-a);rows=[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(raw,a)];assert len(rows)*4==len(raw)
 code.append(dict(label=label,rva=hex(a),length=b-a,sha256=sha(raw),bytesHex=raw.hex(),instructions=rows));ins.update({int(i['rva'],16):(i['mnemonic'],i['operands'])for i in rows})
for a,w in {0x2fe61b4:('tbnz','w9, #6, #0x2fe61c0'),0x2fe6280:('ldr','w8, [x19, #0x15c]'),0x2fe6288:('sub','w9, w20, w8'),0x2fe6294:('csel','w0, w9, w20, gt'),0x2fe6bb4:('cmp','w8, #2'),0x2fe6bb8:('b.eq','#0x2fe6bd4'),0x412e5a8:('ldr','x8, [x20, #0x30]'),0x412e5bc:('ldr','w8, [x8, #0xc8]'),0x412e5c4:('stp','w8, w29, [x19, #0xf8]')}.items():assert ins[a]==w,(hex(a),ins[a])
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 put(0x100000,bytes(0x10000));put(0x4addec8,bytes(8));put(0x4b83a58,struct.pack('<Q',0x104000));put(0x104000,struct.pack('<Q',0x105000))
 for _,a,b in ranges:put(a,read(a,b-a))
 return u,put
s32=lambda v:(v+2**31)%2**32-2**31
fixtures=[]
for amount,block in [(100,0),(100,-30),(100,30),(30,30),(29,30),(0,30),(-1,30),(2147483647,30),(-2147483648,30),(100,2147483647)]:
 for valid_source in [False,True]:
  u,put=machine();packet=0x101000;aux=0x102000;ret=0x100000
  put(packet+0x15c,struct.pack('<i',block));put(aux,struct.pack('<i',197));put(packet+0x1e,b'\x00');put(packet+0x58,struct.pack('<Q',0x107000));put(packet+0x60,struct.pack('<I',9));put(0x10700c,struct.pack('<I',9));put(0x107058,struct.pack('<I',2))
  if valid_source:
   put(packet+0x40,struct.pack('<Q',0x103000));put(packet+0x48,struct.pack('<I',7));put(0x10300c,struct.pack('<I',7));put(0x103058,struct.pack('<I',0))
  for r,v in [(UC_ARM64_REG_X1,packet),(UC_ARM64_REG_W2,amount&0xffffffff),(UC_ARM64_REG_X3,aux),(UC_ARM64_REG_SP,0x10fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
  u.emu_start(0x2fe6190,ret,count=500)
  actual=s32(u.reg_read(UC_ARM64_REG_W0));expected=max(0,s32(amount-block))if block>0 else amount
  assert actual==expected;assert struct.unpack('<i',u.mem_read(aux,4))[0]==197
  u.reg_write(UC_ARM64_REG_W2,actual&0xffffffff);u.reg_write(UC_ARM64_REG_X0,0x106000);u.reg_write(UC_ARM64_REG_LR,ret)
  u.emu_start(0x2fe6088,ret,count=500);assert s32(u.reg_read(UC_ARM64_REG_W0))==actual
  fixtures.append(dict(amount=amount,block=block,validHeroSource=valid_source,payload1eBit6=False,after=actual,auxiliaryAfter=197))
coupled=[]
for amount in [29,30,31,75,100,1000]:
 for slot in [0,1]:
  for time in [239999,240000,240001]:
   for counter in [0,1]:
    block=30 if slot==0 and counter==0 else 0
    reduction=min(9000,(5000 if slot==0 and time<=240000 else 0)+(9000 if counter==0 else 0))
    u,put=machine();packet=0x101000;aux=0x102000;ret=0x100000
    put(packet+0x15c,struct.pack('<i',block));put(packet+0x18c,struct.pack('<i',reduction))
    for entry in [0x2fe6190,0x2fe6088]:
     for r,v in [(UC_ARM64_REG_X0,0x106000),(UC_ARM64_REG_X1,packet),(UC_ARM64_REG_W2,amount if entry==0x2fe6190 else blocked),(UC_ARM64_REG_X3,aux),(UC_ARM64_REG_SP,0x10fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
     u.emu_start(entry,ret,count=500);blocked=s32(u.reg_read(UC_ARM64_REG_W0))
    for r,v in [(UC_ARM64_REG_W1,blocked),(UC_ARM64_REG_X2,packet),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
    u.emu_start(0x2fe6048,ret,count=100);after=s32(u.reg_read(UC_ARM64_REG_W0))
    expected=int(s32(blocked*(10000-reduction))/10000)if reduction else blocked;assert after==expected
    coupled.append(dict(amount=amount,originatingSlot=slot,logicalTimeMs=time,counter=counter,block=block,reduction=reduction,after=after))
writer=[]
for slot in range(4):
 for damage_type in range(3):
  u,put=machine();put(0x101030,struct.pack('<Q',0x103000));put(0x1030c8,struct.pack('<i',slot))
  for r,v in [(UC_ARM64_REG_X20,0x101000),(UC_ARM64_REG_X19,0x102000),(UC_ARM64_REG_W29,damage_type)]:u.reg_write(r,v)
  u.emu_start(0x412e5a8,0x412e5c8,count=20)
  f8,fc=struct.unpack('<2i',u.mem_read(0x1020f8,8));assert(f8,fc)==(slot,damage_type)
  writer.append(dict(contextSlotC8=slot,configuredDamageType=damage_type,payloadF8=f8,payloadFC=fc))
deps=[]
for name in ['organ-protection-lifecycle','basic-attack-action-speed','mitigation','hurt-param15-output-audit']:
 path=ROOT/f'public/reference/native-combat/{name}.json';deps.append(dict(url='/reference/native-combat/'+path.name,sha256=sha(path.read_bytes())))
proof=dict(schemaVersion=1,codeVersion='12.1.1.6',binarySha256=sha(binary.read_bytes()),scope='Conditional complete original flat-block worker; source caller order; slot scalar writer fragment. Offline prepared inputs, no native target calls.',sourceCode=code,callbackSlots=[dict(slot=hex(a),callee=hex(b))for a,b in slots.items()],fixtures=fixtures,payloadWriterFixtures=writer,coupledFixtures=coupled,dependencies=deps,findings={'flatBlock':'With HurtData+1e bit6 clear, 2fe6190 skips action-data-bag scaling. Positive +15c returns max(0,int32(amount-block)); nonpositive block preserves amount. Auxiliary amount remains unchanged.','order':'2fe6b58..bec calls6190,6088,6048 in order via verified ELF slots. ActorType2 skips the intervening non-Organ virtualC0 callback. This binds these local stages, not the whole native final HP pipeline.','slot':'412e5a8 reads SSkillFuncContext+30 execution context; +c8 is copied to HurtData+f8. Independently configured damage type w29 is copied to +fc. Existing action-speed proof binds executionContext+c8 to SkillUseContext+54; no inference that f8 is physical/magical type.'},limits=['Bit6-clear is an explicit browser neutral-scaling policy; native default flag/value and action-data-bag key22 alternatives remain unjoined.','Writer fixtures execute the retained fragment only, before its next parameter-getter callback. Upstream contexts and native active cast slot selection remain separate.','Intermediate6088 limit is neutral only under prepared payload14c=0, Organ target and no feature400 handle. Other amount/minimum/modifier/immunity stages and exact native final HP parity are not admitted by this local block/reduction join.','Browser slot selection must be carried from the originating basic/ability context, including magical packets attached to basic attacks. No native runtime app, UI, target function or target writes.'])
out=ROOT/'public/reference/native-combat/structure-flat-block.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(output=str(out),sha256=sha(out.read_bytes()),blockFixtures=len(fixtures),writerFixtures=len(writer),coupledFixtures=len(coupled))))
