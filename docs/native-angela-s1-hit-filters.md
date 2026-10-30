# Angela S1 native hit-filter polarity

All five retained S1B child programs contain two `HitTriggerDuration` records with `bFileterOrgan=true`. Under the retained original Duration template defaults, **normal ACTOR_TYPE_ORGAN targets are excluded before hit application**. This supports removing towers/base structures from the existing browser S1 candidate path. It does not supply complete projectile collision or eligibility behavior.

`tools/extraction/build_native_angela_hit_filters.py` generates `public/reference/native-combat/angela-s1-hit-filters.json` and `src/native-angela-hit-filter-profile.ts`. Three tests pass. The generated module exports only the bounded normal-organ exclusion; Game integration is owned by the root task.

## Polarity and initialized defaults

`CoreDef.ActorTypeDef` metadata names HERO0, MONSTER1 and ORGAN2. Category filter2f4c2c0 reads ActorRoot+58 and dispatches through an initialized u16 jump table at10f9bf2. Its passive24-byte capture maps0→2f4c300,1→2f4c31c,2→2f4c338. The original file table is encoded and is not substituted for these initialized values. Actual native slot4ae5078 points2f4c2c0; its complete bounded category range matches retained binary code.

Duration mode0's organ case reads template+262/property28 `bFileterOrgan`. All ten source records set it true and omit property29 (organ-type mask) and30 (enemy-organ exception). The constructor loads q3 from initialized data102b970 and stores it into template+150. A passive read retains q3 words `(0,0,-1,5)`, giving mask+158=−1. The constructor explicitly initializes zero v0 and stores it at254..263, giving omitted exception+263=false. These defaults are established by actual initialization and retained data, not allocator-zeroing or property names.

True Organ flag selects the mask branch. Signed negative mask takes2f4c60c→2f4c6b4; the fallback flag remains true and the false enemy-organ exception leaves w21=true. ActorType2 is not monster1, so2f4c890→2f4c8f4→2f4c9e4 returns1. This result is **exclusion**, not eligibility: consumer2f4bb30 propagates true, filter cascade2f4b554 returns1, and the hit dispatcher2f499e4 branches to2f49cf4, returning0 before combine application. Slots4ae5048/4ae5068/4ae5078 and relevant runtime code are passively retained and verified.

Type0 directly consumes `bFilterHero`: the first track excludes heroes; the second does not set that flag. Type1 consumes `bFileterMonter` and then additional subtype/config predicates. Type4 CALL also has actor-flag predicates. Their complete category policy remains outside the generated boolean. In particular, the wording “second track excludes every possible monster” would exceed this proof.

## Count storage and remaining collision behavior

Native2f4ce60 reads each event component's count dictionary/table at+1d0 using target ActorRoot+34 ID. With positive CollideMaxCount1, a stored count≥1 returns exclusion. Accepted hit dispatch2f51868..80 increments a stored count;2f518fc..928 inserts1 for a new target. This counts accepted dispatch, not necessarily a positive HP change. Component enter2f47880..898 calls actual slot4ac5328→2c355f8, whose initialized code clears the table length+1c.

Duration property76 attemplate+1a0 is omitted in all selected tracks and explicitly defaults−1. It therefore disables the separate component+330/+336 total-collision limiter. TriggerActorCount32/1 feeds a separate candidate budget at2f4e638; it is not shown to be a global per-cast damage count. Neither the per-target table nor triggerId2 proves a shared target set across the two tracks or all five children. The hero-oriented track also references secondary combine142101; its effect/termination behavior remains unresolved here. Do not infer lifetime piercing or a one-target projectile-destruction rule from the counts alone.

The source/native identity is12.1.1.6; the existing PID3236 runtime may contain startup asset diff12.1.1.7. Reads are passive, bounded and non-atomic. No native S1 cast, hit geometry, successful hit sequence or target function invocation was performed. The first manually computed generic-clear capture address was wrong and is excluded; only the corrected receipt atloadBias+2c355f8 supplies clear-code evidence.

## Practice consumer

`Game` now tags every S1 fireball as `scorching-barrage` and excludes ordinary `tower`/`base` targets before collision acceptance. Those browser kinds use the normal organ representation. The projectile is not consumed by an excluded structure, so it can reach a later eligible hero. A simulation regression covers both structures and all five spawned fireball tags. Exact collision geometry/query order, nonhero piercing, passive/repeat damage and visual termination are separate from this first filter correction; the later source termination ledger supplies the next porting step.
