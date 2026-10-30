# Angela passive mark clock

Mark14200 uses an actor-owned elapsed counter. New initialization sets layer1, elapsed `mark+0x80=0`, and maximum `mark+0x84=config+0x38=3000`. The selected AddLayer path clamps the new count to10, calls SetLayer, then unconditionally resets elapsed to0. This refresh also runs when already at10 layers.

Native update `2eba7ec..2eba888` adds its incoming integer delta to elapsed, stores it, and uses a **signed `>=`** comparison against maximum. Exactly3000 clears layers through `4ade638→2eba29c`, which writes layer `mark+0x78`. This proves layer zeroing; it does not prove mark-object deletion. This inclusive comparator differs from the active S1 AGE action repeat lifetime.

The clock comes from ActorRoot Update's incoming integer delta (`38770c4`, saved at `38770d0`). ActorRoot+0x200 invokes BuffComponent virtual0x90 with the same delta (`387723c..3877260`). The retained actual vtable selects `2fd6bbc`, which explicitly calls logic-unit6 through `4ab76c0→2b20180`. That method walks both mark maps and passes the saved delta to each mark through `4ade668→2eba7ec`. No action-local or wall clock is read in this chain.

The remaining gap is the battle/frame dispatcher upstream of ActorRoot: cadence, pause/time-scale rules and conversion to real time are not established here. Relative ordering between this mark update and simultaneous AGE hit events is also still open. The authored S1 records ADDMARK then TRIGGERMARK, but the generic authored-track to runtime-array construction edge is separate.

The replayable [clock ledger](../public/reference/native-combat/angela-passive-mark-clock.json) embeds exact bytes, disassembly, receipt hashes, pointer slots and its stable dependency on the [mark producer ledger](../public/reference/native-combat/angela-passive-mark.json). Regenerate with `hok-reference/.venv/bin/python tools/extraction/build_native_angela_passive_mark_clock.py`; verify with `node --test tests/native-angela-passive-mark-clock.test.mjs`. The generator performs no device access. App behavior was not changed.
