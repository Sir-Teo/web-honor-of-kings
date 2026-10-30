Ordinary basic cooldown state

`src/native-basic-attack-cd-state.ts` adds a small integer state layer beside the existing calculated-CD arithmetic. Its immutable proof is `/reference/native-combat/basic-attack-cd-state.json`, generated offline by `tools/extraction/build_native_basic_attack_cd_state.py`. Sixteen fixtures execute unchanged whole ARM64 countdown, setter, cache-refresh and reset bodies against explicit prepared memory. Logging/feature gates and readiness notifications are host no-ops; timer arithmetic and encoded stores run original instructions.

State fields are remainingMs (native+3c), totalMs (+40), cachedCalculatedMs (+44), and ready (Slot+35). Native words encodeROR19 and decodeROR13; exported encode/decode helpers preserve signed32 boundaries exactly.

The ordinary update2c47f20 returns immediately when either special flag is active or Slot+35 alreadyready. Otherwise, after rate adjustment, SUBW subtracts effective integer delta from remaining. A result<=0 storesremaining0 andready1. Exact equality reachesready; overshoot is not carried by this helper. The native slot0 smart-overshoot branch is explicitly excluded.

Setter wrapper2c48d58 stores the supplied total+40, then2c48b70 stores remaining+3c and setsready precisely when the requested remaining equals0. Source negative setter inputs leave readyfalse; the browser helper admits only nonnegative setter inputs. Tick preserves native signed32 subtraction behavior, including source boundary fixtures.

Cache refresh2c48988 updates calculated cache+44 only when the calculation changes and flag38 isfalse. It does not replace remaining or readiness. Starting a timer from its cached calculation is a separate caller-selected operation: `nativeSetBasicCooldown(state,total,total,admission)`.

Pool reset2c47e7c releases the owner handle and clears its counter/cache/flag fields. It does not writeSlot+35. Accordingly, `nativeResetBasicCooldown` preserves the provided readiness bit and must not be used as an attack-rearm operation.

Positive initial writepoints are retained: SkillCD initializer2c4a42c zeroes3c/40/44; SkillSlotInit2fa6980..84 writeshalfword0x100 atSlot34, making byte35 ready1. `nativeInitialBasicCooldownState(true,true)` represents those explicit selected writes. This does not prove every later initialization callback preserves them.

Every operation requires the admission object `{ordinarySlotZero:true,noSpecialFlags:true,noRateAdjustment:true,noSmartOvershoot:true,notificationEffectsExcluded:true}`. The effective integer delta and browser update phase remain caller-owned. Normal native owner presence, callback scaling, smart carry, notification effects, action speed, animation release, targeting and cancellation remain separate. No current timer state was captured, no Game/UI code was edited and no target operation was invoked.
