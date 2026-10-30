# Native actor display-position edge

The retained legacy single-message output opcode1015 is `SGC.NtfActorMovementData`. Its52-byte `DisplayInfoData` payload has exact registered types and offsets:

| Payload offset | Field | Type |
| --- | --- | --- |
|0|actorID|UInt32|
|4|forward|VInt3|
|16|position|UnityEngine.Vector3|
|28|groundY|Int32|
|32|rotation|UnityEngine.Quaternion|
|48|parentObjID|UInt32|

The native writer `3eed968` copies this payload unchanged. The managed dispatcher registration at `5d073b4` selects index1015; its actual initialized MethodInfo resolves to `SGWCore.NtfActorMovementData5d687c8`. That callback forwards to `SGC61091f8`, which finds the actor and calls `ActorLinker.UpdatePosition(ref DisplayInfoData)684848c`.

The actor linker stores the three position floats at `+524/+528/+52c` and passes them unchanged through slot `ec34728` to the named **UnityEngine.Transform.set_localPosition** method at `bedbb00`. It is a local-space setter. This is not proof that these floats are world coordinates or that any parent transform is identity. The separate parentObjID branch stores an actor reference and notifies registered components with the referenced Transform; it does not itself prove a Transform.SetParent call.

The nearby VInt3 field is **forward**, not position. Its conversion helper cannot establish the missing position conversion. The independent integer groundY field goes through `VInt.op_Implicit7c4e324`; that is also distinct from the three position floats.

The single-message writer has no verified active caller. The shared-frame source path below independently supplies the position field. The positive native path found so far is ActorRoot387771c, which forwards its stored position and forward to an underlying object virtual100. The registered Physics::Transform constructor3899770 writes vtable48f43e8; its virtual100→3899a98 has the matching position/forward signature. Registered Physics::LerpTransform constructor389c64c extends this class and writes vtable48f45f8; virtual100→389c74c stores the integer position in its interpolation state. Its additional float arithmetic includes forward/quaternion conversion, so those adjacent operations must not be labeled the position-output conversion. Concrete active-mode transform attachment still needs an exact join.

## Shared-frame route and exact position conversion

Named `SGW.GetDisplayData4e0291c` sends command364. The retained native command table resolves this to handler3eed9f4, then4bbe720→3e987c0→function slot4bc52f8→3f39b3c. That function returns the selected root280 wrapper implementation's virtualC0 display buffer; its count getter3f39b70 reads global4dc256c. Slot4bc52f8 is a function pointer, not the display buffer.

The source producer3f3981c obtains a native world list through virtualB0, sizes the vector at4dc2550 and fills52-byte records. Its registered source callback pair49dd7d8→3f39ac4→4bc52e8→3f3981c is supplied during3f39ad0 initialization to the root280 wrapper3546958. Concrete selected-mode wrapper implementation and execution at the legal-screen capture are not claimed.

At3f39934–3f39984, the producer reads the native transform virtual1F0 integer position. It resolves the packed/cell representation when required, signed-converts each of X/Y/Z to float32, and multiplies each by **float bits0x3a83126f**, or0.0010000000474974513. It writes the results to payload offsets16/20/24, exactly the registered Vector3 position field. The retained pointer chain is49b03b0→4bf8168→4c010e8. This is the actual position conversion, independent of the nearby forward-vector arithmetic.

The managed shared-frame path at BattleLogic678b1f8–678b248 obtains pointer and count, then calls ActorManager.RefreshAllActorPositionByMovementDataCache5b80fc0. That consumer steps52 bytes per record and calls the same ActorLinker684848c. Its localPosition setter thus applies to this source path without assuming use of opcode1015.

For the ordinary native transform representation,1000 integer position counts correspond to one local Unity coordinate unit. The remaining parent/cell/origin policy and concrete actor component installation should remain qualified; this report does not assume localPosition is an absolute world position or claim an observed running battle. Combined with the independently proved normalized movement step, direction should be normalized in native coordinates before mapping through an anisotropic browser bridge.

Reproduce the retained packet edge without a device:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_display_position_evidence.py
```

The result is `public/reference/native-combat/display-position.json`, with bounded code, pointer/type/field-offset receipts, metadata SHA, and exact method-slot joins. No app code is changed by this generator.

A passive selected-module executable snapshot is retained outside the web repo at `/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so`. Its manifest records40 chunks covering both executable PT_LOAD file regions,40,153,952 bytes, source/derived SHA, mappings and every passive receipt. Only executable file-backed bytes were replaced in the derived ELF; other sections retain original source bytes. The image is non-atomic, and cached receipt times may precede the generator's latest mapping check. The corresponding `tools/extraction/capture_native_executable_image.py` performs no target calls, writes, UI input or process lifecycle changes.

The exact8,718 native registered class names are also retained at `/Users/teodev/Developer/hok-reference/recovered/native-class-name-index/names.json`, validated against their source Murmur name hashes. Relevant unresolved synchronizer candidates include ActorSGWBatchMessageManager, ActorSGWBatchMessage, SyncLogicPosition, ActorConnect and Physics::LerpWorld. A candidate name or a failed direct xref search is not an execution proof.
