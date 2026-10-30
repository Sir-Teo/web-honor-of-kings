# Native attribute and cooldown unit proofs

The original shipped code supports three immediate conclusions: raw hero HP and attack enter native value arrays unchanged; raw energy enters actor static data unchanged; and raw skill `iCoolDown` is converted from milliseconds to seconds for native skill UI. Live battle stat initialization, cooldown rank arithmetic, and the physical-defense damage denominator are not yet proved by this analysis.

Code and metadata match the retained APK12.1.1.6 hashes recorded in `native-camera-code.json`. Runtime startup separately merged a12.1.1.7 asset diff. Original methods include hotfix guards, and no battle instance was invoked or observed at the retained legal gate. The following statements describe original method bodies and their static dataflow, not guaranteed active patched gameplay paths.

## HP and attack use raw count units

`CUICommonSystem.SetHeroValueArr` at RVA `0x46f1ce4` calls `GameDataMgr.GetHeroDatabin` into an out-struct at `sp+0x60`. The native record size is960bytes. It loads:

| Field | Raw record offset | Instruction | Native array element |
| --- | --- | --- | --- |
| `iBaseATT` |104 (`0x68`) | `0x46f1ea0`: load `sp+0xc8`; `0x46f1ec4`: call SetBaseValue |1 |
| `iBaseHP` |92 (`0x5c`) | `0x46f1f5c`: load `sp+0xbc`; `0x46f1f64`: call SetBaseValue |5 |

The arithmetic `0xc8−0x60=104` and `0xbc−0x60=92` matches the independently registered relative field offsets. No division or scaling occurs between the field load and SetBaseValue. `SetBaseValue` (`0x46f2334`) forwards the integer to `ValueDataInfo.set_baseValue` and zeroes growth, add/decrease values and ratios. The setter (`0x4727fe4`) stores `w1` unchanged at `this+0xc`.

The raw selected base values therefore remain3628HP/175attack for166,3328HP/172attack for142, and3362HP/166attack for169 in this original native value-array path. This proves raw count units in that path; it does not include skins, equipment, Arcana, game modes or hotfix modifications.

## Independent actor static-data copies

`ActorStaticLobbyDataProvider.BuildActorData` (`0x57ee53c`) calls virtual getters and immediately stores each returned integer. Metadata virtual-slot indices agree for both `ResHeroCfgInfoWrapper` and `ResHeroCfgInfoProxy`. Their getter bodies load the registered raw fields.

| Getter | Metadata virtual slot | Vtable byte offset | Builder call → store | Actor-static destination |
| --- | --- | --- | --- | --- |
| `get_iBaseHP` |27 | `0x2e8` | `0x57ee8d4` → `0x57ee8d8` | `+0x10` |
| `get_iHpGrowth` |40 | `0x3b8` | `0x57ee908` → `0x57ee90c` | `+0x14` |
| `get_iBaseATT` |30 | `0x318` | `0x57ee93c` → `0x57ee940` | `+0x3c` |
| `get_iAtkGrowth` |41 | `0x3c8` | `0x57ee970` → `0x57ee974` | `+0x40` |
| `get_iEnergy` |98 | `0x758` | `0x57ee79c` → `0x57ee7a0` | `+0x24` |
| `get_iEnergyGrowth` |99 | `0x768` | `0x57ee7d0` → `0x57ee7d4` | `+0x28` |

There is no arithmetic between these calls and stores. Energy base values0/640/600 for166/142/169 are count-preserving in actor static data. The builder can later apply optional modifications, so this is not a proof of final live maximum energy.

## HP/attack growth in the original property UI

`PropertyHelper.SetValueDataArrData` (`0x46bf2ec`) receives actor static data at `sp+0x130` and copies its base/growth pairs into ValueDataInfo.Init:

- HP: loads `sp+0x140/+0x144` (actor-static `+0x10/+0x14`) at `0x46bf610/+614`; sends them as Init parameters2/3 at `0x46bf670/+674`, type5.
- Attack: loads `sp+0x16c/+0x170` (actor-static `+0x3c/+0x40`) at `0x46bf6b0/+6b4`; sends them at `0x46bf700/+704`, type1.

Their delegate metadata slot `0xf24f638` retains encoded usage `0x6005cce7`, which decodes to method-definition190067: `PropertyHelper.DynamicAdjustorForMgcEffect` (`0x46bee70`). `ValueDataInfo.get_basePropertyValue` invokes the calculator with selector0; that original branch calls `GenericBaseCalculator` (`0x46bde18`). Init and the base/growth setters preserve their integer inputs.

GenericBaseCalculator reads the registered static field `PropertyHelper.s_soulLevel` (offset8), subtracts1, multiplies by the raw growth integer, performs signed truncating division by10000 using the compiler's reciprocal-multiply sequence, then adds baseValue:

```text
basePropertyValue = baseValue + truncTowardZero(growValue * (s_soulLevel - 1) / 10000)
```

For the selected positive rows and soul levels1–15, the intermediate product stays within signed32-bit range. At level15 the formula yields HP/attack8064/359 for166,6070/303 for142, and6535/357 for169. These are computed original property-UI base values, not observed battle stats. No claim is made that the static UI soul-level field directly drives the native combat simulation.

Energy uses `EpGrowCalculator`, with distinct numerical/proportional branches. Its rank-growth path has not been bound well enough to apply a shared HP/attack formula. Do not derive energy growth simply by analogy.

## Skill cooldown is milliseconds in native UI

`CNewHeroPracticeHeroInfoFormLogic.RefreshSkillInfoData` (`0x61ddfe8`) clears1088bytes (`0x440`) at `sp+0xc70`, then calls `skillDatabin.FindByKey` with that out-struct. At `0x61de244` it loads `sp+0xd30`:

```text
0xd30 - 0xc70 = 0xc0 = 192 = registered relative iCoolDown offset
```

It passes the integer unchanged to `CUICommonSystem.ConvertMillisecondToSecondWithOneDecimal` (`0x46cfe20`) at `0x61de250`. Independent lobby method `CHeroSkillInfoPartLogic.InitHeroSkillInfoViewData` (`0x865208c`) repeats the same connection: output struct at `sp+0xca8`, load at `sp+0xd68`, difference192, formatter call at `0x86523e8`.

The formatter original body computes integer division/remainder by1000. If a positive remainder exists, instructions `0x46cff84–0x46cffa8` convert the integer to float, divide by float32constant1000 (`0x447a0000`) and call GetFloatNumWithSplit with one decimal. An exact multiple uses the integer quotient. Thus raw8000 is8seconds in these native UI paths.

`iCoolDownGrowth=-600` and `iCoolDownGrowthWithLevel=0` are observed table fields for16610. Their application order, rank indexing and interaction with reductions have **not** been proved. The plausible expression `(8000−600*(rank−1))/1000` remains unverified and is not promoted as a shipped gameplay formula. No native proof of a602defense denominator was found in this bounded pass.

## Reproducible evidence

`tools/extraction/disassemble_registered_methods.py` preserves bounded ARM64 instruction lists with ELF source offsets and byte hashes. `annotate_native_pointer_calls.py` annotates conservative same-basic-block pointer calls against the captured slot and method maps. `join_actor_virtual_field_copies.py` joins metadata virtual-slot indices with the builder's exact call/store windows. These are static Capstone observations, not REA provider evidence.

The machine-readable companion `docs/native-balance-code.json` records source hashes, method RVAs, observed/candidate distinctions and hashed external evidence artifacts. The expanded registered-method map includes mscorlib.dll/System.dll/System.Core.dll,270,147methods total, and leaves the original shared database unchanged. No second Hopper provider was started.
