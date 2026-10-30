# Fresh battle clock before map startup

The [fresh-clock proof](../public/reference/native-entities/jungle-fresh-clock.json) establishes a zero logical clock at one specific Map startup request. It does not establish the full camp lifecycle or apply to resume.

The original fresh wrapper`3e074b0` calls installed cell`4b27120 → 354379c` before BattleLogic startup`4bb9d58 → 3e07a04`. This clock function resets completed frames at5C and logical time at80, clears adjacent84, sets running48 and saves a timestamp origin at98. The separate Run setter`354374c` preserves completed/logical counters and rebases; it has different behavior.

The original BattleLogic prefix tests its already-started byte38A, initializes subsystems, then requests Map startup through`4bb0868 → 3d68cd0` only for a valid map handle/generation. Five offline ARM scenarios execute the complete clock reset, the original microcontrol setter and that startup prefix. Map requests observe logical time0 and completed frames0 from three different prior clock states. Invalid generation and an already-started BattleLogic suppress the map request; the outer fresh wrapper still resets the clock.

Timestamp, atomic, container and subsystem providers are explicit nonreentrant recording boundaries. The Map body is also a recording endpoint here. Its separate source contains a generation/chance-gated C8 group-startup loop, but full Map execution, group ordering, actual mode selection and normal camp activation remain unfinished. This is evidence for a fresh-map entry contract, not permission to treat every authored delay as a validated normal-match spawn time.

The native practice remained paused. Fresh passive reads authenticated cells and source; no native reset, call, hook, write or gesture occurred. Reproduce with the existing reference Python environment and`tools/extraction/build_native_jungle_fresh_clock.py`; run`node --test tests/native-jungle-fresh-clock.test.mjs`.
