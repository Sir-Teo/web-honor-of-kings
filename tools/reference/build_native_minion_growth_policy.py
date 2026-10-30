"""Persist the proved raw-clock lookup and integer multiplier, without clock-unit guesses."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')

def main():
    stats = json.loads((ROOT / 'public/reference/native-entities/minion-stat-profile.json').read_text())
    assert len(stats['units']) == 31 and all(u['raw']['iBaseHPAdd'] == 0 for u in stats['units'].values())
    fields = ['sourceRowIndex','dwVarPara1','iHP','iAD','iAP','iDef','iRes','iMoveSpeed','iAtkSpdAdd']
    rows = {str(i): [{k:r[k] for k in fields} for r in stats['dynamicProperty']['selectedRows'] if r['dwID']==i] for i in (516,576)}
    for id, group in rows.items():
        assert all(a['dwVarPara1'] < b['dwVarPara1'] for a,b in zip(group,group[1:]))
    runtime = REF / 'android-runtime/field-offsets'
    captures = []
    for name in ['minion-dynamic-base-multiplier','minion-dynamic-property-jump','minion-dynamic-lookup-code','minion-dynamic-comparator-code-0x4a5afe0','minion-dynamic-compare-final-code','minion-override-table131-resident']:
        p = runtime / (name + '.bin')
        captures.append({'path':str(p), 'sha256':hashlib.sha256(p.read_bytes()).hexdigest(), 'receipt':json.loads(Path(str(p)+'.json').read_text())})
    for name in ['minion-growth-clock-entry-code','minion-growth-clock-update-code']:
        p = runtime / (name + '.bin')
        captures.append({'path':str(p), 'sha256':hashlib.sha256(p.read_bytes()).hexdigest(), 'receipt':json.loads(Path(str(p)+'.json').read_text())})
    policy = {'schemaVersion':1, 'sourceVersion':'retained APK 12.1.1.6; code/meta hashes independently matched installed runtime', 'sourceTables':{'monster':stats['source'], 'dynamic':{k:v for k,v in stats['dynamicProperty'].items() if k!='selectedRows'}}, 'lookup':{'rva':'0x260ce68', 'searchRva':'0x23db5a0', 'comparatorRva':'0x3e91c6c', 'rule':'binary search threshold dwVarPara1; exact match returns its index; otherwise insertion index. Return clamp(index-1,0,count-1). No interpolation.', 'clock':'For selected rows bManualSet=0: manager+0xf0 copied to comparator scratch+0xac.', 'updateRva':'0x260cc54', 'updateRule':'Unless manager+0xf8 suppresses updates, add incoming integer delta to manager+0xf0.', 'clockUnit':'upstream clock-to-manager bridge not yet proved; no seconds conversion supplied', 'rows':rows}, 'multiplier':{'rva':'0x260c478', 'propertyFields':{'1':'iAD','2':'iAP','3':'iDef','4':'iRes','5':'iHP','15':'iMoveSpeed'}, 'formula':'truncTowardZero(signed64(baseInt32)*signed32(selectedCoefficient)/10000)', 'noRow':'base unchanged', 'scope':'This helper computes a dynamic base. Its caller/installation and birth-versus-live refresh lifecycle remain separately unresolved.'}, 'override':{'rva':'0x2a1cf6c', 'tableObjectRva':'0x4d09a08', 'tableId':131, 'sourceKey':'28dcd0ae5acd2d27', 'recordSize':204, 'recordCount':80, 'sha256':hashlib.sha256((REF/'volume-0/28dcd0ae5acd2d27.bin').read_bytes()).hexdigest(), 'rule':'Default branch requests key0; key0 absent from exact resident/source table, therefore default lookup yields null. Alternate branch depends on context+0xe6 and context+0xd80+0x2c; selected PvP context field initialization not proved.', 'contextFlagGetterRva':'0x36a6e14'}, 'captures':captures, 'limits':['Do not equate manager clock with browser elapsed seconds until upstream clock join is proved.', 'Do not claim birth-only application; caller/installation remains pending.', 'Do not claim default override branch for PvP16 until context flag and branch initialization are proved.']}
    policy['fixedFrameBridge'] = {'source':'recovered/soldier-runtime/fixed-frame-step.bin', 'rva':'0x3544390', 'callRange':'0x3544978..0x354498c', 'slot':'0x4bb9cf8', 'targetRva':'0x3e065d4', 'rule':'Incoming w1 preserved in w19. Subsystem+0xe8 handle validated; at0x3e066d8 copy w19 to w1; slot0x4a73cd8→0x260cc54 at0x3e066e0.', 'gates':['subsystem+0x388 true','dynamic-manager handle+0xe8 valid','dynamic-manager+0xf8 false'], 'limits':['Integer delta preservation is proved; time unit/configuration remains owned by upstream clock investigation.']}
    policy['calculatorInstallation'] = {'authority':'Shipped initialization/selection/getter code and captured registered pointer slots; active battle root unavailable at legal gate.', 'deskInit':'GameDeskStaticMembers.Init 0x3dcc25c passes this+0x4d0 to slot0x4bdf5b0→0x4117a90.', 'firstFunction':'0x4117ab4 uses slot0x49c7680→0x2fcf6dc; this is the last pointer in the four-pointer window beginning0x49c7668, not the first.', 'selector':'ValueDataInfo.Init0x2c2c1c4 passes function1 to0x2c2f7c4. Jump byte0 chooses root+0x358+0x4d0. Selection copies handle to ValueDataInfo+0xb8/+0xc8.', 'invoke':'Function object virtual+0x10 resolves stub0x3b07d18→slot0x4b8b120→0x3b07d08, which calls stored function+0x20. Callback0x2fcf6dc→slot0x4aebb40→0x2fcf684.', 'dynamicBase':'0x2fcf684 calls slot0x4a73c20→0x260c478, then feeds scaled base to generic total/base calculators through slots0x4aebaf0/0x4aebb00.', 'growthId':'Monster.dwDynamicPropertyCfg→ActorStaticData+0x98→initializer w6→ValueDataInfo encoded+0x78. Selected source IDs516/576 are retained unchanged.', 'lifecycle':'ValueDataInfo.get_totalValue0x2c2e208 invokes0x2c2e440, which calls installed function+0xb8 virtual+0x10 on each getter; get_basePropertyValue0x2c2e19c invokes it too. Dynamic base is computed at read time from current manager clock, not cached birth-only.', 'gates':['ValueDataInfo disabled flag+0x140 must be false','total-value explicit override+0x8c can bypass normal calculation','installed function object valid/enabled+0x68'], 'limits':['Current HP initialization and adjustment as maximum HP grows remain separately untraced.', 'Manager+0xa0 can enable per-actor remapping before config-ID lookup. Default constructor clears it; selected PvP setup/remapping still qualified.']}
    policy['currentHp'] = {'initialization':{'rva':'0x2fcb7e4', 'call':'0x2fcbc24..0x2fcbc3c passes HP ratio10000, MP ratio10000, flag1 to slot0x4aeb9a0→0x2fcdbac.', 'formula':'trunc(signed64(dynamicMaxHp * 10000)/10000) = dynamicMaxHp, then ordinary HP setter clamps/stores it.', 'maxGetter':'slot0x4aeb6c0→0x2fcc514→ordinary slot0x4aebcd8→0x2fd1b3c→property5 alias+0x210→normal dynamic getter.', 'setter':'slot0x4aeb6a0→0x2fcc214→ordinary0x2fd186c, store ROR19(current) at wrapper+0xb8.'}, 'getter':{'rva':'0x2fd185c', 'rule':'Decode wrapper+0xb8; no maxHP or clock lookup in ordinary branch.'}, 'rowChange':{'rule':'Dynamic base/maxHP calculation is read-only with respect to currentHP. A row change alone in this chain does not rescale stored health.', 'periodicBaseUpdate':'Virtual0x100 for vtables0x4772520/0x4772658/0x47728c8→0x2fd0ae4→slot0x4aebc58→0x2fd0a28. Unless actor-state+0x50==1, accumulate incoming delta; when >=5000, add property16 alias+0x420 to storedHP, call ordinary setter, subtract5000 once.', 'selectedBaseline':'All31 selected monster iBaseHPAdd values are0. With ordinary zero-regeneration calculation and no independent HP mutator, currentHP remains stored while dynamicmaxHP increases; setter can clamp it if maxHP decreases.'}, 'limits':['Concrete selected minion wrapper and specialized update overrides remain qualified; vtable0x4772790 uses another update route.', 'Damage, healing, buffs, equipment, delegated actors, revive/reset and context hooks may mutate HP independently.', 'Do not borrow equipment ratio-rescale callback4125f2c for clock-driven growth.']}
    policy['multiplier']['scope'] = 'Installed function1 computes a dynamic base on each normal total/base getter; current-HP adjustment and optional config remapping remain separate.'
    policy['calculatorInstallation']['limits'][0] = 'Normal currentHP initialization and stored-state behavior proved below; concrete selected minion wrapper remains qualified.'
    wrapper_names = json.loads((REF/'recovered/minion-wrapper-names.json').read_text())
    policy['wrapperFamilies'] = {'authority':'Exact vtable virtual+0x18→registered class descriptor, descriptor name bytes captured passively; no active battle instance.', 'classes':wrapper_names['classes'], 'selection':'Concrete selected monster factory→ActorRoot+0x188 remains unresolved. These names classify implementations, not actor selection.', 'baseUpdateFamilies':['ValueProperty','UltimateAwakenValueProperty','EnvEntityValueProperty'], 'specializedUpdateFamily':'UGCValueProperty'}
    clock_path = ROOT/'public/reference/native-combat/fixed-clock.json'
    clock_bytes = clock_path.read_bytes()
    clock_evidence = json.loads(clock_bytes)
    assert clock_evidence['nativeBinarySha256'] == 'faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea'
    clock_proof_sha = hashlib.sha256(clock_bytes).hexdigest()
    policy['lookup']['clockUnit'] = 'milliseconds of simulation time, proved by fixed-clock.json plus unchanged fixed-frame→dynamic-manager join'
    policy['fixedFrameBridge']['limits'] = ['Time units proved milliseconds; selected period, scheduling phase, pause/override state and active battle instance remain unobserved.']
    policy['fixedFrameBridge']['clockProof'] = {'path':'/reference/native-combat/fixed-clock.json','sha256':clock_proof_sha,'units':'milliseconds'}
    policy['initialClock'] = {'milliseconds':0, 'constructorRva':'0x260c0ac', 'zeroStoreRva':'0x260c170', 'resetRva':'0x260c954', 'rule':'Constructor writes zero to manager+0xf0; explicit reset also writes zero. Source initial state, not an active-instance measurement.'}
    policy['initialClock']['updateSuppressed'] = False
    policy['initialClock']['suppressionStoreRva'] = '0x260c174'
    policy['initialClock']['suppressionRule'] = 'Constructor clears manager+0xf8. Update0x260cc54 returns without clock accumulation when this byte is true; later pause/override lifecycle remains unobserved.'
    policy['limits'][0] = 'Milliseconds proved; selected fixed-step period, phase, pause/override state and active battle instance remain unobserved.'
    policy['limits'] = ['Time-unit/configuration join remains owned by upstream clock investigation.', 'Do not claim birth-only application: source normal getters recompute from current clock.', 'CurrentHP initialization and ordinary stored-state behavior proved; concrete minion wrapper selection remains qualified.', 'Do not claim default override branch or remapping state for PvP16 until context initialization is proved.']
    (ROOT/'public/reference/native-entities/minion-growth-policy.json').write_text(json.dumps(policy,indent=2)+'\n')
    module = '// Generated source coefficients and native simulation-millisecond helper. Selected scheduling period/phase remain unobserved.\n'
    module += 'export const NATIVE_MINION_GROWTH_CLOCK = '+json.dumps({'units':'milliseconds','initialMilliseconds':0,'initialUpdateSuppressed':False,'fixedClockProofSha256':clock_proof_sha,'selectedPeriodMilliseconds':None,'selectedSchedulingPhase':None},indent=2)+' as const;\n'
    module += 'export const NATIVE_MINION_GROWTH_ROWS = '+json.dumps(rows,indent=2)+' as const;\n'
    module += '''
export function selectNativeMinionGrowthRow(id: 516 | 576, sourceClockRaw: number) {
  const rows = NATIVE_MINION_GROWTH_ROWS[id];
  let lo = 0, hi: number = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (rows[mid]!.dwVarPara1 < sourceClockRaw) lo = mid + 1;
    else hi = mid;
  }
  return rows[Math.max(0, Math.min(rows.length - 1, lo - 1))]!;
}

export function applyNativeMinionGrowthCoefficient(baseInt32: number, coefficientInt32: number): number {
  return Number(BigInt.asIntN(32, (BigInt(baseInt32 | 0) * BigInt(coefficientInt32 | 0)) / 10000n));
}
'''
    (ROOT/'src/native-minion-growth-policy.ts').write_text(module)
    print(f'Wrote raw-clock lookup, integer formula, {sum(map(len,rows.values()))} growth rows and override-table evidence')

if __name__ == '__main__':
    main()
