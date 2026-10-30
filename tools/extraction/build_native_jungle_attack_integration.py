#!/usr/bin/env python3
"""Additive ordinary jungle attack integration; never infer a production freeze."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GOLD = 'public/reference/native-entities/passive-battle-gold-integration.json'
GOLD_SHA = '176fb628ec8e4063e8812bf2b457eb0d31280d76f949d15578f9349e0e365b1b'
BASELINE = 'f6ca91ea66c91165804784d59fd5ea674634adefd485b65b3335e1ce49a974db'
MONSTER = 'public/reference/native-hud-overhead/monster-overhead-integration.json'
MONSTER_SHA = '831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7'
BATTLEFIELD = '4440cb89d091cb60b564a7de8af0e86ad0cc17361833fcae3e4c197b80317270'
ALTERNATE = 'public/reference/native-entities/jungle-alternate-integration.json'
ALTERNATE_SHA = '0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826'
LOADER = 'b1edc88e2248bfa8f16471798163e21a64f669418411fcbf1b2cd67e324aa0d5'
CHECKPOINT = 'docs/native-browser-passive-gold-validation.json'
CHECKPOINT_SHA = 'fe16192b3c04a85be37371e7283d70cd7dc3635da1e17c1fd71e61763b6bd2b9'
VERIFIER_SHA = '561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1'
REQUIRED_SOURCES = {'ordinary-actions', 'box-attacks', 'direct-attacks',
                    'projectile-attacks', 'browser-attack-runtime',
                    'function-selector', 'change-skill', 'basic-metrics'}


def digest(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()


def checked(path, expected):
    assert digest(path) == expected, ('Frozen binding changed', str(path))


def read(path, expected):
    checked(path, expected)
    return json.loads((ROOT / path).read_bytes())


def relative(path):
    p = Path(path)
    return str(p.relative_to(ROOT)) if p.is_absolute() else str(p)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--source-frozen', action='store_true')
    ap.add_argument('--game-sha256', required=True)
    ap.add_argument('--battlefield-sha256', help='Only for an explicitly frozen battlefield transition')
    ap.add_argument('--loader-sha256', help='Only for an explicitly frozen animation loader transition')
    ap.add_argument('--attack-proof', action='append', required=True, help='name=path=explicitFrozenSHA')
    ap.add_argument('--helper', action='append', required=True, help='role=path')
    ap.add_argument('--helper-sha256', action='append', required=True, help='role=explicitFrozenSHA')
    ap.add_argument('--profile-binding', action='append', default=[], help='role=SOURCE_CONSTANT')
    args = ap.parse_args()
    assert args.source_frozen, 'Explicit parent production source freeze is required'
    gold = read(GOLD, GOLD_SHA)
    checked(gold['generator']['path'], gold['generator']['sha256'])
    baseline = next(r for r in gold['implementation'] if r['path'] == 'src/game.ts')
    assert baseline == dict(role='game', path='src/game.ts', sha256=BASELINE)
    assert gold['testChainVerifier']['sha256'] == VERIFIER_SHA
    checked(gold['testChainVerifier']['path'], VERIFIER_SHA)

    dependencies = [dict(name='historicalGold', path=GOLD, sha256=GOLD_SHA)]
    source_documents = []
    for item in args.attack_proof:
        name, path, expected = item.split('=', 2)
        assert name not in {r['name'] for r in dependencies}, ('Duplicate proof role', name)
        source_documents.append((path, read(path, expected)))
        dependencies.append(dict(name=name, path=path, sha256=expected))
    assert REQUIRED_SOURCES <= {r['name'] for r in dependencies}, 'All selected attack source families must be pinned'
    historical_dependencies = []
    for row in gold['dependencies']:
        doc = read(row['path'], row['sha256'])
        historical_dependencies.append(row)
        if row['name'].startswith('historical'):
            checked(doc['generator']['path'], doc['generator']['sha256'])
    for row in gold['historicalDependenciesUnchanged']:
        checked(row['path'], row['sha256'])

    # Copy the sealed predecessor's unchanged collections verbatim. A changed
    # battlefield is admitted only by a separate explicit predecessor below.
    inherited_keys = ['historicalDependenciesUnchanged', 'xpImplementationsUnchanged',
                      'rewardImplementationsUnchanged', 'previousCampImplementationsUnchanged',
                      'preservedHistoricalBindings', 'sourceCampBindingsUnchanged',
                      'xpFixtureHelpersUnchanged', 'historicalCheckpointsUnchanged',
                      'historicalXpValidation']
    inherited = {key: gold[key] for key in inherited_keys}
    unchanged = [r for r in gold['implementation'] if r['path'] != 'src/game.ts']
    for key in ['xpImplementationsUnchanged', 'rewardImplementationsUnchanged',
                'previousCampImplementationsUnchanged', 'xpFixtureHelpersUnchanged',
                'historicalCheckpointsUnchanged']:
        unchanged.extend(gold[key])
    for rows in gold['sourceCampBindingsUnchanged'].values():
        unchanged.extend(rows)
    checked(gold['historicalXpValidation']['path'], gold['historicalXpValidation']['sha256'])
    unchanged.extend(gold['historicalXpValidation']['browserArtifactsUnchanged'])
    for row in unchanged:
        checked(row['path'], row['sha256'])
    for binding in gold['preservedHistoricalBindings']:
        old = read(binding['proofPath'], binding['proofSha256'])
        assert [r for r in old[binding['collection']] if r['path'] == binding['historical']['path']] == [binding['historical']]
        terminal = binding['terminal']
        if terminal['path'] == 'src/native-battlefield.ts' and args.battlefield_sha256:
            assert terminal['sha256'] == BATTLEFIELD
        elif terminal['path'] == 'src/native-jungle.ts' and args.loader_sha256:
            assert terminal['sha256'] == LOADER
        else:
            checked(terminal['path'], terminal['sha256'])

    roles = {'game': 'src/game.ts'}
    if args.battlefield_sha256:
        roles['battlefield'] = 'src/native-battlefield.ts'
    if args.loader_sha256:
        roles['loader'] = 'src/native-jungle.ts'
    for item in args.helper:
        role, path = item.split('=', 1)
        assert role not in roles and path not in roles.values(), ('Duplicate implementation', role)
        roles[role] = path
    assert 'src/browser-jungle-gameplay.ts' in roles.values(), 'Bind the actual production orchestration module'
    frozen = dict(item.split('=', 1) for item in args.helper_sha256)
    assert len(frozen) == len(args.helper_sha256), 'Duplicate frozen helper role'
    assert set(frozen) == set(roles) - {'game', 'battlefield', 'loader'}
    implementation = [dict(role=role, path=path, sha256=digest(path)) for role, path in roles.items()]
    for row in implementation:
        expected = {'game': args.game_sha256, 'battlefield': args.battlefield_sha256,
                    'loader': args.loader_sha256}.get(row['role']) or frozen[row['role']]
        checked(row['path'], expected)
    game = implementation[0]
    assert game['sha256'] != BASELINE
    supersessions = [dict(path='src/game.ts', historical=[dict(proofPath=GOLD,
        proofSha256=GOLD_SHA, collection='implementation', role='game', sha256=BASELINE)],
        current=game, reason='Parent-reviewed ordinary camp combat orchestration replaces the generic monster attack policy.')]
    if args.battlefield_sha256:
        monster = read(MONSTER, MONSTER_SHA)
        previous = next(r for r in monster['implementation'] if r['path'] == 'src/native-battlefield.ts')
        assert previous == dict(role='battlefield', path='src/native-battlefield.ts', sha256=BATTLEFIELD)
        current = next(r for r in implementation if r['role'] == 'battlefield')
        assert current['sha256'] != BATTLEFIELD
        supersessions.append(dict(path=current['path'], historical=[dict(proofPath=MONSTER,
            proofSha256=MONSTER_SHA, collection='implementation', role='battlefield', sha256=BATTLEFIELD)],
            current=current, reason='Explicitly frozen ordinary monster attack projectile presentation transition.'))
    if args.loader_sha256:
        histories = []
        for path, expected, collection in [(ALTERNATE, ALTERNATE_SHA, 'implementation'),
                                           (MONSTER, MONSTER_SHA, 'historicalConsumersUnchanged')]:
            prior = read(path, expected)
            previous = next(r for r in prior[collection] if r['path'] == 'src/native-jungle.ts')
            assert previous == dict(role='loader', path='src/native-jungle.ts', sha256=LOADER)
            histories.append(dict(proofPath=path, proofSha256=expected, collection=collection,
                                  role='loader', sha256=LOADER))
        current = next(r for r in implementation if r['role'] == 'loader')
        assert current['sha256'] != LOADER
        supersessions.append(dict(path=current['path'], historical=histories, current=current,
            reason='Explicit empty animation on a changed attack sequence cancels the old clip before ordinary Idle/Run selection.'))

    source_artifacts = []
    source_dependencies = []
    for proof_path, doc in source_documents:
        rows = doc.get('dependencies', [])
        if isinstance(rows, dict):
            rows = list(rows.values())
        for row in rows:
            path = row.get('path') or ('public' + row['url'])
            checked(path, row['sha256'])
            source_dependencies.append(dict(proofPath=proof_path, path=path, sha256=row['sha256']))
        for collection in ['implementation', 'artifacts']:
            for row in doc.get(collection, []):
                if not isinstance(row, dict) or not {'path', 'sha256'} <= row.keys():
                    continue
                path = relative(row['path'])
                checked(path, row['sha256'])
                source_artifacts.append(dict(proofPath=proof_path, collection=collection,
                                             path=path, sha256=row['sha256']))
    profile_bindings = []
    for item in args.profile_binding:
        role, constant = item.split('=', 1)
        path = roles[role]
        match = re.search(r'export const ' + re.escape(constant) + r'\s*=\s*(.*?) as const;', (ROOT / path).read_text(), re.S)
        assert match, ('Missing source constant', constant)
        source = json.loads(match.group(1))
        source_path = source.get('url') or source['path']
        if source_path.startswith('/'):
            source_path = 'public' + source_path
        assert any(r['path'] == source_path and r['sha256'] == source['sha256']
                   for r in dependencies + source_dependencies)
        profile_bindings.append(dict(path=path, sha256=digest(path), constant=constant, source=source))

    checkpoint = read(CHECKPOINT, CHECKPOINT_SHA)
    assert checkpoint['tests']['counts']['tests'] == checkpoint['tests']['counts']['pass'] == 2319
    assert next(r for r in checkpoint['implementation'] if r['path'] == 'src/game.ts')['sha256'] == BASELINE
    recorded = []
    for collection in ['proofs', 'implementation', 'verificationImplementation', 'fixtureSourceBindings', 'browserArtifacts']:
        recorded.extend(dict(collection=collection, **row) for row in checkpoint[collection])
    recorded.append(dict(collection='fixtureBundle', **checkpoint['fixtureBundle']))
    for row in checkpoint['browserArtifacts']:
        checked(row['path'], row['sha256'])
    proof = dict(schemaVersion=1, sourceVersion='12.1.1.6',
        authority='Additive ordinary jungle combat production snapshot; source kernels and browser orchestration policies remain distinct.',
        dependencies=dependencies, goldDependenciesUnchanged=historical_dependencies,
        **inherited, goldImplementationsUnchanged=[r for r in gold['implementation'] if r['path'] != 'src/game.ts'],
        historicalGoldValidation=dict(path=CHECKPOINT, sha256=CHECKPOINT_SHA,
            counts=dict(tests=2319, **{'pass': 2319}), recordedBindings=recorded,
            browserArtifactsUnchanged=checkpoint['browserArtifacts'],
            scope='Historical completed GOLD validation; old Game, test producers and compiled fixture are recorded versions, not new attack implementations.'),
        implementation=implementation, sourceArtifactsUnchanged=source_artifacts,
        sourceDependenciesUnchanged=source_dependencies,
        profileBindings=profile_bindings, supersessions=supersessions,
        testChainVerifier=gold['testChainVerifier'],
        admission=dict(historicalProofsRewritten=False, productionImplementationSnapshot=True,
            selectedOrdinaryRoots=14, configuredOrdinaryCampMembers=20,
            fullNativeAiSchedulerInstalled=False, observedNativeAcceptedRootRateInstalled=False,
            fullNativeHurtPipelineInstalled=False, nativeProjectileRenderingParity=False),
        limits=['Production attack composition and its browser adapters are pinned separately from original source execution fixtures.',
            'Recorded GOLD2319, XP2289, reward2262 and camp2228 checkpoints remain immutable historical results.',
            'Prepared source helper admissions do not turn caller adapters into observed native state.',
            'Frozen integration-chain.mjs remains unchanged; only explicit new predecessor edges are admitted.',
            'Future implementation changes require a new immutable addendum.'],
        generator=dict(path=str(Path(__file__).relative_to(ROOT)), sha256=digest(Path(__file__))))
    # Re-bracket every current binding before publishing a seal.
    for row in implementation + dependencies + historical_dependencies + unchanged + source_artifacts + source_dependencies:
        checked(row['path'], row['sha256'])
    checked(CHECKPOINT, CHECKPOINT_SHA)
    checked(gold['testChainVerifier']['path'], VERIFIER_SHA)
    content = (json.dumps(proof, indent=2) + '\n').encode()
    out = ROOT / 'public/reference/native-jungle-combat/jungle-attack-integration.json'
    if out.exists():
        assert out.read_bytes() == content, 'Immutable attack integration differs; create a new addendum'
    else:
        out.write_bytes(content)
    print(json.dumps(dict(path=str(out), sha256=hashlib.sha256(content).hexdigest(), implementations=len(implementation))))


if __name__ == '__main__':
    main()
