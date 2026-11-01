# U1 optional stop callback guard

The selected fresh ordinary Angela U1 ActionTemplate retains `+6c = false`.
This conclusion comes from the constructor, reset and property parser; the
serialized program flags value 0 alone does not establish it.

Original constructor `283c3b8` explicitly clears byte `6c` at `283c408`.
Original reset `283c754` clears it at `283c7e4`. Three constructor fixtures
start with 00, AA and FF memory; a separate empty-container reset fixture
starts with `6c = 1`. All execute the original stores and finish at zero.

The header parser maps flag bit 0 to byte `68` and bit 2 to `6b`. Its separate
event-property reference path can set `6c` at `283d01c`. The exact U1 asset has
454 authored property records, each with reference discriminator 0. Every
record's index, length, value bytes and source digest are checked. The graph's
property offset names the record header; the discriminator follows its
one-byte index and four-byte length, at header +5.

For all 454 records, original `451933c → 4518714` reads the actual discriminator
and the original parser branch `283ce58..283ce74` selects `283cf28`, the inline
value path. That path bypasses reference binding and its `6c` setter. A declared
reference=1 counterfactual reaches the separate reference branch; it does not
claim every reference sets this flag. The normal retained parser body's only
store to the template's `6c` is retained in the setter audit. The ordinary field
deserializer and reference-string implementation are not simulated.

ActionStop `2d26444..2d26464` validates the Action's resource handle, reads its
ActionTemplate `6c`, and skips the optional Action218 virtual98 callback when
false. Thus an ordinary freshly parsed, unchanged U1 excludes that callback
without needing to classify the potential Action218 object. External template
changes or alternate providers require a separate admission.

This closes only the optional callback guard. Action60 functors, the ordinary
Skill end notification `22b`, owner raw event `18`, and their observers remain
separate effects. It does not prove that natural root stopping preserves or
recovers the replacement unit. Three focused tests pass; no Game or frozen
proof was changed.
