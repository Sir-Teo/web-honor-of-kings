# Jungle attack interruption

Arthur's delivered knockup stop now terminates the current configured jungle basic root. Future release, query and ChangeSkill ticks on that root cannot run. The adapter preserves released projectile/damage children, source credit, the selected next slot and its independent replacement timer. It removes the root's geometry cache and releases its animation only if the same sequence still owns the pose. An older attack's normal completion or interruption cannot erase a newer stun animation.

`BrowserJungleGameplay.interruptAttack(sourceLifeId,host)` is separate from death cleanup. Its caller must admit the actual current-slot stop; repeated calls without a root returnfalse. Source-life identity prevents an old actor from stopping another life. Existing `removeSource` still applies the chosen child-on-death policy and clears source slot state. Interruption retains children under either death policy.

## Source boundary

`public/reference/native-jungle-combat/interruption.json` joins14 exact1088-byte skill rows to the retained ordinary factory/constructor and delayed-stop evidence. Each row has kind60zero. Original factory37286c4 reads that byte and takes its non-kind1 branch, selecting ordinary `SGSkill::Skill`/vtable473c798. The existing Action-end proof retains that factory, constructor and explicit virtual78 stop. The separate reaction-stop proof executes the full mask-zero delayed controller and ordinary reason13→ActionStop→queue/drain route.

All14 authored root locks include forbidSkillAbort and omit delaySkillAbort. Game admits ordinary slot0/current handles and no external AD contribution for these configured accepted roots. At actual166390 Tick6 delivery, ADfalse requests the stop; ADtrue would instead mark AC pending. This is a declared default profile, not a current native slot capture. Native overrides, callback mutation, derived contexts, complete global scheduling and jungle AI cadence remain qualified. The new file associates existing execution evidence with rows; it performs no new native execution or allocation replay.

## Ordered receiver checks

Game validates flight when the ordered flight request is delivered, after the preceding stop and Forbid callbacks. A precomputed eligibility check could see the still-running attack's movement lock and reject a flight that its preceding Tick6 would permit. The request manager's explicit `resolve-on-delivery` mode emits an enter/leave pair; it does not admit or install physical motion. Game retains its actual ground, immunity, tracked-counter and motion checks at delivery.

At a first66ms pass, Tick6 stops the root before flight entry. The actual ultimate field test then installs the existing curve at height495. At exact6ms, the restriction/animation can enter while the attack still lives. An active jungle root's own movement lock is outside the tracked flight admission, so this prepared short-step case reports flight unavailable. Crossing6 stops the root and preserves its newer Stun pose. Ending that lock later does not retry a previously consumed flight entry.

Four manager regressions cover all14 roots, child preservation under both death policies, replacement expiry/CD fence and source-life isolation. Seven Game/source regressions cover all20 ordinary camp members, exact6/7 timing, animation ownership, immunity, released Lizard damage/credit, a late Jaguar change and an actual ultimate cast. The jungle receiver keeps its advanced-monster category: field damage does not invent the ordinary-minion1000ms hurt restriction.

## Verification

All3,170 tests, smoke/TypeScript and the Pages build pass, including a separate delivery-mode regression. The first full run exposed two historical seal checks bound to the old jungle gameplay helper. Its exact4164af6b revision is now stored through the existing hashed archive mechanism, and the unchanged frozen generator reproduces its original seal from that archive. Current interruption behavior has the focused regressions above; no new whole-file supersession chain is introduced. Source association regeneration writes0.

Preparation reuses unchanged runtime projections and all237 meshes. Entry `index-FRML3SGe.js` delivers5321 files/769,228,612 bytes,41,645 bytes above the preceding checkpoint, including the41,392-byte static source association outside gameplay imports. Three180-second seed42 worlds complete2728 paired frames each with80/80/82 actors. These are gameplay and delivery-size observations; no CPU or physical-phone improvement is claimed.

Owned desktop Chrome reproduces the actual Lizard-near-ultimate cast through Vite Game modules: frame8 has one stopped root, no shot, Stun, height495 and only its knockup token. A separate already-released shot remains alive at interruption and later deals150 to its original hero with the original source credit. Jaguar's selected20631 remains while its timer advances4934→4868, and the next accepted root uses20631. The exact6/7 receiver case preserves the same newer Stun sequence after stopping. These jungle cases use prepared positions/receivers and are not recorded UI recipes or native process captures.

The ordinary minion lab separately passes actual UI Save/Load, replay, rewind and its miss branch with no page errors. Both new Save downloads match the actual `npm run sim -- --replay` command; all seven older recipes remain exact. The inspected412×1000 viewport has397 client/scroll width after its15-pixel desktop scrollbar. Ignored receipts use `artifacts/performance/jungle-interruption-*`; the owned browser exits, its listener closes and its exact temporary profile is removed.
