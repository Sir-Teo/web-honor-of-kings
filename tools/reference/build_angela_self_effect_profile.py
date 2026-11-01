"""Browser selected self142310 composition and incoming control row inputs."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(path):return dict(path=path,sha256=sha((ROOT/path).read_bytes()))
names=['angela-r-self-effect-startup','angela-s3-shield-amount','angela-s3-shield-depletion','superarmor-control','arthur-cross-family-order','angela-r-queued-stop','angela-s3-self-effect','event493-source-observers']
deps=[bind('public/reference/native-combat/'+n+'.json')for n in names]
control=json.loads((ROOT/deps[3]['path']).read_bytes());table=Path(control['tableSource']['path']).read_bytes();assert sha(table)==control['tableSource']['sha256']
rows={}
for r in control['sourceRows']:
 b=bytes.fromhex(r['bytesHex']);assert sha(b)==r['sha256'];assert table[r['sourceOffset']:r['sourceOffset']+len(b)]==b
 rows[r['cfgId']]=dict(effectType=r['effectType'],ignoreImmuneMask=r['ignoreImmune'],rowSha256=r['sha256'])
matches=[offset for offset in range(152,len(table),1048)if struct.unpack_from('<I',table,offset)[0]==206001];assert len(matches)==1
b=table[matches[0]:matches[0]+1048];assert b[0x74]==2 and struct.unpack_from('<I',b,0x410)[0]==0
rows[206001]=dict(effectType=b[0x74],ignoreImmuneMask=struct.unpack_from('<I',b,0x410)[0],rowSha256=sha(b))
profile=dict(combineId=142310,durationMs=3300,rootSelfTrack=5,rootChangeTrack=14,kind3Count=1,
 policy='First positive root selfHit before ChangeSkill; admitted fresh child inside fixed manager snapshot receives one full-frame immediate update; separate strict-past3300 child lifetime.',
 amount='Originating slot3 rank and current truncated Game power bridge; selected single layer, neutral packet factors/zero shield-property contribution and empty reduction collection. Not live default-property or installation parity.',
 depletion='Accepted Game numeric damage subtracts from owned shield. Equality/overshoot queues child stop. Selected Action pre/post drains remove only this child contribution; root and CD remain independent.',
 control='Source row effectType and ignore-mask with no installed caster exemption; reject incoming CONTROL2 at context request, preserve previously admitted contexts. Legacy untyped control requests use explicit browser CONTROL2/mask0 policy.',
 ownerLoss='Browser policy clears the old-life child; no universal native death/refund mapping.',
 input='Existing selected current14230/nonmutating observer browser admission retained; positive event493 source observers can mutate state and active native registration remains unobserved.')
source=dict(dependencies=deps,extraRow=dict(id=206001,sourceOffset=matches[0],bytesHex=b.hex(),sha256=sha(b)),generator=bind('tools/reference/build_angela_self_effect_profile.py'))
out=ROOT/'src/browser-angela-self-effect-profile.ts';out.write_text('// Generated selected browser composition; native admissions remain explicit.\nexport const BROWSER_ANGELA_SELF_EFFECT_SOURCE = '+json.dumps(source,indent=2)+' as const;\nexport const BROWSER_ANGELA_SELF_EFFECT_PROFILE = '+json.dumps(profile,indent=2)+' as const;\nexport const BROWSER_ANGELA_CONTROL_ROWS = '+json.dumps(rows,indent=2)+' as const;\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),controlRows=len(rows))))
