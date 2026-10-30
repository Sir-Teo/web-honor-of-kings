# Ordinary hero regeneration in Game

The default match now advances the selected ordinary ValueProperty regeneration producer from Actor time. It replaces the guessed3.5HP/second outside-base heal. Source Property16 is an integer amount per5000Actor milliseconds, with one pulse per update and a retained remainder. This is separate from Arthur's passive, Recovery and the existing provisional fountain effect.

The three unchanged Hero rows supply base/growthRaw: Angela47/21200, Arthur55/36496, Hou Yi41/21664. The selected simple function4 amount is `max(0, base + trunc(wrap32(growthRaw*(roleLevel−1))/10000) + flat58)`. Game explicitly selects flat58=0; the paused native Arthur witness's extra5 remains unattributed and is not copied to every hero. Other item/modifier/ratio/parent/cap branches remain unported.

At the current66ms Actor cadence,75updates total4950ms without ordinary healing. Update76 crosses5016, requests one heal and retains16ms. A large source delta can leave backlog; the producer subtracts5000 once rather than draining a loop. Action-rate/attack-speed and rAF time do not scale the clock. Game selects a fresh accumulator0 and maps its dead flag to source controlstate1, which resets the accumulator. Other live control states use the selected ordinary state4. This is a reconstruction policy, not a claim to cover every native lifecycle state or constructor.

Source ActorRoot passes the unchanged caller delta through the actual wrapper virtual90 to virtual100. Game's selected delivery is its existing Actor phase; complete native component ordering and callback mutation remain separate. Regeneration is evaluated before the existing dead/respawn branch, so a dead update clears partial accumulation before revival. Pause preserves the remainder.

The source direct setter is integer and clamps0..maximumHP. Existing generic damage, passive, Recovery and fountain paths can still hold fractional browser HP. Game explicitly truncates current/max HP at the ordinary pulse before applying the admitted integer setter. This is a bridge for this producer, not a completed native HP pipeline. Positive-delta permission is selected allowed; native EB/override/hooks are not dynamically reconstructed. Diagnostic counters record pulse requests, positive HP changes and downward integer-bridge changes.

The old fountain15%maximumHP/second, mana regeneration and spawn-distance180 admission remain provisional. Ordinary regeneration keeps ticking at base because the source producer has no base/out-of-combat branch. No native fountain fidelity follows from preserving that separate effect.

Seven Game regressions cover all three initial amounts, current role growth/flat0, native logic→Actor delivery, independent Action/render work, death reset, integer setter/cap, base ticking and pause/resume. Five original-source tests cover whole update/pulse fixtures, complete selected stat getters, all three rows and setter clamp/store. Source ledgers are immutable: `hero-regeneration.json`, `hero-regeneration-stat.json` and `hero-regeneration-rows-setter.json`.

The final-build normal browser match reaches2647logic/2647Actor phases,314aggregate pulse requests and player remainder4702ms, exactly2647×66 modulo5000. No warnings/errors were captured. The player stays at base; applied-health/request counts include AI and do not isolate a native HP comparison.

The [validation record](native-browser-hero-regeneration-validation.json) binds the source, tests/build and normal-browser observation for this checkpoint. The preceding [Arthur ultimate checkpoint](native-browser-arthur-ultimate-validation.json) is historical; its observed fractional targetHP and3.5/s limitation precede this ordinary regeneration change. Full core gameplay fidelity remains unfulfilled.
