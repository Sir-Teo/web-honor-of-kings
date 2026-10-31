# SetAttackDir template defaults

The separate `set-attack-dir-defaults.json` addendum closes the omitted flag left
open in `flash-recorded-direction-consumer.json`. It preserves that earlier proof.

The template registration at `3fbec1c..3fbece0` binds its factory pair and the exact
member names `attackerId`, `bIgnoreNoMoveRotateAbilityFlag` and
`bChangeRotateByFlash`. The retained passive reflection schema independently
binds their native offsets `4c`, `50` and `51`. Factory relocations join
`49c4a00 → 28899ec → 4a9a520 → 28899e0 → 49ff110 → 2889a24`.
This identity does not depend on the encrypted template-name literal.

Three whole original constructor fixtures begin with zero, AA and FF memory.
Each installs vtable `465de08`, writes `ffffffff00000000` at `4c..53`, and points
the dynamic-reference carrier at `53`. Thus attackerId defaults to −1, all three
booleans default to false, and reference flags start clear. The instrumentation
callee is an explicit no-op; the native constructor stores execute unchanged.

Angela S3 authors only attackerId 0 in its initial SetAttackDir event. With a
fresh, unchanged full template and no reference/runtime overrides,
`bChangeRotateByFlash` therefore remains false. The recorded-direction consumer
returns at that flag gate without reading or removing the key or submitting a
direction request. This adds no automatic Flash redirection to the ongoing beam.
RotateActor commands, effective Flash eligibility and actual beam pose remain
separate consumers. No Game or production helper was changed.
