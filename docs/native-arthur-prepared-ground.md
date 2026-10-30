# Prepared full-cache primary point and ground providers

`src/native-arthur-prepared-ground.ts` exposes three source providers:

- `nativePreparedPrimaryNavPointAcceptance` reproduces the positive key0 branch of35b3570. It returns accepted only after frame/mask policy, bounds and the source-ordered triangle query succeed. The requested point is unchanged and no projection is performed.
- `nativePreparedPrimaryGround` returns the separate height/material outputs of the positive2385180 branch. It does not mutate candidate XYZ or commit an actor.
- `nativeGroundBarycentricHeightRaw` implements the complete2388848 integer height calculation, including signed64 rounding/clamping and the degenerate signed32 average.

The contract deliberately chooses the full immutable `NATIVE_FLAT_NAV_MESH` already used as prepared browser walking geometry. Full retained map/grid/arrays, enabled/override flags, identity frame0, masks129/0/0/0 and the resolved cached world-height receiver0 are explicit admissions. Fresh native equality was established for the full vertex/node arrays and cell340's candidate order; this broader prepared provider does not claim a fresh all900-cell order capture. Existing cell340 proof/helper files remain unchanged.

Current selection is independently bound by fresh capture `target-clock-1029-ad`: EntityE4=0,E7=0,FA=1 and holder74=0 select default10 NavMeshInstance `6ee8d1d758` generation2. Entity1e0/1e4/1e8 are129/0/0. Original237f228 therefore passes include129, excluded-frame mask0, secondary mask0 and caller node-exclusion0 into35b3570. Whole ARM fixtures execute this selector/predicate and the positive ground callback against the prepared cache. Profiling and scratch storage are host adapters; geometry, predicate and height results are not stubbed.

The source rounds barycentric weights to fractions of1024, clamps each weight to0..1024, clamps remaining weight nonnegative and shifts the weighted signed64 sum by10. A zero denominator uses the rounded average of wrapped signed32 heights. Original ARM leaf fixtures cover actual Y0/50 triangles, orientation, outside-point clamping, negative heights and degeneracy.

All twelve nonzero-height cache triangles carry flags32. Current include129 excludes them. Their height arithmetic is verified directly; they are not invented as accepted current-actor ground points. The prepared predicate correctly keeps null primary queries unsupported. Other masks, frames, failed predicates, other-map selection and237fe1c projection remain outside this helper's admission.

`public/reference/native-combat/arthur-prepared-ground.json` records the policy, source hashes, current selection receipts and ARM fixtures. Downstream consumers must preserve the separate height/metadata contract: physical candidateY is not automatically replaced by ground height. Post-step gating, physical commit, leave height correction and notifications remain separate source consumers.
