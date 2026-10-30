#!/usr/bin/env python3
"""Receipt-checked selected S1 child initialization ordering; no live access."""
from pathlib import Path
import json,hashlib,struct
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');B=0x72faec6000
sha=lambda b:hashlib.sha256(b).hexdigest()
captures=[];ins={}
paths=list((REF/'android-runtime').glob('s1-startup-*.bin'))+[REF/'recovered/angela-passive-mark/s1-override-child-dispatch.bin',REF/'recovered/angela-passive-mark/s1-override-spawn-enter.bin']
# Find retained full bodies by address, avoiding assumptions about descriptive filenames.
for p in (REF/'recovered/angela-passive-mark').glob('s1-override-*.bin'):
 j=json.loads(p.with_suffix('.bin.json').read_text());a=int(j['address'],16)-B
 if a<=0x2a601cc<a+j['length'] or a<=0x2f854c4<a+j['length']:paths.append(p)
for p in dict.fromkeys(paths):
 if not p.exists():continue
 rp=p.with_suffix('.bin.json')
 if not rp.exists():continue
 d=p.read_bytes();j=json.loads(rp.read_text());assert sha(d)==j['sha256'] and len(d)==j['length']
 a=int(j['address'],16)-B
 rows=[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str} for i in Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(d,a)] if ('slot-'not in p.stem and 'descriptor'not in p.stem and 'placement-data'not in p.stem) else []
 ins.update({int(i['rva'],16):(i['mnemonic'],i['operands']) for i in rows});captures.append({'path':str(p),'receipt':j,'instructions':rows})
for a,v in {0x3d82824:('blr','x8'),0x3d82888:('blr','x8'),0x3d827d8:('strb','w8, [x22, #0x60]'),0x2a60ab0:('strb','w9, [x8, #0x13]'),0x36a2794:('str','wzr, [x9, #8]'),0x36a2798:('str','xzr, [x9]'),0x2d2a364:('ldrb','w8, [x20, #0x60]'),0x2d2a398:('ldr','w1, [x8, #0x58]'),0x2d2a3a0:('blr','x8'),0x36a6de4:('ldrb','w0, [x0, #0xd72]')}.items():assert ins[a]==v,(hex(a),ins.get(a))
schema=REF/'android-runtime/age-native-schemas/schemas.json';s=json.loads(schema.read_text());c=next(c for c in s['classes']if c['eventClass']=='AGE::SpawnBulletTick');f=next(f for f in c['properties']if f['propertyIndex']==22);assert f['name']=='bAgeImmeExcute'and f['nativeFieldOffset']==0x165
source=ROOT/'public/reference/native-skills/timing.json';t=json.loads(source.read_text());spawns=t['skills']['14210']['bulletSpawnEvents'];assert len(spawns)==5 and all('bAgeImmeExcute'not in s['values']for s in spawns)
slots={}
for c in captures:
 if 'slot-'in Path(c['path']).stem:
  d=Path(c['path']).read_bytes();slots[hex(int(c['receipt']['address'],16)-B)]=hex((struct.unpack_from('<Q',d)[0]&0xffffffffffffff)-B)
for a,v in {'0x4ad0648':'0x2d2a7c4','0x4ad05e8':'0x2d29498','0x4ad0380':'0x2d265f8','0x4b37438':'0x36a6de4','0x4ae83f8':'0x2f85944','0x4ad0460':'0x2d27844','0x4b36f68':'0x36a261c'}.items():assert slots[a]==v
out={'schemaVersion':1,'authority':'Selected shipped AGE programs plus receipt-checked passive native code/slots; no active S1 cast, target calls/writes/hooks/UI.','sourceTimingSha256':sha(source.read_bytes()),'schemaSha256':sha(schema.read_bytes()),'selectedPrograms':[s['proof']for s in spawns],'templateProperty':f,'conclusion':{'selectedExplicitImmediateFlag':False,'initializationCanUpdateBeforeManagerInsertion':True,'selectedEffectiveInitialUpdate':'conditional on CLevelContext+d72, whose source installer is not yet joined','ordinaryPvpFrameIntervalMs':None,'observedTutorialFrameIntervalMs':66,'unconditionalOneFrameChildStartupDelayEstablished':False},'flow':['SpawnBullet property22→request+13 at2a60a98..ab0;3d827d0..d8 copiesrequest13→BulletContext60.','ChildvirtualF0 executes3d82824.2f854c4→4ad0648=2d2a7c4→4ad05e8=2d29498 performs common action creation/setup synchronously.','Common tail2d2a364..3a0 callsAction.Update2d265f8 with current FrameSynchr+58 when context60 or levelcontext+d72 is true. It occurs before child initialization returns.','After initialization returns,3d82860 calls2f85944; this tails2d27844 duration adjustment, not an Action.Update. Selected duration argument must not be mislabeled a startup tick.','Manager accounting3d82874 and vector append3d82888 occur after initialization and any gated initial update. Their exact later update iteration remains separate.'],'defaultProof':'Template class-info allocator callback150→36a2628→4b36f68=36a261c usesinitializer49feb70 whosefirstpointer=36a2660. Constructor zeroes15c..167 at36a2794/98, including property22 offset165. Selectedall5programs omitproperty22; binder retainsconstructorfalse.','limits':['LevelContext+d72 source row/initialization and selected runtime value are not established here.','Manager iteration ordering, action starting current value, pause/speed and parent-to-child absolute first visible-motion latency remain separate.','Observed tutorial66ms is not promoted to ordinary PvP. Browser presentation16/17ms is not proved native logic cadence.','No Game code or frozen actions/timing source changed.','Template descriptor160 isNULL; initial unsuccessful allocation-factory read at0 is excluded. Actualtemplateallocationuses150, positively retained.'],'slotBindings':slots,'captures':captures}
p=ROOT/'public/reference/native-combat/child-action-startup.json';p.write_text(json.dumps(out,indent=2)+'\n');print(p,sha(p.read_bytes()))
