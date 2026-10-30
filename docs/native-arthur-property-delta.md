# Arthur current Property5 and Property15 delta

`src/native-arthur-property-delta.ts` ports the narrow source-bound activefunction1/dynamicCfg0 getter branch. Its proof is `public/reference/native-combat/arthur-property-delta.json`, SHA-256 `94f9635b86c8e0c22451042a63a0f45b47aef39d2e2423c7167a6bd44c973e5f`.

Fresh guarded captures `property-getter-inputs-1029-bd` and `property-base-callback-1029-be` bind Arthur166/gen2217, ValueProperty wrapper/gen79 through the actual constructor-relocation map, property5/gen4058 and property15/gen4070, matching owner handles, current role-level object/gen11 and all getter inputs. Paired bytes and full maps were stable. The role level decodes15; this is separate from learned skill ranks.

Both properties use the actual active callback virtual10=3b07d08 and stored function20=2fcf6dc→2fcf684. DynamicCfg78 is zero; parent contributions are absent, wrapper context modifiersB04 are zero, explicit override8c/post-transform90 are zero, and the sole conversion key18 misses properties5/15. The optional healing override wrapperF0 is null. These guarded facts permit evaluation of the whole original getters in host ARM memory; no getter was called in the game process.

The observed getter results are:

| Property | Base getter | Current getter | Current−base |
| --- | ---: | ---: | ---: |
|5, maximum HP |8064 |8224 |160 |
|15, movement |3850 |5062 |1212 |

The base getter **includes role-level growth**. It invokes the active callback with flag0, which selects2fcf17c and computes raw base48 + trunc(wrap32(growth4c×(level−1))/10000), then source clamps. Property5's captured raw fields are base3628 and growth3169000, exactly equal to the source Hero166 row retained in `native-balance/baseline.json`. At level15 their source baseline is8064. Therefore selector17's current extra-HP input is160; subtracting the level-one3628 from total8224 would incorrectly count level growth as extra HP.

The current getter's flag1 path adds actual modifiers and applies source percentages/clamps. Property5 has flat58=160; this capture does not establish what produced that flat modifier. Property15 has raw base3850, growth0 and decoded percentage64=3150. Its effective total5062 and net delta1212 come from the complete getter, rather than labeling raw encoded64 as a movement delta. Current HP remains a separate encoded wrapper+B8 value; maximum-HP property5 is not current HP.

`nativeArthurActivePropertyDelta(terms, admission)` accepts source decoded fields and level. It preserves signed32 growth/extra multiplication, signed64 percentage products, inner and outer clamps, negative-value policy and final wrapped subtraction. Its admissions intentionally exclude different callbacks, dynamic IDs, inherited/context overrides, matching conversion keys and healing wrapper overrides. It exposes the base/current/delta values and the Property5 healing input under those exact conditions.

Twenty-three differential fixtures execute complete original base/current/delta getters and the Property5 healing wrapper: two actual captured input sets plus explicit level1/2/15 and HP/speed modifier calibrations. Getter outputs are never stubbed. Two tests and TypeScript pass. These are guarded sequential source inputs, not an observed healing event or modifier attribution. No Game or old proof files were edited.
