"""Bind selected kind1 Map20011 common configuration to property cap policy."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,p
sha=lambda b:hashlib.sha256(b).hexdigest()
recallp=ROOT/'public/reference/native-combat/recall-timing.json';recall=json.loads(recallp.read_bytes())
levelp=ROOT/'public/reference/native-camera/level-table-policy.json';level=json.loads(levelp.read_bytes())
field=next(f for f in level['fieldOffsetProof'][0]['fields']if f['rawOffset']==0x1b9);assert field['name']=='bValuePropertyIndex'
table=(REF/'volume-0/2bacdc9d1922ec69.bin').read_bytes();assert sha(table)==recall['sourceTable']['sha256']
cap=(REF/'volume-0/2e66aacefc7356f9.bin').read_bytes()

def fixture(row,override=None):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x36a6000,0x1000000,0x1001000]:u.mem_map(a,4096)
 raw=bytearray(row[8:8+656]);
 if override is not None:raw[0x1b9]=override
 u.mem_write(0x1000000,bytes(raw));u.mem_write(0x36a6448,data(0x36a6448,8));u.mem_write(0x36a6e1c,data(0x36a6e1c,8))
 u.reg_write(UC_ARM64_REG_X22,0x1000000);u.reg_write(UC_ARM64_REG_X20,0x1001000)
 u.emu_start(0x36a6448,0x36a6450,count=2)
 u.reg_write(UC_ARM64_REG_X0,0x1001000);u.reg_write(UC_ARM64_REG_LR,0x36a6e24);u.emu_start(0x36a6e1c,0x36a6e24,count=2)
 return dict(mapId=struct.unpack_from('<I',row)[0],sourcePolicy=raw[0x1b9],counterfactual=override is not None,nativeContext556=u.mem_read(0x1001556,1)[0],nativeGetter=u.reg_read(UC_ARM64_REG_W0))
rows=[table[152+i*1048:152+(i+1)*1048]for i in range(68)];selected=rows[7];assert selected.hex()==recall['preparedMap20011']['rowBytesHex']
fixtures=[fixture(r)for r in rows]+[fixture(selected,i)for i in range(10)]
caprows=[]
for i in range(90):
 policy,prop,upper,lower=struct.unpack_from('<BB2xii',cap,152+12*i)
 if prop==19:caprows.append(dict(policy=policy,propertyId=prop,upper=upper,lower=lower,rowIndex=i,rawHex=cap[152+12*i:164+12*i].hex()))
assert next(r for r in caprows if r['policy']==0)['upper']==4000
# Whole hero scalar copy with only string/pair conversion callbacks neutral.
heroTable=(REF/'volume-0/02cdbf7c50706834.bin').read_bytes()
rosterp=ROOT/'public/reference/native-roster/roster.json';roster=json.loads(rosterp.read_bytes())
growthp=ROOT/'public/reference/native-combat/angela-growth-policy.json'
assert sha(heroTable)==json.loads(growthp.read_bytes())['source']['sha256']
def hero_fixture(hero,poison):
 rowOffset=hero['source']['byteOffset'];row=heroTable[rowOffset:rowOffset+1024]
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2a1c000,4096),(0x1000000,0x4000),(0x4a51000,4096),(0x4b9c000,4096),(0x3000000,4096),(0x4000000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2a1c514,data(0x2a1c514,0x328));u.mem_write(0x1000000,row);u.mem_write(0x1001000,struct.pack('<Q',0x1002000));u.mem_write(0x1002080,bytes([poison])*16)
 for got in[0x4a51278,0x4b9ce50]:u.mem_write(got,struct.pack('<Q',0x3000004))
 def hook(u,a,n,_):
  if a==0x3000004:u.reg_write(UC_ARM64_REG_X0,0);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X1,0x1000000);u.reg_write(UC_ARM64_REG_X2,0x1001000);u.reg_write(UC_ARM64_REG_LR,0x3000000);u.reg_write(UC_ARM64_REG_SP,0x4000ff0);u.emu_start(0x2a1c514,0x3000000,count=10000)
 return dict(heroId=hero['id'],sourceByteOffset=rowOffset,sourceRowPrefixHex=row.hex(),poison=poison,result=u.reg_read(UC_ARM64_REG_W0),static84Word=struct.unpack('<I',u.mem_read(0x1002084,4))[0],static86Override=struct.unpack('<H',u.mem_read(0x1002086,2))[0])
heroFixtures=[hero_fixture(h,p)for h in roster['heroes']if h['id']in[142,166,169]for p in[0,255]]
paths=[recallp,levelp,ROOT/'public/reference/native-combat/structure-counter-mode.json',ROOT/'public/reference/native-combat/basic-attack-speed.json',growthp,rosterp]
regions=[(0x36a62bc,0x3d8),(0x36a6448,8),(0x36a6e1c,8),(0x36a8500,4),(0x2fd0c18,0x68),(0x2fd1758,0x94),(0x2a1c514,0x328),(0x2a1c388,0x18c)]
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in paths],source=dict(mapId=20011,kind=1,tableKey='2bacdc9d1922ec69',tableSha256=sha(table),rowIndex=7,rowByteOffset=7488,rowSha256=sha(selected),rowBytesHex=selected.hex(),commonOffset=8,field=field,sourceByteOffset=7488+8+0x1b9,configuredPolicy=selected[8+0x1b9]),capTable=dict(key='2e66aacefc7356f9',sha256=sha(cap),bytesHex=cap.hex(),property19Rows=caprows),fixtures=fixtures,heroStaticOverrideFixtures=heroFixtures,heroCopyQualification='Whole2a1c514 executed with actual142/166/169 HeroCfg source prefixes and poisoned destination; only string conversion callbacks neutral. STRWZR84 clears ushort86; no subsequent scalar write replaces it.',code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],binding=['Existing captured kind1 selector resolves36a7e18 through49b1658->4b2ffd8 table4, full resident equality. Selected row returns common=row+8.','36a8904..14 forwards common into36a62bc x1; prologue retains source inx22 and context inx20.','36a6448..4c copies common+1b9 to CLevelContext+556; getter36a6e1c returns it. Configured Map20011 byte0 therefore selects policy0 without constructor/default inference.','2fd0c18 gets context policy then independently reads ActorStaticData ushort86 into override selector. Resolver2fd1758 queries per-property policy bounds; a nonzero actor override bound can replace the map bound.'],limits=['Map20011 configured policy0 gives property19 upper4000, conditional on no nonzero static override upper bound. Ordinary hero copy explicitly clears86; alternate provider or later mutation remains separate.','Lower-bound enablee6 is a separate context input; this proof binds the upper-policy selector only.','Fixtures execute original copy pair and getter, not entire mode initializer; captured source selector dependencies bind their configured input.','Current live context, callbacks, transforms and cached property refresh remain separate. No Game/frozen-proof edits.'])
out=ROOT/'public/reference/native-combat/map-property-cap-policy.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures)))
