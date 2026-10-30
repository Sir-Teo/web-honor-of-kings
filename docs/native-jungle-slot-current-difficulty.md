# Current difficulty in slot lookup

The original slot descriptor getter and its two raw-row lookup wrappers now execute together in five bounded ARM64 fixtures. The terminal native table lookup is prepared; no target process functions were called.

This route always reads the current context difficulty, independently of ActorMeta's difficulty byte. A missing row makes the descriptor empty after one lookup. It does not retry difficulty1. Current difficulty0 is read again by the lower wrapper and remains0 when the context remains0.

The key uses signed addition: `uint64((uint32(cfgId) << 32) + int32(currentDifficulty))`. Negative difficulty therefore cannot be modeled by a bitwise OR. The helper preserves that source arithmetic but does not claim negative difficulty is present in the current scene.

`nativeJungleSlotCurrentDifficultyKeyPrepared` supplies the source lookup key and explicit no-retry result. The separate static configuration builder has an ActorMeta byte and missing-row retry1; that behavior cannot stand in for skill/passive slot lookup. Provider/type selection, actual source row, context installation and activation remain separate admissions.
