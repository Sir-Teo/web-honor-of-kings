# Angela S2 initial control impact

Original skill14220 binds S2 root358860a2070bc182. Root track7 spawns S2B1a6a86f9654e2f1e6 at authored200ms with explicitbAgeImmeExcute=true. Its ordinary BulletTriggerDuration track8 selects **only target combine142291**. It does not select pool hurt142200 at that stage.

The exact resident/source table79 row142291 has four176-byte function records, all nSkillFuncType−1. Dependency0, override/mutex IDs0 and dynamic-update0 introduce no alternate configured hurt row. Its prefabS2E91/3888e7cf6a837fdd contains ordinary SetBehaviourModeTick, PlayAnimDuration, ForbidAbilityDuration and TriggerParticle tracks. It has no ordinary SkillFunc/HitTrigger/spawn chain. Three additional skin14211 tracks are excluded from the explicit ordinary14200 context.

Native BulletTrigger template28937ec initializes all self/target combine IDs to0; the authored event changes only TargetSkillCombine_1+b0 to142291. It also leaves extraBuff and triggerBullet false. Bullet component initialization2f58504..18 installs the Bullet layout kind1 into its shared hit component. The common target-list stage2f4ff00..5020c reads Bullet offsetsb0/b4/b8 and appends only positive IDs before combine dispatch. Thus no unconfigured second target or self combine is invented.

This supports removing a standalone browser impact damage packet for this exact profile. It does **not** assert that HP cannot change on the impact frame: the track8 condition also enables the independent pool's142200 hurt producer, and reactive buffs/other actors remain separate. Pool start/first-hit/cadence, movement and collision admission require their own source consumers.

The control rowduration1000 and authored animation/ForbidAbility1500 differ. This proof deliberately does not collapse their combined lifetime/stop policy into an assumed stun duration.

Evidence:`public/reference/native-combat/angela-s2-initial-impact.json`; reproduction:`tools/extraction/build_angela_s2_initial_impact.py`; compact admission:`src/native-angela-s2-initial-impact.ts`. Seven native code ranges were passively compared with the retained initialized code image. Three tests replay exact row bytes, no-HURT admission, default IDs and source ranges. No Game/UI/native calls were changed or performed.
