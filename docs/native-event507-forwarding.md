# Event 507 forwarding to message 1219

The corrected passive capture binds a positive native observer chain in the restored clone. The root event manager has one enabled event 507 main listener and zero once listeners. Its delegate forwards event 507 into a second event manager, which independently has one enabled main listener and zero once listeners. This replaces the earlier open question about whether this particular frozen state has observers; it does not establish registrations for a live Angela cast.

The observation is PID 3236, host hero 169, paused frame 428/logical time 28248. The collector freshly resolved process, mappings, root, frame and host before reading. Every used range was reread; used bytes, mappings and PID remained equal. The full maps files differ. These sequential reads are not an atomic snapshot. The first capture and the first forwarding attempt remain unchanged; the portable artifact uses only the fresh corrected `event507-forwarding-verified-1031` capture.

The chain is:

1. Root manager `0x6ee7a8c638`: inline delegate invocation `3b3bfac`, member function `3dca334`, adjustment zero, receiver `0x6ee7aa29e8` after removing its top-byte tag.
2. `3dca334 → GOT 4bb7180 → 3dca308`: reads receiver `+38` and forwards the payload through `3931dc4` to event 507 on manager `0x6ee7a97c60`.
3. Second manager: delegate invocation `3b19c54`, member function `4530bc0 → GOT 4bfda30 → 4530b20`.
4. Original callback `4530b20` filters payload owner `+0`. With its host predicate true, actor field `+58` must be 0 or 4. Otherwise host holder `+b8` must match actor `+64` or `+68`. Accepted payloads pass actor ID `+34` and payload fields `+18/+1c/+20` to `3ef8270` through GOT `4bc2c30`.
5. `3ef8270` returns when root byte `+315` is nonzero. Otherwise it allocates 20 bytes through queue global `49b1268` and helper `4bd70a0 → 40a5964`, writes the message below, then submits through the queue object's virtual `+10`.

| Offset | Type | Written value |
| --- | --- | --- |
| 0 | uint32 | 1219 (`0x4c3`) |
| 4 | uint32 | Actor ID |
| 8 | uint32 | Payload `+1c`, remaining time |
| 12 | uint32 | Payload `+20`, total time |
| 16 | uint8 | Payload `+18`, skill slot |
| 17–19 | bytes | Unwritten by this writer |

The source trace ends at queue submission. It does not classify message 1219 as UI-only, exclude downstream Action/root mutation, or establish the final Angela R cooldown timing. The host predicate, allocator internals, queue implementation and managed/outgoing consumers are outside this proof. No device callback was invoked.

`public/reference/native-combat/event507-forwarding.json` embeds the corrected summary, both mapping files, 122 read receipts with bytes, source code bytes/disassembly and relocations. Its 14 offline fixtures execute the unchanged original callback and writer, covering both predicate branches, accepted/rejected actor fields and root `+315`. The host predicate, allocation and queue submission are declared fixture endpoints. Unwritten message bytes retain poison values.

Rebuild with the retained corpus Python environment:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_event507_forwarding.py
node --import ./scripts/reference-fixtures.mjs --test tests/native-event507-forwarding.test.mjs
```

The tests validate embedded receipts without accessing the external capture or an emulator. The generator performs no device access. The separate new collector `capture_native_event507_forwarding.py` is passive and bounded; it follows only the exact identified forwarding member and stops at the second callback.
