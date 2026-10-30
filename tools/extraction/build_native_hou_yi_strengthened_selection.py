"""Conditional original-code function113 / ordinary strengthened bullet selection."""
import json,struct
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
EXT=REF/'recovered/hou-yi-passive/consumer'
def fixture(masks,slot=0,alternate=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x3d80000,0x2000),(0x4bb1000,4096),(0x4a93000,4096),(0x4b85000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in [(0x3d80bcc,0x168),(0x3d81d2c,0x50)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 ret=0x100000;get=ret+16;variant=ret+32
 for a in [ret,get,variant]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4bb1558,0x3d80bcc),(0x4a93330,get),(0x4b856e8,variant)]:Q(a,v)
 obj=0x200000;actor=0x201000;buff=0x202000;manager=0x203000;unit=0x204000;entries=0x205000
 for a,v in [(obj+0x90,actor),(actor+0x200,buff),(buff+0x88,manager),(unit+0x10,entries)]:Q(a,v)
 for a in [actor+0xc,obj+0x98,buff+0xc,actor+0x208,manager+0xc,buff+0x90,unit+0xc]:W(a,7)
 W(unit+8,10);W(unit+0x2c,len(masks))
 for i,m in enumerate(masks):
  c=0x206000+i*0x100;p=0x208000+i*8;Q(entries+i*24,c);Q(c+0x10,p);W(p,m)
 calls=[]
 def hook(c,a,n,d):
  if a==get:
   assert c.reg_read(UC_ARM64_REG_W1)==113
   out=c.reg_read(UC_ARM64_REG_X2);Q(out,unit);W(out+8,7);c.reg_write(UC_ARM64_REG_W0,1);calls.append('query113')
  elif a==variant:pass # prepared int cell is returned unchanged by stub
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,obj),(UC_ARM64_REG_W1,slot),(UC_ARM64_REG_X2,111),(UC_ARM64_REG_X3,222),(UC_ARM64_REG_X4,333 if alternate else 0),(UC_ARM64_REG_X5,444),(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x3d81d2c,ret,count=10000)
 return {'storedFunction113Masks':masks,'requestedSlot':slot,'alternatePresent':alternate,'selectedPair':[u.reg_read(UC_ARM64_REG_X0),u.reg_read(UC_ARM64_REG_X1)],'queries':len(calls)}
def main():
 caps={}
 for name,target in [('strengthen-query-1558',0x3d80bcc),('strengthen-pair',0x3d81d2c),('logic-query',0x280f734),('variant-int',0x3aae284)]:
  p=EXT/(name+'.bin');end=EXT/(name+'-end.bin');assert p.read_bytes()==end.read_bytes();r=json.loads(p.with_suffix('.bin.json').read_text());assert r['pid']==3236 and struct.unpack('<Q',p.read_bytes())[0]-0x72faec6000==target
  caps[name]={'slotReceipt':r,'endReceipt':json.loads(end.with_suffix('.bin.json').read_text()),'targetRva':hex(target)}
 fixtures=[fixture(m,s,a) for m,s,a in [([],0,True),([1],0,True),([1],1,True),([0],4,True),([2,1],0,True),([1],0,False),([-1],31,True),([4],2,True)]]
 expected=[[111,222],[333,444],[111,222],[333,444],[333,444],[111,222],[111,222],[333,444]]
 assert [x['selectedPair']for x in fixtures]==expected
 deps=[]
 for n in ['hou-yi-passive.json','basic-attack-cycle.json']:
  p=ROOT/'public/reference/native-combat'/n;deps.append({'url':'/reference/native-combat/'+n,'sha256':sha(p.read_bytes())})
 cycle=json.loads((ROOT/'public/reference/native-combat/basic-attack-cycle.json').read_text());steps=[x for x in cycle['steps']if x['skillId']in[16900,16901]]
 for s in steps:assert s['releaseOrHitWindows'][0]['properties']['bStrengthenBullet'] is True
 proof={'schemaVersion':1,'scope':'Conditional ordinary function113 strengthens bullet ActionName directly; separate execution1e8 special branch is not this passive','codeVersion':'12.1.1.6','dependencies':deps,'captures':caps,'code':[{'name':n,'rva':hex(a),'length':z,'sha256':sha(data(a,z)),'bytesHex':data(a,z).hex()}for n,a,z in [('logic113 mask query',0x3d80bcc,0x168),('pair selector',0x3d81d2c,0x50),('SpawnBullet selected branch',0x2a60fd4,0x2b8)]],'fixtures':fixtures,'ordinaryConfiguredSteps':steps,'selection':{'condition':'executionContext1e8=false; bUseRandomActionName=false; bStrengthenBullet=true; no parameter overrides; valid actor/SkillComponent48 list manager and logic113 handles; default slot0','normalAction':'prefab_characters/prefab_hero/169_HouYi/skill/a1b1','strengthenedAction':'prefab_characters/prefab_hero/169_HouYi/skill/a1b10','mechanism':'2a611a8 loads actor170+48; executionContextc8 supplies requested slot; templatec8/d8 supply normal/strengthened pairs.4bb1670=3d81d2c uses4bb1558=3d80bcc and chooses alternate if any stored mask is0 or signed(mask & (1<<slot))>0. Function113 param0=1 therefore selects strengthened at slot0.','specialActionDistinct':'execution1e8=true takes separate e8/f8 base pair. No SkillUseContextea write is required or admitted for ordinary passive.'},'fixtureContract':{'engine':'host Unicorn original ARM64 bodies','stubs':['prepared valid logic-map query output','variant-int returns prepared int-cell address'],'lifecycle':'context ownership supplied; no target calls; no assertion of active snapshot or dispatch ordering'},'remaining':['Full169910 self/buff>=3 aggregate and accepted-hit selfcombine ordering still separate.','Actual action dispatch/pool/reset and special execution1e8 context remain caller-owned.','A1B10 downstream fanout/hit graph not interpreted by this helper.']}
 out=ROOT/'public/reference/native-combat/hou-yi-strengthened-selection.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes())
 (ROOT/'src/native-hou-yi-strengthened-selection.ts').write_text(f'''/** Original12.1.1.6 conditional function113 mask consumer. No live buff admission. */
export const NATIVE_HOU_YI_STRENGTHENED_SELECTION_PROOF = {{ url: '/reference/native-combat/hou-yi-strengthened-selection.json', sha256: '{digest}' }} as const;
export function nativeHouYiStrengthenedBulletPrepared(masks: readonly number[], slot: number): boolean {{
  if (!Number.isInteger(slot) || slot < 0 || slot > 31) throw new RangeError('slot must be0..31');
  for (const mask of masks) if (!Number.isInteger(mask) || mask < -2147483648 || mask > 2147483647) throw new RangeError('mask must be signed32');
  return masks.some(mask => mask === 0 || (mask & (1 << slot)) > 0);
}}
export function nativeHouYiOrdinaryBulletActionPrepared(masks: readonly number[]): string {{
  return 'prefab_characters/prefab_hero/169_HouYi/skill/' + (nativeHouYiStrengthenedBulletPrepared(masks, 0) ? 'a1b10' : 'a1b1');
}}
''');print(out,digest)
if __name__=='__main__':main()
