# Hou Yi16930 gameplay integration

The browser now runs Hou Yi’s ultimate through its recovered root, independent child, trigger, receiver and actor lifetimes. It replaces the old generic projectile, guessed damage multiplier and distance/700 stun. This is a bounded core-gameplay checkpoint, not full gameplay or visual fidelity.

The source is the official Android12.1.1.6/revision5193994 artifact. The separate passive runtime captures come from the task’s patched practice installation, with resource-version and NoCD qualifications retained in `native-hou-yi-16930-native-observation.md`. The installed root/child rate1, slotC8=3, startup flags and actor drain are selected from that frozen capture. They do not establish every normal-match configuration.

## Recovered behavior now consumed by Game

- Slot3 cooldown and source legacy Spell3 speed start at the first positive root pass. Root release is strictly after300ms; a normal child starts on a later fixed Action snapshot.
- Birth uses the caster’s current physical space0 pose and500raw forward offset. Movement independently reads current physical source forward at entry. Its configured17500raw/second movement advances once per child update, preserving per-call integer rounding. The captured first66ms and two later66ms diagonal endpoints reproduce exactly with the supplied captured pose and heading.
- Flight uses the configured full3500×8000×3500 Box and current three-dimensional configured target Sphere. The selected flight query accepts heroes, while the burst also accepts configured ordinary lane minions and excludes organs. Game’s current unit order and all-visible selection remain browser policies. Render state and canvas attributes explicitly expose the known-hero/configured-lane candidate subset and IDs outside it; jungle monsters and unbound actors are not established native no-hit results.
- Seven independent flight windows choose750–3500ms direct control. The prepared6000raw scenario hits the250–500ms bin and installs1000ms control. Burst birth is1200raw above the projectile; its Sphere radius is3500raw.
- Burst damage is physical `800 + 400*(rank-1) + trunc(extraAD*1.2)`, passed through the existing integer armor adapter. It applies once per accepted target. Rank-based slow is a separate nonimmediate1000ms receiver, with saved additive movement contribution and separate undo.
- Root, child, receiver and11002 auxiliary actions share creation order within this owned family. Immediate receivers execute during request; new normal actions wait for the next snapshot. Ordinary expired receiver effects stay installed until the post-snapshot stop drain. Actor removals occur after the Actor update phase.
- Function75 produces source/target visibility-link requests and prepared camp-counter contributions.11002 has a separate negative-duration action and particle enter/leave requests. Neither is an extra damage or control effect.

The visual test scene prepares level4 Hou Yi, two zero-armor hero targets and a configured red lane minion with disabled AI and waves. It uses the production Game, frame clock, source hero assets and battlefield renderer. Its controls cast, pause after impact and run to complete cleanup. Fixture preparation is not a native progression or paired capture claim.

## Remaining boundaries

The native input cache, abort/replay, controller selection and interruption paths are unfinished. The browser explicitly chooses an uninterrupted700ms voluntary skill/basic/Flash policy; this is not native ForbidSkill behavior. Source death before release cancels the browser root, while released children persist until their own end or explicit generation reset.

The complete global Action map, native broadphase ordering, target eligibility and visibility observers remain unfinished. Resistance is currently the browser baseline0; control immunity and HP application retain existing Game adapters. Mixed Arthur knockup/arrow control physics are not admitted as a complete composition. Visibility links are counted and prepared counters are tracked, but full fog-of-war recomputation and targeting observers are not implemented. Camera, watch/indicator, renderer allocation, sound and full particle/animation blending consumers remain unfinished. The arrow and burst visual markers are presentation proxies; they never feed generic projectile damage back into simulation.

See `native-browser-hou-yi-ultimate-validation.json` for exact file/proof hashes, test/build receipts and browser observations. Earlier checkpoints retain their historical builds and claims.
