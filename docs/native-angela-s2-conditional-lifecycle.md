# Ordinary S2 conditional pool and cleanup

The new source ledger binds the default effective14200 child program's dependency8 to the native Action condition selector, per-track clock reset, forward traversal and StopTrack. `src/native-angela-s2-conditional-lifecycle.ts` emits a guarded first-activation request plan. It does not process actual pool physics/damage or delete a visual.

## Same-pass activation and clock

The BulletTrigger wrapper publishes dependency3 through DurationCondition's result getter and2d28134, changing Action result data and setting dirty235. Action2d26e90 iterates the retained runtime tracks in forward source order. At later unstarted conditional tracks it sees dirty235 and calls2d202ec. Under the admitted normal AND condition branch, expected8=true matches the stored result's low bit and admits the track.

CTrack.Start2d1ffe0 requires runtime79=true. It resets the qword at68, so current track68 and previous track6c become0; it sets active7b, clears finished7c and increments startcount70. Action2d270c4 then adds its current effective delta108 before dispatching2d1f36c. That handoff stores new local68 and prior local6c and calls the single-event runner.

For example, dependency publication during a child action update from660 to726 (delta66) permits pool track10 in that same forward pass at local66. The implicit local origin is660, not publication726 and not the earlier hit midpoint. This is native per-track clock reset, not a guessed `resetActionTime` property or a reset of the whole Action's148 clock. Caller supplies the actual effective action delta; pause/speed/hooks are not replaced with browser frame cadence.

Pool tracks10,14,17,18 author length3000. They accumulate later admitted action deltas. Local3000 remains eligible; crossing above3000 causes leave before ordinary update, with no forced final3000 update. Child declared4358 remains a distinct maximum.

## Pool order and position

The source subset order is camera9, pool Spawn10, SetCollision11, pool MoveBullet14, hurt17, auxiliary18, then StopTracks19/20/21/23. Other presentation/camp branches are explicitly omitted from the helper, not globally reordered. Camera9's request advances its track; its own event end200 can cause enter/leave without an ordinary camera update when the first local delta exceeds200.

ObjectSpace2 resolves initial projectile actor2 while it is still valid, before Stop19. Under ordinary same-frame contextoverridefalse and zero default translation, the native Spawn affine gives object3 initial position equal to actor2's current physical position. Authored `bTargetPosition=true` is a fallback read only if the parent/objectSpace handle is invalid; the helper rejects that unproved path. Creation still requires successful allocation and receiver installation.

Pool movement14 precedes hurt17/18, including in the initial activation pass. The plan emits these requests in source order but does not pretend to evaluate pool movement. Consequently the first hurt center must not automatically be frozen to the projectile's initial impact center.

## Cleanup and remaining visual boundary

Under default effective14200, initial particle5 is kind11/list14207 and is admitted by ordinary membership; particle6 and its StopTrack22 are kind9/list14207 and are excluded. Exact cleanup targets are19→track2 SpawnObject,20→track3 collision,21→track5 particle,23→track8 BulletTrigger. The first exploratory scaffold included6/22; final fixtures and helper correctly omit them.

StopTrack.Tick2a4039c resolves the authored target track and calls CTrack.Stop2d20180. That invokes active event virtualc0 and clears active events/7b. These are track stops, not a whole child Action stop.

Initial SpawnObject leave2dfe374 selects ordinary cleanup2e00ff4 when omitted record-position171,Eye167 andBlock161 remain false. Its valid actor88 handle routes3dd7868→3dd5274, which appends actorID34/zero delay to manager+2f00. Drain3dd3da0 subtracts its supplied delta from queue-node counter+c and, when<=0, calls3dd83ac with node actorID+8 and removes the entry. The first admitted drain after a zero-delay request is eligible to process it. The root frame order between AGE and this drain, complete actor teardown/Unity render disposal, remain unclosed. Particle5's leave consumer is now independently bound below. No immediate visual disappearance timestamp is supplied.

Thus a bounded integration can use the same-pass **pool request** and per-track clock while respecting its admissions. The source does not support equating completion with immediate deletion of the whole child or with a fixed4358ms missile visual duration.

## Validation

The generator retains exact instructions/digests and six host Unicorn fixtures using actual Action traversal, condition selector, Track.Start/clock handoff, StopTrack.Tick and Track.Stop code. Result storage and non-StopTrack event bodies use explicit host stubs; stopped leave callbacks record a request only. Source-ID placeholders represent skipped runtime slots, so these fixtures do not claim to reconstruct the entire runtime array builder. Four CPU tests match the selected ordered trace, check66ms rebasing and3000/3001 bounds, and validate source hashes/guards.

Four scoped passive reads totaling480bytes confirmed protected native type-name literals. They invoked no target functions and changed no process/UI state. Existing REA-derived source evidence was reused; no shared analysis target or Game/UI files were changed.

## Missile particle release

The separate default TriggerParticle5 source omits `iDelayDisappearTime` property55/native17c. Its actual template constructor3513e0c zeros that field at3513f78. Descriptor/factory/placement/constructor evidence binds its event vtable4734c90 leave+c0→2c87ddc→2c87998. Under runtime started flags70/71 and valid particle context40/generation48, delay0 takes the direct22d9ff8 release route rather than scheduling a delay timer. That removes the particle-manager lookup entry and invokes context virtual10 synchronously at22da0ec. Allocation failure, inactive flags and context-generation invalidation have early returns; the mere source resource name is not proof that a visual exists.

This closes the configured-delay question: no native authored linger until child4358 is supported. The context destructor/application route to Unity renderer/particle emission state remains unclosed, so the helper still returns null for a precise visual disappearance clock. No browser fade duration was invented.
