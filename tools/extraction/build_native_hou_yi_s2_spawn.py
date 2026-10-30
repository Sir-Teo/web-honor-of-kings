"""Replay exact ordinary Afterglow spawn-position/forward consumer with prepared inputs."""
import sys,struct,json,hashlib
from pathlib import Path
from elftools.elf.elffile import ELFFile
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
lib=REF/'recovered/gamecore-live-executable/libGameCore-live-code.so';blob=lib.read_bytes();manifest=json.loads((lib.parent/'manifest.json').read_text());assert sha(blob)==manifest['derivedSha256']
with lib.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
from unicorn import *
from unicorn.arm64_const import *
def run(target,forward,source=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2e01000,0x3000),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2e019f0,data(0x2e019f0,0x1a70))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));V=lambda a,v:u.mem_write(a,struct.pack('<3iBB',*v,0,1))
 c=0x200000;t=0x201000;ctx=0x202000;actor=0x203000;tr=0x204000;out=0x205000;direction=out+32
 Q(c+0x10,t);Q(c+0xd0,ctx);W(c+0xd8,9);W(ctx+0xc,9)
 V(c+0x38,target);V(c+0x48,[0,0,0]);V(c+0x58,[0,0,0]);B(t+0x145,1);B(t+0x152,1);B(t+0x156,1)
 if source:Q(ctx+0x130,actor);W(ctx+0x138,7);W(actor+0xc,7);Q(actor+0x250,tr);V(tr+0x90,forward)
 V(direction,[0,0,1000]);u.mem_write(out,b'\xff'*14)
 for reg,v in[(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_X2,direction),(UC_ARM64_REG_X3,0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,v)
 u.emu_start(0x2e019f0,0x100000,count=10000)
 return{'resolvedTargetRaw':target,'sourcePhysicalForwardRaw':forward,'validSource':source,'outputPosition':list(struct.unpack('<3iBB',u.mem_read(out,14))),'outputForward':list(struct.unpack('<3iBB',u.mem_read(direction,14)))}
if __name__=='__main__':
 graphPath=ROOT/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(graphPath.read_text());child=next(p for p in graph['programs']if p['key']=='59820797ab9fa604');tracks=[t for t in child['tracks']if t['index']in[2,8]]
 for t in tracks:
  props={p['name']:p['value']for p in t['events'][0]['properties']};assert props['bTargetPosition']is True and props['targetPosition']=={'reference':'_TargetPos'} and 'objectSpaceId'not in props and 'rotation'not in props and 'translation'not in props
 fixtures=[run([12345,0,-6789],f)for f in [[0,0,1000],[1000,0,0],[600,0,800],[-600,0,800]]]+[run([12345,0,-6789],[999,0,1],False)]
 deps={}
 for name in ['hou-yi-s2.json','angela-s1-spawn-space.json','angela-s1-spawn-context.json','skill-damage-types.json']:
  p=ROOT/'public/reference/native-combat'/name;deps[name]={'path':str(p.relative_to(ROOT)),'sha256':sha(p.read_bytes())}
 code=[]
 for name,a,n in [('template defaults',0x28921d0,0xe8),('enter snapshots target/rotation/translation',0x2dfdf74,0x134),('enter resolves objectSpaceId',0x2dfe14c,0x44),('spawn worker initializes output and calls helper',0x2dfeeac,0xe8),('full conditional position/forward helper',0x2e019f0,0x1a70)]:
  b=data(a,n);code.append({'name':name,'rva':hex(a),'bytesHex':b.hex(),'sha256':sha(b),'byteLength':n})
 caps={};r=REF/'recovered/hou-yi-s2-slow'
 for name in ['spawn-initial-direction-cell','spawn-initial-direction-pointer','spawn-initial-direction-value']:
  b=(r/(name+'.bin')).read_bytes();j=json.loads((r/(name+'.bin.json')).read_text());assert sha(b)==j['sha256'];assert b==(r/(name+'-end.bin')).read_bytes();caps[name]={'receipt':j,'hex':b.hex(),'endReceipt':json.loads((r/(name+'-end.bin.json')).read_text())}
 assert struct.unpack('<3i',bytes.fromhex(caps['spawn-initial-direction-value']['hex']))==(0,0,1000)
 proof={'schemaVersion':1,'scope':'Conditional ordinary source SpawnObject2/3 input construction; target-request admission, active transforms and cells remain caller-owned','codeVersion':'12.1.1.6','dependencies':deps,'source':{'childKey':child['key'],'sha256':child['sourceSha256'],'tracks':tracks},'defaults':{'objectSpaceId':-1,'translation':[0,0,0],'rotation':[0,0,0],'modifyDirection':True,'bTargetPosition':True,'contextOverride1ea':False},'position':{'snapshot':'2dfdf74..fe0 resolves targetPosition property9 into component38 once on event enter. It does not independently freeze at button/cast time.','invalidParentBranch':'Default objectSpaceId−1 selects invalid action-actor handle.2e01b3c..ce0 withbTargetPosition145true adds component38 target to component48 zero translation using ordinary same-cell tagged arithmetic.','result':'resolved _TargetPos unchanged'},'forward':{'initial':'Worker2dfeeac..f08 initializes direction from **[49b00b0]=(0,0,1000), with integer cell0 tags.','ordinaryValidSource':'2e01ce0..d3c defaultmodifyDirection156true validates executioncontextd0 andsource actor130. For actor248false(primaryphysicaltransform),2e022c8..d8 copies source250 Transform+90 tagged forward to output.','result':'Source physical forward at object spawn, not inherently normalized cast aim, target direction or render yaw.','invalidSourceControl':'Invalid source leaves initialized(0,0,1000); valid unchanged source is required by the public helper.','laterDefaults':'Remaining relevant authored modifiers/rotation/direction overrides are omitted/false; the full retained helper is executed in fixtures with those exact zero/default flags. Nondefault eye/block/rotation/context/cell branches excluded.'},'nativeHandoff':{'dependency':'angela-s1-spawn-space.json','chain':'2dff73c→3dd6d20 forwards computedposition/direction to ActorRoot init38761c0→387771c. This does not establish a selected live collision component or render interpolation.'},'fixtures':fixtures,'hostFixture':{'engine':'Unicorn ARM64','originalFunction':'2e019f0, complete ordinary helper through first return2e0345c','stubs':[],'explicitInputs':['resolved target vector; source physical forward','same cell0 integer tagged coordinates','no object-space parent; valid ordinary source unless invalid-source control','zero unused/default reference/motion/eye/block modifier fields'],'targetInvocations':0},'code':code,'captures':caps,'limits':['No claim currentTargetPos request is legally targetable or the same as cast-time click; root request-kind mapping remains independent.','Actor2 andactor3 events snapshot separately when they enter; same-time ordering and caster motion between them remain explicit.','Caller must supply unchanged source context130 and physical forward, not derive it from UI/render yaw without a declared browser policy.','Physicalshape/commonframe installation, nonzero cells/float tags and overridden execution1ea require separate branches.','No active cast/quality sampled and no Game/target/UI edits.']}
 out=ROOT/'public/reference/native-combat/hou-yi-s2-spawn.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({'path':str(out),'sha256':sha(out.read_bytes()),'fixtures':len(fixtures)}))
