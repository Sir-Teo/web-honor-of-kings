# Preferred skill promotion and the PreChangeSkillSlot route

The named managed `PreChangeSkillSlot` path is an outgoing packet/typed indicator route. It does not supply positive evidence that an input press promotes native preferred skill 14231 before the controller's abort/readiness checks. The complete ordinary second-R routing question remains open.

The retained managed route is:

1. Packet reader `SGCSkill.PreChangeSkillSlot`, method 209814 / `5d9f780`, consumes an 8-byte flat packet containing actor ID at byte 0 and slot byte at 4. Retained observed GOT `e9f5630` points to typed method `6291008`.
2. `6291008` uses `ActorHelper.GetActorLinker`, its host-actor check, and the linker's `+48` skill component, then calls `SkillLinkerComponent.PreChangeSkillSlot` (`5b9c4cc`) through GOT `e9d0fd0`.
3. `5b9c4cc` indexes the managed skill array at `+28`, gets that skill's indicator at `+110`, and invokes `SkillControlIndicator.PreChangeSkillSlot` (`67a078c`) through GOT `ea0c2c8`.
4. `67a078c` obtains `CBattleSystem.FightForm`. When its selected-slot field matches the indicator's skill-slot type, it writes that type to `IndicatorCacheData+8`. The metadata declares `IndicatorCacheData`'s static `_instance` and instance `slotType`; this cache value is a slot type, not a skill ID. The retained method has no SGW/native invocation or native preferred/current-context write.

Sixteen fixtures execute all four unchanged managed methods with explicit actor/type/host/battle/form/cache providers. They cover slot types 1 and 3, host/nonhost, matching/mismatching selection and present/missing form. The only prepared-object writes are the packet cursor and conditional indicator cache slot. These fixtures do not execute a native packet producer or establish this reader's dispatch registration.

The positive native promotion chain is separately retained. `2fa9ff4` is reached through GOT `4ae9d18`; its valid preferred handle is copied from slot `+1e0` into current `+e0`, preferred is cleared, the ChangeSkill unit is stopped and the calculated cooldown cache is refreshed. In `SkillComponent` execution `3688b1c`, a validated slot selected by `SkillUseContext+54` reaches `3688be8..bf4`, calls that promotion, and then reads current `+e0` at `3688bf8`.

On the positively identified controller route, readiness precedes that execution:

- `358f82c..844` calls GOT `4b35a88 → 3685dd8` and rejects a false readiness result.
- After later gates, `358fb94..bac` calls GOT `4b35b28 → 36864c4`.
- That wrapper emits mutable event 493 through `4b5c910 → 39377b8`, then `368661c..30` calls GOT `4b35e88 → 3688b1c`.
- Execution subsequently calls promotion at `3688bf4`.

This proves a positive ordering within that route. It does not prove every ordinary press reaches it with current 14230 and current-use slot 3. Event 493 listeners and the full input path before controller `358f534` remain separate boundaries. The configured 14231 cooldown of 20 seconds is not used to infer admission or promotion timing.

The addendum inventories all aligned native executable instructions for direct `BL` to `2fa9ff4` (none) and unsigned 64-bit `LDR` with immediate offset `d18` (516 candidates, including the positive `3688bec` callsite). Nearby page-context inspection identified the known `4ae9d18` use. This search does not exclude other load forms, register-derived addresses, dynamic function pointers, or other setters of current context. It is not a universal route-uniqueness proof.

The new `skill-prechange-routing.json` includes exact native/managed code bytes, historical registry provenance, positive pointer bindings, source search bounds and the 16 fixture outcomes. It leaves all frozen proofs and Game unchanged.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_skill_prechange_routing.py
node --import ./scripts/reference-fixtures.mjs --test tests/native-skill-prechange-routing.test.mjs
```
