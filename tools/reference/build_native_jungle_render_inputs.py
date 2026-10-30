"""Configured non-lobby scale and normal overhead height, exact jungle XML."""
from pathlib import Path
import json,hashlib,struct,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest();f32=lambda v:struct.unpack('<f',struct.pack('<f',v))[0]
paths={'identities':root/'public/reference/native-jungle-config/configured-actors.json','actorInfoConsumer':root/'public/reference/native-actorinfo/native-loader-proof.json','heightConsumer':root/'public/reference/native-hud-overhead/height-policy.json'}
base=json.loads(paths['identities'].read_bytes());code=json.loads(paths['actorInfoConsumer'].read_bytes());hud=json.loads(paths['heightConsumer'].read_bytes());assert hud['floatMultiplierBits']=='0x3a83126f'
assert next(m for m in code['methods']if m['name']=='GetScale')['rva']=='0x569891c'
profiles={}
for key,r in base['profiles'].items():
 shape=r['configuredShape']
 if shape is None:continue
 raw=(root/'public'/shape['actorInfoUrl'].lstrip('/')).read_bytes();assert sha(raw)==shape['actorInfoSha256'];x=ET.fromstring(raw);configs=x.findall('./TransConfigs/Item');config=configs[1]if len(configs)>1 else None
 scale=f32(float(config.findtext('Scale')))if config is not None else 1.0;offset={a:f32(float(config.findtext('Offset/'+a)))if config is not None else 0.0 for a in 'xyz'};assert scale>0 and all(v==0 for v in offset.values())
 height=int(x.findtext('hudHeight'));profiles[key]={'battleScaleNativeFloat32':scale,'battleOffset':offset,'hudHeightRaw':height,'hudHeightWorld':f32(f32(height)*hud['floatMultiplier']),'transformConfigIndex':1 if config is not None else None,'missingConfigFallbackOne':config is None,'actorInfo':{'url':shape['actorInfoUrl'],'sha256':shape['actorInfoSha256']}}
proof={'schemaVersion':1,'authority':'Source-configured jungle non-lobby TransformConfig1/default1 and normal HUD world-height inputs, using separately recovered generic CActorInfo/overhead consumers.','dependencies':{k:{'url':'/'+str(p.relative_to(root/'public')),'sha256':sha(p.read_bytes())}for k,p in paths.items()},'profiles':profiles,'limits':['Configured base/default actor path; no selected skin BattleScale, hotfix or current native scale observation.','Zero offsets in all selected records; no unproved nonzero offset application.','HUD height does not establish widget selection, screen pixels, width/style, optional star or fixed-height overrides.']}
p=root/'public/reference/native-jungle-config/render-inputs.json';p.write_text(json.dumps(proof,indent=2)+'\n')
compact={k:{n:r[n]for n in ['battleScaleNativeFloat32','battleOffset','hudHeightRaw','hudHeightWorld']}for k,r in profiles.items()}
(root/'src/native-jungle-render-inputs-profile.ts').write_text('// Generated configured base/default render inputs; native overrides remain separate.\nexport const NATIVE_JUNGLE_RENDER_INPUTS_SOURCE='+json.dumps({'url':'/reference/native-jungle-config/render-inputs.json','sha256':sha(p.read_bytes())})+' as const;\nexport const NATIVE_JUNGLE_RENDER_INPUTS='+json.dumps(compact,indent=2)+' as const;\n')
print(json.dumps({'profiles':len(profiles),'proofSha256':sha(p.read_bytes())}))
