"""Verify and record Game movement composition, browser receipts and limits."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/angela-movement-1101'
sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):
 path=ROOT/path if isinstance(path,str)else path
 return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
seal='public/reference/native-combat/angela-movement-integration.json';digest='f8a5b93d419e2eb5b2ed9c5b2ce21a7fa9e3cbefc8a8cd3a5294d017f6397f65'
assert sha((ROOT/seal).read_bytes())==digest;p=json.loads((ROOT/seal).read_bytes())
for r in p['dependencies']+p['implementation']+p['previousBeamImplementationUnchanged']+[p['generator'],p['historicalSourceSnapshot'],p['unchangedHud']]:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
for build in ['dist','dist-pages']:assert sha((ROOT/build/seal.removeprefix('public/')).read_bytes())==digest
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1))for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2732,'pass':2732,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text()for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified']
browser=json.loads((D/'browser-receipts.json').read_bytes());r=[v['receipt']for v in browser['receipts']];assert len(r)==14
assert [v['speedRaw']for v in r]==[4095,4173,4173,3685,4173,3685,3685,3607,3330,4320,4320,3600,3672,3960]
assert r[1]['movement']['effect']['currentMs']==66 and r[1]['movement']['effect']['savedApplied114']==200
assert r[2]['positionRaw']==dict(x=166,y=0,z=0)and r[2]['movement']['effect']['currentMs']==106
assert r[4]['targetMark']['count']==0 and r[4]['movement']['effect']['currentMs']==66
assert r[5]['movement']['effect']['currentMs']==r[6]['movement']['effect']['currentMs']==3000 and r[6]['movement']['leaves']==0
assert r[7]['movement']['effect']is None and r[7]['movement']['leaves']==1
assert r[8]['bootFlatRaw']==0 and r[8]['equipmentPercent64']==500
assert r[9]['movement']['effect']['ownLayers']==10 and r[9]['targetMark']['count']==10
assert r[10]['movement']['effect']['ownLayers']==10 and r[10]['movement']['effect']['currentMs']==66 and r[10]['otherMark']['count']==1 and r[10]['targetMark']['count']==0
assert r[10]['movement']['entries']==11 and r[10]['movement']['leaves']==10
assert r[11]['movement']['effect']is None and r[11]['movement']['leaves']==11
assert r[12]['movement']['effect']['ownLayers']==1
assert r[13]['movement']['applications']==5 and r[13]['movement']['effect']['ownLayers']==5 and r[13]['targetHp']==49234 and r[13]['projectiles']==0
assert json.loads((D/'browser-logs.json').read_bytes())==[]
sources=['src/game.ts','src/browser-angela-movement.ts','src/browser-angela-movement-profile.ts','tests/browser-angela-movement.test.mjs','tests/browser-angela-movement-gameplay.test.mjs',
 'tests/native-angela-movement-integration.test.mjs','tests/helpers/angela-movement-stage.mjs','tools/interaction/angela-movement-scene.ts','tools/interaction/angela-movement-scene.html','tools/interaction/build-angela-movement-scene.mjs','docs/native-angela-movement-gameplay.md']
doc=dict(schemaVersion=1,checkpoint='Actual Game142901 independent own-layer movement with additive Property15 subset',generator=receipt(Path(__file__).resolve()),
 integration=receipt(seal),sources=[receipt(s)for s in sources],evidence=[receipt(f)for f in sorted(D.iterdir())],tests=dict(command='npm test',counts=counts),
 builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,browser=dict(receipts=len(r),warningErrors=0,scope=browser['scope']),
 findings=['Separate own142901 rule4 replaces through10 and refreshes at cap, independently of every target mark.',
  'Full current frame produces one immediate fresh-child update; existing effects get one Action pass. Actor mark clock and default pause remain separate.',
  'Positive200 basis points per own layer enter the shared ordinary percentage channel; own saved Leave preserves gear and source slows.',
  'Rendered actual40ms walking gives166 raw units with gear/passive4173 speed. Source slow yields3685; own expiry3607 and boots sale3330 retain other effects.',
  'Exact3000 and zero repeat preserve contribution. Cap reapplication on a different target with mark1 retains own10; strict crossing expires and a new application restarts at1.',
  'Actual S1 cast in prepared browser Game produces five projectile hits, five own layers and3960 speed. Full suite2732, both builds and Pages verification pass.'],
 limits=p['limits']+['Browser receiver buttons are prepared admitted calls, not native input or native runtime activation. The separate actual S1 cast verifies the current Game producer path only.',
  'AI and ordinary regeneration are disabled; prepared target spawn anchors avoid fountain recovery. Native renderer presents existing assets, not complete142901 visual/audio parity.',
  'This record verifies local source/build/browser state; it does not claim a new live-site deployment.'])
out=ROOT/'docs/native-angela-movement-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen validation; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
