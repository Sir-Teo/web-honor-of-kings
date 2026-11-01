"""Original combine90015 nominal HP and resource requests; no trigger clock.

The existing whole function58 request harness also executes registered77's
literal kind3 branch with actual Magic0/NoEnergy1 kind getters. Native setters,
heal modifiers and trigger selection remain explicit caller admissions.
"""
import ast
import json
import struct
from pathlib import Path
from build_native_angela_s2_slow import ROOT, REF, data, rel, sha, bind, extract

if __name__ == '__main__':
    identity = json.loads((REF / 'recovered/gamecore-live-executable/manifest.json').read_bytes())
    assert sha(data.__globals__['b']) == identity['derivedSha256']
    decoded_path = REF / 'recovered/boot-effect-rows.json'
    decoded = json.loads(decoded_path.read_bytes())['ResSkillCombineCfgInfo']
    table = (REF / 'volume-0' / (decoded['sourceKey'] + '.bin')).read_bytes()
    assert sha(table) == decoded['sourceSha256']
    index, cfg = next((i, r) for i, r in enumerate(decoded['rows']) if r['iCfgID'] == 90015)
    row = table[152 + index * 1048:152 + (index + 1) * 1048]
    block = bytes.fromhex(cfg['astSkillFuncInfo_bytes']['hex'])
    assert row.find(block) >= 0
    functions = []
    for f in cfg['astSkillFuncInfo_bytes']['elements']:
        if f['nSkillFuncType'] == -1:
            continue
        params = [p['iParam'] for p in f['astSkillFuncParam_bytes']['elements']]
        growth = [p['iParam'] for p in f['astSkillFuncGroup_bytes']['elements']]
        extra = [p['iParam'] for p in f['astSkillFuncExtraParam_bytes']['elements']]
        assert not any(growth + extra + params[2:])
        functions.append(dict(functionType=f['nSkillFuncType'], frequency=f['dwSkillFuncFreq'], parameters=params, growth=growth, extra=extra))
    assert [(f['functionType'], f['parameters'][:2]) for f in functions] == [(3, [1, 5]), (58, [1, 500]), (77, [1, 500])]

    amount = extract('build_native_arthur_s1_combat.py', 'percent_fixture')
    amount.__globals__.update(ref=REF, rels=rel)
    health = [amount(maximum, 0, mode=1, flat=5) for maximum in [0, 1, 19, 20, 99, 3328, 3628, 4578, 7000, 20000, 2147483647]]
    health += [amount(maximum, maximum, mode=1, flat=5) for maximum in [3628, 4578]]
    assert [f['rawBaseline'] for f in health] == [h['targetMaximumHp'] * 5 // 100 for h in health]
    amount_tables = []
    for path in [REF / 'recovered/arthur-s1-amount-numerator-jump.bin', REF / 'android-runtime/skill-amount-outer-denominator-table.bin']:
        raw = path.read_bytes()
        receipt = json.loads(path.with_suffix('.bin.json').read_bytes())
        assert sha(raw) == receipt['sha256'] and len(raw) == receipt['length']
        amount_tables.append(dict(path=str(path), receipt=receipt, bytesHex=raw.hex()))

    mana_source = (ROOT / 'tools/extraction/build_native_recovery_mana.py').read_text()
    namespace = {}
    for node in ast.parse(mana_source).body:
        if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id in ['regions', 'bindings'] for t in node.targets):
            exec(compile(ast.Module(body=[node], type_ignores=[]), '<retained mana harness inputs>', 'exec'), namespace)
    regions, bindings = namespace['regions'], namespace['bindings']
    regions += [(0x431206c, 0x27c), (0x43122e8, 12), (0x2f75680, 0x14)]
    bindings.update({0x4bee408: 0x431206c, 0x476b650 + 0x68: 0x2f75688, 0x4ae7390: 0x2f75680})
    assert all(rel[a] == value for a, value in bindings.items())
    resource = extract('build_native_recovery_mana.py', 'fixture', [
        ('configured_kind=0):', 'configured_kind=0, resource_kind=0, function_type=58):'),
        ('q(ENERGY, 0x476b4c8);', 'q(ENERGY, 0x476b4c8 if resource_kind == 0 else 0x476b650);'),
        ('u.emu_start(0x43119fc, RET, count=20000)', 'u.emu_start(0x43119fc if function_type == 58 else 0x43122e8, RET, count=20000)'),
        ('resourceKind=0, resolvedConfigKind=configured_kind', 'resourceKind=resource_kind, resolvedConfigKind=3 if function_type == 77 else configured_kind, functionType=function_type'),
    ])
    resource.__globals__.update(regions=regions, bindings=bindings)
    energy = [resource(min(100, maximum), maximum, 1, 500, phase=0) for maximum in [0, 1, 19, 20, 99, 600, 601, 640, 10000]]
    energy += [resource(100, 600, 1, 500, phase=0, function_type=77)]
    energy += [resource(0, 0, 1, 500, phase=0, resource_kind=1, function_type=kind) for kind in [58, 77]]
    energy += [resource(maximum, maximum, 1, 500, phase=0) for maximum in [600, 640]]
    for f in energy:
        i = f['input']
        expected = dict(desiredMana=i['currentMana'] + i['maximumMana'] * 500 // 10000, notify=0) if i['resourceKind'] == 0 and i['functionType'] == 58 else None
        assert f['request'] == expected, f
    controls = [resource(100, 600, 1, 500, phase=phase) for phase in [0, 1, 2]]
    assert [f['request'] for f in controls] == [dict(desiredMana=130, notify=0), dict(desiredMana=130, notify=0), None]

    capture_path = REF / 'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json'
    capture = json.loads(capture_path.read_bytes())
    assert capture['stableUsedBytes']
    registration, receipts = [], []
    for class_name, method_index, kind, rva in [('SkillFuncHurtDelegator', 5, 3, 0x4131ec8), ('SkillFuncPropertyDelegator', 19, 58, 0x43119fc), ('SkillFuncPropertyDelegator', 22, 77, 0x43122e8)]:
        method = next(m for c in capture['classes'] if c['className'].endswith(class_name) for m in c['methods'] if m['methodIndex'] == method_index)
        assert method['functionType'] == kind and int(method['callbackRva'], 16) == rva
        registration.append(method)
        for suffix in ['method', 'attribute']:
            label = f'{class_name}-{suffix}-{method_index}'
            pair = []
            for name in [label, 'end-' + label]:
                record = next(c for c in capture['captures'] if c['name'] == name)
                raw = Path(record['receipt']['output']).read_bytes()
                assert sha(raw) == record['receipt']['sha256']
                pair.append(raw)
                receipts.append(dict(name=name, receipt=record['receipt'], bytesHex=raw.hex()))
            assert pair[0] == pair[1]
            assert (struct.unpack_from('<Q', pair[0], 0x68)[0] - 0x72faec6000 == rva) if suffix == 'method' else (struct.unpack_from('<I', pair[0], 0xc)[0] == kind)
    deps = ['recovery-timing', 'recovery-mana']
    proof = dict(schemaVersion=1, sourceBinarySha256=identity['derivedSha256'], generator=bind('tools/extraction/build_native_fountain_amount.py'),
        harnessInputs=[bind('tools/extraction/' + p) for p in ['build_native_angela_s2_slow.py', 'build_native_arthur_s1_combat.py', 'build_native_recovery_mana.py']],
        dependencies=[bind('public/reference/native-combat/' + p + '.json') for p in deps],
        decodedTable=dict(path=str(decoded_path), sha256=sha(decoded_path.read_bytes())),
        row=dict(combineId=90015, sourceKey=decoded['sourceKey'], tableSha256=sha(table), index=index, byteOffset=152 + index * 1048, rowSha256=sha(row), bytesHex=row.hex(), functionBlockOffset=row.find(block), functions=functions),
        registration=dict(capturePath=str(capture_path), captureSha256=sha(capture_path.read_bytes()), methods=registration, pairedCaptures=receipts),
        hpBaselineFixtures=health, amountLookupTables=amount_tables, energyRequestFixtures=energy, phaseControls=controls,
        addedBindings={hex(a): hex(bindings[a]) for a in [0x4bee408, 0x476b650 + 0x68, 0x4ae7390]},
        addedCode=[dict(rva=hex(a), length=n, bytesHex=data(a, n).hex(), sha256=sha(data(a, n))) for a, n in regions[-3:]],
        findings=['Function3 nominal unchanged-row request is trunc(maximumHP*5/100), using the independently bound original HP selector/denominator calculator; final heal modifiers and commit remain separate.',
            'Function58 uses ordinary configured kind0 and mode1/amount500: trunc(wrap32(maximumMagic*500)/10000), then wrap32 current addition. Selected ordinary-sized fixtures need no overflow simplification.',
            'Function77 exact callback43122e8 forwards to431206c, which calls4311588 with literal resource kind3. Actual Magic0/NoEnergy1 kind getters both reject it before amount/property setters.',
            'Selected Angela142/HouYi169 Magic0 therefore receive only function58 energy requests; Arthur166 NoEnergy1 receives neither58 nor77. Hero class/config installation remains the independent factory admission.'],
        limits=['Host original-code fixtures with supplied target maxHP, parameter literals and zero optional amount coefficients; no active native fountain observation.',
            'HP fixtures execute the nominal calculator, not complete function3 heal hooks/permissions/setter. Resource fixtures execute whole58/77 request callbacks, but replace final setter with a recorder.',
            'No AreaEventTrigger selection/radius/cadence, SkillFuncInstant timing, Game phase, heal bonuses/reductions or actual HP/MP commit is established here.'])
    path = ROOT / 'public/reference/native-combat/fountain-amount.json'
    path.write_text(json.dumps(proof, indent=2) + '\n')
    print(sha(path.read_bytes()), len(health), len(energy))
