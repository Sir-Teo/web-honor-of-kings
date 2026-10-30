# Base controller initializer callback boundary

Current registration of the base controller initializer is resolved through two guarded passive captures. This does not close ActorInfo-to-body collision installation.

`public/reference/native-combat/actor-initializer-boundary.json` has SHA256 `9c5c1ebc657fbdf9b2d0bf0d0e5358726a44e1882841318d01873665a83d5b3e`. Reproduce it with `tools/extraction/build_native_actor_initializer_boundary.py` in the reference Python environment. Four fixtures execute the whole original three-instruction callback against an isolated recorder and pass.

Original `3586ab0` reads global root+520, then the object's inline callback5fc virtual10. EM binds the current object to `6ee8e86a20` and actual callback to source-equal `3b09af4`. That callback loads inlinefunctor+20, forwards incoming ActorRoot handle pointer as x0 and tailcalls the loaded function. EO captures exactly that function pointer as source-equal `2be6c38`. Both captures preserve current host169 generation2393, paused frame273465 and paired source/link/used-mapping guards. EM whole maps changed outside used mappings; this is retained explicitly.

The actual target is a thunk through slot4ac19e0. Its **original relocation** points to `2be6b34`; current downstream slot equality is not captured. Original code allocates a component through4a4ccc8, then stores its handle at ActorRoot128. The helper `22f44d8` calls factory4b6ddf0 and initializes the result through virtual88.

The original factory path is `39e4b18` → allocation pair49e4bf0 → `3a71e98` → slot4b77930 → `3a71e88` → constructorfunctor4a03800 → `2cfca3c`, which installs vtable473c2f0. Virtual88 goes through `2cfd184`/slot4ace038 to `2cfd01c`. All these slots and class allocation effects remain conditional original-code joins, rather than freshly observed execution.

The inspected initializer retains ActorRoot controller158, clears internal fields, then calls a separate root520 inline80 virtual10 with the incoming ActorRoot handle. It stores the returned x0/x1 pair at componentC8. The new component's class name and the inline80 callback's identity/effects remain unassigned. No direct transfer of native ActorInfo collision fieldsB0/B4/C0 to the selected query sphere is established in these inspected bodies; constructor bases, dynamic callbacks and later effects remain separate limits.

SourceHero98's conditional gates still determine whether the base initializer is reached. A current function pointer cannot prove that it executed when the retained shape was created. No runtime helper, app changes, target calls, hooks, writes or UI actions are added.
