# Monster slot provider selector

New proof `jungle-monster-slot-provider.json` is SHA-256 `e600c06486327542f934f9d4976c564f9ed637843bdfeace6597c54f0c93581f`. Fresh guarded FD capture binds the original five-byte type table `0003080300` at `10f8e9e`. ActorType1 selects byte3, hence branch `2a1bb24 → 4aab638 → 2a1cd10`.

Six original ARM64 fixtures execute the selector, descriptor, current-context raw getters and context accessor together. The terminal table lookup is prepared. Existing source-equal cfg266008/difficulty1 row gives slot1 descriptor `(0,0,0,50028,0)`: passive50028 can be installed through a passive-only SkillSlot. It does not require a nonzero normal skill ID. Slot0 and slot2 retain their distinct source fields; an out-of-range actor type does not dispatch or look up a row.

`nativeJungleMonsterSlotProviderPrepared` composes the source selector and descriptor under an explicit actual callback-identity guard. It uses actual current context difficulty and rejects a supplied row from another difficulty/configuration. ActorMeta difficulty0 remains separate; it does not imply difficulty1.

FD captured the shared selector under current host169 guards. It does not bind a particular monster's root430/key2 selected provider. Actual provider identity, current context/table selection, Slot context/event installation and later AGE activation remain required. This supplement resolves the old descriptor proof's type-switch constant gap without changing that immutable proof.
