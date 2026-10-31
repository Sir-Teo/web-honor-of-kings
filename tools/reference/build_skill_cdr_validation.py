"""Retain configured owner-CDR and separately scoped Flash source checks."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/skill-cdr-1031';sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(p):return dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1))for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2552,'pass':2552,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text()for n in ['build.log','pages.log'])
assert json.loads((D/'pages-verifier.json').read_bytes())['verified']is True
rows=json.loads((D/'browser-receipts.json').read_bytes());r={x['step']:x['receipt']for x in rows};assert len(r)==6
assert r['codex-rank2-R']['inventory']==['1214']and r['codex-rank2-R']['property19Basis']==750 and r['codex-rank2-R']['cooldownSeconds'][2]==20.812
assert r['channel-Flash-rejected']==r['codex-rank2-R']
assert r['prepared3999-Q']['property19Basis']==3999 and r['prepared3999-Q']['cooldownSeconds'][0]==2.88
assert r['three-boots-cap']['inventory']==['1423']*3 and r['three-boots-cap']['property19Basis']==4000
assert r['capped-equipment-Flash']['flashCooldownSeconds']==119.934 and r['capped-equipment-Flash']['flash']['unsupported']==0
assert r['sold-one-Q']['inventory']==['1423']*2 and r['sold-one-Q']['property19Basis']==3000 and r['sold-one-Q']['cooldownSeconds'][0]==3.36
assert json.loads((D/'browser-logs.json').read_bytes())==[]
seal=ROOT/'public/reference/native-combat/skill-cdr-integration.json';assert sha(seal.read_bytes())=='e6f6c639d290f2fe388e7c7af3979b785d29bd357a72145a36a28941bc902c41'
proofs=['skill-cdr-integration','skill-cdr','map-property-cap-policy','skill-cdr-initialization','flash-channel-eligibility','flash-channel-special','flash-recorded-direction-consumer','set-attack-dir-defaults']
sources=['src/native-skill-cdr.ts','src/browser-skill-cdr-profile.ts','src/game.ts','tests/browser-skill-cdr.test.mjs','tests/native-skill-cdr.test.mjs','tests/native-skill-cdr-integration.test.mjs','tests/helpers/skill-cdr-stage.mjs','tools/interaction/skill-cdr-scene.ts','tools/interaction/skill-cdr-scene.html','tools/interaction/build-skill-cdr-scene.mjs']
doc=dict(schemaVersion=1,checkpoint='Native integer ordinary equipment cooldown stage; configured cap and separately scoped Flash channel/direction findings',
 generator=receipt(Path(__file__).resolve()),tests=dict(command='npm test',counts=counts),
 builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],
 proofs=[receipt(ROOT/'public/reference/native-combat'/(n+'.json'))for n in proofs],
 implementation=json.loads(seal.read_bytes())['implementation'],verificationSources=[receipt(ROOT/p)for p in sources],
 evidence=[receipt(p)for p in sorted(D.iterdir())],
 browser=dict(actualGame=True,preparedHero='angela',preparedRank2=True,rawEquipmentPurchaseAndSale=True,prepared3999Boundary=True,ordinaryFlashWith4000Cdr=True,warnings=0,errors=0),
 limits=json.loads(seal.read_bytes())['limits']+['Flash channel/direction proofs do not establish native active-slot installation, all ignore/provider bypasses or arbitrary spell redirection.'])
out=ROOT/'docs/native-skill-cdr-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'CDR validation is frozen; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
