"""Add alternate-design configured inputs without rewriting primary evidence."""
from pathlib import Path
import hashlib
import json
import struct
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()
load = lambda p: json.loads(p.read_text())
f32 = lambda v: struct.unpack('<f', struct.pack('<f', v))[0]
folder = ROOT / 'public/reference/native-jungle-config/alternate'
folder.mkdir(parents=True, exist_ok=True)
source_paths = {
    'primary': ROOT / 'public/reference/native-jungle-config/configured-actors.json',
    'behaviorInputs': ROOT / 'public/reference/native-jungle-combat/alternate/behaviors.json',
    'currentMap': ROOT / 'public/reference/native-jungle-config/current-map-selection.json',
    'shapeFactory': ROOT / 'public/reference/native-combat/actorinfo-shape-installer.json',
    'monsterStage': ROOT / 'public/reference/native-combat/monster-actorinfo-shape-stage.json',
    'targetConsumer': ROOT / 'public/reference/native-combat/basic-attack-destination.json',
    'renderConsumer': ROOT / 'public/reference/native-jungle-config/render-inputs.json',
    'categoryConsumer': ROOT / 'public/reference/native-entities/jungle-hou-yi-16930-eligibility.json',
}
if not source_paths['categoryConsumer'].exists():
    # Use the exact source URL exported by the existing category module.
    import re
    text = (ROOT / 'src/native-jungle-hou-yi-16930-profile.ts').read_text()
    url = re.search(r'"url"\s*:\s*"([^"]+)"', text)[1]
    source_paths['categoryConsumer'] = ROOT / 'public' / url.lstrip('/')
base = load(source_paths['primary'])
actors = load(source_paths['behaviorInputs'])['actors']
table = load(REF / 'recovered/entity-tdr-rows.json')['ResMonsterCfgInfo']
source = (REF / 'volume-0' / (table['sourceKey'] + '.bin')).read_bytes()
assert sha(source) == table['sourceSha256'] == base['monsterTable']['sha256']
indices = {(r['iCfgID'], r['iDifficultyLevel']): (i, r) for i, r in enumerate(table['rows'])}
fields = list(next(iter(base['profiles'].values()))['raw'])
profiles, targets, rendering, categories = {}, {}, {}, []
for key, a in actors.items():
    index, r = indices[a['cfgId'], a['difficulty']]
    raw = source[152 + index * 624:152 + (index + 1) * 624]
    assert struct.unpack_from('<ii', raw) == (a['cfgId'], a['difficulty'])
    assert all(r[k] == a['sourceTableRow'][k] for k in fields)
    assert str(r['dwDynamicPropertyCfg']) in base['dynamicTable']['rows']
    path = folder / ('monster-' + key.replace(':', '-') + '.bin')
    path.write_bytes(raw)
    shape = None
    if a['resolved']:
        xml = (ROOT / 'public' / a['actorInfoUrl'].lstrip('/')).read_bytes()
        assert sha(xml) == a['actorInfoSha256']
        x = ET.fromstring(xml)
        center = [int(x.findtext('iCollisionCenter/' + c)) for c in 'xyz']
        size = [int(x.findtext('iCollisionSize/' + c)) for c in 'xyz']
        assert int(x.findtext('collisionType')) == 2 and center == [0, 200, 0] and size[0] in [500, 600]
        shape = dict(typeRaw=2, centerRaw=center, sizeRaw=size, browserRadiusRaw=size[0],
                     actorInfoUrl=a['actorInfoUrl'], actorInfoSha256=a['actorInfoSha256'],
                     effectiveCurrentNativeShapeAdmitted=False)
        targets[key] = dict(collisionSizeXRaw=size[0], bulletHeightRaw=int(x.findtext('iBulletHeight')))
        configs = x.findall('./TransConfigs/Item')
        config = configs[1] if len(configs) > 1 else None
        scale = f32(float(config.findtext('Scale'))) if config is not None else 1.0
        offsets = {c: f32(float(config.findtext('Offset/' + c))) if config is not None else 0.0 for c in 'xyz'}
        assert scale > 0 and not any(offsets.values())
        height = int(x.findtext('hudHeight'))
        rendering[key] = dict(battleScaleNativeFloat32=scale, battleOffset=offsets,
                              hudHeightRaw=height, hudHeightWorld=f32(f32(height) * struct.unpack('<f', struct.pack('<I', 0x3a83126f))[0]))
    grade, monster_type, soldier = raw[204:207]
    assert (grade, monster_type) == (3, 2)
    categories.append(dict(key=key, cfgId=a['cfgId'], difficulty=a['difficulty'], actorTypeRaw=1,
                           monsterGradeRaw=grade, monsterTypeRaw=monster_type, soldierTypeRaw=soldier,
                           bossRaw=r['bIsBoss'], flightCategoryRejected=True, burstCategoryRejected=False,
                           controlAggregateEligible=False))
    profiles[key] = dict(cfgId=a['cfgId'], difficulty=a['difficulty'], localizedName=a['sourceTableRow']['strIdName'].get('text'),
                         sourceRowIndex=index, sourceRowOffset=152 + index * 624,
                         sourceRowUrl='/' + str(path.relative_to(ROOT / 'public')), sourceRowSha256=sha(raw),
                         actorInfoKey=a['actorInfoKey'], logicalActorInfoPath=a['logicalActorInfoPath'],
                         raw={k: r[k] for k in fields}, skillIds=a['skillIds'], passiveSkillIds=a['passiveSkillIds'], configuredShape=shape)
    if key in base['profiles']:
        old = base['profiles'][key]
        assert old['raw'] == profiles[key]['raw'] and old['actorInfoKey'] == a['actorInfoKey']
        assert old['configuredShape'] is None if shape is None else old['configuredShape']['sizeRaw'] == shape['sizeRaw']
assert len(profiles) == 27 and len(targets) == len(rendering) == 26
proof = dict(schemaVersion=1,
             authority='Exact alternate-design configured Monster rows and ActorInfo inputs, reusing recovered generic consumers. No current mode/difficulty/override or full scheduler admission.',
             sourceVersion='Official Android12.1.1.6/revision5193994 assets',
             dependencies={k: dict(url='/' + str(p.relative_to(ROOT / 'public')), sha256=sha(p.read_bytes())) for k, p in source_paths.items()},
             monsterTable=base['monsterTable'], profiles=profiles, targetInputs=targets, renderInputs=rendering, categoryRows=categories,
             growthDependency=dict(url='/reference/native-jungle-config/configured-actors.json', sha256=sha(source_paths['primary'].read_bytes()),
                                   ids=sorted({p['raw']['dwDynamicPropertyCfg'] for p in profiles.values()})),
             limits=['Difficulty1 is an explicit configured identity; ActorMeta0/current difficulty resolution remains separate.',
                     'Selected source groups/whole fresh lifecycle, current stats/modifiers/HP, installed shape overrides and AI remain separate.',
                     'Literal16410 remains unresolved;164101 is a distinct source record and is never used as a suffix repair.',
                     'Model slot/particle/property/lighting fidelity remains qualified by the separate asset proof.',
                     'Primary data/proofs remain unchanged; common keys were checked for identical source row and ActorInfo identity.'])
path = folder / 'configured-actors.json'
path.write_text(json.dumps(proof, indent=2, ensure_ascii=False) + '\n')
module = '// Generated alternate configured inputs; current providers/overrides remain separate.\n'
module += 'export const NATIVE_JUNGLE_ALTERNATE_CONFIGURED_SOURCE = ' + json.dumps(dict(url='/' + str(path.relative_to(ROOT / 'public')), sha256=sha(path.read_bytes())), indent=2) + ' as const;\n'
for name, data in [('ACTORS', profiles), ('TARGET_INPUTS', targets), ('RENDER_INPUTS', rendering), ('CATEGORY_ROWS', categories)]:
    module += 'export const NATIVE_JUNGLE_ALTERNATE_' + name + ' = ' + json.dumps(data, indent=2, ensure_ascii=False) + ' as const;\n'
(ROOT / 'src/native-jungle-alternate-configured-profile.ts').write_text(module)
print(json.dumps(dict(sha256=sha(path.read_bytes()), actors=len(profiles), shapes=len(targets))))
