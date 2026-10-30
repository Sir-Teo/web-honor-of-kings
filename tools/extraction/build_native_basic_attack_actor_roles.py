#!/usr/bin/env python3
"""Conditional BulletContext actor1/victim identity, source-only supplement."""
from pathlib import Path
import json,hashlib,sys
R=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');O=R/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest()
sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data,dis,rel,p
links={0x476db60:0x2f85e34,0x4ae8430:0x2f85d80,0x4ad06f8:0x2d2b208,0x476daf8:0x2d2a6b4,0x4ad05f8:0x2d2a670}
for a,b in links.items():assert rel[a]==b
ranges=[('Kind0ValidVictimSelectsAppendPair',0x2d29540,0x28),('ActorArrayVirtualE8Call',0x2d29838,0x1c),('BulletContextActorArrayBothBranches',0x2f85d80,0xc0),('DefaultActorArrayAppendPair',0x2d2b208,0x80),('TargetVictimGetter',0x2d2a670,0x50),('PoststartCustomRemapGate',0x2d2a164,0x28)]
code=[]
for name,a,n in ranges:
 b=data(a,n);code.append(dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n)))
proof=dict(schemaVersion=1,authority='Offline exact GameCore source conditional actor-array dataflow, no target calls or current cast context claim',codeSha256=sha(p.read_bytes()),dependencies=[dict(url='/reference/native-combat/'+n,sha256=sha((O/n).read_bytes()))for n in ['basic-attack-lifecycle.json','angela-passive-parent-defaults.json','basic-attack-cycle.json']],originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=code,
 conclusion='For copied executionkind0 with valid execution118 victim, commoninitializer setsw23=1 and passesw3=1 toBulletContext virtuale8. Both branches of2f85d80 append sourcefirst and execution118second: parent90+7c true uses execution130source, false delegates2d2b208 which uses incoming sourceactor. Thus without poststart custom remap, Actionactor1 consumed by MoveBullet destId1 is the same victim returned by BulletContext virtual80 toHitTick candidate builder.',
 qualifications=['Source actor0 may differ between parent90+7c branches; this proof only equates actor1 victim, not every attacker attribution field.','No custom actor remap/poststart actor mutation or context/property override.','Copied executionkind0 and its validvictim handle/generation are explicit conditional inputs; selected current basic cast context was not captured.','Movement target refresh/position correction and generic combine/HP acceptance remain in their separate source admission.'],integration='Later ranged roots may map to the same family only through the independently pinned basic-attack-cycle proof. Do not remove context/eligibility guards merely because childnamesmatch.')
out=O/'basic-attack-actor-roles.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
