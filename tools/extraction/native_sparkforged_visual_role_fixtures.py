"""Original target-child Execution clone and ordered action-actor controls.

Import is inert. Allocation, optional containers and actor installation remain
explicit endpoints; run_fixtures performs only offline original ARM execution.
"""


def run_fixtures() -> dict:
    import hashlib
    import struct
    from build_native_critical_hit import VM, data, dis, rel, manifest
    from unicorn.arm64_const import (
        UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2,
        UC_ARM64_REG_X3, UC_ARM64_REG_X8, UC_ARM64_REG_X20,
        UC_ARM64_REG_X23, UC_ARM64_REG_W0, UC_ARM64_REG_SP,
    )

    def case(count, swapped):
        v = VM()
        (controller, target_ref, parent_ref, params, parent, source, old_target,
         target, buff, execution, result, source_actor, old_actor,
         target_actor) = range(0x200000, 0x20e000, 0x1000)
        if swapped:
            source, old_target = old_target, source

        def handle(at, obj):
            v.q(at, obj)
            v.w(at + 8, 7)
            v.q(at + 16, 0x7000000000000000)
            v.w(obj + 0xc, 7)
            v.w(obj + 8, 100)

        def q(at):
            return struct.unpack('<Q', v.u.mem_read(at, 8))[0]

        handle(target_ref, target)
        handle(parent_ref, parent)
        handle(parent + 0x130, source)
        handle(parent + 0x118, old_target)
        handle(controller + 0x10, source)
        for actor, component in [(source, source_actor), (old_target, old_actor), (target, target_actor)]:
            handle(actor + 0x2b0, component)
        v.w(parent + 0x224, 1135)
        v.w(parent + 0x190, count)
        v.w(parent + 0x194, count)
        v.w(parent + 0xc8, 0)
        v.q(buff + 0x48, execution)
        v.w(buff + 0xc, 7)
        v.w(buff + 8, 100)
        v.w(params, 911352)
        v.u.mem_write(params + 0x11, b'\x01')  # Original extra-buff request flag.
        v.code(0x2fdd9dc, 0x2ec)
        v.code(0x2f8f288, 0x5fc)
        v.slot(0x4ae89c8, 0x2f8f288)
        v.stub(0x4b6c300, lambda m: handle(m.u.reg_read(UC_ARM64_REG_X8), buff))
        v.stub(0x4a4ea10, lambda m: None)
        v.stub(0x4aec430, lambda m: m.reg(UC_ARM64_REG_W0, 911352))
        v.stub(0x4b37ea8, lambda m: None)
        for slot in [0x4ac5308, 0x4aac108, 0x4ab9820]:
            v.stub(slot, lambda m: None)
        for reg, value in [(UC_ARM64_REG_X0, controller), (UC_ARM64_REG_X1, target_ref),
                           (UC_ARM64_REG_X2, parent_ref), (UC_ARM64_REG_X3, params),
                           (UC_ARM64_REG_X8, result)]:
            v.reg(reg, value)
        v.start(0x2fdd9dc)
        assert q(result) == buff
        assert q(execution + 0x130) == source
        assert q(execution + 0x118) == target
        assert v.read(execution + 0x224) == 1135
        assert [v.read(execution + offset) for offset in [0x190, 0x194]] == [count, count]

        # Run the original ordered actor fragment after the clone/target update.
        v.code(0x36ac158, 0xf4)
        actors = []
        v.stub(0x4abab08, lambda m: actors.append(hex(q(m.u.reg_read(UC_ARM64_REG_X1)))))
        v.q(0x49affc8, 0x20f000)
        v.q(0x20e000, execution)
        v.reg(UC_ARM64_REG_X20, 0x20e000)
        v.reg(UC_ARM64_REG_SP, 0x30f000)
        v.reg(UC_ARM64_REG_X23, 0x30f0a0)
        v.u.emu_start(0x36ac158, 0x36ac24c, count=1000)
        assert actors == [hex(source_actor), hex(target_actor)]
        return dict(count=count, swappedSourceAndOldTarget=swapped,
                    source=hex(source), oldTarget=hex(old_target), target=hex(target),
                    execution130=hex(q(execution + 0x130)), execution118=hex(q(execution + 0x118)),
                    origin224=v.read(execution + 0x224), actorComponents=actors,
                    parent190=v.read(execution + 0x190), parent194=v.read(execution + 0x194),
                    calls=v.calls)

    regions = [('target wrapper', 0x2fdb714, 0x4c),
               ('guarded target caller', 0x2fdb874, 0x220),
               ('Execution-clone child creation', 0x2fdd9dc, 0x2ec),
               ('Execution clone ordinary body', 0x2f8f288, 0x5fc),
               ('ordered action actor fragment', 0x36ac158, 0xf4)]
    slots = [0x4aec310, 0x4aec340, 0x4aec480, 0x4ae89c8]
    assert [rel[a] for a in slots] == [0x2fdb714, 0x2fdb874, 0x2fdd9dc, 0x2f8f288]
    return dict(
        nativeImage=manifest, targetCalls=0,
        fixtures=[case(count, swapped) for count in [1, 2, 3] for swapped in [False, True]],
        relocations=[dict(slotRva=hex(a), targetRva=hex(rel[a])) for a in slots],
        code=[dict(name=name, rva=hex(a), length=n, sha256=hashlib.sha256(data(a, n)).hexdigest(),
                   bytesHex=data(a, n).hex(), assembly=dis(a, n)) for name, a, n in regions],
        endpoints=['Generation-valid parent/target/source and parent actor slots are supplied.',
                   'Pool allocation, configured-combine lookup and Buff configuration initialization are supplied.',
                   'Optional container copies are inert with empty prepared containers; reference lifetimes remain valid.',
                   'Actor components at2b0 are supplied; ordered vector appends record the original arguments.'],
        limits=['Actual Execution-clone creation and complete ordinary clone body execute before the ordered actor fragment.',
                'Parent118 is a distinct old target; child118 becomes the request target while130 preserves the parent source.',
                'This differs from direct SkillUseContext creation used for911351. Full Buff startup/registration and accepted damage are not executed.',
                'Actor-list staging identifies ordinary roles under the supplied parent, not native beam-service geometry or live attachment.'])
