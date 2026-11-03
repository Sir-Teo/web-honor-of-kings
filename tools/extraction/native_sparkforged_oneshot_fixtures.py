"""Import-safe offline function33 one-shot/append fixtures for Sparkforged.

No collection, target execution or output writes occur on import or execution.
The prepared child-dispatch endpoint exposes requests, not accepted children.
"""
from pathlib import Path
import ast
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT.parent / 'hok-reference'
sha = lambda value: hashlib.sha256(value).hexdigest()


def run_fixtures():
    seed = ROOT / 'tools/extraction/build_native_equipment_healing_proc.py'
    source = seed.read_text()
    env = {'__file__': str(seed), '__name__': 'sparkforged_oneshot_setup'}
    exec(compile(source.split('\nfixtures =')[0], str(seed), 'exec'), env)
    VM, data, dis, rel = (env[name] for name in ['VM', 'data', 'dis', 'rel'])
    program_path = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
    profile = json.loads(program_path.read_bytes())
    rows = {row['combineId']: row for row in profile['rows']}
    row = rows[911355]
    parameters = row['functions'][0]['parameters']
    assert parameters == [911351, 1, 0, 0, 0, -1] + [0] * 13
    assert row['functions'][0]['type'] == 33 and row['functions'][0]['frequency'] == 0
    assert row['fields']['bAgeImmeExcute'] == 1 and row['fields']['iDuration'] == 3000
    table_path = REF / 'volume-0/d87f9dff4a929959.bin'
    table = table_path.read_bytes()
    assert sha(table) == profile['sourceTable']['sha256'] == '7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
    for selected in [rows[911350], row]:
        raw = bytes.fromhex(selected['rowBytesHex'])
        offset = selected['byteOffset']
        assert table[offset:offset + 1048] == raw and sha(raw) == selected['rowSha256']
        assert struct.unpack_from('<i', raw)[0] == selected['combineId']
        assert list(struct.unpack_from('<19i', raw, 0xc0)) == selected['functions'][0]['parameters']
        env['rows'][selected['combineId']] = {'functions': [{'parameters': selected['functions'][0]['parameters']}]}

    node = next(node for node in ast.parse(source).body if isinstance(node, ast.FunctionDef) and node.name == 'fixture')
    fixture_source = ast.get_source_segment(source, node).replace('def fixture(', 'def oneshot_fixture(', 1)
    fixture_source = fixture_source.replace('requests = []', '''requests = []
    removals = []
    def remove(m):
        h = m.u.reg_read(UC_ARM64_REG_X1)
        removals.append(dict(sourceComponent=hex(m.u.reg_read(UC_ARM64_REG_X0)),
                             buff=hex(struct.unpack('<Q', m.u.mem_read(h, 8))[0]),
                             force=m.u.reg_read(UC_ARM64_REG_W2)))
    v.stub(0x4aec170, remove)''')
    fixture_source = fixture_source.replace('holderLookups=holder_lookups,requests=requests,returnedDamage=returned)',
                                            'holderLookups=holder_lookups,requests=requests,returnedDamage=returned,removalRequests=removals,lastProcTime=v.read(context+0x88))')
    exec(compile(fixture_source, str(seed), 'exec'), env)
    fixtures = [env['oneshot_fixture'](911355, selector, target_type=kind)
                for kind in [0, 1, 2] for selector in [0, 1, 12]]
    for fixture in fixtures:
        accepted = fixture['input']['hurt178'] == 0
        assert fixture['removalRequests'] == ([dict(sourceComponent='0x205000', buff='0x209000', force=0)] if accepted else [])
        assert fixture['lastProcTime'] == (1234 if accepted else 0)

    # The first accepted request may synchronously register a newly born
    # listener. No accepted child is fabricated: this endpoint only performs
    # the explicitly prepared holder insertion, then returns an empty handle.
    append_source = fixture_source.replace('def oneshot_fixture(', 'def append_fixture(', 1)
    append_source = append_source.replace('target_type=0):', 'target_type=0,append=True):')
    append_source = append_source.replace('v.stub(0x4aec170, remove)', '''v.stub(0x4aec170, remove)
    second_unit, second_context, second_row = 0x21d000, 0x21e000, 0x21f000
    def append_listener():
        handle(entries+24, second_unit)
        handle(second_unit+0x58, second_context)
        v.w(second_unit+0x50, 0)
        v.q(second_context+0xb0, second_row)
        v.u.mem_write(second_row+0xb8, struct.pack('<H', 33))
        v.q(second_context+0x48, execution)
        v.w(bucket+0x2c, 2)''')
    append_source = append_source.replace('m.reg(UC_ARM64_REG_W0,params[index])', '''selected_context = m.u.reg_read(UC_ARM64_REG_X0)
        assert selected_context in [context, second_context]
        selected = rows[911355 if selected_context == second_context else root_id]['functions'][0]['parameters']
        m.reg(UC_ARM64_REG_W0, selected[index])''')
    append_source = append_source.replace("m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X4),bytes(24));m.reg(UC_ARM64_REG_W0,0)",
                                        "if append and len(requests) == 1: append_listener()\n        m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X4),bytes(24));m.reg(UC_ARM64_REG_W0,0)")
    append_source = append_source.replace('assert len(requests) == int(admitted)', 'assert len(requests) == int(admitted)*(1+int(append))')
    append_source = append_source.replace("assert requests == [dict(childCombineId=params[0],sourceComponent=hex(component),recipient=hex(target),flagW5=1)]",
                                        "assert requests == [dict(childCombineId=cid,sourceComponent=hex(component),recipient=hex(target),flagW5=1) for cid in ([911356,911351] if append else [911356])]")
    append_source = append_source.replace('targetActorType58=target_type)', 'targetActorType58=target_type,synchronousListenerAppend=append)')
    exec(compile(append_source, str(seed), 'exec'), env)
    append_fixtures = [env['append_fixture'](911350, 0, append=enabled) for enabled in [False, True]]
    assert append_fixtures[0]['removalRequests'] == []
    assert append_fixtures[1]['removalRequests'] == [dict(sourceComponent='0x205000', buff='0x21e000', force=0)]

    # Reuse the proven function33 phase wrapper/generic holder registration.
    doom_path = ROOT / 'tools/extraction/build_native_equipment_doomsday_proc.py'
    doom = {'__file__': str(doom_path), '__name__': 'sparkforged_registration_setup'}
    exec(compile(doom_path.read_text().split("\nif __name__=='__main__':")[0], str(doom_path), 'exec'), doom)
    registrations = [doom['registration'](phase) for phase in [0, 1, 2]]
    assert [len(fixture['calls']) for fixture in registrations] == [2, 0, 1]
    assert all(call['key'] == 33 for fixture in registrations for call in fixture['calls'])

    # Original by-type lookup and the exact Instant setup tail establish that
    # explicit33 selects this row and creates phase0 data. They deliberately
    # do not fake the populated native manager's callback object.
    from unicorn.arm64_const import UC_ARM64_REG_X0, UC_ARM64_REG_X2, UC_ARM64_REG_X19, UC_ARM64_REG_X23, UC_ARM64_REG_W1
    raw = bytes.fromhex(row['rowBytesHex'])
    v = VM()
    v.code(0x36ad990, 0xcc)
    v.q(0x2000b0, 0x201000)
    v.u.mem_write(0x201000, raw)
    v.w(0x202000, -777)
    v.stub(0x4a4e9c8, lambda machine: None)
    v.reg(UC_ARM64_REG_X0, 0x200000)
    v.reg(UC_ARM64_REG_W1, 33)
    v.reg(UC_ARM64_REG_X2, 0x202000)
    v.start(0x36ad990)
    selected_offset = v.u.reg_read(UC_ARM64_REG_X0) - 0x201000
    assert v.read(0x202000) == 0 and selected_offset == 0xb8
    v = VM()
    v.code(0x2aabf5c, 0x40)
    v.u.mem_write(0x201000, raw)
    v.w(0x200110, 77)
    v.w(0x30ff00 + 0x58, 0)
    v.reg(UC_ARM64_REG_X19, 0x200000)
    v.reg(UC_ARM64_REG_X23, 0x2010b8)
    v.start(0x2aabf5c, 0x2aabf9c)
    instant_setup = dict(selectedFunctionIndex=0, selectedRecordOffset=selected_offset, phase110=v.read(0x200110),
                         functionType60=v.read(0x200060), frequency64=v.read(0x200064),
                         parameters=list(struct.unpack('<19i', v.u.mem_read(0x200068, 76))))
    assert instant_setup['phase110'] == 0 and instant_setup['functionType60'] == 33
    assert instant_setup['frequency64'] == 0 and instant_setup['parameters'] == parameters

    links = {0x4be0300: 0x4134920, 0x4be0308: 0x413498c, 0x4a4a960: 0x22cb084,
             0x4aec170: 0x2fd83d8, 0x4ab1560: 0x2aab638, 0x4ab15a0: 0x2aaba24,
             0x4a40f80: 0x220fbec, 0x4a40fa0: 0x221025c}
    assert all(rel[slot] == target for slot, target in links.items())
    ranges = [('function33 wrapper and zero Param10 side guard', 0x4134920, 0x30c),
              ('whole generic key registration', 0x22cb084, 0x198),
              ('whole function33 consumer with live bucket loop', 0x2e97a20, 0xd44),
              ('function33 record index', 0x2e979d8, 0x48),
              ('whole Buff removal request', 0x2fd83d8, 0xa0),
              ('whole Instant entry normal/configured route', 0x2aab638, 0x148),
              ('whole by-type row lookup', 0x36ad990, 0xcc),
              ('Instant selected record/phase setup tail', 0x2aabf5c, 0x40),
              ('whole manager callback invocation', 0x221025c, 0x128)]
    return dict(schemaVersion=1, nativeImage=env['manifest'],
                dependencies=[dict(path=str(path.relative_to(ROOT)), sha256=sha(path.read_bytes()))
                              for path in [program_path, seed, doom_path]],
                source=row, fixtures=fixtures, appendFixtures=append_fixtures, registrationFixtures=registrations,
                instantSetup=instant_setup,
                originalRelocations=[dict(slotRva=hex(slot), targetRva=hex(target)) for slot, target in links.items()],
                code=[dict(name=name, rva=hex(address), length=length, sha256=sha(data(address, length)),
                           bytesHex=data(address, length).hex(), assembly=dis(address, length))
                      for name, address, length in ranges],
                endpoints=['Exact unchanged source parameters are supplied to original function33 reader endpoint.',
                           'Prepared generation-valid source/target, key33 bucket and registered unit; child allocation/metadata endpoints are neutral.',
                           'Child dispatch records the request and returns an empty accepted handle. Buff removal is an intercepted request, not completed Stop.',
                           'Append control synchronously inserts the second unit into the same holder after the first child request; actual nested birth/registration order is a separate admission.',
                           'Registration fixture records original holder add/remove arguments; native concrete unit allocation/installation is a separate existing factory proof.',
                           'Instant selected-record/phase write fragment executes with prepared valid row and SSF output; native manager delegate population is not supplied as an invented callback.'],
                limits=['Param5=-1 requests owner-Buff removal after eligible proc even when no child handle is accepted; completion and immediate repeat suppression are not proved by this endpoint.',
                        'Instant33 phase0 arms key33 using Buff handle and function index. It does not itself invoke the future-hit consumer; temporary SSF release is not owner-Buff destruction.',
                        'Source Instant normal/configured callback route reaches type-indexed manager221025C. Its actual populated type33 delegate object/copy/guards→4134980 composition remains separate.',
                        'Actual Instant Action stop, Buff expiry/removal, phase2/unregistration and shared stop drains require their own positive joins.',
                        'Live loop reloads current count and entries pointer; appended listener can be visited in the same invocation under the explicit synchronous insertion admission. No global same-hit birth timing is asserted.',
                        'No device collection, emulator/app launch, target function call, process-memory read or output write is performed.'])


if __name__ == '__main__':
    result = run_fixtures()
    print(json.dumps(dict(fixtures=len(result['fixtures']), appendFixtures=len(result['appendFixtures']),
                          registrationFixtures=len(result['registrationFixtures']), instantSetup=result['instantSetup'])))
