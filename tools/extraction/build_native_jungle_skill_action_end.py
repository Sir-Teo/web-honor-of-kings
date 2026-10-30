#!/usr/bin/env python3
"""Exact ordinary Skill Action+60 callback→identity-guarded Action28 release."""
from pathlib import Path
import sys,json,struct,hashlib,itertools
from elftools.elf.elffile import ELFFile
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered'))
from angela_death_static import read,cs
from native_source_thunk import resolve,source_relocations
from native_jungle_skill_action_end_fixture import fixture
sha=lambda b:hashlib.sha256(b).hexdigest()
original=REF/'recovered/libGameCore-valid.so'
with original.open('rb')as f:
 e=ELFFile(f);s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=0x49f8a40 and 0x49f8a50<=s['p_vaddr']+s['p_filesz']);off=0x49f8a40-s['p_vaddr']+s['p_offset'];f.seek(off);pair=f.read(16)
assert pair==struct.pack('<QQ',0xf8,1)
cap=REF/'recovered/arthur-solo/current-ai-lifecycle-constants-1029-gl';summary=json.loads((cap/'summary.json').read_bytes());assert summary['stableUsedBytes'];receipt=next(r for r in summary['receipts']if int(r['address'],16)-int(summary['bias'],16)==0x49f8a40 and not r['name'].endswith('-end'));assert pair==(cap/(receipt['name']+'.bin')).read_bytes()==(cap/(receipt['name']+'-end.bin')).read_bytes()
code=[]
for label,a,n in [('ordinarySkillFactory',0x37286c4,0x25c),('SkillDescriptor',0x2d2b490,0x94),('SkillCtor',0x2d2cc0c,0x58),('SkillStart',0x2d2bc58,0x4e4),('SkillStopCallback',0x2d2c1e0,0x268),('memberFunctorCtor',0x3adac30,0xd8),('memberFunctorInvoke',0x3adadcc,0x1c),('originalHandleSetter',0x2399cf0,0x48),('commonExplicitStop',0x2d29268,0x94)]:
 b=read(a,n);code.append(dict(label=label,rva=hex(a),bytesHex=b.hex(),sha256=sha(b),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(b,a)]))
r=source_relocations();slots={hex(a):hex(r[a][1])for a in[0x4b3c2a0,0x4b6d388,0x49e3a40,0x4a01e60,0x473c798+0xa0,0x473c798+0xf8,0x4ad0658,0x4ad0780,0x4ad07b0,0x4a58680]}
fixtures=[fixture(same,valid,present,endedgen,depth,member)for same,valid,present,endedgen,depth,member in itertools.product([False,True],[False,True],[False,True],[7,8],[0,1],[False,True])]
deps=[ROOT/'public/reference/native-combat/angela-s1-repeat-completion.json',ROOT/'public/reference/native-jungle-combat/ai-skill-methods.json',ROOT/'src/native-jungle-skill-action-end.ts']
p=dict(schemaVersion=1,authority='Original ordinary SGSkill::Skill root Action stop membercallback binds final identity-guarded Action28/gen30 clear. No fixed attack duration/cadence.',dependencies=[dict(path=str(x),sha256=sha(x.read_bytes()))for x in deps],memberPair=dict(rva='0x49f8a40',bytesHex=pair.hex(),sourceFile=str(original),sourceFileOffset=off,sha256=sha(pair),runtimeCapture=str(cap/'summary.json'),runtimeCaptureSha256=sha((cap/'summary.json').read_bytes()),interpretation='Original3adadcc testssecondLSB;addsthis+(secondASR1);firstisvtablebyteoffsetF8.'),slots=slots,callback=resolve(0x2d2c468),ordinarySkillStart=resolve(0x2d2c184),code=code,fixtures=fixtures,emulation=dict(targetCalls=0,originalMemberInvoke=True,originalCallbackWholeBody=True,originalHandleSetter=True,calleeStubs=['profiling','membershipfind/remove/deferredremove count-only'],preparedOwnerNotificationBranch='Skill48null; actual validowner notifications/reentry not simulated'),admission=dict(ordinarySkillNormalEndActionHandleClear=True,postNotificationFinalIdentityPrepared=True,currentActionEndObserved=False,completeAiCadence=False),limits=['Class SGSkill::Skill/sourcevtable473c798 F8 and normal unmodified memberpair required; alternate/derived callbacks not aliased.','Prepared helper input is state atfinal identitycheck after ownernotifications. A lateendedAction doesnotclearadifferentcurrentAction.','Callback currentAction mustbevalid andmatchendedpointer+generation; null/stalecurrent handleisleftunchanged. Completedpredicate separatelytreatsnull/staleascompleted.','Wholehostfixtures usepreparedowner48null; ordinaryowner notifications and observer reentrancy are source-retained butnot simulated.','SharedActionStop dispatch/end-crossing proof is dependency; authored1500 length is not a repeatedattacktimer. JaguarSkillUseCacheTick1100 canprocessindependentcachedrequests; cache/control/target/lifecycle changes remain separate.'])
out=ROOT/'public/reference/native-jungle-combat/ai-action-end.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtures))
