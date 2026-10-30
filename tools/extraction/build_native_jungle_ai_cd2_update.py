#!/usr/bin/env python3
"""Append-only guarded current Jaguar branch: original host fixtures, paused observation."""
from pathlib import Path
import sys,json,hashlib
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered'))
from angela_death_static import read
sha=lambda b:hashlib.sha256(b).hexdigest()
# Reuse only the unchanged original fixture definition; never run its old producer/output side effects.
src=(ROOT/'tools/extraction/build_native_jungle_ai_update.py').read_text();prefix=src[:src.index('fixtures=[]')]
prefix=prefix.replace('def fixture(actor,frame,period,force=False,disabled=False,enabled=True,valid=True):','def fixture(actor,frame,period,force=False,disabled=False,enabled=True,valid=True,stamp=27852,clock=18048690,threshold=3000):')
prefix=prefix.replace('I(0x10005000+0x46c+0x14,period);','I(0x10005000+0x46c+0x14,period);I(0x10005000+0x440,threshold);')
prefix=prefix.replace('I(0x10006000+0x5c,frame)','I(0x10006000+0x5c,frame);I(0x10006000+0x80,clock)')
prefix=prefix.replace("I(ctrl+0xc,7);", "Q(ctrl+0x658,0x1000d000);M(0x1000d000,4096);W(0x1000d000+0xcd,b'\\x02');I(ctrl+0x3a0,2000);I(ctrl+0x3a4,2000);I(ctrl+0x6c8,101);I(act+0x4c,stamp);I(ctrl+0xc,7);")
prefix=prefix.replace('ordinaryMonsterType1=True,controller658Null=True,controller6c8=0,controller6cc=0,','ordinaryMonsterType1=True,controller658Present=True,byte101=0,byteCd=2,controller3a0=2000,controller3a4=2000,controller6c8=101,controller6cc=0,actorStamp4c=stamp,logical80=clock,threshold440=threshold,')
prefix=prefix.replace('actorId=actor,logicalFrame5c=frame,configuredPeriod14=period','actor34=actor,logicalFrame5c=frame,period14=period')
ns={'__file__':str(ROOT/'tools/extraction/build_native_jungle_ai_update.py')};exec(prefix,ns);fixture=ns['fixture'];fixtures=[]
for a,f,p in[(105,273465,6),(105,273466,6),(0xffffffff,1,3),(0,0,0),(1,0,0),(1,0,1),(8,3,7)]:
 for force in[False,True]:fixtures.append(fixture(a,f,p,force))
for kw in[dict(disabled=True,force=True),dict(enabled=False),dict(valid=False),dict(valid=False,force=True)]:fixtures.append(fixture(105,273465,6,**kw))
# Native ABS exact threshold equality and wrapped subtraction select the same positive branch.
fixtures.append(fixture(1,5,6,stamp=100,clock=3100,threshold=3000))
fixtures.append(fixture(1,5,6,stamp=0xfffffff0,clock=0x1000,threshold=3000))
folders=['current-jag-agent-scheduler-1029-fr','current-jag-scheduler-branch101-1029-ft','current-jag-scheduler-CD-1029-fu','current-jag-scheduler-CD2-pair-1029-fw','current-jag-scheduler-fallback-inputs-1029-fz','current-jag-scheduler-actor34-1029-gb'];captures=[]
for f in folders:
 p=REF/'recovered/arthur-solo'/f/'summary.json';d=json.loads(p.read_bytes());assert d['stableUsedBytes'];captures.append(dict(path=str(p),sha256=sha(p.read_bytes())))
for f in fixtures:
 i=f['input'];diff=(i['logical80']-i['actorStamp4c'])&0xffffffff;diff=diff-0x100000000 if diff&0x80000000 else diff;absolute=(-diff if diff<0 else diff)&0xffffffff;absolute=absolute-0x100000000 if absolute&0x80000000 else absolute;assert absolute>=i['threshold440']
deps=[ROOT/'src/native-jungle-ai-cd2-update.ts',ROOT/'public/reference/native-jungle-combat/ai-update.json'];b=read(0x2d1acd4,0x310)
p=dict(schemaVersion=1,authority='Exact source-selected nonnull658/CD2/max-reached/far-stamp prepared branch; paused source-typed Jaguar observation, no executed AI cadence.',dependencies=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in deps],code=dict(rva='0x2d1acd4',bytesHex=b.hex(),sha256=sha(b)),fixtures=fixtures,captures=captures,observation=dict(cfg=266008,difficultyAdmitted=False,actorGeneration=81,agentGeneration=28,controllerGeneration=21,frame5c=273465,frameRunning=False,rawActor34=105,logical80=18048690,actor4c=27852,threshold440=3000,byte101=0,byteCd=2,controller3a0=2000,controller3a4=2000,controller6c8=101,controller6cc=0,period14=6,conditionalDecision=fixtures[0]['output'],scope='If source controller update were called at this paused snapshot; no actual tree update or attack observed.'),emulation=dict(targetCalls=0,calleeStubs=['profiling','BaseAgent tree counts only','ObjAgent post counts only'],originalWholeVirtual80=True),limits=['Pointee658 role/class is unknown; source offsets and widths alone are retained.','Source field34 is raw actor DWORD; semantic name is not inferred by this addendum.','Near-stamp callback branch, other101/CD/CF/CE states and controller lifespan branch reject instead of selecting a guessed default.','Period is an input; current6 does not establish all monster AI cadence or upstream visitation rate.','No XML methods, accepted target/use/cast or completion-time release is supplied by this scheduling helper.'])
out=ROOT/'public/reference/native-jungle-combat/ai-cd2-update.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtures))
