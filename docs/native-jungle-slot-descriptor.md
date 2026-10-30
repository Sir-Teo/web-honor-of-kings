# Prepared slot-owned jungle passive descriptor

`jungle-slot-descriptor.json` is SHA-256 `81d3f5a1200ebd335b914028f79e06b1cfc2635a8d9ab2b39caacc5d0f8b5370`. Six original ARM64 descriptor fixtures execute complete `2a1cd10` with a prepared raw-row lookup result. No native calls, hooks, writes or UI actions were performed.

This leaf supplies two distinct IDs: raw row `44 + slot*4` is the normal skill; `6c + slot*4` is the passive. Slots0..9 return true when the skill is positive **or** the passive is nonzero. A missing row or slot10 produces zero fields. The helper rejects negative indices, which are unsafe in the original unsigned address computation.

The raw getter uses the current context difficulty. This differs from the separate Monster static configuration builder's ActorMeta difficulty input and missing-row fallback1. Exact row selection and the ActorType/provider dispatch into this leaf remain prepared obligations.

Downstream source reveals a separate passive ownership route. `2f82cfc` passes descriptor `+C` to `2f823fc`; a nonzero passive allocates/initializes a context and supplies it to SkillSlot initialization. `2fa68b4` copies that vector to SkillSlot `128`, with capacity/count at `140/144`, and writes slot index into each context's `88`. It does not place this context in the global PassiveHolder `3d8`.

The ordinary Slot update's passive suffix checks the row's skill type and the owner's per-slot counter before forwarding the incoming delta to event `90` virtualA0. For type0, the first type gate returns true; with valid owner and SkillComponent, the second gate requires `SkillComponent[2f4 + 4*slot] == 0`.

Only the descriptor leaf is executed in these fixtures. Full allocation, context/event factories, preceding Slot update callbacks, actual current monster installation and complete jungle activation remain unresolved. `nativeJungleSlotDescriptorPrepared` therefore returns `contextInstallationAdmitted:false`.
