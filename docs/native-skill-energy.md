# Native skill energy costs

`public/reference/native-skills/energy-cost-profile.json` binds the nine selected skills to named `skillDatabin.FindByKey` (RVA0x53f6134), native table62 and the original1088-byte row layout. All4,161,016 resident bytes match the packaged table (`e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33`). The generator retains three source-equal IL2CPP function captures and the registered-field join.

`SkillLinker.Init` passes its configuration member to that loader. `SkillEnergyCost` (RVA0x6b9cd7c) first checks `ShouldCostEnergy`; calculation type0 returns `baseCost + growthPerRank × (rank−1)`. All nine selected rows use this calculation type. Arthur costs0/0/0, Angela40/60/90, and Hou Yi50/40/130 at rank1. Angela's second skill adds10 per rank; Hou Yi's ultimate adds15.

The browser uses this calculation for affordability and deduction. The chosen resource context follows the recovered Magic/NoEnergy factory. Actual battle cast timing, conditional overrides, extra drains, refunds and the separate HUD visibility predicate remain unverified. Reproduce with `tools/extraction/build_native_skill_energy_profile.py`.
