# Jungle combat in the simulation lab

Open `/tools/interaction/simulation-lab.html?scenario=jungle-attack&jungleKey=266023:1` on the dev server. **Jungle attacks** offers all16 configured templates represented by the20 selected ordinary camp members. It installs one actor through `Game.spawnBrowserJungleMonster` using an existing camp spawn plan, then places it in the lab's flat scene. Its combat stats and source identity remain intact. The player has10000HP and zero physical armor. Other actors, waves, camp spawning and ordinary regeneration are disabled.

**Attack once** queues a real jungle attack request for the next Actor. The first root is at0ms after frame1; later Action passes own release, query and damage timing. **Repeat attacks** repeats admission requests while the source stays still. It preserves active roots and the independent selected-slot timer. Jaguar `266008:1` cycles20630→20631→20630; the source's completion/readiness policy remains the current Game adapter, not a newly inferred native repeat interval.

**Run jungle AI** delegates to the current Game bot with the player as a prepared aggressor. The source's home point moves with its lab placement so the original camp position cannot trigger an unrelated return. The bot can approach the player placed at12 metres. Stopping AI holds new movement/input while accepted Actions continue. Native targeting, endurance and complete tree/controller cadence remain qualified by the existing gameplay policy.

The status/report separates the current root, projectiles, damage children, selected slot, replacement timer, damage requests, interruptions, control contributions and raw height. The schematic labels the jungle source, player and ultimate target; its gold ellipse follows the reported field center/radius.

## Ultimate interruption

Choose Arthur and `266023:1`. Click **Arthur ultimate near source** at frame0, seek5, click **Attack once**, then seek8. The first ultimate request adds one stationary enemy hero3 metres from the source and learns rank1. The real targeted dash and deferred field stop the Lizard root before release; its height is495 raw and its only restriction token is knockup. The advanced-monster category does not acquire the ordinary-minion hurt restriction. Retries reuse the target and retain actual cooldown/range/control gates. Reset gives a fresh setup. [Interruption source and runtime boundaries](browser-jungle-interruption.md) remain explicit.

For independent child ownership, cast the ultimate and request the jungle attack together at0. The shot releases at6. At8 it has become a damage child while its parent stops; player HP is still10000. At9 the independent child applies150 damage. **Prepare source death** after release instead lets the shot complete with its original source credit even after corpse removal.

To inspect a miss, use the first setup, rewind to6 after attack acceptance and place the player at12 metres. The field's later birth uses Arthur's relocated position and misses the jungle source. This is a controlled lab relocation. **Prepare player death** exercises the ordinary Game receiver and actor-life cleanup; old children cannot retarget a respawned life.

All controls are frame-recorded commands. Save/Load replay, browser/CLI comparison, rewind and branches use the shared paired Game phase driver. Run an actual downloaded file with `npm run sim -- --replay path/to/jungle-attack-replay.json`. `jungleKey` and the jungle report appear only in this scenario, preserving older recipe shapes. The lab controls introduce no production gameplay dependency or native scheduler claim.

## Verification

Eight new regressions cover all16 templates, source combat stats, deferred attack/damage, range checks, Jaguar cycles, actual ultimate interruption/retries, independent shot damage, source death/credit, real bot approach/stop, replay/rewind/branching and strict config/command admission. The21 affected checks, all3,178 tests, smoke/TypeScript and the Pages build pass. Entry `index-FRML3SGe.js` and runtime chunk `match-runtime-C9GStP3y.js` remain unchanged; preparation reuses projections and all237 meshes.

An owned desktop Chrome exercises the ordinary scenario/key controls, ultimate/retry, hit at8, miss branch, independently released shot at6→child8→hurt9, source death after release, Jaguar roots20631 at24/20630 at50, and AI approach/stop. Save/Load, replay and rewind match. All six actual Save downloads—hit, miss, child, death, cycle and AI—match through `npm run sim -- --replay`. Nine older recipes remain exact. No page errors are observed.

Inspected412×1000 screenshots have readable status, source/player/ultimate labels and field marker. Client/scroll widths both397 after the host's15-pixel scrollbar. Ignored receipts/downloads use `artifacts/performance/jungle-lab-*`; the owned browser exits, its listener closes and its exact temporary profile is removed. These are desktop gameplay/layout checks, not physical-phone benchmarks.
