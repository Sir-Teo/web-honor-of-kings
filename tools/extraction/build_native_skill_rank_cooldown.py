"""Host-only original GetCD fixtures for nine configured skill rank stages."""
from pathlib import Path
import hashlib,json,struct
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
digest=lambda b:hashlib.sha256(b).hexdigest()
image=REF/'recovered/gamecore-live-executable/libGameCore-live-code.so'
with image.open('rb')as f:
 elf=ELFFile(f);address=0x2c48304;length=0x5a0
 segment=next(s for s in elf.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=address and address+length<=s['p_vaddr']+s['p_filesz'])
 f.seek(address-segment['p_vaddr']+segment['p_offset']);code=f.read(length)
table=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes();assert digest(table)=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'
roster=json.loads((ROOT/'public/reference/native-roster/roster.json').read_text())
offsets=json.loads((ROOT/'public/reference/native-roster/field-offset-validation.json').read_text())
fields=next(t for t in offsets['types']if t['type']=='ResSkillCfgInfo')['fields']
for name,offset in [('iCoolDown',192),('iCoolDownGrowthWithLevel',336),('iCoolDownGrowth',340)]:
 actual=next(x for x in fields if x['field']==name);assert actual['tdrOffset']==offset and actual['registeredOffset']==offset+8
selected={}
for hero in[142,166,169]:
 for slot in[1,2,3]:
  sid=hero*100+slot*10;row=next(r for r in roster['skills']if r['id']==sid);source=row['source'];raw=table[source['byteOffset']:source['byteOffset']+1088]
  base=struct.unpack_from('<i',raw,192)[0];level,growth=struct.unpack_from('<ii',raw,336);assert level==0
  assert base==row['raw']['iCoolDown'] and growth==row['raw']['iCoolDownGrowth']
  selected[sid]={'skillId':sid,'baseCooldownMs':base,'rankGrowthMs':growth,'levelGrowthSelector':level,'source':source,'rowSha256':digest(raw),'raw':raw}
def fixture(row,rank,flag36):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for start,size in[(0x2c48000,4096),(0x4a4e000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(start,size)
 u.mem_write(address,code);RET=0x100000;LOG=0x100010;CD=0x200000;SLOT=0x201000;CFG=0x202000;ROW=0x203000
 u.mem_write(RET,bytes.fromhex('c0035fd6'));u.mem_write(LOG,bytes.fromhex('c0035fd6'))
 q=lambda a,n:u.mem_write(a,struct.pack('<Q',n));w=lambda a,n:u.mem_write(a,struct.pack('<I',n&0xffffffff))
 q(0x4a4e9c0,LOG);q(CD+0x18,SLOT);w(SLOT+0x10,rank);w(SLOT+0xa8,1);q(SLOT+0xe0,CFG);w(SLOT+0xe8,2);w(CFG+0xc,2);q(CFG+0x88,ROW);u.mem_write(ROW,row['raw']);u.mem_write(SLOT+0x36,bytes([flag36]))
 calls=[]
 def hook(uc,a,n,_):
  if a==LOG:calls.append({'stageId':uc.reg_read(UC_ARM64_REG_W0),'value':struct.unpack('<i',uc.mem_read(uc.reg_read(UC_ARM64_REG_X1),4))[0]})
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,CD);u.reg_write(UC_ARM64_REG_W1,0);u.reg_write(UC_ARM64_REG_LR,RET);u.emu_start(address,RET,count=10000)
 result=struct.unpack('<i',struct.pack('<I',u.reg_read(UC_ARM64_REG_W0)))[0]
 return{'skillId':row['skillId'],'rawSlotRank':rank,'slot36':bool(flag36),'nativeCalculatedMs':result,'stageLogs':calls}
fixtures=[fixture(row,rank,flag)for row in selected.values()for rank in range(7)for flag in[0,1]]
proof={'schemaVersion':1,'scope':'Original nonbasic configured GetCD raw-rank growth with all other modifiers absent; not full skill acceptance/cooldown action scheduling.','sourceTable':{'key':'d98d347e2b0c0ac5','sha256':digest(table)},'dependencies':[{'url':'/reference/native-combat/basic-attack-cooldown.json','sha256':digest((ROOT/'public/reference/native-combat/basic-attack-cooldown.json').read_bytes())},{'url':'/reference/native-roster/field-offset-validation.json','sha256':digest((ROOT/'public/reference/native-roster/field-offset-validation.json').read_bytes())},{'url':'/reference/native-skills/energy-cost-profile.json','sha256':digest((ROOT/'public/reference/native-skills/energy-cost-profile.json').read_bytes())}],'rows':[{k:v for k,v in row.items()if k!='raw'}for row in selected.values()], 'code':{'rva':hex(address),'length':length,'sha256':digest(code),'bytesHex':code.hex(),'instructions':[{'rva':hex(i.address),'operation':i.mnemonic+' '+i.op_str}for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(code,address)]},'emulation':{'engine':'Unicorn ARM64 host-only','targetInvocations':0,'actual':['Complete2c48304 GetCD body and final clamp/return','Selected actual1088-byte ResSkillCfgInfo rows','Valid current-slot config handle/generation','Raw slot10 rank /36 flag /A4false path'],'providers':['Logging callback records scalar only without mutation','Owner pointer absent skips actor buff callbacks and cooldown reduction properties','Nonbasic slot+a8=1 skips attack-speed/frame quantization'],'fixtures':fixtures},'findings':['Current-slot config resolves +e0 validgeneration→+88 rawrow. Base cooldown row+c0 plus SkillCD+34 precede growth.','Raw rank uses Slot+10 when+A4false. For row150 selector0,2c48548 clamps(rank-1) at0 when Slot36false; when36true it uses rawrank directly.','2c48564 signed32 MADD adds rankfactor*row154 growth. Later zero-floor2c48700 clamps negative output in admitted no-other-modifier path.','These nine selected rows have level-growth selector0; hero soul level is not the rank provider.'],'limits':['Encoded virtual rank+A4, positive level-growth selector, fixed CD+34 and buff callback modifications require separate callers.','Full live actor/property/CDR/caps, active skill-trigger scheduling, cache/ready state, resets and immediate TongYongCD operations remain separate.','Game haste remains its earlier explicit float-percent adapter after this configured raw-rank baseline; native effective reductions are not claimed.']}
out=ROOT/'public/reference/native-combat/skill-rank-cooldown.json';out.write_text(json.dumps(proof,indent=2)+'\n')
profile={'source':{'url':'/reference/native-combat/skill-rank-cooldown.json','sha256':digest(out.read_bytes())},'rows':{sid:{k:row[k]for k in['baseCooldownMs','rankGrowthMs','levelGrowthSelector']}for sid,row in selected.items()}}
(ROOT/'src/native-skill-rank-cooldown-profile.ts').write_text('export const NATIVE_SKILL_RANK_COOLDOWN='+json.dumps(profile,separators=(',',':'))+' as const;\n')
print(json.dumps({'fixtures':len(fixtures),'sha256':digest(out.read_bytes()),'rows':len(selected)}))
