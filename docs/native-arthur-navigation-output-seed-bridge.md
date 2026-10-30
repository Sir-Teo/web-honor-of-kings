# Poststep navigation to physical output seeds

`public/reference/native-combat/arthur-navigation-output-seed-bridge.json`, SHA-256 `6a8f9de5ef78e7abbaec385c0a16434eb5039c484d4fc21790b2962338283eeb`, retains the exact stack aliases.

Before navigation,380dcb4 seeds height atsp30 from the current transform's rawB0 or a valid parent's resolvedA8 output. On the C5false path,380de14/18 passes X3=sp14 and X4=sp30 into2383d24. That wrapper writes resolver status+30 through X4 and result frame byte+34 through X3. Those writes overwrite the earlier seeds.

The physical caller subsequently passes the same sp14/sp30 addresses as X5/X6 at380e280/284. Its actual seeds are therefore **nav.outputCollision/frame byte and nav.outputStatus**. No-ground or false-ground behavior must preserve these post-navigation values, not the earlier rawB0 seed. In the admitted frame0 path the byte isfalse/0; status normally equals resolved geometryY, with explicit early-path status behavior retained in the navigation proof.

This is a source alias addendum. It performs no target execution and leaves the older immutable proofs unchanged.
