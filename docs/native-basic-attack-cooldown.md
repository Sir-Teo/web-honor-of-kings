# Native basic-attack calculated cooldown

`nativeBasicSkillCooldownMs(baseCooldownMs,totalAttackSpeedRaw,bAtkSpeedNoInfluenceCD,frameIntervalMs)` models the source slot-zero attack-speed and frame-quantization stage. The frame interval is required. This helper is one eligibility timer, not a complete basic-attack cadence or animation model.

Source fixtures are Angela14200: raw1000 ms, Arthur16600: raw1000 ms, HouYi16900: raw950 ms. All three source flags bAtkSpeedNoInfluenceCD are0. Their raw hero base attack-speed inputs are500,0,1000 respectively. Those raw values are not asserted to equal effective property18 after growth, gear, buffs and overrides.

Evidence: `public/reference/native-combat/basic-attack-cooldown.json`. Reproduce it and the small synchronous `src/native-basic-attack-cooldown.ts` module:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_basic_attack_cooldown.py --reference /Users/teodev/Developer/hok-reference
```

## Native calculation

SGSkill::SkillCD's class identity is established by its native descriptor initializer2C47C74. Its virtual70 entry2C488A4 resolves slot4AC6240→actual2C48304. This function reads the chosen ResSkillCfgInfo row+C0 iCoolDown. The positive skill-ID branch obtains the record through the native skill data bin; the current-slot branch instead reads Slot+E0→+88. The current-slot record installer is now traced: creation2F823FC passes its incoming skill ID through37286C4, which performs the same table62 lookup. Config virtualF0 resolves through ordinary config vtable473C798 to2D2B558; it writes the returned raw row at config+88. Creation passes this exact config handle as x3 to SkillSlot init2FA68B4, which copies it into Slot+E0 at2FA69D0. The actor’s initial slot-zero→hero basic skill-ID assignment remains untraced, so these are still selected source inputs rather than observed active battle values. The source row+60 alternate-config branch is also retained as a limit. The named native table62 loader and full resident equality to source d98d347e2b0c0ac5 are joined through energy-cost-profile.json. Registered field validation confirms raw cooldown offset192 and the influence flag offset345.

After upstream CD growth, callbacks, CDR and special modifications, code2C4870C checks Slot+A8==0. Nonzero slots skip the attack-speed stage. For slot0, it reads the source byte at SkillCfg+159:

- Byte1 skips attack-speed scaling and the frame adjustment in this stage.
- Byte0 uses the whole effective attack-speed property.
- Other byte values multiply attack speed by the byte and divide by100, truncating toward zero.

The getter at2C48750 reads ValueComponent+480 and calls the normal property getter2C2E208. The exact initializer2FD1010..2FD1030 creates property18 from ActorStaticData+18/+1C. Hero copy2A1C5D8..2A1C5EC binds those static fields to raw iBaseAtkSpd/+84 and iAtkSpdAddLvlup/+80. The generic creator aliases its entry+0/+18 handles, so108+18×30+18=480 is the final getter handle for property18.

Property18 uses installed calculator1 at2FCF684. Its dynamic base callback260C478 supplies the base, then4AEBAF0→2FCEFB0→2FCF014 computes Total or4AEBB00→2FCF17C computes Base. Base reads HeroProperty+28 soul level and adds trunc(growth×(level−1)/10000), with native signed32 multiplication wrap. Total includes that same growth term before the ordinary extra/flat/percent modifier sequence. Raw growth values are1500000,1000000,2000000 respectively, equivalent to150,100,200 raw attack-speed units per soul level in this ordinary branch. Dynamic base overrides and modifiers prevent treating these fixtures as the active total.

The arithmetic at2C4877C..2C48790 is signed32-bit:

```text
calculated = trunc((baseCooldownMs * 10000) / (10000 + effectiveAttackSpeed))
```

The multiplication uses native32-bit wrap before division. The ordinary path clamps a negative result to0. The browser helper accepts the ordinary positive-denominator domain and reports unsupported nonpositive factors instead of inventing a fallback.

Call4AC6250 resolves exactly to2C488B0. It reads FrameSynchr+58 through the native world pointer. If the simulation step equals66 ms, the calculated CD is left unchanged. Otherwise, it rounds the nonnegative CD upward to a multiple of66 and adds the supplied frame interval, retaining32-bit addition. The fixed-clock.json proof establishes milliseconds, constructor66 and an active-context override; it does not establish the selected battle's actual period at the retained legal gate.

Examples with explicit66 ms and the raw unmodified inputs: Angela952 ms, Arthur1000 ms, HouYi863 ms. With explicit33 ms the same stage returns1023,1089 and957 ms. These are source arithmetic examples, not measured whole attack intervals.

## Timer and remaining boundaries

Refresh2C48988 calls calculated-CD virtual70 and stores a changed value, encoded ROR19, at SkillCD+44. The reset code clears that cache; the cache does not manufacture a fixed0.9/0.72-second baseline. Update2C47F20 reduces encoded remaining+3C by its time delta, which can itself be modified by a SkillComponent rate callback. Reaching zero marks Slot+35 ready at2C48060..2C48068. Smart overshoot caching, special actor flags and other branches remain outside the compact helper.

The UI's named SkillSlotLinker.GetCDSimpleText6BB00B0 divides the timer by1000 before rounding to displayed integer seconds. Its exact instructions and the native fixed-clock milliseconds proof are retained.

Animation state, action clocks, cancellation, targets, commands and other ability checks can still delay an attack after this timer is ready. A zero cooldown in a minion skill row does not establish minion attack cadence. No gameplay files or shared REA session were changed.
