"""Identify the retained design matching current owned jungle groups.

Replays bounded passive captures. Does not invoke native code, select a new
mode, infer initial registration/history, or promote a browser scheduler.
"""
from pathlib import Path
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
OUT = ROOT / 'public/reference/native-jungle-config/current-map'
OUT.mkdir(parents=True, exist_ok=True)
sha = lambda b: hashlib.sha256(b).hexdigest()
load = lambda p: json.loads(p.read_text())
q = lambda b, o=0: struct.unpack_from('<Q', b, o)[0] & 0x00ffffffffffffff
u = lambda b, o=0: struct.unpack_from('<I', b, o)[0]


def capture(name, tag):
    folder = REF / 'recovered/arthur-solo' / name
    s = load(folder / 'summary.json')
    assert s['stableUsedBytes'] and s['usedMappingsEqual'] and not s['changedRanges']
    assert not s['frameRunning48']
    # A single carrier avoids thousands of tiny published receipt files.
    files = {}
    carrier = bytearray()
    for p in sorted(folder.iterdir()):
        if p.suffix not in ['.json', '.bin', '.txt']:
            continue
        b = p.read_bytes()
        files[p.name] = dict(offset=len(carrier), length=len(b), sha256=sha(b))
        carrier.extend(b)
    for r in s['receipts']:
        p = files[r['name'] + '.bin']
        assert (p['length'], p['sha256']) == (r['length'], r['sha256'])
        if not r['name'].endswith('-end'):
            assert files[r['name'] + '-end.bin']['sha256'] == r['sha256']
    data_path = OUT / (tag + '.bin')
    manifest_path = OUT / (tag + '.json')
    data_path.write_bytes(carrier)
    manifest_path.write_text(json.dumps(dict(files=files), indent=2) + '\n')
    return s, dict(carrier=dict(url='/' + str(data_path.relative_to(ROOT / 'public')), length=len(carrier), sha256=sha(carrier)),
                   manifest=dict(url='/' + str(manifest_path.relative_to(ROOT / 'public')), sha256=sha(manifest_path.read_bytes())))


specs = [('current-map-group-actual-vtable-1029-ey', 'dispatch'),
         ('current-map-group-uid-state-1029-ez', 'ids'),
         ('current-map-group-config-headers-1029-fa', 'configuration'),
         ('current-map-group-actor-chain-1029-fc', 'actors'),
         ('current-map-group-point-poses-1029-ff', 'poses')]
summaries, captures = {}, {}
for name, tag in specs:
    summaries[tag], captures[tag] = capture(name, tag)
identity_keys = ['pid', 'bias', 'root', 'host', 'hostGeneration', 'hero', 'frame5c', 'logical80']
base = summaries['actors']
for s in summaries.values():
    assert all(s[k] == base[k] for k in identity_keys)
    assert all(s['mapGroups'][k] == base['mapGroups'][k] for k in ['map', 'expectedGeneration', 'data', 'count'])
    assert s['mapGroups']['count'] == 23
    assert [e['pointer'] for e in s['mapGroups']['entries']] == [e['pointer'] for e in base['mapGroups']['entries']]

config = summaries['configuration']['mapGroups']['configFieldHeaders']
actors = summaries['actors']['mapGroups']['actorChains']
poses = summaries['poses']['mapGroups']['ownPointPoses']
ids = summaries['ids']['mapGroups']['UIDStates']
scene_path = REF / 'recovered/native-scene-spatial-summary.json'
raw_scene_path = REF / 'recovered/native-scene-config.json'
scenes = load(scene_path)['scenes']
timer_fields = ['StartUpDelay', 'StartUpDelayRandomRange', 'SpawnInternval', 'SpawnInternvalRandomRange',
                'SpawnTimes', 'SpawnTimesRandomRange', 'InvalidTime', 'IsInvalidByGameTime',
                'StartUpPreDisplayTime', 'PreDisplayTime', 'IntervalRule']
observations = []
for index, (c, a, p, native_id) in enumerate(zip(config, actors, poses, ids)):
    assert all(row['index'] == index for row in [c, a, p, native_id])
    entry = base['mapGroups']['entries'][index]
    assert c['pointer'] == a['group'] == p['group'] == entry['pointer']
    assert c['generation'] == a['groupGeneration'] == p['groupGeneration'] == entry['generation']
    meta = bytes.fromhex(a['spawner']['metaRawHex'])
    assert (u(meta), u(meta, 8), meta[44]) == (a['spawner']['cfg'], 1, 0)
    if 'actor' in a:
        assert bytes.fromhex(a['actor']['metaRawHex']) == meta
    position = bytes.fromhex(p['position']['rawHex'])
    forward = bytes.fromhex(p['forward']['rawHex'])
    assert list(struct.unpack_from('<3i', position)) == p['position']['point']
    assert list(struct.unpack_from('<3i', forward)) == p['forward']['point']
    assert p['position']['flags'] == p['forward']['flags'] == [0, 1]
    observations.append(dict(index=index, groupPointer=entry['pointer'], groupGeneration=entry['generation'],
                             nativeComponentId=native_id['UID30'], activeRaw=native_id['active34RawByte'],
                             cfgId=u(meta), actorType=u(meta, 8), actorMetaDifficultyByte=meta[44],
                             displayDelayMs=c['displayDelay1c4'], timerRaw=c['timerRaw1dc204'],
                             positionRaw=p['position']['point'], forwardRaw=p['forward']['point'],
                             trackedActor=a.get('actor'), nativeSpawner=a['spawner']))

candidates = []
candidate_sources = []
for scene in scenes:
    groups = [m for m in scene['spawnConfigs'] if m['script'] == 'CommonSpawnGroup']
    candidate_sources.append(dict(sceneKey=scene['rootSourceKey'],
                                  groups=[dict(componentPathId=m['path_id'], sourceFileKey=m['file_key'],
                                               data=m['data'], worldPosition=m['spatial']['worldPosition']) for m in groups]))
    rows = []
    for o in observations:
        matches = []
        for m in groups:
            d = m['data']
            entries = d.get('SpawnerList', [])
            if len(entries) != 1:
                continue
            meta = entries[0]['TheActorMeta']
            if (meta['ConfigId'], meta['ActorType'], meta['Difficuty']) != (o['cfgId'], o['actorType'], o['actorMetaDifficultyByte']):
                continue
            if [d[k] for k in timer_fields] != o['timerRaw'] or d['DisplayDelayTime'] != o['displayDelayMs']:
                continue
            raw_position = [round(m['spatial']['worldPosition'][k] * 1000) for k in 'xyz']
            if raw_position != o['positionRaw']:
                continue
            matches.append(dict(componentPathId=m['path_id'], authoredUid=d['uid'], pointOrder=d['PointOrder'],
                                sourceWorldPosition=m['spatial']['worldPosition'], reproducedRawPosition=raw_position,
                                rawRoundingError=[m['spatial']['worldPosition'][k] * 1000 - o['positionRaw'][i] for i, k in enumerate('xyz')]))
        rows.append(dict(index=o['index'], matches=matches))
    candidates.append(dict(sceneKey=scene['rootSourceKey'], sourceGroupCount=len(groups),
                           uniquelyMatched=sum(len(r['matches']) == 1 for r in rows), rows=rows))
selected = [c for c in candidates if c['uniquelyMatched'] == 23]
assert len(selected) == 1 and selected[0]['sceneKey'] == '1cd66375ce632345'
selected = selected[0]
assert next(c for c in candidates if c['sceneKey'] == 'a52159d957e9f607')['uniquelyMatched'] == 11
joined = [{**o, 'source': r['matches'][0]} for o, r in zip(observations, selected['rows'])]
assert {r['nativeComponentId'] - r['source']['authoredUid'] for r in joined} == {15}
proof = dict(schemaVersion=1,
             authority='Current owned Map groups joined to retained design candidates using actual metadata,11 timer fields, display delay and independently composed world positions. Native component IDs are not used for matching.',
             sourceVersion='Retained official Android12.1.1.6 assets; current patched practice resource version separately qualified.',
             identity={k: base[k] for k in identity_keys},
             currentMap=dict(pointer=base['mapGroups']['map'], generation=base['mapGroups']['expectedGeneration'], count=23),
             captures=captures,
             sourceInputs={str(p): sha(p.read_bytes()) for p in [scene_path, raw_scene_path]},
             timerFieldOrder=timer_fields, candidateSources=candidate_sources, candidates=candidates, selectedJungleDesignKey=selected['sceneKey'], groups=joined,
             findings=['All23 observed groups uniquely match alternate1cd66375ce632345 using configuration plus physical position; only11 match primarya52159d957e9f607.',
                       'Native component IDs differ from matched authoredUIDs by15 in these observations; this is a result, not an input or a general UID-remapping algorithm.',
                       'All23 selected NativeSpawner methods are actual391d4bc with ActorMeta type1/difficulty0.19 tracked actors match their spawner metadata; four old objective lists are empty.',
                       'Actual heap vtable dispatch selects original bodies directly. Source vtable addresses alone would have misclassified these valid groups.',
                       'Selected packed point position/forward flags are0/1. Rounded authored world positions reproduce all23 observed integer positions exactly. Forward values are retained as observations; no general rotation-quantization implementation is inferred.'],
             admission=dict(observedJungleDesignCandidate=True, currentGroupMetadataAndPose=True,
                            completeMapResourceIdentity=False, initialGroupRegistrationOrder=False,
                            nativeIdRemapAlgorithm=False, monsterDifficultyZeroMeansOne=False,
                            normalBrowserScheduler=False),
             limits=['This discriminates the two retained jungle design candidates; full map/artist/resource binding and every other scene subsystem remain separate.',
                     'These sequential paired captures share one paused frame and stable Map/object generations. They are not a single atomic read or birth/death history.',
                     'The current23-entry vector is not asserted to be the initial scene vector; omitted or previously retired groups remain unclassified.',
                     'ActorMeta difficulty0 is retained literally. Current difficulty selection/config overrides need separate provider evidence.',
                     'Runtime/current stats, passive installation, body overrides, AI, availability, respawn, objective switching and normal Game integration remain separate.',
                     'Existing primary source proofs stay unchanged. The alternate configured inventory must not be silently substituted into them.'])
path = ROOT / 'public/reference/native-jungle-config/current-map-selection.json'
path.write_text(json.dumps(proof, indent=2) + '\n')
module = '// Generated current paused jungle-design join; not initial registration or a normal Game scheduler.\n'
module += 'export const NATIVE_JUNGLE_CURRENT_MAP_SOURCE = ' + json.dumps(dict(url='/reference/native-jungle-config/current-map-selection.json', sha256=sha(path.read_bytes()), sceneKey=selected['sceneKey'], normalBrowserSchedulerAdmitted=False), indent=2) + ' as const;\n'
module += 'export const NATIVE_JUNGLE_CURRENT_GROUP_JOINS = ' + json.dumps([dict(index=g['index'], componentPathId=g['source']['componentPathId'], cfgId=g['cfgId'], actorMetaDifficultyByte=g['actorMetaDifficultyByte'], positionRaw=g['positionRaw'], forwardRaw=g['forwardRaw']) for g in joined], indent=2) + ' as const;\n'
(ROOT / 'src/native-jungle-map-selection-profile.ts').write_text(module)
print(json.dumps(dict(sha256=sha(path.read_bytes()), groups=len(joined), primaryMatches=11, alternateMatches=23)))
