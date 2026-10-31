# Flash direction input and temporary record

The native `bUseSkillDir` path reads **`_TargetDir`** from the Action parameter bag. Initializer `0x234e728` binds literal `0x10c4cde` to the object reached by `0x49b0bf8 -> 0x4a58468 -> 0x4d5b4a0`. This positively names the key; the authored reference name `targetdir` is a separate parameter name.

The retained source-kind jump maps kinds5/6 to `0x2d29568`. That path copies the execution context's packed direction at+0x28 and enables publication. `0x2d29d5c` publishes it under `_TargetDir`. The root initializer separately copies SkillUseContext+0x20 to execution+0x28 and SkillUseContext+0x5c to execution+0x110. Twelve original instruction fixtures preserve supplied integer direction vectors through publication. Three whole typed-getter fixtures cover success, missing key and wrong type, with explicit prepared dictionary/type endpoints.

The command or joystick producer into those SkillUseContext fields remains unbound, as does the Flash-selected active source kind. A browser aim seam can explicitly supply the prepared vector without claiming a recovered input-command route. No source enum is renamed to kind5/6 without an initializer join.

`bRecordFlashDir=true` uses a **different** native key, spelled **`ChageDirByFlush`** in the original. Initializer `0x234e378` binds its literal at `0x1058f12`. On the zero component+8 branch, with valid actor, SkillComponent and current-context handles, helper `0x3818070` publishes component+0x58 as a Variant into the selected context bag. Helper `0x38181d4` finds and removes that entry. Consumer `0x3e8d30c` returns whether the typed entry is present. Those operations alone do not prove how an ongoing spell changes direction, or their lifecycle ordering relative to every spell.

Portable evidence is in `public/reference/native-combat/flash-direction.json`. Regenerate with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_flash_direction.py`; validate with `node --test tests/native-flash-direction.test.mjs`. No Game/source graph changes or live native operations are performed.
