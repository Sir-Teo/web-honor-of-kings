# Equipment healing reduction: verified source and remaining trigger join

Mortal Punisher11210 and Venomous Staff12211 share effects911300/group1130 and911302/group11301. Their original table79 rows bind function33 roots to child911301 with parameter1 and child911303 with parameter30. Both children have row duration2500 and function64 parameters `[1,-3500,0,0,-3500,…]`, with zero growth. The AGE child authoring lasts3000ms; this is distinct from the2500ms configured row lifetime. Cosmetic target filtering gates particles only and cannot establish debuff eligibility.

For installed table208 byte4A=1, original function64 modifies Property35's percentage accumulator64. A complete original modifier fixture applies `-3500`, then removes it back tozero through the actual add/remove helpers, encoded setters and decoder. This branch does not modify Property16 or32. The negative percentage is read directly by healing services; it is not passed through an ordinary nonnegative Total getter.

The shared additive service uses factor `10000 + percent35 - percent43`, then adds flat35−flat43 and floors the signed result atzero under the prepared neutral HP-scaled term. With nominal66, Property35 percentage−3500 produces42; Property43 percentage+3500 also produces42; both produce19. Seventeen whole original lifesteal/healing-service fixtures retain these cases, flat terms and overflow controls.

A terminology correction matters here: event0x59 is function89 `RES_SKILLFUNC_TYPE_CHANGEHEMOPHAGIA`, not the generic SERIOUSHURT property. Property43 is `RES_PROPERTY_SERIOUSHURT`; Property46 is its named resistance property. Function89 contexts on the **damaged target** supply a separate lifesteal reduction after the normal35/43 service. The source-only control does not affect this route. The configured10% nominal floor is then applied. For nominal66, Property35−3500 plus target function89+3500 produces27; function89≥10000 retains6. This addendum corrects the earlier historical proof's broad “serioushurt event59” label without rewriting that captured proof.

The item trigger is still incomplete. Function33 reaches key33 registration through `4134920→22CB084`, but the actual `BuffExtraEffectUnit` callback, meaning of masks1/30 and selected child recipient are not positively bound. Descriptions and cosmetic filters do not close those gaps. Consequently these item passives are **not enabled in Game**. Their existing flat equipment stats and lifesteal continue to work.

Healing channels also need their own caller joins. Ordinary hero regeneration directly adds Property16 before its setter. The generic type3 healing path reaches `2FEBC50→22B56B8→22B668C`, where packet160==3 bypasses the shared service; other selected inputs call22B57EC. Arthur's retained passive amount has selector17. This source call chain alone does not authenticate every Recovery/fountain packet flag, downstream subscriber or effective runtime modifier. No blanket35% reduction is applied to every regeneration, resource, equipment-rescale or revival path. Property46's actual resistance consumer remains unbound.

Evidence:

- `public/reference/native-equipment/healing-reduction.json`, built by `tools/extraction/build_native_equipment_healing_reduction.py`: two admitted items, four exact rows, four AGE programs, registered33/64 handlers and original modifier add/remove execution.
- `public/reference/native-combat/healing-reduction.json`, built by `tools/extraction/build_native_healing_reduction.py`:17 original whole-consumer/service fixtures and metadata names.
- Existing `arthur-heal-receiver-bound.json` retains the generic type3 source order and unresolved final healing joins.

The bounded producer search found no direct key33 emitter in HurtComponent2FE4F30..3010F30 and no matching retained typed callback capture. The next useful seed is the registered `BuffExtraEffectUnit` descriptor/callback or a positively captured incoming event packet. Avoid repeating those bounds or inferring the missing callback from the item text. No new native captures or target calls were made for this investigation.
