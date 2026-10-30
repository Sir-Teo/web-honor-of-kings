The selected S2 BulletTriggerDuration does not perform one unsplit movement step followed by an end-of-frame query. Retained wrapper2f57e7c and substep2ef44bc implement the following admitted update ordering:

1. Check the composite stop selector.
2. Split current-minus-previous event-relative time by2 with signed integer truncation. Advance the stored movement clock by that first half and invoke the movement core, including when its delta is0.
3. If the returned remainder is positive, update the hit component at the stored **midpoint** clock, then check the stop selector again.
4. If still admitted, consume the remaining delta with divisor1. This returns0, causing exit **before another hit-component update**.

Thus a1ms update can issue motion0, a midpoint hit-component update at the previous time, then motion1. A0ms update can issue motion0 but no hit update. A hit-component update is itself subject to its own30ms worker cadence, candidate filters and actual collision outcomes. None of this fixes the outer native frame cadence.

[angela-s2-movement-order.json](../public/reference/native-combat/angela-s2-movement-order.json) retains source ranges, hashes, a bounded passive four-byte protected jump-table receipt and15 Unicorn ARM64 wrapper fixtures. The motion core and hit component are explicitly stubbed with supplied outcomes. The native wrapper, substep split, stop selector and dependency-result functions execute unchanged in the host fixture. No target game function was invoked.

`composeNativeS2BulletUpdate` in `src/native-angela-s2-update-order.ts` exposes this control flow as a pure compositor. It requires explicit per-motion stopped outcomes and midpoint hit outcomes. It does not calculate native position or infer a collision. `nativeS2DependentResult3` keeps the result semantics distinct from the stop selector: the selector accepts any nonzero elimination byte; dependency3 requires elimination exactly1, unless the accepted-hit or movement-completion flag is independently true. Elimination2 alone can therefore stop the wrapper without forming a true pool dependency.

The source Bullet template defaults also matter. Acceleration/gravity are zero, adjusted speed is false, and ReachDestStop is **true**. S1’s explicit false ReachDestStop cannot be copied to S2. The shared constant-speed scalar stage uses signed32 multiplication followed by signed division1000 per movement substep. Receiver correction, remaining-distance clamp, selected MoveType2 destination/direction preparation and all completion-byte1e5 producers are not yet causally closed. A configured distance10000, velocity14500 and858ms window do not justify a complete linear flight or exact finish time.

The shared event runner admits ordinary updates through858ms inclusive and can leave before an overshooting update. Pool tracks authored at0 do not automatically rebase to a guessed collision or flight-end timestamp. Full movement, completion→conditional track activation and pool clock remain open. Existing lifecycle exports keep those fields null; no Game/UI/renderer was changed.
