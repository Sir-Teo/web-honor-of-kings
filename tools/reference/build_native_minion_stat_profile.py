"""Export named/resident-verified source baselines; no guessed combat units."""
import hashlib
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')

def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def main():
    decoded = json.loads((REF / 'recovered/entity-tdr-rows.json').read_text())['ResMonsterCfgInfo']
    layout = json.loads((REF / 'recovered/entity-tdr-layouts.json').read_text())['layouts'][0]
    offsets_path = REF / 'android-runtime/field-offsets/minion-monster-fieldoffsets.bin'
    offsets = struct.unpack('<128i', offsets_path.read_bytes())
    assert all(offsets[i + 4] == f['offset'] + 8 for i, f in enumerate(layout['fields']))
    source = REF / 'volume-0/03ce4d2871099f4d.bin'
    resident = REF / 'android-runtime/field-offsets/minion-table74-resident.bin'
    assert source.read_bytes() == resident.read_bytes()
    rows = {(r['iCfgID'], r['iDifficultyLevel']): (i, r) for i, r in enumerate(decoded['rows'])}
    wave = json.loads((ROOT / 'public/reference/native-entities/wave-profile.json').read_text())['units']
    names = ['iLevel', 'iBaseHP', 'iBaseHPAdd', 'iBaseATT', 'iBaseINT', 'iBaseDEF', 'iBaseRES', 'iBaseSpeed', 'iSightR', 'iPursuitR', 'iPursuitE', 'bAtkSpeedType', 'bSoldierType', 'bSecondarySoldierType', 'iDynamicInfoType', 'dwDynamicPropertyCfg', 'dwRewardDynamicPropertyCfg', 'wStartingGoldCoinInBattle', 'iSoulExp', 'dwMoveStandardSpeed']
    units = {}
    for key in sorted(wave):
        cfg, difficulty = map(int, key.split(':'))
        index, row = rows[cfg, difficulty]
        units[key] = {'sourceRowIndex': index, 'cfgId': cfg, 'difficulty': difficulty, 'raw': {n: row[n] for n in names}, 'skillIds': list(struct.unpack('<10I', bytes.fromhex(row['SkillIDs_bytes']['hex']))), 'passiveSkillIds': list(struct.unpack('<10I', bytes.fromhex(row['PassiveSkillID_bytes']['hex'])))}
    dynamic_source = REF / 'volume-0/49b9dd387b5b765b.bin'
    dynamic_resident = REF / 'android-runtime/field-offsets/minion-table86-resident.bin'
    assert dynamic_source.read_bytes() == dynamic_resident.read_bytes()
    dynamic_offsets = struct.unpack('<20i', (REF / 'android-runtime/field-offsets/minion-dynamic-offsets.bin').read_bytes())
    dynamic_names = ['dwID','bVarType','dwVarPara1','dwVarPara2','iHP','iAD','iAP','iDef','iRes','iAtkSpdAdd','iSoulExp','iReviveTime','iDeadControlHeroReviveTime','iReviveTimeHeroLevelPart','iDamage','wGoldCoinInBattleIncreaseRate','bGoldCoinInBattleAutoIncreaseValue','iMoveSpeed','iRewardScore','bManualSet']
    dynamic_types = ['I','B','I','I','i','i','i','i','i','i','i','i','i','i','i','H','B','i','i','B']
    dynamic_bytes = dynamic_source.read_bytes()
    count, stride = struct.unpack_from('<I', dynamic_bytes, 24)[0], 76
    assert len(dynamic_bytes) == 152 + count * stride
    wanted = {u['raw']['dwDynamicPropertyCfg'] for u in units.values()}
    growth = []
    for index in range(count):
        start = 152 + index * stride
        row = {n: struct.unpack_from('<' + t, dynamic_bytes, start + o - 8)[0] for n,t,o in zip(dynamic_names,dynamic_types,dynamic_offsets)}
        if row['dwID'] in wanted:
            growth.append({'sourceRowIndex': index, **row})
    result = {'schemaVersion': 1, 'sourceVersion': 'official Android APK 12.1.1.6', 'authority': 'Named monsterDatabin table74, all124 instance registered offsets, whole resident/source equality. Named battleDynamicPropertyDB table86, registered offsets, whole equality. Raw source baselines only.', 'source': {'key': source.stem, 'sha256': sha(source), 'recordSize': 624, 'recordCount': 2807, 'registeredOffsetsSha256': sha(offsets_path), 'nativeLoaderRva': '0x53f6cbc'}, 'fieldOffsets': {f['name']: f['offset'] for f in layout['fields'] if f['name'] in names}, 'nativeBuilder': {'module': 'libGameCore', 'rva': '0x2a1c060', 'sourceToActorStaticData': {'iBaseHP': '0x20', 'iBaseATT': '0x50', 'iBaseINT': '0x58', 'iBaseDEF': '0x60', 'iBaseRES': '0x68', 'iBaseSpeed': '0x14', 'dwDynamicPropertyCfg': '0x98'}, 'overrideRva': '0x2a1cf6c', 'overrideScope': 'Non-null result replaces HP/ATT/INT/DEF/RES; speed remains source row.'}, 'units': units, 'dynamicProperty': {'sourceKey': dynamic_source.stem, 'sha256': sha(dynamic_source), 'nativeTableId': 86, 'nativeLoaderRva': '0x53ef4d0', 'recordSize': 76, 'recordCount': count, 'typeDefinitionIndex': 13551, 'fieldOffsets': dict(zip(dynamic_names,[o-8 for o in dynamic_offsets])), 'selectedRows': growth}, 'limits': ['Raw source values are not automatically final spawn values: override branch and runtime growth application remain to be traced.', 'Dynamic rows retain all raw coefficients/thresholds; time units, selection/interpolation, normalization divisor, and application lifecycle are not inferred.', 'Source skill IDs are exact; attack range, cadence, and damage program semantics are not yet proved.', 'Speed raw→ActorStaticData+14 is proved; initial property notification to PlayerMovement and clock bridge remain separate open evidence.']}
    skills = json.loads((REF / 'recovered/tdr-decoded-candidates.json').read_text())['ResSkillCfgInfo']
    wanted_skills = {s for u in units.values() for s in u['skillIds'] if s}
    skill_fields = ['iCfgID', 'bSkillType', 'iMaxAttackDistance', 'iGreaterAttackDistance', 'iFixedDistance', 'iGuideDistance', 'iMaxSearchDistance', 'iMaxChaseDistance', 'iCoolDown', 'iCoolDownGrowth', 'iCoolDownGrowthWithLevel', 'bAtkSpeedNoInfluenceCD']
    selected_skills = [{'sourceRowIndex': i, **{k: r[k] for k in skill_fields}, 'sourceProgram': r['strIdPrefab']} for i,r in enumerate(skills['rows']) if r['iCfgID'] in wanted_skills]
    result['attackSkillRows'] = {'sourceKey': skills['sourceKey'], 'sha256': skills['sourceSha256'], 'recordSize': skills['recordSize'], 'rows': selected_skills, 'missingIds': sorted(wanted_skills - {r['iCfgID'] for r in selected_skills}), 'authority': 'Exact source-ID joins. Ranges remain raw; zero cooldown is not a proved attack cadence. Missing source IDs have no fallback.'}
    out = ROOT / 'public/reference/native-entities/minion-stat-profile.json'
    out.write_text(json.dumps(result, indent=2) + '\n')
    assert len(units) == 31 and all(u['raw']['iBaseHPAdd'] == 0 for u in units.values())
    compact = {k: {'hp':u['raw']['iBaseHP'], 'attack':u['raw']['iBaseATT'], 'defense':u['raw']['iBaseDEF'], 'resistance':u['raw']['iBaseRES'], 'speedRaw':u['raw']['iBaseSpeed'], 'iBaseHPAdd':u['raw']['iBaseHPAdd'], 'dynamicPropertyId':u['raw']['dwDynamicPropertyCfg'], 'skillIds':u['skillIds']} for k,u in units.items()}
    interface = 'export interface NativeMinionStatBaseline { readonly hp: number; readonly attack: number; readonly defense: number; readonly resistance: number; readonly speedRaw: number; readonly iBaseHPAdd: 0; readonly dynamicPropertyId: number; readonly skillIds: readonly number[]; }\n'
    (ROOT / 'src/native-minion-stat-profile.ts').write_text('// Generated raw source baselines. See native-minion-growth-policy for live dynamic scaling.\n' + interface + 'export const NATIVE_MINION_STAT_BASELINES = ' + json.dumps(compact, indent=2) + ' as const satisfies Readonly<Record<string, NativeMinionStatBaseline>>;\n')
    print(f'{len(units)} units; {len(growth)} selected dynamic rows; all source equality/offset assertions passed')

if __name__ == '__main__':
    main()
