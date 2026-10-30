# Angela S1 target-state damage fade

The selected native path supports a100%/30% target-state multiplier. It does not support a uniform50% multiplier on every projectile. The source factor is joined through the actual native calculator and damage modifier; its complete lifecycle/reset policy and successful projectile hit count remain separate.

The reproducible ledger is `public/reference/native-combat/angela-s1-repeat.json`. It checks28 bounded code ranges, seven state fixtures, six integer-stage fixtures, the five source child programs and full resident equality of the newly identified auxiliary table1259.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_angela_repeat_evidence.py --reference /Users/teodev/Developer/hok-reference
```

## Source and calculation

Skill14210 points to S1 root `b6dce0f3c45d047d`. Its five configured child references resolve to S1B1…S1B5. Each child has two source HitTriggerDuration records referencing combine142100. The ledger preserves their exact conditions, filter flags, start/duration times, `TriggerActorCount`, `CollideMaxCount=1`, secondary combine142101 where present, source offsets and hashes. Five configured children are not five successful hits; this report does not infer the collision counter's runtime meaning from its field name.

Combine142100 stores `iOverlayFadeRate=7000` at raw `+0x5c`, `iOverlayMax=0` at `+0x70`, and `bOverlayRule=3` at `+0x57`. The ordinary type1 amount record is unchanged: flat280, growth56 and AP coefficient3000. The meaning of the attenuation comes from its consumer, rather than the name of `bOverlayRule`.

The normal hurt builder at `0x412ef00–0x412ef14` invokes the static calculator's function object at `+0x7c` with the actual `SSkillFuncContext`, then writes its result into HurtData `+0x154`. Initializer `0x2be6324` installs function pointer `0x2be6318` into that object through constructor `0x3ae0048`; its virtual invoke resolves to `0x3ae014c`, which forwards the context to the stored pointer. Trampoline `0x2be6318` follows actual slot `0x4ac1930 → 0x2be6144`.

For the selected positive fade7000 and valid handles, helper `0x2be6144` computes the following basis10000 factor:

| State | Result |
| --- | ---: |
| BuffContext byte `+0x135` is true | Clear the byte; return10000 |
| Otherwise, same-combine target buff count is greater than1 | 3000 |
| Otherwise, selected Instant flag is true and count is1 | 3000 |
| Otherwise, Instant flag is true and count is0 | 3000 if a history entry exists;10000 otherwise |
| Non-Instant alternative, count at most1 | 3000 only when the history entry's marked byte is true;10000 otherwise |

The selected `AGE::SkillFuncInstant` explicitly sets its context flag `+0x236` to true at `0x2aab900`: stack address `+0x23e` minus the context's stack base `+8`. It therefore takes the Instant alternatives above. Invalid handles and a missing/zero fade rate return10000. Negative-rate behavior is distinct and is not applied to this source row.

The target-side count helper `0x2fd9cfc` scans valid buff contexts for the requested combine ID. The history query `0x2fdc3f8 → 0x2d75a60` searches16-byte `SGCore::BuffLogicUnit` entries by combine ID. Its boolean query argument distinguishes entry presence from the entry's marked byte `+0x0c`.

For a new context on the ordinary zero-overlay-max path, acceptance helper `0x2b2f264` counts existing same-ID target buffs. If the count is zero and no marked history entry exists, it sets BuffContext `+0x135=true` at `0x2b2f508`. Existing matching buffs do not set that first flag on this branch. BuffContext reset `0x36ae59c` explicitly clears the flag. It is the reset, not the constructor, that establishes this zero; generic pooled initialization `0x451b514` invokes virtual `+0x28` when its owner argument is null. The selected creation-owner/reset lifecycle still needs a complete caller join before assuming every newly encountered runtime context has that reset state.

## Where the factor changes damage

After the normal damage/armor/crit stages, `0x2fed00c` calls actual slot `0x4aec240 → 0x2fda0a4`. At `0x2fda15c–0x2fda194`, that modifier applies integer operations in this order:

```text
D1 = trunc32(inputStageDamage × HurtData[0x158] / 10000)
D2 = trunc32(D1 × HurtData[0x154] / 10000)
```

Further hooks follow. With the selected unchanged source auxiliary row, the first factor is10000. Thus an input count280 becomes280 or84 at this particular stage;340 becomes340 or102;620 becomes620 or186. These are fixtures of this stage, not final displayed HP damage or a five-projectile total.

The auxiliary association is positive native evidence. Base installer `0x26c1d44–0x26c1d60` installs table1259 into DataMgr `+0x20`; BuffContext setup `0x36ad638` looks up the same incoming combine ID and copies that second DataRef to `+0xd0`. Native table1259's entire822,932-byte buffer equals source key `2d0b780ddf900601`, SHA256 `b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b`. Its9,795 rows are84 bytes each. Unique row142100 is row907, source offset76340. Consumer byte `+0x15` is0 and signed words `+0x38/+0x3c` are0/0, making helper `0x2be6098` return10000 regardless of its count input. The table's native type name is not independently established; these are raw consumer offsets, not invented field names.

## Remaining lifecycle and effect gaps

The history record writer `0x36b0638` forwards combine ID, an action-derived retention length, overlay maximum and a caller flag to the history unit. Getter `0x36ad118` reads the current buff action's declared length at `+0x120`; the selected S1E1 program declares3000ms. Record update refreshes the existing entry's remaining-time word; `0x2d758c4` subtracts its supplied delta and removes expired positive timers. The exact selected write/update invocation order, enable flag, clock delivery, reset policy and cross-originator grouping are not fully joined. A universal “reset at each cast” or “exactly three seconds after each hit” rule is therefore not asserted.

The selected source action omits `effectParamIndex`; the preceding amount proof establishes native default−1 and first-by-type selection of function1. No explicit parameter replacement is serialized on that source event. Native context replacement arrays, overlays and external buffs can still modify parameters. Additional source records28/29 use mark14200; shipped enum names are `ADDMARK` and `TRIGGERMARK`, but their complete passive damage/effect consumers remain outside this report.

The usable narrow conclusion is the actual state-dependent10000/3000 factor and its integer application order. Mapping a browser per-cast target-hit map onto native buff/history state would still be a porting assumption until the remaining lifecycle edges are closed. Code/metadata are12.1.1.6; runtime startup may include the12.1.1.7 resource diff. No Game source changed, no active battle was observed and no target function was invoked.
