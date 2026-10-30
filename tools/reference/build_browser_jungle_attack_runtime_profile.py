"""Compact source root metadata for browser runtime; no accepted-use or rate assertion."""
import json,hashlib,re
from pathlib import Path
R=Path(__file__).resolve().parents[2];p=R/'public/reference/native-jungle-combat/ordinary-actions.json';b=p.read_bytes();d=json.loads(b)['compact'];out={}
for id,r in d['roots'].items():
 events=d['programs'][r['programKey']]['events'];out[id]={**r,'attackTracks':{key:next((e['track'] for e in events if e['eventClass']==name),None) for key,name in [('object','AGE::SpawnObjectDuration'),('shape','AGE::SetCollisionTick'),('query','AGE::HitTriggerDuration'),('direct','AGE::HitTriggerTick'),('release','AGE::SpawnBulletTick')]},'events':[e for e in events if e['eventClass']in('AGE::PlayAnimDuration','AGE::ForbidAbilityDuration','AGE::ChangeSkillTriggerTick','AGE::SkillUseCacheTick')]}
text='// Browser composition metadata; source clocks/acceptance/receivers remain caller-owned.\nexport const BROWSER_JUNGLE_ATTACK_RUNTIME_PROFILE_SOURCE = '+json.dumps({'path':str(p.relative_to(R)),'sha256':hashlib.sha256(b).hexdigest()})+' as const;\nexport const BROWSER_JUNGLE_ATTACK_ROOTS = '+re.sub(r'"(206[0-9]+)":', r'\1:', json.dumps(out,separators=(',',':')))+' as const;\n'
(R/'src/browser-jungle-attack-runtime-profile.ts').write_text(text)
