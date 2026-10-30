from pathlib import Path
import sys,json,struct,hashlib
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data,rel
from unicorn import *
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def fixture(cache,ratio,elapsed,override):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2c48000,0x1000),(0x40d4000,4096),(0x4bda000,4096),(0x4a4e000,4096),(0x100000,4096),(0x200000,0x3000),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2c48e40,data(0x2c48e40,0x158));u.mem_write(0x40d46cc,data(0x40d46cc,12));u.mem_write(0x100000,bytes.fromhex('00008052c0035fd6'));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));enc=lambda v:((v>>19)|(v<<13))&0xffffffff;cd=0x200000;slot=0x201000;Q(cd+0x18,slot);W(cd+0x44,enc(cache));u.mem_write(slot+0x35,b'\1');Q(0x4bdadb0,0x40d46cc);Q(0x4a4e9e8,0x100000)
 for r,v in[(UC_ARM64_REG_X19,cd),(UC_ARM64_REG_W23,ratio),(UC_ARM64_REG_W25,elapsed),(UC_ARM64_REG_W24,override),(UC_ARM64_REG_SP,0x300ff0)]:u.reg_write(r,v)
 u.emu_start(0x2c48e40,0x2c48f98,count=1000)
 def dec(o):
  v=struct.unpack('<I',u.mem_read(cd+o,4))[0];v=((v>>13)|(v<<19))&0xffffffff;return v-2**32 if v>>31 else v
 return dict(input=dict(cache=cache,ratio=ratio,elapsed=elapsed,override=override),output=dict(cache=dec(0x44),total=dec(0x40),remaining=dec(0x3c),ready=bool(u.mem_read(slot+0x35,1)[0])))
fs=[fixture(*a)for a in[(0,0,0,0),(42000,0,0,0),(35000,0,0,0),(28000,0,0,0),(42000,5000,66,0),(42000,10000,50000,0),(42000,0,0,1000),(0,0,0,1000),(42000,1,0,0),(42000,10000,66,500)]]
p=dict(scope='Original CD-start arithmetic block of2c48d6c after cache already resolved; not actual U1 caller selection/order.',slot=hex(0x4ac62d0),target=hex(rel[0x4ac62d0]),fixtures=fs,code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())for a,n in[(0x2c48d6c,0xd4),(0x2c48e40,0x158),(0x40d46cc,12)]],admissions=['Sourcecache44 alreadyresolved; callerW5 recomputation/ownerhook earlierstages outsideblock.','PreparednonnegativecachedCD/ratio/elapsed/override inputs; debugnonmutatingdisabled.'],findings=['total40=cache44','ratio<=0 copiesfulltotal; positive ratio scales signed64 cache*unsignedratio/10000 thenint32','remaining=max(wrap32(scaled-elapsed),0)','positiveoverride replacesremaining onlywhen total>0','ready35 setFALSE unconditionally inthisblock, includingremaining0'],unresolved=['WhichSkillUseContext/controller invokesstart for16630 and when relative to root18/11018 remains unbound.','Owner/buff/CDmodifiedcachedvalue, late callbacks/notifications and reentrantmutations not executed.','Thisisnotgeneric2c48d58 setter whose ready semantics differ.'],engine='HostUnicorn originalboundedARMblock',targetCalls=0,outputStubs=0);out=R/'public/reference/native-combat/arthur-cd-start-arithmetic.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),fs)
