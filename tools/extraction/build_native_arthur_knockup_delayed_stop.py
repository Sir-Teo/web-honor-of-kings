"""New U1E9 defaults/mask supplement. Executes retained original ARM only."""
import ast,json,struct
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,sha,data
# Extract only the historical fixture function: importing its generator would rewrite proof.
p=ROOT/'tools/extraction/build_native_arthur_silence_delayed_stop.py'
f=next(n for n in ast.parse(p.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=='fixture')
s=ast.unparse(f).replace('(template + 80, 1)', '(template + 80, 0)')
assert s!=ast.unparse(f)
ns=globals().copy();exec(s,ns);fixture=ns['fixture']
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a in[0x28e2000,0x1f6b000,0x200000,0x300000,0x100000]:u.mem_map(a,4096)
u.mem_write(0x28e29ec,data(0x28e29ec,0x94));u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));u.mem_write(0x200000,b'\xa5'*0x100)
for r,v in[(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
u.emu_start(0x28e29ec,0x100000,count=1000)
q=bytes(u.mem_read(0x200048,0x1a));defaults=dict(targetId=struct.unpack_from('<i',q)[0],immediateMask=struct.unpack_from('<I',q,4)[0],delayedMask=struct.unpack_from('<I',q,8)[0],stopMove=bool(q[12]),clearMove=bool(q[13]),stopCurSkill=bool(q[14]),delayStopCurSkill=bool(q[15]))
assert defaults==dict(targetId=-1,immediateMask=0,delayedMask=0,stopMove=True,clearMove=False,stopCurSkill=False,delayStopCurSkill=False)
fs=[fixture('mask',i) for i in range(4)]+[fixture('controller',i,d,False,av,sv)for i,d,av,sv in[(0,False,True,True),(0,True,True,True),(1,False,True,True),(3,False,True,True),(2,False,False,True),(2,False,True,False)]]
assert all(x['decision']=='dispatch'for x in fs[:4])
folder=ROOT/'public/reference/native-combat';names=['arthur-knockup','arthur-silence-delayed-stop','arthur-delayed-stop-teardown']
proof=dict(schemaVersion=1,scope='U1E9 omitted behavior defaults and mask-zero delayed-stop request; concrete active channel teardown remains conditional',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in names],behaviorTrack=json.loads((folder/'arthur-knockup.json').read_text())['program']['tracks'][0],constructorFixture=defaults,fixtures=fs,code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in[(0x28e29ec,0x94),(0x2a7a7e4,0x188),(0x368697c,0x84)]],fixtureContract=dict(originalInstructions=True,targetCalls=0,constructorBaseInitStubNoop=True,maskStopsBeforeAuxiliaryDispatch=True,controllerStopRecorder=True),limits=['Actual behavior Tick delivery, target/controller resolution and auxiliary dispatch must be admitted.','Mask0 does not bypass active/current handle generations or delayAD.','Reason13 is a request; concrete skill-context vtable and event C0 effects remain external.','Ordinary selected context/queue teardown proof does not by itself establish Angela beam context selection or concrete hit-trigger release.'])
out=folder/'arthur-knockup-delayed-stop.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-arthur-knockup-delayed-stop-profile.ts').write_text('export const NATIVE_ARTHUR_KNOCKUP_DELAYED_STOP_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-knockup-delayed-stop.json',sha256=digest))+' as const;\n');print(digest)
