# Current Angela passive stat collector

[capture_native_angela_stats.py](../tools/extraction/capture_native_angela_stats.py) prepares a bounded passive snapshot of the current source-resolved Angela host's AP, MDEF, currentHP and S1 learned level. It does not invoke target functions, write native state, hook code, operate UI or search the heap. Its output remains outside the served app in `/Users/teodev/Developer/hok-reference/recovered/current-tutorial`.

Use a fresh label and the actor address/generation from a current source-backed host endpoint:

```sh
python3 tools/extraction/capture_native_angela_stats.py \
  --label angela-stats-FRESH-LABEL \
  --expected-actor CURRENT_ACTOR_ADDRESS \
  --expected-generation CURRENT_GENERATION
```

The script independently resolves rootcell→root`+2c8`→context`+a8`→HostPlayer`+e0`, validates the expected actor and generation, cfg142/type0, and rechecks the chain at the end. It validates the loaded GameCore bias before reading and brackets data with current FrameSynchr frames/clock. It does not reuse historical169 or Root718 addresses. Sequential reads span frames; endpoint checks do not make them atomic.

AP follows ActorRoot`+188` with generation`+190` to source-bound base ValueProperty. It accepts the compiled vtable`4772520` directly or resolves a runtime vptr through the exact constructor relocation map. A previous diagnostic result is not used as a cached admission token. The property2 object is wrapper`+180`, the same pointer used by the attacker AP snapshot at`2c7ac60`. Property ID`+84` must be2 and owner handle`+a0/+a8` must match the wrapper. MDEF uses property4 at wrapper`+1e0` with the same checks. The collector reports caster MDEF; no locked-target traversal is inferred.

The snapshot getter recomputes values rather than reading an assumed final cache. Encoded integer fields decode with the exact native `ROR13` at`40d46cc`; stores using `ROR19` are its inverse. Current casterHP is the separate encoded wrapper`+b8` field, with its own endpoint stability indicator. It is not maximumHP property5.

A nonzero property`+140` gives getter result0. Otherwise a nonzero decoded`+8c` explicit override returns directly. The ordinary branch is admitted only with no custom callback, no valid inherited-property link, no active wrapper context override array, no post-baseline transform, and a validated empty final conversion map. The exact baseline arithmetic preserves signed32 intermediate products/additions, signed64 percentage products, truncation, native negative policy and clamps. Property bytes, conversion-map header and used wrapper identity/override fields are rechecked. For runtime vptrs, the collector also rereads every used relocation-map search entry, map value, descriptor, field array, range and manager header after stat sampling. Changed contents suppress effective admission even if pointer/count and wrapper vptr are unchanged. Unsupported branches or changed inputs produce `effectiveValueAdmitted:false`, `value:null`, raw decoded inputs and a clearly qualified ordinary candidate.

For S1, the script validates the SkillComponent handle and slot1 handle at`+c0+24`. It follows the native generation-valid override-config branch at slot`+1e0`, otherwise base`+e0`, and checks the selected config's raw row ID14210. The learned integer is plain slot`+10`; its ordinary growth interpretation requires slot`+36=0`, wrapped flag`+a4=0`, positive level and stable used fields. It records other slot changes separately.

[angela-current-stats-collector.json](../public/reference/native-combat/angela-current-stats-collector.json) is the static collector contract, not a live stat result. It pins the collector source, shared runtime-identity proof and nine retained getter code ranges. [build_native_angela_stats_collector_proof.py](../tools/extraction/build_native_angela_stats_collector_proof.py) generates it without process access. Six combined collector/identity tests check source hashes, native decoding/arithmetic and guarded behavior, unique fresh family admission, alternate/aliased-family rejection, changed search-entry/descriptor/field content rejection, and CLI identity requirements.

A stat snapshot is not an event-timed damage proof. Current tutorial modifiers and teammate projectiles can confound observed impact totals. Effective AP can only be admitted for the exact captured branch and stability conditions; blocked values are not guessed totals. Locked-target actor/MDEF/HP and damage attribution remain separate source joins.

The runtime-identity helper follows direct global manager storage, known compiled family keys and unconditional field0 replacement records. Conditional bit3-set layouts, nonzero subobject offsets, unknown families and aliases remain blocked. Endpoint byte equality cannot rule out intermediate or ABA changes; this is still a sequential passive sample.

The collector also supports the separately proved active callback branch in [native-stat-getter-branches.md](native-stat-getter-branches.md): actual callback virtual10/stored function, zero dynamicCfg, valid actor-level reference and sole conversion key18 must all match. This adds actor level growth before the callback's inner clamp and outer final ratio. Nonzero dynamicCfg, other callbacks and other/matching conversion keys remain blocked. All used branch inputs and source bytes are rechecked at the end; a formerly qualified ordinary candidate is not automatically promoted. Nine combined tests pass, including seven independent full-getter host ARM64 fixtures.

Root's private `angela-stats-1028-c` observation resolved the same tutorial Angela actor/generation with stable identity, relocation map and active getter inputs. Both endpoints were frame60456/clock3990096; the admitted effective values were AP18 and caster MDEF108, and selected S1 learned rank2. This is one tutorial snapshot with its exact guarded branches. It establishes neither PvP baseline values nor isolated damage, enemy stats or an event-time recipient. The new separate [target-intent diagnostic](native-current-target-selection.md) preserves those remaining distinctions.
