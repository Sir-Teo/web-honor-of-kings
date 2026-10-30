# Native camera code and movement-unit boundary

The shipped native original camera method computes a displacement from zoom; the current evidence does **not** establish one effective gameplay follow distance. In the normal camera branch:

```text
offset = componentMultiply(-direction * (currentZoom + additionZoom), axisRates)
```

The source scene supplies raw zoom18, pitch42° and FOV30°. The input direction derives from a quaternion rotation of native forward `(0,0,1)`; the exact native constants were independently read from the running Unity Vector3 static field block. With a unit enclosing transform, zero additional zoom, unit direction and isotropic rates1, distance is18. With rates1.2 under the same conditions it is21.6. These are conditional mathematical consequences, **not observed battle camera positions**. Neither proves40. The browser's provisional distance must remain labeled provisional until active overrides and rates are bound.

## Build and runtime provenance

The Android package is12.1.1.6. The retained source `libil2cpp-valid.so` SHA256 is `b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86`; active library bytes have the same hash. Active metadata also matches retained metadata SHA256 `e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204`. Startup logs separately record an automatic12.1.1.6→12.1.1.7 diff merge before the legal gate. These library/metadata matches do not establish that every runtime asset remains APK12.1.1.6.

Existing authorized emulator process3236 was observed through read-only `/proc/3236/mem` access using its already available `su0` context. No debugger attachment, target function invocation, process restart, gameplay input or legal-gate acceptance was performed. Addresses apply only to this process lifetime. Reads do not constitute an atomic snapshot.

The library load bias is `0x714e820000`. Runtime::Init callback slot RVA `0xf7c8d38` resolves to RVA `0x3cbd264`, which installs code-registration RVA `0xefd0c40` and metadata-registration RVA `0xefd0cc8`. All105 module method counts sum to363,028, exactly matching metadata. Five captured module pointer arrays join248,179 metadata methods, of which239,121 have nonzero native pointers. ARM64 tagged pointers were stripped of their top byte before reading.

## Exact instructions supporting the formula

| Method / helper | RVA | Observation |
| --- | --- | --- |
| Moba_Camera.GetCameraOffsetLocalPosition | `0x48107f0` | Original fallthrough at `0x4810940` loads zoom+additionalZoom from `this+0xa0/+0xa4`, negates direction and multiplies by their sum. Normal branch reads rates at `+0xb0/+0xb8/+0xc0`; third-person branch reads uniform rate at `+0xa8`. |
| Vector times scalar helper | `0xc329cb4` | Three `fmul` instructions and `ret` at `0xc329cc0`. |
| Component multiply helper | `0x4817a20` | `s2*=s5`, `s0*=s3`, `s1*=s4`, then `ret` at `0x4817a2c`. |
| Moba_Camera.CalculateCameraUpdates | `0x480f1c8` | Loads static native forward and right, calls TransformDirection and Quaternion operators, passes rotated direction into GetCameraOffsetLocalPosition at `0x480f610` / `0x480f898`. |
| Moba_Camera.Start | `0x4809f50` | At `0x480a49c–0x480a4b0`, loads `settings.zoom.defualtZoom` (`settings+0x38`, then `+8`) into `currentZoom` at `this+0xa0`. CalculateCameraUpdates later clamps currentZoom to the configured minimum/maximum. |
| Moba_Camera constructor | `0x481763c` | Initializes uniform and all three axis rates to1 via Tss float constructors; these private fields are absent from the serialized scene settings. |
| GameSettings.GetNonUniformCameraHeightRateValue | `0x5901500` | Original fallthrough at `0x59015f4` calls GetCameraHeightRateValue and returns `(r,r,r)`. |
| GameSettings.GetCameraHeightRateValue | `0x5901640` | Selects a screen/settings-dependent base rate, adds conditional extra height, and supports a positive GM override of the extra. |
| GameSettings static constructor | `0x580ea40` | Sets four base rates to1.2,1.2,1.0,1.2. Retained runtime values match their float32 encodings. |
| CameraSystem.GetNonUniformZoomRate | `0x5afae84` | Combines the GameSettings vector with an additional AGE scalar; a branch can instead return1. |

Registered field arrays independently supply the field offsets used above. The native GameSettings rates at static offsets `0x84/0x88/0x8c/0x90` were read as1.2000000477,1.2000000477,1.0,1.2000000477. Legal-gate camera-height selection was0; it is not an observation of a loaded battle camera.

All relevant public methods have patch/override guards before the original bodies. This analysis proves original shipped behavior, not that those paths must execute after a runtime content update. Current zoom, additional zoom, AGE rate, device/settings extras, outer transform scale, and any effective overrides remain required inputs for exact gameplay calibration.

## Movement units remain unbound

The selected native table rows contain raw movement-speed values3850 for hero166,3600 for142, and3700 for169. ResHeroCfgInfoWrapper.get_iBaseSpeed (`0x579cba8`) reads the raw integer. MoveComponent.SetMoveSpeed (`0x6adde00`) stores its float input into a nested object. Neither proves a raw-to-world conversion.

The selected library's pointer-slot reference to ActorLinker.set_MoveSpeed comes from SGC.NtfUpdateRunAnimPlaySpeed (`0x60715d0`). At `0x6071680–0x6071698`, the callback float is multiplied by4 and sent to that setter, followed by an animator callback. This supports animation playback plumbing; it does not establish actor displacement per second. Matching scene integer positions divided by1000 does not establish that hero raw speed should use the same conversion.

## Reproduction and receipts

`tools/extraction/read_android_process_bytes.py` records bounded byte ranges with package/PID checks and SHA256 receipts. `capture_il2cpp_module_pointers.py` captures selected registered method arrays; `map_il2cpp_registered_methods.py` joins exact module token RIDs to native pointers. `capture_android_library_region.py` snapshots a selected library region in bounded parts; `index_runtime_pointer_slots.py` indexes its native pointer cells. `disassemble_registered_methods.py` uses ELF segment mappings and Capstone to preserve instructions with source-byte hashes. `find_arm64_slot_references.py` produces ADRP+LDR candidates, which require instruction review before being called actual references.

The full source-artifact paths, hashes, field offsets, method RVAs, conditional numerical examples and limitations are retained in `docs/native-camera-code.json`. Large byte receipts and SQLite maps remain outside the repository under `/Users/teodev/Developer/hok-reference/android-runtime` and `/Users/teodev/Developer/hok-reference/recovered`. Static Capstone observations are not REA provider evidence. The earlier scoped REA/Hopper request ended with provider timeout/cleanup diagnostics; it supplies no successful analysis evidence. The source startup, scene-family and aspect continuation is documented in [native-camera-profile.md](native-camera-profile.md), with generated conditional constants and an offset helper; it still does not claim an observed active battle camera distance.
