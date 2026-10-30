# Ordinary first-entry threshold

Seven host ARM64 fixtures execute the complete original single-event runner with a valid prepared5000ms Action, fresh previous Track time0 and ordinary non-network guards. A Tick authored at200 does not enter at current199 or200; it enters at201. A fanout Tick at0 does not enter at0 and enters at1. A Duration authored at132 does not enter at132; at133 it enters and updates at relative1.

The ordinary first-entry comparison is therefore strict current>start while the whole Action length is greater than the event start. Event-at-whole-action-end and preexisting active events follow distinct branches. This does not change the inclusive active Duration endpoint. It also does not schedule an actual native update at201: a source clock that jumps198→264 enters at264 and retains the overshoot.

The fixture's event enter/update callbacks and active-duration vector append are prepared recorders. Runner control flow and comparisons execute original bytes. SpawnBullet context/birth/recipient admission, Action speed and actual source manager cadence remain separate.

Evidence: [hou-yi-release-boundary.json](/Users/teodev/Developer/web-honor-of-kings/public/reference/native-combat/hou-yi-release-boundary.json), SHA4ebbf7762e1d281706a296e56f1f5a560871660e5ef3d6d54fe08887ff5bd1c0. Two tests pin the seven fixtures, source bytes and dependency digests.
