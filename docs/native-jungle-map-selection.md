# Current jungle design selection

The [current-map proof](../public/reference/native-jungle-config/current-map-selection.json) joins23 generation-valid groups from the paused native practice to the alternate shipped design`1cd66375ce632345`. All23 uniquely match using spawner metadata,11 timer fields, display delay and physical point position. The primary design`a52159d957e9f607` used by the earlier browser inventory matches only11.

This changes the next implementation step: the native comparison needs the alternate camp species and timings. For example, the live Jaguar startup delay is27,800ms rather than the primary28,001ms, and the alternate includes BlueBird/DaJingLing/LizardStop/HuluMonkey families absent from the primary inventory. Existing primary proofs remain unchanged and apply to their own configured design.

The reads follow the current Map handle/generation and vector, validate all23 group generations, then bind the actual startup/notification/spawn method targets. The objects use a heap vtable whose selected entries point directly to the recovered bodies. Comparing only the original image vtable address would have misclassified them.

Each spawner has ActorMeta type1 and literal difficulty0. Nineteen tracked actor handles independently reproduce their spawner metadata; four older objective lists are empty. Difficulty0 is not silently rewritten to1. Each point's own FrameworkObject/Transform links yield native packed position and forward values. Rounding the independently composed authored world positions reproduces every observed integer position exactly.

Native component IDs differ from the matched authoredUIDs by15 in these samples. IDs were excluded from the matching algorithm; the constant difference does not prove a general remapping rule.

The captures are sequential paired reads at one paused frame with stable Map/object generations, rather than an atomic snapshot or recorded birth/death history. The current vector does not establish initial scene registration order, omitted groups, full map/artist identity or every scene subsystem. Normal camp activation, difficulty/provider overrides, AI, body installation, death/respawn and the browser scheduler remain separate work.

Reproduce with`python3 tools/reference/build_native_jungle_map_selection.py`; run`node --test tests/native-jungle-map-selection.test.mjs`. Each phase's complete retained evidence is packed into one carrier with a per-file offset/length/digest manifest, preserving all raw bytes and paired endpoints without thousands of small files.
