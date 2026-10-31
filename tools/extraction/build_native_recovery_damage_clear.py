"""Original Recovery clearRule6 gate/consumer fixtures; no native process calls."""
from pathlib import Path
import hashlib
import json
import struct
import sys
from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
from unicorn.arm64_const import *

ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
assert rel[0x4ab7400]==0x2b1c654 and rel[0x4aec240]==0x2fda0a4

def fixture(source_kind=0,source_valid=True,suppress=False,source_null=False,target_valid=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2b1c000,4096),(0x2fda000,4096),(0x4a4e000,4096),(0x4ab7000,4096),(0x600000,0x10000),(0x620000,4096),(0x630000,4096)]:u.mem_map(a,n)
 for a,n in [(0x2b1c654,0xec),(0x2fda12c,8),(0x2fda1b0,0x5c)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v))
 W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a in[0x620000,0x620010]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(0x4a4ea50,0x620000);Q(0x4ab7400,0x2b1c654)
 # Target helper -> counted component and source-generation-qualified handle.
 Q(0x600010,0x601000);W(0x60000c,7)
 Q(0x601048,0x602000);W(0x601064,5)
 rules=[1,6,8,2,6]
 for index,rule in enumerate(rules):
  c=0x603000+index*0x100;row=0x605000+index*0x100
  Q(0x602000+index*24,c);Q(c,0x604000);Q(c+0xb0,row)
  u.mem_write(row+0x54,bytes([rule]));u.mem_write(row+0x74,bytes([3 if index==4 else 0]))
 Q(0x604078,0x620010)
 Q(0x600828,0x600900);W(0x600844,2)
 Q(0x600918,0x600000);W(0x600920,7 if target_valid else 8)
 Q(0x608040,0 if source_null else 0x607000);W(0x608048,9 if source_valid else 10)
 W(0x60700c,9);W(0x607058,source_kind)
 u.mem_write(0x60813b,bytes([int(suppress)]))
 stopped=[]
 def hook(c,a,n,_):
  if a==0x620010:
   address=c.reg_read(UC_ARM64_REG_X0);index=(address-0x603000)//0x100
   assert address==0x603000+index*0x100 and 0<=index<5
   assert c.reg_read(UC_ARM64_REG_W1)==c.reg_read(UC_ARM64_REG_W2)==0
   stopped.append(index)
  elif a==0x2fda134:c.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X19,0x608000),(UC_ARM64_REG_X20,0x600800),(UC_ARM64_REG_SP,0x630f00),(UC_ARM64_REG_LR,0x620020)]:u.reg_write(r,v)
 u.emu_start(0x2fda12c,0x620020,count=2000)
 assert u.reg_read(UC_ARM64_REG_PC)==0x2fda134
 return dict(input=dict(incomingRule=1,packetSuppressClear13b=suppress,sourceHandleValid=source_valid and not source_null,sourceActorType=source_kind),
             targetCountHandleValid=target_valid,sourceNull=source_null,contextRules=rules,
             contextEffectTypes=[0,0,0,0,3],stoppedIndices=stopped,stoppedRules=[rules[i]for i in stopped],
             recoveryRule6Stopped=1 in stopped)

fixtures=[fixture(*x)for x in[(0,True,False,False,True),(1,True,False,False,True),
 (2,True,False,False,True),(3,True,False,False,True),(4,True,False,False,True),
 (0,False,False,False,True),(0,True,False,True,True),(0,True,True,False,True),
 (1,True,True,False,True),(0,True,False,False,False)]]
assert fixtures[0]['stoppedIndices']==[4,1,0]
assert fixtures[1]['stoppedIndices']==[2,0]
assert not fixtures[7]['stoppedIndices']

meta=(REF/'recovered/global-metadata-o0.dat').read_bytes()
so,_=struct.unpack_from('<II',meta,24);fo,_=struct.unpack_from('<II',meta,96)
fd,fl=struct.unpack_from('<II',meta,64);dd,_=struct.unpack_from('<II',meta,72)
defaults={struct.unpack_from('<iii',meta,o)[0]:struct.unpack_from('<iii',meta,o)[2]for o in range(fd,fd+fl,12)}
enums=[]
for fi in range(102181,102190):
 ni,_,_=struct.unpack_from('<IiI',meta,fo+fi*12);name=meta[so+ni:meta.index(0,so+ni)].decode()
 off=dd+defaults[fi];v=meta[off];assert v<128 and not v&1
 enums.append(dict(name=name,value=v>>1,fieldIndex=fi,defaultByteOffset=off,encodedByte=v))
assert next(e for e in enums if e['value']==6)['name']=='RES_SKILLFUNC_CLEAR_DAMAGE_NOMONSTER'
actor_types=[]
for fi in range(250886,250889):
 ni,_,_=struct.unpack_from('<IiI',meta,fo+fi*12);name=meta[so+ni:meta.index(0,so+ni)].decode()
 off=dd+defaults[fi];v=meta[off];assert v<128 and not v&1
 actor_types.append(dict(name=name,value=v>>1,fieldIndex=fi,defaultByteOffset=off,encodedByte=v))
assert [(a['name'],a['value'])for a in actor_types]==[('ACTOR_TYPE_HERO',0),('ACTOR_TYPE_MONSTER',1),('ACTOR_TYPE_ORGAN',2)]
source_path=ROOT/'public/reference/native-combat/recovery-source.json';source_bytes=source_path.read_bytes()
source=json.loads(source_bytes);selected=next(c for c in source['combines']if c['combineId']==90019)
raw=(REF/'volume-0'/(selected['source']['tableKey']+'.bin')).read_bytes()
assert sha(raw)==selected['source']['tableSha256'];offset=selected['source']['byteOffset']
row=raw[offset:offset+selected['source']['stride']]
assert sha(row)==selected['source']['rowSha256'] and row[0x54]==selected['clearRule']==6
regions=[('ordinary damage clear gate',0x2fda12c,0x10),('target handle and incoming rule1 dispatch',0x2fda1b0,0x5c),
 ('specific clear consumer',0x2b1c654,0xec),('physical post-armor BuffComponent callback',0x2fe6adc,0x28),
 ('another ordinary hurt callback',0x2fecfec,0x24),('another ordinary hurt callback B',0x2fedf48,0x20),
 ('another ordinary hurt callback C',0x2feea54,0x24)]
p=dict(schemaVersion=1,authority='Retained native instructions, exact metadata enum/source row and offline original ARM64 gate plus clear-consumer executions.',
       dependencies=[dict(path=str(source_path.relative_to(ROOT)),sha256=sha(source_bytes))],
       helper=dict(path='src/native-recovery-damage-clear.ts',sha256=sha((ROOT/'src/native-recovery-damage-clear.ts').read_bytes())),
       metadataSha256=sha(meta),clearRuleEnum=enums,actorTypeEnum=actor_types,sourceCombine=selected,
       bindings={hex(a):hex(rel[a])for a in[0x4ab7400,0x4aec240]},
       code=[dict(label=l,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),instructions=dis(a,n))for l,a,n in regions],
       fixtures=fixtures,
       contract=['The ordinary BuffComponent hurt handler2fda0a4 reaches2fda12c before post-armor factors and its final amount return.',
                 'Packet13b nonzero skips the clear path. With byte13bzero, valid counted-target handle dispatches incoming clearRule1 with source handle packet40.',
                 'Consumer2b1c654 clears matching incoming rule and, for incoming1 with valid source generation and sourceActorType!=1, rule6 as well.',
                 'Monster source type1, null source and stale source use additional sentinel8 instead of6; Recovery6 survives those cases.',
                 'Specific consumer has no raw effectType3 exemption; it walks backwards and calls virtual78(0,0), unlike separate lifecycle keep-mask consumer.',
                 'No amount or HP-loss argument is tested in the clearing branch. The native clear precedes final damage application, so shield absorption is not a reason to retain Recovery under the admitted path.'],
       limits=['An accepted native hurt path and packet13b inputs must be admitted; this proof does not establish that every attempted hit reaches that path.',
               'No universal immunity/dodge/zero-damage admission rule or full shield/HP pipeline is reconstructed here.',
               'Host fixtures execute the original gate and clear consumer; profile hook is inert and context-stop is recorded rather than invoking AGE teardown.',
               'Game chooses source life/type and packet13bfalse for its ordinary accepted damage adapter. Native actor substitution or source-credit overrides remain separate.'],
       generator=dict(path='tools/extraction/build_native_recovery_damage_clear.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/recovery-damage-clear.json';out.write_text(json.dumps(p,indent=2)+'\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
