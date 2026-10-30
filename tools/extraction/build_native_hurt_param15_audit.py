"""Bounded Param15 output audit, preserving unresolved semantics. Host-only ARM64."""
from pathlib import Path
import hashlib,json,sys,struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered'));from angela_death_static import read,e,cs
sha=lambda b:hashlib.sha256(b).hexdigest()
O=ROOT/'public/reference/native-combat'
base=O/'hou-yi-strengthened-magic-amount.json';prior=json.loads(base.read_bytes())
def copy_fixture(entry,length,param15):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 page=entry&~4095;u.mem_map(page,8192);u.mem_write(entry,read(entry,length))
 u.mem_map(0x100000,0x10000);source=0x101000;dest=0x102000;ret=0x103000
 packet=bytearray(0x1e0)
 # All reference handles and inline container size are zero: no external calls.
 # Scalar payload region uses independent distinctive bytes, then signed test field.
 packet[0xf8:0x1bc]=bytes((i*17+31)&255 for i in range(0xc4))
 struct.pack_into('<i',packet,0x168,param15)
 u.mem_write(source,bytes(packet));u.mem_write(dest,bytes([0xaa])*len(packet))
 u.reg_write(UC_ARM64_REG_X0,dest);u.reg_write(UC_ARM64_REG_X1,source)
 u.reg_write(UC_ARM64_REG_SP,0x10fff0);u.reg_write(UC_ARM64_REG_LR,ret)
 u.emu_start(entry,ret,count=5000)
 copied=bytes(u.mem_read(dest+0xf8,0xc4));assert copied==packet[0xf8:0x1bc]
 return dict(entry=hex(entry),input168=param15,output168=struct.unpack('<i',u.mem_read(dest+0x168,4))[0],wholeF8Through1bbCopiedExactly=True)
fixtures=[copy_fixture(a,n,v)for a,n in[(0x3001458,0x254),(0x22b72b0,0x27c)]for v in[0,3,5,10,999,50000,99999,-1,2147483647,-2147483648]]
rels={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
callbacks=[(0x4add558,0x2e96d94,0x90),(0x4add548,0x2e96754,0x640),(0x4add658,0x2e9ac38,0x38),(0x4add568,0x2e96e24,0xd0),(0x4add6b8,0x2e9b850,0x694),(0x4add698,0x2e9b088,0x778),(0x4a49730,0x22b992c,0x1f4),(0x4a49670,0x22b6b1c,0x794)]
for slot,callee,_ in callbacks:assert rels[slot]==callee
ranges=[('Exact no-growth Param15 write',0x412e744,0x24),('Full movable HurtData copy',0x3001458,0x254),('Full copying HurtData constructor',0x22b72b0,0x27c),('Ordinary finalization copies payload into event',0x2fe705c,0x10),('Protection path copies original payload',0x22b6e58,0x14)]+[('Reached out-of-component callback via'+hex(slot),a,n)for slot,a,n in callbacks]
code=[dict(label=l,rva=hex(a),length=n,sha256=sha(read(a,n)),bytesHex=read(a,n).hex())for l,a,n in ranges]
# A literal operand scan is intentionally bounded and is NOT an alias/whole-program proof.
scan=[]
for a,n in[(0x2fe4f30,0xc900),(0x2ff1800,0xf000)]+[(a,n)for _,a,n in callbacks]:
 hits=[dict(rva=hex(i.address),instruction=i.mnemonic+' '+i.op_str)for i in cs.disasm(read(a,n),a)if '#0x168]'in i.op_str]
 scan.append(dict(start=hex(a),length=n,sha256=sha(read(a,n)),literalMemoryOperand168=hits))
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',scope='Bounded source audit and complete original packet-copy fixtures; no downstream damage semantics admission',dependencies=[dict(url='/reference/native-combat/'+base.name,sha256=sha(base.read_bytes()))],sourceCode=code,callbackSlots=[dict(slot=hex(s),callee=hex(a))for s,a,_ in callbacks],fixtures=fixtures,observations=dict(setter='412e744..760 requests parameter15 with growth argument0, stores result at actual HurtData+168. This is separate from flat104 and coefficient10c.',normalCalculator='Pinned prior33 whole original-calculator fixtures: changing168 from0 to10 or999 does not change selected ordinary normal amount. Source Param15 remains10.',copy='Both full3001458 and22b72b0 preserve original168 verbatim inside F8..1BB. Exact load3001634 and22b74a4 use shiftedbaseF8+70; no direct168 operand is required.',ordinaryFinalization='2fe7068 copies the original x20 HurtData via22b72b0 into a later event payload; therefore it is incorrect to treat direct-load absence as proof that the field is discarded.',reachedCallbacks='2fe62a4 forwards whole payload to callbacks outside HurtComponent. Their direct callees are retained here, but transitive callback/notification/special-path coverage is incomplete.'),boundedLiteralScan=scan,admission=dict(param15FlatDamage=False,param15DownstreamSemanticsResolved=False,wholeHurtPacketAdmitted=False,finalHpContributionAdmitted=False),nextRequired='Positive semantic read (including shifted/indexed/embedded copied payload) with its branch/output binding, or source-complete ordinary output contract proving nonparticipation under explicit guards. Copy preservation alone does not establish an effect.',hostExecution=dict(originalFullCopyFunctions=2,fixtures=len(fixtures),externalCalls=0,targetCalls=0,syntheticInputs='Empty inline container, null reference handles; distinctive scalar payload F8..1BB, signed boundary fields. Tests preserve bytes only and do not simulate live damage.'),limits=['Direct memory operand searches are not whole-program dataflow. Whole packet aliasing, indexed access, callbacks and event subscribers remain possible.','No invented flat10, cap10, shield10, minimum10 or packet suppression.','No Game/view edits, native calls/hooks/writes or UI. Existing source proof remains immutable.'])
out=O/'hurt-param15-output-audit.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtures))
