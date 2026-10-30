"""Exact−1 parent lookup: source bypasses inheritedcontext; null sentinel explicit."""
import sys,json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import rel
O=ROOT/'public/reference/native-combat'
assert rel[0x4ad0940]==0x4d6c510
fs=[]
for count,inherited in[(0,False),(4,False),(4,True),(32767,True)]:
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2d27000,4096),(0x4ad0000,4096),(0x200000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2d272a8,data(0x2d272a8,0x68));u.mem_write(0x4ad0940,struct.pack('<Q',0x205000));u.mem_write(0x200170,struct.pack('<I',count));u.mem_write(0x205000,bytes(24))
 if inherited:
  for a,v in[(0x200218,0x201000),(0x201000,0x202000),(0x202068,0x100010)]:u.mem_write(a,struct.pack('<Q',v))
  u.mem_write(0x20100c,struct.pack('<I',7));u.mem_write(0x200220,struct.pack('<I',7))
 visited=[]
 u.hook_add(UC_HOOK_CODE,lambda uc,pc,n,d:visited.append(hex(pc)))
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,0xffffffff),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x2d272a8,0x100000,count=100);assert u.reg_read(UC_ARM64_REG_X0)==0x205000 and '0x2d272dc'not in visited
 fs.append(dict(actorCount=count,inheritedContextPresent=inherited,parentId=-1,returnedPreparedGlobalHandle=True,inheritedContextRead=False,trace=visited))
proof=dict(schemaVersion=1,scope='U1B1 omittedparent−1 Actiongetter route; actual invalid global sentinel remains explicit input',dependency=dict(url='/reference/native-combat/arthur-ultimate-field-birth.json',sha256=sha((O/'arthur-ultimate-field-birth.json').read_bytes())),relocation=dict(slot='0x4ad0940',target='0x4d6c510'),code=[dict(name=n,rva=hex(a),length=z,bytesHex=data(a,z).hex(),sha256=sha(data(a,z)))for n,a,z in[('SpawnObject defaults parentId−1',0x28921d0,0x98),('Action actor getter includingminus1 bypass',0x2d272a8,0x68),('Worker parentId lookup and validity branch',0x2dfef0c,0xa4)]],fixtures=fs,findings=['Sourceconstructor writes−1 to targetC4/parentC8; U1B1 overrides target3 but omitsparent.','Getter treatsindex unsigned; exact−1 bypasses inheritedcontext and returns global4d6c510.','This static getter doesnotestablish current globalhandlecontents; publicbirthguard requires actualMinus1ActorLookupReturnsInvalidGlobalHandle.','Under actualinvalidparent, worker takes the onGround branch recovered in mainbirthproof.'],targetCalls=0)
p=O/'arthur-ultimate-field-parent-lookup.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-ultimate-field-parent-lookup-profile.ts').write_text('export const NATIVE_ARTHUR_ULTIMATE_FIELD_PARENT_LOOKUP_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-ultimate-field-parent-lookup.json',sha256=digest))+' as const;\n');print(digest)
