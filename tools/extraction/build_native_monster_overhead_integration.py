#!/usr/bin/env python3
"""Seal explicit monster HUD battlefield supersession only after the parent source freeze."""
import argparse,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
p=argparse.ArgumentParser()
p.add_argument('--source-frozen',action='store_true',help='Required: parent explicitly confirmed production source freeze')
p.add_argument('--mode-proof',required=True,help='Repository-relative final immutable current-mode proof')
p.add_argument('--mode-profile',required=True,help='Repository-relative final current-mode profile')
p.add_argument('--mode-sha256',required=True,help='Expected final current-mode proof SHA supplied at source freeze')
args=p.parse_args();assert args.source_frozen,'Do not seal before explicit parent source freeze'
out=ROOT/'public/reference/native-hud-overhead/monster-overhead-integration.json'
pins={
 'historicalJungleIntegration':('public/reference/native-entities/jungle-alternate-integration.json','0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826'),
 'monsterInputs':('public/reference/native-hud-overhead/monster-policy.json','539ae851e6dbcec66afc756e0e4fa45a6518e6b14a381934dc1111cce4eb03b2'),
 'monsterGeometry':('public/reference/native-hud-overhead/monster-sprite-mesh.json','13f21c3538b81eaa7d2e7d1770cc8ff65e45136832830b5d3a993998a34456cd'),
 'currentTriangleTemplate':('public/reference/native-hud-overhead/monster-sprite-template-current.json','b6cc0c1f61bb4a86de5c268576c04d781581240b957aca7f5fd4eebca5b4443e'),
}
dependencies=[];proofs={}
for name,(path,expected) in pins.items():
 b=(ROOT/path).read_bytes();assert sha(b)==expected,('Sealed input changed',name)
 dependencies.append(dict(name=name,path=path,sha256=expected));proofs[name]=json.loads(b)
mode_path=Path(args.mode_proof);mode_bytes=(ROOT/mode_path).read_bytes()
assert sha(mode_bytes)==args.mode_sha256,'Current-mode proof does not match the explicit final digest'
mode=json.loads(mode_bytes)
assert mode['profile']['path']==args.mode_profile,'Mode proof/profile binding differs'
assert sha((ROOT/args.mode_profile).read_bytes())==mode['profile']['sha256'],'Current-mode profile differs from source addendum'
dependencies.append(dict(name='currentMode',path=str(mode_path),sha256=sha(mode_bytes)))
old=proofs['historicalJungleIntegration'];historic=[]
for d in old['dependencies']:
 path='public'+d['url'];assert sha((ROOT/path).read_bytes())==d['sha256'],('Historical jungle dependency changed',path)
 historic.append(dict(name=d['name'],path=path,sha256=d['sha256']))
assert sha((ROOT/old['generator']['path']).read_bytes())==old['generator']['sha256']
old_battlefield=next(row for row in old['implementation'] if row['role']=='battlefield')
assert old_battlefield['path']=='src/native-battlefield.ts'
assert old_battlefield['sha256']=='2ac4881264f01e6acc542ba6d5f02b54a7949cfc67f7f938e7736eddaf3753b1'
unchanged=[]
for row in old['implementation']:
 if row['path']==old_battlefield['path']:continue
 assert sha((ROOT/row['path']).read_bytes())==row['sha256'],('Only battlefield supersession is admitted',row['path'])
 unchanged.append(row)
roles={'renderer':'src/native-monster-overhead.ts','battlefield':'src/native-battlefield.ts',
 'planner':'src/native-monster-overhead-planner.ts','mesh':'src/native-monster-sprite-mesh.ts',
 'selector':'src/native-monster-overhead-selection.ts','inputProfile':'src/native-monster-overhead-profile.ts',
 'meshProfile':'src/native-monster-overhead-mesh-profile.ts','currentModeProfile':args.mode_profile}
implementation=[dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes())) for role,path in roles.items()]
current=next(row for row in implementation if row['role']=='battlefield')
assert current['sha256']!=old_battlefield['sha256'],'No battlefield change to supersede'
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',
 authority='Additive prepared monster HUD production integration snapshot and explicit battlefield-only historical supersession. Source proofs remain immutable.',
 dependencies=dependencies,historicalJungleDependenciesUnchanged=historic,
 historicalConsumersUnchanged=unchanged,implementation=implementation,
 supersessions=[dict(path=old_battlefield['path'],
  historical=dict(proofPath=pins['historicalJungleIntegration'][0],proofSha256=pins['historicalJungleIntegration'][1],
   collection='implementation',role='battlefield',sha256=old_battlefield['sha256']),current=current,
  reason='Add separate exact monster Sprite3D mesh planner/Canvas adapter after configured native-monster identity. The previous jungle asset/combat consumer seal remains historical evidence; other eleven consumers are unchanged.')],
 integration=dict(scope='Configured monster overhead bars only; original small/big/two-boss assets and mesh topology under explicit browser admissions.',
  geometry='Retains local original mesh and atlas UV, converts to top-left exported PNG basis, prepared orthographic50 screen projection.',
  hpFillAdapter='Raw browser current HP / maximum HP; original multibar/first-bar quantization is not claimed.',
  visibilityAdapter='Existing browser wounded-visibility policy; original visibility lifecycle is not claimed.',
  currentModeInterpretation='Current source-getter inputs only, with source hotfix/getter execution and actual HUD history qualified in the separate mode proof.',
  browserPolicies=['Production renderer/compositing and wounded visibility adapter are implementation choices, not native callback observations.',
   'Resolved Sprite3D fill is supplied by the production single-bar adapter; upstream multibar/first-bar quantization remains separate.',
   'Current mode evidence is separately pinned; stored current context source values are not an invoked getter or active HUD instance history.']),
 admission=dict(historicalProofsRewritten=False,battlefieldSupersessionExplicit=True,
  productionImplementationSnapshot=True,sourceGeometryBound=True,currentStaticTemplateBound=True,
  nativeHudRenderParity=False,completePrefabOrMaterialRendering=False,nativeSpawnAndAiCompletion=False),
 generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),
 limits=['This seals an implementation snapshot; caller/browser policies do not become native producer or active-rendering proofs.',
  'Only src/native-battlefield.ts supersedes a member of the historical twelve-consumer seal. Every other historical member and all seven historical dependencies remain checked byte-for-byte.',
  'Future implementation changes need a separately named addendum; this generator refuses replacing a differing seal.'])
content=(json.dumps(proof,indent=2)+'\n').encode()
for row in implementation+unchanged:assert sha((ROOT/row['path']).read_bytes())==row['sha256'],('Source changed during seal',row['path'])
for row in dependencies+historic:assert sha((ROOT/row['path']).read_bytes())==row['sha256'],('Dependency changed during seal',row['path'])
if out.exists():assert out.read_bytes()==content,'Existing monster integration seal differs; use an addendum'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out),sha256=sha(content),implementation=len(implementation),unchangedHistoricalConsumers=len(unchanged))))
