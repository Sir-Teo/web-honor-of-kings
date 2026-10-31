"""Append one explicit Game successor without rewriting historical evidence."""
from pathlib import Path
import gzip
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
def binding(role, path):
    return dict(role=role, path=path, sha256=sha((ROOT / path).read_bytes()))

old_path = 'public/reference/native-jungle-combat/jungle-attack-integration.json'
old_bytes = (ROOT / old_path).read_bytes()
assert sha(old_bytes) == 'cd05b5f4a55fef165cfa6919ef9011e5ee2f09a69e41ef837a9139f7eaaa1a6d'
old = json.loads(old_bytes)
previous = next(r for r in old['implementation'] if r['path'] == 'src/game.ts')
historical_path = 'test-fixtures/game-before-mana-1031.ts.gz'
assert sha(gzip.decompress((ROOT / historical_path).read_bytes())) == previous['sha256']
current = binding('game', 'src/game.ts')
assert current['sha256'] != previous['sha256']
profile_bytes = (ROOT / 'src/browser-mana-regeneration-profile.ts').read_bytes()
profile = json.loads(profile_bytes.decode().split(' = ', 1)[1].split(' as const;', 1)[0])
proof = binding('sourceProof', 'public/reference/native-combat/mana-regeneration.json')
assert profile['proofSha256'] == proof['sha256']
doc = dict(schemaVersion=1, scope='Configured ordinary Magic mana regeneration only; native fountain and full energy controllers remain unfinished.',
           dependencies=[dict(path=old_path, sha256=sha(old_bytes)), proof],
           implementation=[current, binding('helper', 'src/native-mana-regeneration.ts'),
                           binding('profile', 'src/browser-mana-regeneration-profile.ts')],
           supersessions=[dict(path='src/game.ts', historical=[dict(proofPath=old_path,
               proofSha256=sha(old_bytes), collection='implementation', role=previous['role'], sha256=previous['sha256'])], current=current)],
           historicalSourceSnapshot=dict(**binding('historicalGame', historical_path), decompressedSha256=previous['sha256']),
           generator=binding('generator', 'tools/reference/build_mana_regeneration_integration.py'),
           policies=dict(resourceClass='source-configured Magic0; NoEnergy1 excluded', initialRemainingMs=0,
                         intervalMs=1000, modifiers='neutral Property32 terms', forbidRecoveryCount=0,
                         phase='Actor after ordinary HP regeneration', lifecycle='retained resource clock through death and respawn',
                         setter='integer current/max mana bridge; ordinary clamp; hooks unported'),
           limits=['Source proof contains offline original ARM64 fixtures, not a live native mana capture.',
                   'Historical source proofs and checkpoints retain their original bytes and scope.',
                   'Fountain, Recovery utility, equipment/buff modifiers and full energy Forbid consumers remain separate work.'])
out = ROOT / 'public/reference/native-combat/mana-regeneration-integration.json'
content = (json.dumps(doc, indent=2) + '\n').encode()
if out.exists():
    assert out.read_bytes() == content, 'Integration seal changed; create a new successor'
else:
    out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)), sha256=sha(content))))
