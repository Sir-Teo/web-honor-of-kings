"""Exact configured jungle destination fields for the recovered basic consumer."""
from pathlib import Path
import json,hashlib,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
source=root/'public/reference/native-jungle-config/configured-actors.json';base=json.loads(source.read_bytes());profiles={}
for key,actor in base['profiles'].items():
 shape=actor['configuredShape']
 if shape is None:continue
 raw=(root/'public'/shape['actorInfoUrl'].lstrip('/')).read_bytes();assert sha(raw)==shape['actorInfoSha256'];xml=ET.fromstring(raw)
 size=int(xml.findtext('iCollisionSize/x'));height=int(xml.findtext('iBulletHeight'));assert size==shape['sizeRaw'][0]
 profiles[key]={'cfgId':actor['cfgId'],'difficulty':actor['difficulty'],'actorInfoKey':actor['actorInfoKey'],'collisionSizeXRaw':size,'bulletHeightRaw':height,'actorInfo':{'url':shape['actorInfoUrl'],'sha256':shape['actorInfoSha256']}}
paths={'identities':source,'destinationConsumer':root/'public/reference/native-combat/basic-attack-destination.json','nativeFieldTypes':root/'public/reference/native-combat/basic-target-member-types.json'}
proof={'schemaVersion':1,'authority':'Exact25 configured jungle cfg:difficulty ActorInfo fields supplied to the separately recovered ordinary basic destination consumer.','dependencies':{k:{'url':'/'+str(p.relative_to(root/'public')),'sha256':sha(p.read_bytes())}for k,p in paths.items()},'profiles':profiles,'missing':['16410:1'],'nativeFields':{'collisionSizeXRaw':'CActorInfo+c0, configured Size.x; destination coefficient is not inferred collider radius.','bulletHeightRaw':'CActorInfo+d8, int32; kept separate from HUD/actor/attack line height.'},'limits':['No current ActorInfo/shape/ActorRoot380 field observation; current physical pose and zero-target-offset policy remain explicit caller inputs.','No model/template or cfgId-only fallback; exact difficulty is required.','Spawn timing, category/control, current HP, attack program and target selection remain separate consumers.']}
p=root/'public/reference/native-jungle-config/target-inputs.json';p.write_text(json.dumps(proof,indent=2)+'\n')
compact={k:{n:r[n]for n in ['collisionSizeXRaw','bulletHeightRaw']}for k,r in profiles.items()}
(root/'src/native-jungle-target-inputs-profile.ts').write_text('// Generated source-configured destination fields, not current native ActorInfo.\nexport const NATIVE_JUNGLE_TARGET_INPUTS_SOURCE='+json.dumps({'url':'/reference/native-jungle-config/target-inputs.json','sha256':sha(p.read_bytes())})+' as const;\nexport const NATIVE_JUNGLE_TARGET_INPUTS='+json.dumps(compact,indent=2)+' as const;\n')
print(json.dumps({'profiles':len(profiles),'proofSha256':sha(p.read_bytes())}))
