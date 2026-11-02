# Angela stop input and deferred command boundary

The named original StopMoveCmd has command type3. Its raw handler3eb65b0 consumes frame number and actor ID, then producer3ea9fe8 creates and queues the command. The constructor installs vtable457d7a0; virtual68 reaches executor227d15c. Protocol table index and managed pointer-release publication remain unjoined.

For a prepared ordinary actor with matching generations and an empty controlled-actor map, the complete original executor clears input-driver88 then81 through the original setters. It next calls the actor-role dispatcher, whose C8 input gate independently controls virtual2c8. A declined gate does not restore the flags. Missing or stale actor references exit before these changes.

An existing historical HOU169 joystick capture binds virtual2c8 to35a78bc. That callback appends the command to normal queue8d0, distinct from event queue8f0. Eight offline ARM64 fixtures cover gate admission, failed actor references, a closed movement-storage window, repeated dispatch and an unsigned maximum frame number. Lookup, allocation, ownership, the input gate and vector storage are explicit prepared endpoints. This is a historical callback binding, not a new observation of stop delivery.

Under those endpoints, immediate execution preserves cached movement68, current movement108, visit flagsD5/D6, counterA4 and the skill queue. Deferred normal-queue execution and the separate D6 consumer remain open. These traces therefore do not establish final motion or justify clearing or replaying cached movement in Game.

[The source-base C8 follow-up](browser-angela-stop-controller.md) executes the method replaced by the prepared gate here. It performs current-command cleanup itself before the queue append. Thus unchanged current108 above is a property of this prepared endpoint, not the complete original stop path; a deferred drain is not required to explain source-base cleanup.

Three current gameplay regressions separately verify release throughout Q/E, a queued E surviving release without early resource spending, and release before a pending Actor phase while paused. These protect the existing held-input profile; they do not claim native tap fidelity.

Regenerate with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_angela_move_stop.py`. Run `npm run test:game -- browser-angela-move-stop browser-angela-move-abort`. All92 combined focused cache/movement checks and smoke/TypeScript pass. The38,750-byte proof has SHA256 `71237ae582513eb6f7f0c59c2be89174cde382747cae694566464e3db40c5e5a` and regenerates with zero writes. No runtime code changed; the preceding3,346-test integration, Pages build and20 matching recipes remain the runtime checkpoint. Full Android12.1.1.6/rev5193994 parity remains incomplete.
