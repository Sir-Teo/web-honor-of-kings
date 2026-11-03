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


def run_manager_fixtures():
    """Original method7 callback registration, clone, guards and invocation.

    This materializes a native manager entry from authenticated metadata; it
    does not claim that a retained live manager was populated (known snapshots
    of that global are null). No method enumeration result is invented.
    """
    seed = ROOT / 'tools/extraction/build_native_critical_hit.py'
    core = {'__file__': str(seed), '__name__': 'sparkforged_manager_core'}
    exec(compile(seed.read_text().split("\nif __name__=='__main__':")[0], str(seed), 'exec'), core)
    data, dis, rel = (core[name] for name in ['data', 'dis', 'rel'])
    machine_path = ROOT / 'tools/extraction/build_native_angela_r_natural_stop.py'
    env = {'__file__': str(machine_path), '__name__': 'sparkforged_manager_machine'}
    exec(compile(machine_path.read_text().split('\nnaturalFixtures=')[0], str(machine_path), 'exec'), env)
    typed_path = ROOT / 'public/reference/native-equipment/doomsday-proc.json'
    typed = json.loads(typed_path.read_bytes())['typedRegistration']
    method = next(capture for capture in typed['pairedCaptures'] if capture['name'] == 'SkillFuncHurtDelegator-method-7')
    attribute = next(capture for capture in typed['pairedCaptures'] if capture['name'] == 'SkillFuncHurtDelegator-attribute-7')
    method_bytes, attribute_bytes = bytes.fromhex(method['bytesHex']), bytes.fromhex(attribute['bytesHex'])
    assert sha(method_bytes) == method['receipt']['sha256']
    assert sha(attribute_bytes) == attribute['receipt']['sha256']
    assert struct.unpack_from('<II', attribute_bytes, 8) == (1, 33)
    callback = struct.unpack_from('<Q', method_bytes, 104)[0] - 0x72faec6000
    assert callback == 0x4134980
    program_path = ROOT / 'public/reference/native-equipment/sparkforged-program.json'
    row = next(row for row in json.loads(program_path.read_bytes())['rows'] if row['combineId'] == 911355)
    row_bytes = bytes.fromhex(row['rowBytesHex'])
    assert sha(row_bytes) == row['rowSha256']

    # Resolve the original ELF's PLT relocation, rather than guessing that the
    # generic delegate clone is a callback constructor. It is a0x68-byte memcpy.
    from elftools.elf.elffile import ELFFile
    with (REF / 'recovered/libGameCore-valid.so').open('rb') as stream:
        elf = ELFFile(stream)
        memcpy = []
        for section in elf.iter_sections():
            if section.header.sh_type not in ['SHT_RELA', 'SHT_REL']:
                continue
            symbols = elf.get_section(section.header.sh_link)
            for relocation in section.iter_relocations():
                if relocation.entry.r_offset == 0x49b2338:
                    memcpy.append(dict(slotRva='0x49b2338', section=section.name,
                                       symbol=symbols.get_symbol(relocation.entry.r_info_sym).name,
                                       symbolIndex=relocation.entry.r_info_sym, type=relocation.entry.r_info_type))
        assert len(memcpy) == 1 and memcpy[0]['symbol'] == 'memcpy'

    X0, X1, X2, X8, W0, W1, W2 = (env[name] for name in ['UC_ARM64_REG_X0', 'UC_ARM64_REG_X1', 'UC_ARM64_REG_X2',
                                                        'UC_ARM64_REG_X8', 'UC_ARM64_REG_W0', 'UC_ARM64_REG_W1', 'UC_ARM64_REG_W2'])

    def fixture(phase=0, enabled=True, valid_source=True):
        machine = env['Machine']()
        manager = machine.A
        machine.put(manager, bytes(0x10000))
        ssf, actor, component, holder, bucket, buff, config, selected_method, execution = [manager + n * 0x1000 for n in range(3, 12)]
        machine.put(selected_method, method_bytes)
        # Method code addresses are rebased to the source-RVA emulator image;
        # every other source metadata field remains unchanged and is unused.
        machine.q(selected_method + 0x68, callback)
        machine.q(0x4bf1698, machine.S)
        machine.put(0x1f6be8c, bytes.fromhex('c0035fd6'))
        machine.q(0x49b2338, machine.S + 0x48)
        events = []

        def hook(uc, pc, size, unused):
            if pc == machine.S + 0x48:
                destination, source, length = (uc.reg_read(reg) for reg in [X0, X1, X2])
                assert length == 0x68
                machine.put(destination, bytes(uc.mem_read(source, length)))
                events.append(dict(kind='memcpy', bytes=length))
            elif pc == machine.S + 0x40:
                output = uc.reg_read(X8)
                machine.q(output, bucket)
                machine.w(output + 8, 10)
                events.append(dict(kind='findHolderKey', key=uc.reg_read(W1)))
            elif pc == machine.S + 0x44:
                handle = uc.reg_read(X1)
                events.append(dict(kind='registerHolderKey', key=uc.reg_read(W2),
                                   buff=hex(struct.unpack('<Q', uc.mem_read(handle, 8))[0])))
                machine.put(uc.reg_read(X8), bytes(24))
            elif pc == machine.S + 0x4c:
                handle = uc.reg_read(X2)
                events.append(dict(kind='removeHolderKey', key=uc.reg_read(W1),
                                   buff=hex(struct.unpack('<Q', uc.mem_read(handle, 8))[0])))
            elif pc == callback:
                events.append(dict(kind='actualFunction33Callback', context=hex(uc.reg_read(X0))))
            elif pc == 0x2e97a20:
                events.append(dict(kind='unexpectedImmediateProcConsumer'))

        machine.u.hook_add(env['UC_HOOK_CODE'], hook)
        if enabled:
            machine.run(0x22103a8, [manager, 33, selected_method])
        entry = manager + 33 * 0x6c + 0x10
        record = bytes(machine.u.mem_read(entry, 0x69))
        assert record[0x68] == int(enabled)
        if enabled:
            assert struct.unpack_from('<Q', record, 0x20)[0] == callback
        machine.put(config, row_bytes)
        machine.put(ssf + 0x60, row_bytes[0xb8:0xb8 + 0xb0])
        machine.q(ssf, actor)
        machine.w(ssf + 8, 7)
        machine.w(actor + 12, 7 if valid_source else 8)
        machine.w(actor + 8, 100)
        machine.q(actor + 0x200, component)
        machine.q(component + 0x88, holder)
        machine.q(ssf + 0x168, buff)
        machine.w(ssf + 0x170, 9)
        machine.w(buff + 12, 9)
        machine.w(buff + 8, 100)
        machine.q(buff + 0xb0, config)
        machine.q(ssf + 0x30, execution)
        machine.w(ssf + 0x110, phase)
        machine.put(ssf + 0x234, b'\0')
        machine.w(bucket + 12, 10)
        machine.w(bucket + 8, 100)
        for slot, endpoint in [(0x4a4ea60, machine.S), (0x4a93340, machine.S + 0x40),
                               (0x4a931f8, machine.S + 0x44), (0x4a93350, machine.S + 0x4c)]:
            machine.q(slot, endpoint)
        machine.run(0x221025c, [manager, 33, ssf])
        result = machine.u.reg_read(W0)
        expected = enabled and valid_source
        assert result == int(expected)
        assert [event['kind'] for event in events] == ([] if not enabled else
                ['memcpy'] if not valid_source else
                ['memcpy', 'actualFunction33Callback', 'findHolderKey', 'registerHolderKey'] if phase == 0 else
                ['memcpy', 'actualFunction33Callback', 'removeHolderKey'] if phase == 2 else
                ['memcpy', 'actualFunction33Callback'])
        return dict(input=dict(phase=phase, registeredSourceMethod7=enabled, validSourceGeneration=valid_source),
                    managerEntryBytesHex=record.hex(), returned=result, events=events)

    fixtures = [fixture(phase) for phase in [0, 1, 2]] + [fixture(enabled=False), fixture(valid_source=False)]
    ranges = [('whole native register callback entry', 0x22103a8, 0xd4),
              ('whole native callback constructor', 0x3ae6428, 0xb8),
              ('native clone invokes libc memcpy', 0x3ae640c, 0x10),
              ('clone virtual thunk', 0x3ae641c, 12),
              ('native stored callback invocation', 0x3ae652c, 12),
              ('invoke virtual thunk', 0x3ae6538, 12),
              ('whole temporary delegate destructor', 0x3ae65c0, 0x60),
              ('whole native manager invocation', 0x221025c, 0x128),
              ('whole source component prohibition guard', 0x221047c, 0x98),
              ('whole execution special-state guard', 0x2210514, 0x50),
              ('whole function33 entry and zero-side guard', 0x4134920, 0x30c),
              ('whole generic key33 holder registration', 0x22cb084, 0x198)]
    links = {0x4a25a00: 0x3ae6428, 0x4a40fb0: 0x22103a8, 0x4a40fc0: 0x221047c, 0x4a40fd0: 0x2210514,
             0x4b893b0: 0x3ae640c, 0x4b893c0: 0x3ae652c, 0x4a58680: 0x2399cf0,
             0x4904528: 0x3ae6538, 0x4904540: 0x3ae641c}
    assert all(rel[slot] == target for slot, target in links.items())
    return dict(schemaVersion=1, nativeImage=core['manifest'], fixtures=fixtures,
                dependencies=[dict(path=str(path.relative_to(ROOT)), sha256=sha(path.read_bytes()))
                              for path in [typed_path, program_path, machine_path]],
                typedMethod=method, typedAttribute=attribute, memcpyRelocation=memcpy[0],
                relocations=[dict(slotRva=hex(slot), targetRva=hex(target)) for slot, target in links.items()],
                code=[dict(name=name, rva=hex(address), length=length, sha256=sha(data(address, length)),
                           bytesHex=data(address, length).hex(), assembly=dis(address, length))
                      for name, address, length in ranges],
                endpoints=['Explicit selected method7 captured callback and attribute33 feed original register22103A8; outer descriptor/method enumeration is not run.',
                           'Constructor bookkeeping1F6BE8C and diagnostic probes are inert, matching prior constructor fixtures.',
                           'libc memcpy copies the exact requested104 bytes; original clone/invoke/temporary-destructor and both manager guards execute.',
                           'Valid SSF actor/Buff/Execution and source parameters are supplied. Actor component158 is absent; Execution274 is zero.',
                           'Holder lookup/add/remove are recorded endpoints. No child allocation, immediate future-hit proc or Buff removal is fabricated.'],
                limits=['This proves a conditional populated-manager product of source method7, not observation that a live manager contains this entry.',
                        'Known retained manager global snapshots are null; no fresh collection or manager getter call is made.',
                        'Full Instant producer/SSF construction and selected native388/38B routing remain caller admissions; the original selected record/phase0 setup is proved separately.',
                        'Phase0 invokes registration only. Phase2 removes the matching Buff handle only when a producer actually dispatches phase2.',
                        'Owner-Buff expiry/Action stop→phase2 or unit deletion remains distinct from temporary delegate/SSF destruction.'])


def run_cleanup_fixtures():
    """Pool-return invalidation followed by the whole original stale consumer."""
    seed = ROOT / 'tools/extraction/build_native_equipment_healing_proc.py'
    source = seed.read_text()
    env = {'__file__': str(seed), '__name__': 'sparkforged_cleanup_setup'}
    exec(compile(source.split('\nfixtures =')[0], str(seed), 'exec'), env)
    program = json.loads((ROOT / 'public/reference/native-equipment/sparkforged-program.json').read_bytes())
    row = next(row for row in program['rows'] if row['combineId'] == 911355)
    raw = bytes.fromhex(row['rowBytesHex'])
    table = (REF / 'volume-0/d87f9dff4a929959.bin').read_bytes()
    assert sha(table) == program['sourceTable']['sha256']
    assert table[row['byteOffset']:row['byteOffset'] + 1048] == raw and sha(raw) == row['rowSha256']
    env['rows'][911355] = {'functions': [{'parameters': row['functions'][0]['parameters']}]}
    node = next(node for node in ast.parse(source).body if isinstance(node, ast.FunctionDef) and node.name == 'fixture')
    adapted = ast.get_source_segment(source, node).replace('def fixture(', 'def cleanup_fixture(', 1)
    adapted = adapted.replace('target_type=0):', 'target_type=0,recycled=False):')
    adapted = adapted.replace('requests = []', '''requests = []
    removals = []
    v.stub(0x4aec170, lambda m: removals.append('ownerBuffStopRequested'))
    pool_events = []''')
    adapted = adapted.replace('    for reg,value in [(UC_ARM64_REG_X0,control)', '''    if recycled:
        v.code(0x39b4eb8,0x64)
        v.q(context,0x21d000)
        v.q(0x21e268,0x21f000)
        v.w(0x22001c,0)
        v.stub(0x21d038,lambda m:pool_events.append('virtual38Reset'))
        v.stub(0x21d018,lambda m:m.reg(UC_ARM64_REG_X0,0x220000))
        v.stub(0x4a630e0,lambda m:pool_events.append('poolAppend'))
        v.reg(UC_ARM64_REG_X0,0x21e000)
        v.reg(UC_ARM64_REG_X1,context)
        v.start(0x39b4eb8)
        assert v.read(context+0xc)==0 and v.read(unit+0x60)==7
    for reg,value in [(UC_ARM64_REG_X0,control)''')
    adapted = adapted.replace('and category == 0 and bool(params[1]', 'and not recycled and category == 0 and bool(params[1]')
    adapted = adapted.replace('targetActorType58=target_type)', 'targetActorType58=target_type,completedPoolReturn=recycled)')
    adapted = adapted.replace('holderLookups=holder_lookups,requests=requests,returnedDamage=returned)',
                              'holderLookups=holder_lookups,requests=requests,returnedDamage=returned,removalRequests=removals,poolEvents=pool_events,bucketCount=v.read(bucket+0x2c),buffGeneration=v.read(context+0xc),retainedGeneration=v.read(unit+0x60))')
    exec(compile(adapted, str(seed), 'exec'), env)
    fixtures = [env['cleanup_fixture'](911355, 0, target_type=kind, recycled=recycled)
                for kind in [0, 1, 2] for recycled in [False, True]]
    for fixture in fixtures:
        recycled = fixture['input']['completedPoolReturn']
        assert fixture['bucketCount'] == 1 and fixture['retainedGeneration'] == 7
        assert fixture['buffGeneration'] == (0 if recycled else 7)
        assert len(fixture['requests']) == len(fixture['removalRequests']) == int(not recycled)
    return dict(fixtures=fixtures, poolReturn=run_pool_return_fixture(),
                adaptedDefinitionSha256=sha(adapted.encode()),
                sourceRowSha256=sha(raw), nativeImage=env['manifest'],
                limits=['Whole original consumer follows actual original pool return in each recycled fixture; bucket entry/count remain present and old generation7 is retained.',
                        'Pool virtual38 reset, type metadata and pool append are explicit endpoints. Whole Buff removal/callback/Action scheduling remain source joins.',
                        'This proves stale-handle suppression after completed pool return, not immediate key33 deletion or suppression before queued cleanup runs.'])


def run_pool_return_fixture():
    """Original pool return invalidates a retained Buff handle after removal.

    This does not execute the Action completion/removal caller or virtual38.
    It preserves that caller boundary instead of equating Stop with recycling.
    """
    seed = ROOT / 'tools/extraction/build_native_critical_hit.py'
    env = {'__file__': str(seed), '__name__': 'sparkforged_pool_setup'}
    exec(compile(seed.read_text().split("if __name__=='__main__':")[0], str(seed), 'exec'), env)
    from unicorn.arm64_const import UC_ARM64_REG_X0, UC_ARM64_REG_X1
    v = env['VM']()
    v.code(0x39b4eb8, 0x64)
    v.q(0x200000, 0x201000)
    v.w(0x20000c, 7)
    v.q(0x202268, 0x203000)
    v.w(0x20401c, 0)
    events = []
    v.stub(0x201038, lambda m: events.append(dict(kind='virtual38Reset')))
    v.stub(0x201018, lambda m: m.reg(UC_ARM64_REG_X0, 0x204000))
    v.stub(0x4a630e0, lambda m: events.append(dict(kind='poolAppend', container=hex(m.u.reg_read(UC_ARM64_REG_X0)))))
    v.reg(UC_ARM64_REG_X0, 0x202000)
    v.reg(UC_ARM64_REG_X1, 0x200000)
    v.start(0x39b4eb8)
    assert v.read(0x20000c) == 0
    links = {0x48bebd0: 0x451b450, 0x4bfc4f8: 0x451b428, 0x4b6be10: 0x39b4eb8}
    assert all(env['rel'][slot] == target for slot, target in links.items())
    return dict(initialGeneration=7, finalGeneration=0, events=events,
                relocations=[dict(slotRva=hex(slot), targetRva=hex(target)) for slot, target in links.items()],
                code=[dict(rva=hex(a), length=n, sha256=sha(env['data'](a, n)), bytesHex=env['data'](a, n).hex(),
                           assembly=env['dis'](a, n)) for a, n in [(0x2fd806c, 16), (0x451b450, 12), (0x451b428, 40), (0x39b4eb8, 0x64)]],
                limits=['Original pool return executes with prepared pool/type metadata; virtual38 reset, descriptor getter and pool append are explicit endpoints.',
                        'Normal Buff removal2FD7E38 reaches Buff virtual10 unconditionally at2FD8078; full Action completion/callback/removal is source-joined, not jointly executed here.',
                        'Generation invalidation makes a retained old handle stale after pool return. It does not prove immediate listener unregistration, stop-to-drain scheduling or immunity to reentrancy before recycling.'])


if __name__ == '__main__':
    result = run_fixtures()
    print(json.dumps(dict(fixtures=len(result['fixtures']), appendFixtures=len(result['appendFixtures']),
                          registrationFixtures=len(result['registrationFixtures']), instantSetup=result['instantSetup'])))
