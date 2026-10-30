#!/usr/bin/env python3
"""Seal additive integration provenance; refuse rewriting a different existing seal."""
import hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
OUT=ROOT/'public/reference/native-entities/jungle-alternate-integration.json'
URLS={
 'primaryAssets':'/reference/native-entities/jungle-assets.json',
 'effectMaterials':'/reference/native-entities/jungle-effect-materials.json',
 'effectUniformLayout':'/reference/native-entities/jungle-effect-uniform-layout.json',
 'alternateConfigured':'/reference/native-jungle-config/alternate/configured-actors.json',
 'alternateAssets':'/reference/native-entities/jungle-alternate-assets.json',
 'alternateManifest':'/assets/native/jungle-alternate/manifest.json',
 'currentMapSelection':'/reference/native-jungle-config/current-map-selection.json',
}
PINNED={
 'primaryAssets':'bd18c49f00b3578914d543f0275f2ebc287613d6da3e4a0b14849192bd117270',
 'effectMaterials':'618a4483115db5420af27486e35e63b3bab85e634284b343d244725c71bde548',
 'effectUniformLayout':'7bcbed63f2fbae3aa540dd2bd345728dec9516dad2155c2439ffcbbf1093fa9c',
}
inputs={k:json.loads((ROOT/'public'/u.lstrip('/')).read_bytes())for k,u in URLS.items()};deps=[]
for name,url in URLS.items():
 digest=sha((ROOT/'public'/url.lstrip('/')).read_bytes())
 if name in PINNED:assert digest==PINNED[name],('Historical proof changed',name)
 deps.append(dict(name=name,url=url,sha256=digest))
assert inputs['effectMaterials']['sealedAssetProof']['sha256']==PINNED['primaryAssets']
assert inputs['effectUniformLayout']['supersedesRuntimeUniformShape']['sha256']==PINNED['effectMaterials']
assert inputs['alternateAssets']['assetManifest']['sha256']==next(x['sha256']for x in deps if x['name']=='alternateManifest')
assert inputs['currentMapSelection']['selectedJungleDesignKey']=='1cd66375ce632345'
roles={
 'registry':'src/native-jungle-configured-registry.ts','configured':'src/native-jungle-configured.ts',
 'loader':'src/native-jungle.ts','game':'src/game.ts','battlefield':'src/native-battlefield.ts',
 'eligibility':'src/native-jungle-hou-yi-16930-eligibility.ts','effects':'src/native-jungle-effects.ts',
 'primaryConfiguredProfile':'src/native-jungle-configured-profile.ts',
 'alternateConfiguredProfile':'src/native-jungle-alternate-configured-profile.ts',
 'primaryAssetProfile':'src/native-jungle-asset-profile.ts',
 'alternateAssetProfile':'src/native-jungle-alternate-asset-profile.ts',
 'mapSelectionProfile':'src/native-jungle-map-selection-profile.ts',
}
implementation=[dict(role=role,path=p,sha256=sha((ROOT/p).read_bytes()))for role,p in roles.items()]
byPath={r['path']:r for r in implementation}
def historical(name,field,path):
 rows=[r for r in inputs[name][field]if r['path']==path];assert len(rows)==1
 return dict(proofUrl=URLS[name],proofSha256=PINNED[name],collection=field,path=path,sha256=rows[0]['sha256'])
loader='src/native-jungle.ts';effects='src/native-jungle-effects.ts'
loaderStages=[historical('primaryAssets','helpers',loader),historical('effectMaterials','implementation',loader)]
assert loaderStages[-1]['sha256']=='1f5417ff46bffafd3ad2f17471d5641ad94fe885bcad814fae76ff39a0533657'
effectStages=[historical('effectMaterials','implementation',effects),historical('effectUniformLayout','implementation',effects)]
assert effectStages[-1]['sha256']==byPath[effects]['sha256'],'Unreviewed effect implementation change'
proof=dict(schemaVersion=1,authority='Additive alternate jungle integration implementation snapshot and explicit historical implementation supersession; original source/asset/effect proofs remain unchanged.',sourceVersion='12.1.1.6',sceneKey='1cd66375ce632345',dependencies=deps,implementation=implementation,supersessions=[dict(path=loader,historical=loaderStages,baseline=loaderStages[-1]['sha256'],current=byPath[loader],reason='Exact primary lookup stays first; alternate exact cfg:difficulty lookup and resolved manifest URLs are additive. Primary files, rows, model identities and effect-uniform implementation remain independently pinned.'),dict(path=effects,historical=effectStages,baseline=effectStages[0]['sha256'],current=byPath[effects],reason='Earlier effect uniform-layout addendum already superseded the material-proof runtime shape. Alternate integration retains that exact corrected implementation, without another effect change.')],integration=dict(registry='Primary-precedence merge of exact alternate configured/target/render identities; shared keys retain original source row identity.',assets='Primary-precedence exact model lookup, then alternate; no difficulty0-to1 remap or unresolved16410 model substitution.',mapSelection='Separate current-map proof binds observed alternate design; this addendum only pins that evidence and the current implementation snapshot.',scope='Configured inputs, asset/category eligibility and production consumer snapshot; no new native spawning, AI cadence, particle simulation or rendering-parity claim.'),generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),admission=dict(additiveConfiguredCoverage=True,exactAlternateAssetBindings=True,historicalProofsRewritten=False,productionImplementationSnapshot=True,nativeSpawnAndAiCompletion=False,particleRuntime=False,completePrefabRendering=False),limits=['Implementation hashes identify this reviewed integration snapshot; they do not turn browser policies into native producer proofs.','Historical hashes are checked through explicit source-proof stages and current terminal hashes, never skipped merely because an implementation changed.','The unchanged uniform implementation is retained through its existing supersession; original materials and raw assets are not regenerated.','A future source change needs a separately named supersession addendum. This generator refuses replacing an existing different seal.'])
content=(json.dumps(proof,indent=2)+'\n').encode()
for f in implementation:assert sha((ROOT/f['path']).read_bytes())==f['sha256'],('Implementation changed while sealing',f['path'])
for d in deps:assert sha((ROOT/'public'/d['url'].lstrip('/')).read_bytes())==d['sha256']
if OUT.exists():assert OUT.read_bytes()==content,'Existing integration seal differs; create a new versioned addendum instead'
else:OUT.write_bytes(content)
print(sha(content));print(json.dumps({f['role']:f['sha256']for f in implementation},indent=2))
