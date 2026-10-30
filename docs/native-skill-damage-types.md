# Native ability damage types

The retained source configured hit branches have these damage types. They are not assertions that every branch executes in one cast or that actor state cannot override the final type.

| Hero | Basic attack | Ability1 | Ability2 | Ability3 |
| --- | --- | --- | --- | --- |
| Angela142 | Physical | Magical | Magical | Magical |
| Arthur166 | Physical | Physical replacement attack | Physical | Magical |
| HouYi169 | Physical plus conditional magical branches | Physical plus conditional magical replacement branches | Magical | Physical |

Evidence is in `public/reference/native-combat/skill-damage-types.json`. Reproduce with the reference Python environment:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_skill_damage_profile.py --reference /Users/teodev/Developer/hok-reference
```

The exporter validates98 exact original AGE files by full64 canonical path/hash,61 native event-template schemas,58 reached SkillCombine records,24 hurt-function records, and the registered SkillFunc55 callback. It preserves each track's conditions, skin selectors, enabled/kind flags, event phase flags, source offsets and serialized values. Omitted properties are not filled with guessed defaults. The source SkillCombine table79 is d87f9dff4a929959,13,612 records of1048 bytes; its retained resident equality is established by the boot effect ledger. Original code/table6 and startup resource7 qualifications remain explicit.

## Hurt-function consumer

Native metadata fields RES_SKILLFUNC_TYPE_PHYSHURT=0, MAGICHURT=1 and REALHURT=2 are independently bound to SGSkill::SkillFuncHurtDelegator registered methods. Physical callback41316E8 passes type0; magical413175C passes1; true41317D0 passes2. Common41310E8 forwards the value through412DDA0 to builder412E348, which writes it into the hurt payload at+FC at412E5C4. The mitigation.json ledger preserves those registrations, callback pointers, receipts and instructions; this damage profile links its exact SHA.

The native actor-flag branch412F790 can convert configured physical/magical0/1 into true2. Thus the source configured function type is distinct from the effective payload type after actor-state processing.

## Ability and replacement joins

Angela source AGE HitTrigger references reach142100,142200 and142300; all contain MAGICHURT1. Arthur's second ability follows its spawned S2B0→self combine166250→prefabS2E5→target combine166200, which contains PHYSHURT0. Arthur ultimate reaches166300 and166310, both MAGICHURT1.

Arthur's first ability is a replacement setup: its ChangeSkillTriggerTick serializes changeSkillID16603, recoverSkillID16600, effectTime3000. SkillCfg16603 points to A4. Its hit triggers reference166100 and166101, both PHYSHURT0. The profile records the configured replacement and preserves trigger conditions; it does not treat the setup as immediate hit damage.

HouYi second ability reaches169200 and169210 with MAGICHURT1. His ultimate reaches169300 with PHYSHURT0. These source types are taken from the native functions rather than inferred from animation or hero identity.

HouYi first ability applies self combine169100. Its function55 is the native CHANGESKILL function, with raw parameter0=0 and parameter1=16903. SGSkill::SkillFuncSpecialDelegator method11 has attribute55 and callback371F290→slot4B3C070→actual371EA60. The callback reads parameter1 at371ED08, retains it inW21 and constructs the slot/target replacement payload at371EF84, then dispatches through4B34AF0. The consumer also contains native context remapping, which remains qualified.

SkillCfg16903 points to A4. The main A4B0 conditional hit carries physical169020 and magical169021; another conditional A4B11 hit carries physical169030 and magical169031. Other strengthened branches and conditions remain in the graph. Ordinary HouYi A1 similarly reaches physical169000/169010 and a conditional magical169011 branch. A single unconditional damage-type label would erase those source branches. Their raw parameters are retained, without claiming a damage amount, coefficient interpretation or that all magical branches are nonzero in every actor build.

No damage formula or coefficient units are asserted here. This profile does not resolve all trigger filters, cancellations, target selection, dynamic skill replacements, native defaults or input-to-hit timing, and no active cast was executed.

The same generator writes the small synchronous `src/native-skill-damage-profile.ts` module. Its12 keys use native hero ID×100 plus slot×10, where slot0 is the basic attack. `nativeUnambiguousSkillDamageType(skillId)` and `nativeSkillDamageTypeForRoute(nativeHeroId,slot)` return0/1/2 only for a single configured branch type, and `undefined` for mixed HouYi basic/S1 or unknown routes. Source ledger and mitigation SHA256 values are embedded; full programs and branch gates stay in JSON. Source-fixture tests check the current hashes, all12 route sets, mixed-route behavior and the small bundle size.
