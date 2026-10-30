# Global event storage bound for action startup

The source global-event manager profile has616 inline72-byte records. The original derived constructor at3931b60 installs vtable addresspoint48ff7f8, constructs the first record at `this+48`, then615 more. Original setter3931204 copies that data pointer to manager28 and the explicit616 count to manager40. Original reset3931610 independently iterates manager40 records with the same stride.

Two offline ARM64 fixtures execute the whole derived/base/record constructors, packed-pointer initializer and storage setter at different prepared addresses. One starts with nonzero memory, verifying initialization of every record's main/once counts, pointers and dispatch flags. The registration observer is an explicit nonmutating recorder. Its real behavior is not established by these fixtures.

Common action-start notifier3932954 selects event489. Generic dispatch3931570 computes `data + signedEventID*72` without a bounds check, so a current storage bound must be established before inspecting a record. In this source derived profile, record489 begins at object offset35280 and the inline storage ends at44424.

This source result does not identify the current manager's constructor, validate its current storage, or establish empty/nonmutating listeners. A separate current header/family observation is required before record traversal; actual observer behavior remains separate from storage construction. No native function, event, reset, hook or write occurred.

Reproduce with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_global_event_storage.py` and `node --test tests/native-global-event-storage.test.mjs`. The [proof](../public/reference/native-combat/global-event-storage.json) retains source bytes, resolved pointer cells, fixture results and provider boundaries.
