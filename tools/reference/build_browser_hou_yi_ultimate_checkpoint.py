"""Bind the bounded Hou Yi gameplay checkpoint to source and UI receipts."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib, json, re
root=Path(__file__).resolve().parents[2]
def digest(path):
 p=Path(path);p=p if p.is_absolute() else root/p
 return {'path':str(p.relative_to(root)) if p.is_relative_to(root) else str(p),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size}
proof_hashes={
 'flight':'b485cfe1be92624f1f1448e8296ca299215eb9d0234f90f353f8626241933d1d',
 'geometry':'69530df33eec8babdf860f82b4975d06dacb5e1c2bab7d1feaee548a768454d8',
 'impact':'73853cb5709a8a5f83cd19b9eb405ade3c0fbf74ad405d2cad73be8aa1b2f85c',
 'cleanup':'7ac9028806c80b00ccd88779c4377a34fff94abc4fce9f4847e26e00bc0959da',
 'root':'ff0fe68982de2a1024a9702a7cd7379a3d68c6187dd24399ec0af36bffb5dbbb',
 'receivers':'efc5cd10345189d05493887a52d78ec2715482b43b57fc6b84b4390393035659',
 'secondary-effects':'8376cf13f554810500077ac98b3e5b56fc2fcfbdd166cd6684d29a77cc376733',
 'native-observation':'78a0384cb650b723ced9da4ec8b3bd6bd3a743dff33fd19d1538b98741269f67'}
proofs=[digest(f'public/reference/native-combat/hou-yi-16930-{name}.json') for name in proof_hashes]
for name,p in zip(proof_hashes,proofs):assert p['sha256']==proof_hashes[name],name
log=Path('/tmp/hok-houyi-ultimate-checkpoint-tests.log');text=log.read_text()
counts={key:int(re.search(r'ℹ '+key+r' (\d+)',text).group(1)) for key in ['tests','pass','fail','cancelled','skipped','todo']}
assert counts['tests']==counts['pass'] and counts['pass']>=1968 and all(counts[k]==0 for k in ['fail','cancelled','skipped','todo']),counts
build_log=Path('/tmp/hok-houyi-ultimate-checkpoint-build.log');assert '✓ built in' in build_log.read_text()
browser_path='public/reference/browser-proof/browser-hou-yi-ultimate-1029.json';browser=json.loads((root/browser_path).read_text())
impact=json.loads(browser['impact']['controls']['ultimate']);complete=json.loads(browser['complete']['controls']['ultimate'])
assert impact['appliedHurts']==3 and impact['controlEntries']==1 and impact['slowEntries']==0
assert complete['appliedHurts']==3 and complete['controlEntries']==complete['controlLeaves']==1
assert complete['slowEntries']==complete['slowLeaves']==3 and complete['removals']==2
assert complete['casts']==complete['receivers']['pendingActions']==complete['auxiliaryActions']==0
assert complete['unsupportedChildren']==complete['unsupportedReceivers']==0 and browser['warningsAndErrors']==[]
paragraph=f"Hou Yi’s ultimate now uses the recovered independent action clocks, three-dimensional flight and burst collision, rank/extra-AD physical damage, distance-bin control and saved slow cleanup. The selected frozen native diagonal motion endpoints reproduce exactly. [Hou Yi validation](docs/native-browser-hou-yi-ultimate-validation.json) records {counts['pass']:,} passing tests, the build and a visible prepared battlefield scenario with three burst hits, one direct control, three separate slows and complete actor cleanup. Known heroes/lane minions are an explicit candidate subset; jungle collision, full controller/vision/camera/effect consumers and full gameplay fidelity remain unfinished.\n\n"
p=root/'README.md';s=p.read_text();marker='## Current implementation\n\n';a=s.index(marker)+len(marker)
if not s[a:].startswith('Hou Yi’s ultimate now uses'):s=s[:a]+paragraph+s[a:];p.write_text(s)
p=root/'docs/fidelity.md';s=p.read_text();a=s.index('\n\n')+2
fidelity=paragraph.replace('(docs/native-browser-hou-yi-ultimate-validation.json)','(native-browser-hou-yi-ultimate-validation.json)')
if not s[a:].startswith('Hou Yi’s ultimate now uses'):s=s[:a]+fidelity+s[a:];p.write_text(s)
paths=set(['src/game.ts','src/native-battlefield.ts','src/native-animation.ts','src/browser-native-frame-clock.ts','src/native-layout.ts','tests/game.test.mjs','tests/browser-skill-rank-cooldown.test.mjs','tools/interaction/hou-yi-ultimate-scene.ts','tools/interaction/hou-yi-ultimate-scene.html','tools/interaction/build-hou-yi-ultimate-scene.mjs','tools/reference/build_browser_hou_yi_ultimate_checkpoint.py','docs/native-browser-hou-yi-ultimate.md','docs/native-hou-yi-16930-receiver-expiry.md','README.md','docs/fidelity.md'])
for directory,pattern in [('src','*hou-yi-16930*.ts'),('tests','*hou-yi-16930*.mjs'),('docs','*hou-yi-16930*.md')]:paths.update(str(p.relative_to(root)) for p in (root/directory).glob(pattern))
index=(root/'dist/index.html').read_text();entry=re.search(r'src="(/assets/[^\"]+\.js)"',index).group(1)
report={'checkpoint':'Hou Yi16930 owned gameplay root/child/receiver/actor integration','createdAt':datetime.now(timezone.utc).isoformat(),'status':'Active core-gameplay goal; full fidelity remains unfulfilled','target':{'version':'12.1.1.6','revision':5193994,'runtimeQualification':'Frozen patched practice observation; resource/NoCD qualifications retained in source observation proof'},'files':[digest(p) for p in sorted(paths)],'sealedProofs':proofs,'tests':{'command':'npm test','counts':counts,'log':digest(log)},'build':{'command':'npm run build','log':digest(build_log),'entry':digest('dist'+entry),'chunkSizeWarning':True},'scene':{'command':'node tools/interaction/build-hou-yi-ultimate-scene.mjs','entry':digest('dist/dev-fixtures/hou-yi-ultimate/scene.js'),'html':digest('dist/dev-fixtures/hou-yi-ultimate/index.html')},'browser':{'receipt':digest(browser_path),'impactImage':digest('public/reference/browser-proof/browser-hou-yi-ultimate-impact-1029.png'),'completeImage':digest('public/reference/browser-proof/browser-hou-yi-ultimate-complete-1029.png'),'scenario':'Explicit level4/zero-armor prepared hero targets and configured red lane minion, AI/waves disabled','impact':impact,'complete':complete,'warningsAndErrors':browser['warningsAndErrors']},'limitations':['Prepared known-hero/configured-lane candidate subset, Game order and all-visible policy; outside candidate IDs disclosed.','No complete native input cache/abort/replay, global Action/controller order, resistance/immunity or HP pipeline.','Prepared vision counters/requests do not implement full Horizon observers/fog/targeting; camera and particle/sound allocation remain incomplete.','Arrow/burst visuals are presentation proxies; not paired native pixel or full core-gameplay fidelity.']}
out=root/'docs/native-browser-hou-yi-ultimate-validation.json';out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'path':str(out),'tests':counts,'files':len(paths),'proofs':len(proofs),'browserErrors':len(browser['warningsAndErrors'])}))
