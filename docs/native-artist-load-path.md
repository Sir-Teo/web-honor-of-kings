# Source-bound artist path discovery

The source provides a unique managed pointer route to the current selected artist path, without substituting native GameRoot+400 for a managed object. `BattleLogic.GetLevelConfigMgr`6786294 loads MethodInfo cell`IL2CPP+f200528` and calls generic singleton getter through`ecf9f58→d648f84`. That getter follows MethodInfo+20 declaring class→class+c0 RGCTX→entry+10 target class→class+b8 static fields→first pointer singleton. Its lazy branches can invoke initialization; the passive collector stops at absent/encoded entries instead.

Named`BattleLogic.GetCurLvelContext`6786284 directly reads instance+108. Named managed`CLevelContext.get_LevelArtistFileName`69847d0 directly reads instance+698. The collector validates expected managed class names before reading these fields, and bounds UTF16 string length. It captures fresh PID membership and maps, checks the supplied IL2CPP load bias, and compares the exact getter bytes with retained source. No old host169 or tutorial heap pointer is used.

Run only against the coordinated current reference:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/capture_selected_artist_context.py \
  --adb /Users/teodev/Developer/hok-reference/android-runtime/sdk/platform-tools/adb \
  --pid CURRENT_PID --il2cpp-base CURRENT_LOAD_BIAS --output NEW_RECEIPT_DIRECTORY
```

The collector has been syntax checked but has **not been run** in this task. It never calls target getters, resolves lazy metadata, scans the heap, changes app state or supplies UI input. A successful output establishes an observed managed artist path, not the instantiated terrain mesh.

A separate positive source selection path exists in`NewbieSuperLoaderSystem.LoadArtistLevel`6a5fe68 and its coroutine`MoveNext`6a61554. The coroutine formats a base resource path, obtains suffix candidates from`LODManager.GetArtSceneLodFixStrings`562a108, obtains model LOD through`GameSettings.get_ModelLOD`5900898 and`LODHelper.GetClampedLOD`5624678, then checks candidates through`CResourceManager.IsResourceExist`6d64cb0. The selected candidate is stored in coroutine+28 and passed to`GetResourceAsync`6d62de4. Thus a quality setting alone is insufficient to predict the loaded artist. Its candidate-list contents, active coroutine selection and final instantiated mesh need separate observations.

The artist-name setter6984680 can also replace its supplied string from matching scene-name records; it writes the final string at+698. A packaged row's authored artist path alone is therefore weaker than the selected context field, and neither is equivalent to the renderer/sharedMesh identity.

Reproduce source instruction/relocation assertions with`tools/extraction/build_native_artist_load_path.py`. The output`public/reference/native-scene/artist-load-path.json` binds source ELF SHA, exact ranges and function-slot targets. No current runtime scene, terrain LOW/HIGH choice or final draw is claimed.

For the later hero-size question, the next obligation remains newly resolved host ActorRoot→frontend ActorLinker/model GameObject→native Transform hierarchy with local scales and parents. The historical169 model IDs/pointers do not survive by assumption. Different pose, location or cast moment is not a scale calibration input. This task does not expand the terrain collector into that chain.

## First collector run and String-layout correction

Root ran the initial collector against freshly validated PID3236/module mappings in`/Users/teodev/Developer/hok-reference/recovered/current-tutorial/selected-artist-1028-a`. All source/runtime code checks passed. The singleton traversal reached an object named`BattleLogic`, then an object named`CLevelContext`, then a non-null artist string. The stop was a collector bug: it assumed a16-byte managed object header and read UTF16 characters as the length. This build uses an8-byte header, String length at+8 and UTF16 data at+c, consistent with the existing retained HUD/artist string parsers. The captured header's length was25 and its first four characters were`ART_`; the remainder was not read, so no complete artist name was inferred.

The corrected collector additionally verifies source/runtime`String.Concat` length consumers cc3b618/620, both of which read+8. It brackets every used pointer field and the complete string bytes with endpoint reads, reports changed anchors explicitly, and identifies the exact last stage and rejected address/length on failure. No initialization or stale-pointer read is required. A fresh run/output directory is necessary before admitting the full current string.

## Fresh selected base name and LOD-input continuation

Root's fresh second capture`selected-artist-1028-b` passed the runtime code checks, reached managed CLevelContext`703869a000` and read the complete string`ART_Valley_01_High_Artist`. Every used pointer/string endpoint bracket was unchanged. The regenerated source ledger checks every retained capture SHA/length and records that observation separately. It proves the patched tutorial's selected **base artist name**, not its final suffix/resource or instantiated terrain Mesh.

The optional`--lod-inputs` collector continuation is prepared for a new capture directory. It retains the eight exact literal cells used by the newbie base formatter and source LOD suffix construction; it also follows GameSettings→CPlayerRenderSettings→CPlayerGraphicSettings→the ordinary quality provider and captures that provider's concrete virtual getter pair/code. Each pointer, string and provider-code input is bracketed. The source getter bytes and fields are checked before traversal. It does not execute any target getter, patch, existence query or resource load.

The source`GetArtSceneLodFixStrings` fallback builds five candidates, with original input at index2 and four replacement results at0/1/3/4. That helper has an earlier hotfix return branch. `GameSettings.get_ModelLOD` delegates to battle render quality, which can use a delegate-qualified cache or current player graphic settings. Cache flag/value alone is not an observed effective ModelLOD. The normal clamp helper has source fallback bounds0 and4, with hotfix alternatives. Capturing these inputs must precede deriving the active candidate search order; a captured function input is not its executed return value.

Even after all candidate strings are known, `IsResourceExist` checks and the actual successful loaded-resource identity remain separate obligations. The collector does not identify a winning candidate by trying filesystem variants or querying the target. No LOW/HIGH map switch is implied by the now-observed HIGH base name.

Root's third fresh capture`selected-artist-1028-c` retained stable LOD inputs: replacements for`High` produce index0`HDD`, index1`HD`, index3`Low`, index4`Lowest`, with the original at index2. The newbie formatter is`SceneExport/Artist/{0}/{0}`, and the final candidate suffix is`.asset`. These are literal inputs, not proof of which candidate succeeded. The current cached quality is4 with cache flag1; its provider is`PlayerSettingPersistenceGraphic`1`. The captured concrete getter d2f0018 first forwards to contained provider+40 virtual268, treats result5 specially, and otherwise converts the returned value. The wrapper's existence is why cached4 was not promoted to effective ModelLOD.

The optional`--lod-branches` continuation (requires`--lod-inputs`) captures only six named patch-query bytes, their exact enabling flags/context, the cache-guard delegate's function/target, and the contained provider's concrete getter code. It performs no patch/delegate/getter invocation. `CheckNeedHot`75296dc provides the static flag/array read rules; the collector does not scan those arrays. Each requested query byte and pointer is bracketed. The normal source suffix helper and clamp paths must remain conditional until these current inputs are decoded.

A subsequent resource cache route is source-bound but not yet observed: `CResourceManager.ChooseResourcePolicy`6d659d4 checks at most five policies from static fields+18 in order. `CResourcePolicy.GetCachedResource`6ec0ac4 looks up its dictionaries+18 and+20 using the prepared resource key. A candidate existing in retained package bytes does not establish that the runtime chose that policy/key or instantiated its root. Key preparation, selected cache entry/content and final renderer/sharedMesh identity remain separate steps.

The fourth fresh capture`selected-artist-1028-d` has primary patch dispatch disabled and fallback enable flags[1,0]. The verified`CheckNeedHot` body therefore returns false before per-query lookup in this snapshot; this supports the source fallback for the named suffix/clamp/player-graphic paths. It does not establish untraced native patches or arbitrary other writers are absent.

Two captured targets still wrap another callable: cache delegate thunk3bcf93c loads its actual function from self+8, and contained CPlayerSetting getter df21e78 tailcalls its class virtual288/MethodInfo290. `--lod-return-fields` adds exactly these two targets and bounded code captures to the existing collector, with endpoint brackets and source-byte checks; neither is invoked.

The source LOD search increments the candidate index by1 after a miss (`SearchLod`5624dcc). Its success predicate checks the current index against highest/lowest fallback bounds0/4. Consequently, **if** effective ModelLOD later proves4, only the Lowest candidate is tested before termination; the source does not search backward to High. This conditional ordering must not be confused with the observed base artist string containing`High` or a chosen mesh identity.

## Qualified current ModelLOD return

The seventh fresh capture`selected-artist-1028-g` observed`BattleLogic.IsFighting` byte48=1, cache flag1e2=1 and cached quality1e4=4 through the complete bound delegate/interface chain. All used pointer, code and string anchors remained unchanged. The retained source therefore selects ModelLOD4 through the cached battle-quality route for these current inputs. The unrelated contained raw setting0 is not substituted for that selected return.

Combined with the captured patch-dispatch flags, source fallback clamp bounds0/4 and incrementing search, a new execution of the traced newbie artist loader with these same inputs would test only index4:

`SceneExport/Artist/ART_Valley_01_Lowest_Artist/ART_Valley_01_Lowest_Artist.asset`

This is a source-derived current return and conditional load choice. It is not a recorded historical resource-existence call or proof of the earlier load outcome. The independent packaged Lowest graph positively points to the current LOW mesh; current loaded cache content and instantiated renderer/sharedMesh still need an exact-key join.

The optional`--resource-cache-inputs` continuation captures at most five source-selected resource policies, their two cache dictionary pointers/headers, and the exact resource-key delegate code. No dictionary entries are scanned. No key function, existence query or load is invoked. The intended next step is an offline source-derived key and bounded single-key cache lookup, with loaded content identity kept separate from package availability.

## Resource-policy null slots

The eighth capture`selected-artist-1028-h` retained a valid array header (length5 at+10) and entries at+18 with occupancy`[null,null,null,nonnull,null]`. The collector stopped because it tried to read slot0 as an object. This was not an array-layout or lazy-initialization failure. Source`ChooseResourcePolicy` explicitly skips null entries (including slot0 at6d65a64 and slot3 at6d65b6c); the corrected collector records null/skip semantics and traverses only the populated slot3. New runtime-byte checks and generator instruction fixtures bind these branches. No fallback policy or cache-entry scan is introduced.

## Exact-key probe and loader lifetime qualification

Snapshot m now closes the prepared single-key lookup: both source-priority buckets for `0x4865b5bf0613a8cc` are empty, with all used endpoint anchors stable. The public ledger retains the two bucket positions and receipt-checked capture hash. No cache entry/content or alternate key was read. This bounded negative does not establish the historical load outcome or current terrain absence.

Source `GetResourceAsync` forwards its caller's resource string unchanged to `GetResourceKey` and policy selection. Generic reference-count release can evict a resource, but no selected artist release call is proven. The selected coroutine uses resource content as TextAsset bytes to construct scene DOM; its configuration-resource lifetime is separate from instantiated scene geometry. A current loaded GameObject/SceneMesh identity remains the required bridge before treating the packaged Lowest→LOW relationship as a runtime identity.


`capture_selected_artist_context.py --artist-config-paths` is an independent follow-up flag: it re-resolves the managed singleton/context as before, validates runtime source getter bytes, then follows `BattleLogic+110` to a typed `LevelConfigMgr` and its `artistPaths+28` typed `String[]`. At most16 exact array elements are admitted, with each String type/length checked and all used fields, array bytes and string bytes bracketed. It computes no alternate resource keys. This can retain persistent configured loader input after coroutine completion, but does not itself prove which input was historically loaded or which mesh is rendered. A null/uninitialized or changed endpoint remains a qualified stop.
