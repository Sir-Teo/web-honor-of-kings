"""Configured PVP16 Recovery selection; no live skill-slot observation.

The map's extra-skill fields supersede using a Hero's default skill90000 as
the browser profile. This records source inputs; actual installation/remap
callbacks remain separate from those fields.
"""
from pathlib import Path
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
sha = lambda b: hashlib.sha256(b).hexdigest()

policy_path = ROOT / 'public/reference/native-camera/level-table-policy.json'
policy_bytes = policy_path.read_bytes()
policy = json.loads(policy_bytes)
decoded_path = REF / 'recovered/camera-pvp-decoded.json'
decoded_bytes = decoded_path.read_bytes()
decoded = json.loads(decoded_bytes)['ResAcntBattleLevelInfo']
source = (REF / 'volume-0' / (decoded['sourceKey'] + '.bin')).read_bytes()
resident = (REF / 'android-runtime/camera-table-4-resident.bin').read_bytes()
assert source == resident
assert sha(source) == decoded['sourceSha256'] == policy['namedTables']['4']['sourceSha256']
assert decoded['recordSize'] == 1048

layout_path = REF / 'recovered/camera-pvp-decode-layout.json'
layout_bytes = layout_path.read_bytes()
layout = json.loads(layout_bytes)
gameplay = next(l for l in layout['dependentLayouts'] if l['name'] == 'ResDT_LevelGamePlayInfo')
assert gameplay['typeDefinitionIndex'] == 13426 and gameplay['size'] == 360
outer = next(l for l in policy['fieldOffsetProof'] if l['type'] == 'ResAcntBattleLevelInfo')
outer_field = next(f for f in outer['fields'] if f['name'] == 'stLevelGamePlayInfo')
assert outer_field['rawOffset'] == 688 and outer_field['registeredOffset'] == 696
offset_path = REF / 'recovered/minion-level-gameplay-offsets-proof.json'
offset_bytes = offset_path.read_bytes()
offset_proof = json.loads(offset_bytes)
offset_capture = next(r for r in offset_proof if r['name'] == 'minion-level-gameplay-offsets')
raw_offsets = bytes.fromhex(offset_capture['bytes'])
assert sha(raw_offsets) == offset_capture['sha256']
offsets = struct.unpack('<73i', raw_offsets)
metadata = (REF / 'recovered/global-metadata-o0.dat').read_bytes()
type_offset = struct.unpack_from('<I', metadata, 160)[0]
type_row = struct.unpack_from('<8I8i8H2I', metadata, type_offset + 13426 * 88)
assert type_row[8] == 70826 and type_row[18] == 73
for f in gameplay['fields']:
    assert offsets[f['metadataFieldIndex'] - type_row[8]] == f['offset'] + 8
fields = {f['name']: f for f in gameplay['fields']}
assert fields['bExtraSkillLogicSlot']['offset'] == 5
assert fields['iExtraSkillId']['offset'] == 144
assert fields['iExtraSkill2Id']['offset'] == 148
assert fields['bExtraSkill2LogicSlot']['offset'] == 168

def row(ident):
    index = next(i for i, r in enumerate(decoded['rows']) if r['dwMapId'] == ident)
    r = decoded['rows'][index]
    start = 152 + index * decoded['recordSize']
    raw = source[start:start + decoded['recordSize']]
    assert struct.unpack_from('<I', raw)[0] == ident
    cfg = r['stLevelGamePlayInfo']
    values = {}
    for name, fmt in [('bExtraSkillLogicSlot', 'B'), ('iExtraSkillId', 'i'),
                      ('bExtraSkill2LogicSlot', 'B'), ('iExtraSkill2Id', 'i')]:
        value = struct.unpack_from('<' + fmt, raw, outer_field['rawOffset'] + fields[name]['offset'])[0]
        assert value == cfg[name]
        values[name] = value
    return dict(mapId=ident, sourceRowIndex=index, sourceByteOffset=start, rowSha256=sha(raw),
                rawBytesHex=raw.hex(), designFileName=r['stLevelCommonInfo']['strIdDesignFileName']['text'],
                artistFileName=r['stLevelCommonInfo']['strIdArtistFileName']['text'], values=values)

maps = [row(r['mapId']) for r in policy['matchingMapRows']]
assert len(maps) == 27 and any(r['mapId'] == 20011 for r in maps)
assert all(r['values'] == dict(bExtraSkillLogicSlot=5, iExtraSkillId=90003,
                             bExtraSkill2LogicSlot=7, iExtraSkill2Id=90005) for r in maps)
control = row(20002)
assert control['values']['iExtraSkillId'] == 90000
recovery_path = ROOT / 'public/reference/native-combat/recovery-source.json'
recovery_bytes = recovery_path.read_bytes()
recovery = json.loads(recovery_bytes)
skills = {r['skillId']: r for r in recovery['roots']}
assert skills[90003]['configuredCooldownMs'] == 60000
assert skills[90000]['configuredCooldownMs'] == 30000
proof = dict(schemaVersion=1, authority='Exact configured source map fields, full retained resident-table equality, and registered field offsets. No actual active slot read.',
             dependencies=[dict(path=str(policy_path.relative_to(ROOT)), sha256=sha(policy_bytes)),
                           dict(path=str(recovery_path.relative_to(ROOT)), sha256=sha(recovery_bytes))],
             inputs=[dict(path=str(p), sha256=sha(p.read_bytes())) for p in [decoded_path, layout_path, offset_path]],
             sourceTable=dict(tableId=4, key=decoded['sourceKey'], sha256=sha(source),
                              recordSize=1048, recordCount=decoded['recordCount'], fullResidentEquality=True),
             fields=dict(gameplay=outer_field, nestedTypeId=13426,
                         nestedRegisteredOffsets=offset_capture,
                         selected=[dict(**fields[n], registeredOffset=offsets[fields[n]['metadataFieldIndex']-70826])
                                   for n in ['bExtraSkillLogicSlot','iExtraSkillId','bExtraSkill2LogicSlot','iExtraSkill2Id']]),
             matchingPvp16Maps=maps, distinctMapControl=control,
             ordinaryPvp16=dict(skillId=90003, logicSlot=5, configuredCooldownMs=60000,
                                rootProgramKey=skills[90003]['rootProgramKey'], selfCombineId=90019),
             heroDefault=dict(skillId=90000, configuredCooldownMs=30000,
                              qualification='Hero slot5 is the default; the PVP16 map independently supplies90003 in extra logic slot5.'),
             limits=['This establishes configured source selection inputs for all27 exact PVP16 scene-family rows, including prepared Map20011. It is not an observed current SkillSlot or proof of every native installation callback.',
                     'Extra-slot initialization, overrides/server customization, cooldown start/haste/reset and subsequent slot replacements remain separate consumers.',
                     'Do not infer that every map selects90003: authenticated map20002 configures90000.',
                     'Configured cooldown60000 is not actual elapsed cooldown observation. Recovery effect timing/amounts have their own evidence.'],
             generator=dict(path='tools/extraction/build_native_recovery_selection.py', sha256=sha(Path(__file__).read_bytes())))
out = ROOT / 'public/reference/native-combat/recovery-selection.json'
raw = (json.dumps(proof, indent=2) + '\n').encode()
out.write_bytes(raw)
profile = dict(proofUrl='/reference/native-combat/recovery-selection.json', proofSha256=sha(raw),
               configuredMapIds=[r['mapId'] for r in maps], **proof['ordinaryPvp16'])
module = ROOT / 'src/native-recovery-selection.ts'
module.write_text('// Generated by tools/extraction/build_native_recovery_selection.py. Configured source fields, not an active-slot observation.\n'
                  + 'export const NATIVE_RECOVERY_SELECTION_PROFILE = ' + json.dumps(profile, indent=2) + ' as const;\n'
                  + "export function nativeRecoverySelectionForPvp16Prepared(mapId:number,admission:{actualListedPvp16MapAndUnchangedExtraFields:true;noSlotOverrideOrRemap:true}){\n"
                  + " if(admission.actualListedPvp16MapAndUnchangedExtraFields!==true||admission.noSlotOverrideOrRemap!==true||!Number.isInteger(mapId)||!(NATIVE_RECOVERY_SELECTION_PROFILE.configuredMapIds as readonly number[]).includes(mapId))throw new RangeError('Listed configured PVP16 map and unchanged extra-slot inputs required');\n"
                  + ' return {skillId:NATIVE_RECOVERY_SELECTION_PROFILE.skillId,logicSlot:NATIVE_RECOVERY_SELECTION_PROFILE.logicSlot,configuredCooldownMs:NATIVE_RECOVERY_SELECTION_PROFILE.configuredCooldownMs,rootProgramKey:NATIVE_RECOVERY_SELECTION_PROFILE.rootProgramKey,selfCombineId:NATIVE_RECOVERY_SELECTION_PROFILE.selfCombineId};\n}\n')
print(json.dumps(dict(path=str(out.relative_to(ROOT)), sha256=sha(raw), maps=len(maps), selected=proof['ordinaryPvp16'])))
