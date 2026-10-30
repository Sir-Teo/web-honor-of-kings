# Runtime ValueProperty vtable identity diagnostic

The first passive Angela stat collector stopped at its compiled-vtable guard. The retained wrapper's current vptr is an anonymous runtime-memory address, while source constructors initially install a GameCore static vtable. The correct response is to bind the runtime vptr through its source relocation map, rather than admit the familiar property offsets.

Source ValueProperty constructor`2fcb500` writes compiled vtable`4772520`, then calls`1f6be8c` at`2fcb5b0`. That bridge passes the address of direct global manager storage at`4d810b0` to`1f4ad78`; its ADRP+ADD does not load a pointer cell. The manager first tests its accepted vtable range at`+b0/+b8`, otherwise searches sorted entries at`+490` with signed count`+498`. Entry stride16 contains the original vtable key and a value reference.

The found value contains signed object-base offset`+0` and layout descriptor pointer`+18`. Descriptor`+18/+20` supplies field-array pointer/count. Each32-byte record has field offset`+0`, flags`+c` and replacement vptr`+10`. At`1f4aea4`, bit3 clear jumps directly to the replacement store at`1f4af60..64`. Bit3 set takes additional current-pointer range/map guards. The retained ValueProperty field0 record has flags4, so it takes the unconditional store. Thus the post-construction vptr need not equal the compiled static vtable address.

[capture_native_valueproperty_identity.py](../tools/extraction/capture_native_valueproperty_identity.py) is a separate bounded passive diagnostic. It validates current module/load bias and exact retained relocation-consumer instructions, re-resolves the host actor and expected generation/cfg142, and follows this map. It searches only the four known compiled wrapper-family keys. It requires zero object-base offset, exactly one field0 vptr record with bit3 clear, a unique replacement-vptr match and stable host/map/vptr endpoint checks. It never scans the heap or invokes native functions. Unproved alternatives stop the diagnostic.

```sh
python3 tools/extraction/capture_native_valueproperty_identity.py \
  --label angela-wrapper-map-FRESH \
  --expected-actor CURRENT_ACTOR_ADDRESS \
  --expected-generation CURRENT_GENERATION
```

The root worker owns live reads and private results in `hok-reference/recovered/current-tutorial`. The completed root-owned1028-b diagnostic uniquely bound base `ValueProperty`. The production stat collector now uses the same fresh source-map traversal for each runtime vptr; it does not blindly reuse that diagnostic's cached address. A derived, ambiguous or missing match remains blocked. Family binding alone does not prove effective AP or damage attribution.

[valueproperty-runtime-identity.json](../public/reference/native-combat/valueproperty-runtime-identity.json) pins the diagnostic source and retained constructor/relocation code. Its generator uses static retained artifacts only. Python compilation, CLI help and synthetic admission/revalidation tests have been checked. No live diagnostic was run by this worker.

The initial diagnostic inverted that TBZ condition and required bit3 set. The retained partial capture proves why it stopped: the single field0 record at map value`0x73d39732d8` has flags4 and replacement vptr`0x72f98f3ab8`, matching the captured wrapper. The corrected diagnostic accepts only the source-proved unconditional bit3-clear route and still rejects conditional routes, missing/duplicate records or changing endpoint identity. The failed partial capture lacks complete probes/end brackets, so it does not by itself authorize production admission.

The shared resolver now retains every used map read for revalidation, including all binary-search entries and found map-value/descriptor/field bytes. The diagnostic and production collector compare those bytes again after their sample, alongside header/range and host/wrapper checks. Tests mutate search keys, descriptor contents and replacement fields while leaving manager pointer/count unchanged and confirm rejection. Sequential equality still cannot exclude ABA changes.
