"""Arthur16630 delayed-stop records and original MoveActor C0 correction prefix."""
import ast,sys,struct,json
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,rel
ROOT=Path(__file__).resolve().parents[2]
p=ROOT/'tools/extraction/build_native_angela_r_natural_stop.py';s=p.read_text();n=next(n for n in ast.parse(s).body if isinstance(n,ast.ClassDef)and n.name=='Machine');exec(compile(ast.get_source_segment(s,n),str(p),'exec'),globals())
class Probe(Machine):
 def __init__(self,skip=False):
  super().__init__();self.trace=[];self.E=0x210000;self.C=self.E+0x38;self.T=0x211000;self.actor=0x212000;self.comp=0x213000
  for a in [self.E,self.T,self.actor,self.comp]:self.put(a,bytes(4096))
  E=self.E;C=self.C;T=self.T;actor=self.actor;comp=self.comp
  self.q(E,0x48e52c8);self.q(C,T);self.q(C+0xe8,actor);self.w(C+0xf0,7);self.w(actor+12,7);self.q(actor+0x158,comp);self.w(actor+0x160,7);self.w(comp+12,7);self.put(C+0x1a4,bytes([skip,skip]))
  self.put(C+0xc5,b'\1');self.q(0x4bf0ef8,self.S+64);self.w(actor+8,100);self.w(comp+8,100);self.w(comp+0x240,1);self.w(comp+0x2b8,1);self.q(0x4b5e220,self.S+60);self.q(0x4a4ea60,self.S);self.q(0x4b2a800,self.S+56);self.q(0x4b4ae78,0x380ebc0);self.q(0x4b4b4b0,0x381f920);self.q(0x4ab5280,self.S+48);self.q(0x4b4ae00,self.S+52)
 def hook(self,u,pc,n,_):
  if hasattr(self,'trace'):
   if pc in [0x381f974,0x381f920,0x380ebc0]:self.trace.append(hex(pc))
   if pc==self.S+64:u.reg_write(UC_ARM64_REG_X0,0);u.reg_write(UC_ARM64_REG_X1,0);self.trace.append('pose-provider');return
   if pc==self.S+60:self.trace.append('actor-notify');return
   if pc==self.S+56:self.trace.append('counter-notify');return
   if pc in [self.S+48,self.S+52]:self.trace.append('result' if pc==self.S+48 else 'cleanup1e0');return
  super().hook(u,pc,n,_)

import hashlib
sha=lambda b:hashlib.sha256(b).hexdigest()
assert rel[0x48e5388]==0x381f974 and rel[0x4b4b4b0]==0x381f920 and rel[0x4b4ae78]==0x380ebc0
fixtures=[]
for skip in [False,True]:
 for age in [198,264,330]:
  m=Probe(skip);m.w(m.A+0x120,2000);m.w(m.A+0x148,age);m.q(m.A+0x8000,m.A);m.w(m.A+0x8008,7)
  m.run(0x381f974,[m.E,m.A+0x8000],m.END if skip else 0x381221c)
  fixtures.append(dict(rootMs=age,zeroEnterSkip1a5=skip,completion1a4=bool(m.u.mem_read(m.C+0x1a4,1)[0]),trace=m.trace,reachedCorrection=m.u.reg_read(UC_ARM64_REG_PC)==0x381221c,movementCounter=m.word(m.comp+0x240),abortCounter=m.word(m.comp+0x2b8)))
assert all(f['reachedCorrection']!=f['zeroEnterSkip1a5'] for f in fixtures)
assert all(f['movementCounter']==int(f['zeroEnterSkip1a5']) and f['abortCounter']==int(f['zeroEnterSkip1a5']) for f in fixtures)
folder=ROOT/'public/reference/native-combat'
names=['arthur-16630','arthur-silence-delayed-stop','arthur-charged-interruption','angela-r-context-stop','arthur-move12-zero-leave','arthur-ultimate-move-adapter','arthur-ultimate-move-store','arthur-ultimate-cd-track-order','buff-context-startup','hou-yi-ultimate-interruption']
proofs=[json.loads((folder/(n+'.json')).read_bytes()) for n in names]
root=next(p for p in proofs[0]['programs'] if p['key']=='93e986ef6115390c')
track=next(t for t in root['tracks'] if t['index']==2);assert track['eventClass']=='AGE::ForbidAbilityDuration'
fields=[{p['name']:p['value'] for p in e['properties']} for e in track['events']]
assert fields[0]['bNoDelaySkillAbortWhenLeave'] and 'bNoDelaySkillAbortWhenLeave' not in fields[1]
assert all(f['delaySkillAbort'] for f in fields)
raw=(Path('/Users/teodev/Developer/hok-reference')/'volume-0/d98d347e2b0c0ac5.bin').read_bytes()
assert sha(raw)=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'
rows=[]
for i in range(3422):
 off=152+i*1088;row=raw[off:off+1088]
 if struct.unpack_from('<i',row)[0]==16630:
  assert row[0x60]==0
  rows.append(dict(skillId=16630,rowIndex=i,byteOffset=off,sha256=sha(row),bytesHex=row.hex(),kind60=0))
assert len(rows)==1
image=Path('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so')
assert sha(image.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
carrier=image.parent.parent/'libGameCore-valid.so';carrierSha=sha(carrier.read_bytes())
assert carrierSha=='faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea'
doc=dict(schemaVersion=1,authority='Exact16630 static stop association plus offline original MoveActor virtualC0/outerLeave prefix to selected correction entry. No native process/current-slot capture.',
 dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes())) for n in names],
 nativeImage=dict(path=str(image),sha256=sha(image.read_bytes())),relocationImage=dict(path=str(carrier),sha256=carrierSha),skillRow=rows[0],
 root={**{k:v for k,v in root.items() if k!='tracks'},'tracks':[t for t in root['tracks'] if t['index'] in [2,6,7,9,17,18]]},
 bindings={hex(k):hex(rel[k]) for k in [0x48e5388,0x4b4b4b0,0x4b4ae78,0x4b2a760]},fixtures=fixtures,
 code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex()) for name,a,n in [('Whole MoveActor Leave',0x380ebc0,0xdc8),('Outer Leave and C0 wrapper',0x381f920,0x60),('Movement counter decrement',0x358e2b0,0x6c)]],
 harness=dict(path='tools/extraction/build_native_angela_r_natural_stop.py',sha256=sha(p.read_bytes())),
 contract=['Current ordinary16630 slot3 and frozen owner generation are Game admissions; exactkind60zero selects the retained ordinary factory.',
 'Track2 first0..750 has noDelayWhenLeaveTRUE: matchingLeave clearsAD but keeps pendingAC and requests no stop. Second750..950 defaultfalse can consumeAC and request reason13 stop at strict>950.',
 'Queued stop preserves the current root pass and accepted direct/field/hurt/mark/knockup children. Immediate stop bypassesAD. First-window cleanup does not invent anAC reset.',
 'Actual virtualC0 cell48e5388 reaches381f974->381f920->380ebc0. Selected valid ordinary entered context invokes381221c even at early198/264/330 roottimes. This fixture stops before that correction function; its selected body/storage is independently retained in dependencies.',
 'Zero earlyEnter1a5 returns without contextcleanup/correction and outerwrapper reaches result publication. Game never enters an unentered Move9 merely to stop it.',
 'Source track6 disables stop-only18 at strict>150. Earlier eligible reason0 cleanup can request shared immediate11018; existing function16/op0/mask8 subtracts100000 with native strictnegative ready semantics, not mana refund orCDStart.'],
 adapters=['Prepared generation-valid actor/controller, C5true,1901911a8CdC4zero, ordinary no-external-flag profile.',
 'Original counter decrement executes with own1 contributions at controller240 and2b8; post-counter and actor notifications are nonmutating recorders. Context1e0 cleanup endpoint records only.',
 'Two original point-getter calls are explicit identical packed-zero provider outputs for route comparison. No actual physical actor getter/pose or navigation computation is claimed by the new prefix fixture.',
 'Entered fixture stops at381221c before selected correction or remaining outer cleanup; existing original correction/store proofs cover admitted valid destinations and resolved ground. Zero-skip fixture executes wrapper return with result publication recorder.'],
 limits=['Complete native current/slot publication, shared mutable AC across replacement/new contexts, externalAD, reentrancy, inputcache, nonzero-depth resume and globalcrossfamily ordering remain open.',
 'Other Move9 flags/providers, failed or missing destination, full outer cleanup after selected correction and animation/controller recovery are not established by this fixture. Game uses the existing prepared physical helper and reports unsupported correction.',
 'Root new-instance state remains a prepared fresh baseline; retained first-window AC is not evidence of native reset on next cast. No full Android parity/physical-phone benchmark.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=folder/'arthur-ultimate-interruption.json';changed=not out.exists() or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
profile=ROOT/'src/native-arthur-ultimate-interruption-profile.ts';source='export const NATIVE_ARTHUR_ULTIMATE_INTERRUPTION_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-ultimate-interruption.json',sha256=sha(encoded)),separators=(',',':'))+' as const;\n'
profileChanged=not profile.exists() or profile.read_text()!=source
if profileChanged:profile.write_text(source)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(changed)+int(profileChanged))))
