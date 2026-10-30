"""Immutable active observation, selected outer producer and unit-rate run transition."""
import json,struct
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_s2_slow import ROOT,REF,data,lib,sha
from native_frame_synchr_outer_fixtures import outer,run_transition
O=ROOT/'public/reference/native-combat'
def capture(name):
 cap=REF/'recovered/arthur-solo'/name;s=json.loads((cap/'summary.json').read_text())
 assert s['stableUsedBytes']and s['usedMappingsEqual']
 if name!='frame-force-immediate-1029-bl':assert s['mapsEqual']
 for r in s['receipts']:
  b=(cap/(r['name']+'.bin')).read_bytes();assert sha(b)==r['sha256']and len(b)==r['length']
  if r['name'].startswith('source-'):
   a=int(r['name'].removeprefix('source-').removesuffix('-end'),16);assert b==data(a,len(b))
 for sample in s['samples']:
  b=(cap/(sample['receiptName']+'.bin')).read_bytes();assert b.hex()==sample['bytesHex']
 return dict(privateDirectory=str(cap),summarySha256=sha((cap/'summary.json').read_bytes()),summary=s)
active=capture('frame-active-1029-bi');restored=capture('frame-restored-1029-bj');selection=capture('frame-outer-selection-1029-bk')
force=capture('frame-force-immediate-1029-bl');assert force['summary']['rootFlags321_322']==[0,0]and force['summary']['sourceForceImmediateW2']==0
s=selection['summary'];assert s['outerSelection4dc1d08']==2 and s['rootForward315']==0
with lib.open('rb')as f:
 e=ELFFile(f);rs={r['r_offset']:r['r_addend']for section in e.iter_sections()if section.name=='.rela.dyn'for r in section.iter_relocations()}
slots=[0x4b6bd38,0x4b83bc8,0x4b83b18,0x4b27230]
for a in slots[:3]:assert int(s['dispatchSlots'][hex(a)],16)-int(s['bias'],16)==rs[a]
source=[]
for label,a,n in [('Main update selector state0',0x3e93d8c,0xfc),('Worker state2 loop and producer',0x3ff09dc,0x188),('World export forwarding',0x39b463c,0x60),('Root315 wrapper',0x3a9a31c,0x28),('Full root route selector',0x3a99b64,0x17c),('Run transition',0x354374c,0x50),('Timestamp-origin rebase',0x3544280,0x74),('Pending flush',0x3544bdc,0x30)]:
 b=data(a,n);source.append(dict(label=label,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex()))
admissionPath=REF/'recovered/arthur-solo/frame-outer-selection-1029-bk/pt-load-admission.json'
admission=dict(path=str(admissionPath),sha256=sha(admissionPath.read_bytes()),receipt=json.loads(admissionPath.read_text()))
ui=REF/'recovered/arthur-solo/frame-active-1029-bi/ui-sequence.json'
fixtures=[outer(c,a,f)for c in ['main-state0','worker-state2']for a,f in [(False,False),(False,True),(True,False)]]
runs=[run_transition(r,q,p,100000,660,123)for r in [False,True]for q in [False,True]for p in [False,True]]+[run_transition(False,True,False,1000000,17979984,17)]
# Final case corroborates signed64 negative origin encoded in the fixture as uint64.
proof=dict(schemaVersion=1,scope='Selected worker wall-paced source producer, ten active bounded frame reads and unit-rate pause/resume source transition. No universal cadence or render interpolation claim.',sourceVersion='12.1.1.6',active=active,restored=restored,selection=selection,forceImmediate=force,imageRangeAdmission=admission,ui=dict(path=str(ui),sha256=sha(ui.read_bytes()),receipt=json.loads(ui.read_text())),slots={hex(a):hex(rs[a])for a in slots},sourceCode=source,outerFixtures=fixtures,runFixtures=runs,dependency=dict(url='/reference/native-combat/frame-synchr-schedule.json',sha256=sha((O/'frame-synchr-schedule.json').read_bytes())),closure=dict(selectedOuterState=2,root315=0,route='wall-paced',adjustCatchup=False,forceImmediate=False,logicDeltaObserved=66,rateObserved=[1,1],receivedObserved=2147483647,contextD74Observed=0),limits=['Active136-byte reads are sequential/non-atomic; monotonic intervals bracket field observation, not native tick instants. Counter/logical agreement is cross-field consistency, not atomicity proof.', 'Outer state2/root315=0 was measured in a fresh paused capture after the active window. Same endpoint identities persist; no claim the selection fields were sampled simultaneously with each active read.', 'Source state0 andstate2 paths explicitly publish wall-paced flag1; selectionstate transitions/root315 alternate wrapper remain unsupported. Later BL observesroot321=322=0, sourceforceImmediatefalse without following2f8. BL fullmaptextchanged outsideusedranges; usedmappingguardsremainstable.', 'Counterdelta5/logicaldelta330 in a total327.565417ms read bracket is consistent with selected66ms stepping; it does not establish every period, outer frequency, all modes or future configuration/rate.', 'Run setter no-op preserves pending/origin. Changedrunning flushespending beforestore48, then rebasesorigin98. Unit-rate helpermodels exactorigin=now-logical. Other rational rates remain original source only.', 'Offline fixtures execute original call fragments/export/wrapper/fullselector or wholeRun/rebase/flush, with prepared alias/root/service objects and downstream scheduler/micro/time recorders. No live target execution.', 'No renderalpha/viewposition interpolation/Animator cadence/fullBattleLogic consumer graph closed. No Game edits.'])
out=O/'frame-synchr-outer.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-frame-synchr-outer-profile.ts').write_text('export const NATIVE_FRAME_SYNCHR_OUTER_SOURCE='+json.dumps(dict(url='/reference/native-combat/frame-synchr-outer.json',sha256=digest,selectedOuterState=2,selectedRoute='wall-paced',adjustCatchup=False,observedStepMs=66,observedRate=[1,1],renderInterpolationBound=False),separators=(',',':'))+' as const;\n');print(digest)
