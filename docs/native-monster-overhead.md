The source monster overhead inputs are exported by `tools/extraction/build_native_monster_overhead.py` into a separate `overhead-monster` asset namespace. The existing overhead profiles and production renderer remain unchanged. The proof is `public/reference/native-hud-overhead/monster-policy.json`; the generated TypeScript input is `src/native-monster-overhead-profile.ts`.

The pure selector `src/native-monster-overhead-selection.ts` requires an explicitly admitted ordinary route and prepared mode gates. Type 4 ActorInfo rows deliberately have no single `profileKey`; both candidates are listed.

Exact ActorInfo XML bytes bind 25 resolved primary cfg/difficulty identities and 26 resolved alternate identities. Primary HUD types are 18 small (`7`), 2 big (`8`), and 5 boss (`4`); alternate types are 18 small, 3 big, and 5 boss. Literal `16410:1` stays unresolved in both sets. `164101:1` is a separate resolved identity. No difficulty remapping or soldier alias is supplied.

The named monster prefab constants are decoded from their metadata field defaults and joined through the exact full resource key and registry value to four serialized files. All Sprite3D components, Transform ancestors, activity bits, atlas references, colors, fill settings, slicing and mirroring fields are preserved. Full prefab exports include raw serialized object bytes and object hashes. Nonfinite decoded values are explicit tagged records rather than invalid JSON or substituted zeroes.

| Authored prefab | Ordinary HP | Background | Geometry qualification |
|---|---|---|---|
| Small | `nl_monster`, 136 × 15 | `nl_monster_empty`, 140 × 20 | Simple; no mirror |
| Big | `nl_bigmonster`, 170 × 19 | `nl_bigmonster_empty`, 183 × 44 | Background Sliced, `SplitHorizontal` mirror; borders left/right 10, top 10, bottom 20 |
| PVE boss | `bl_pve_enemy`, 236 × 38 | `bl_pve_enemy_empty`, 245 × 54 | Background Sliced, `SplitHorizontal` mirror |
| SoulGrow boss | `nl_dragon`, 270 × 39 | `nl_dragon_empty`, 288 × 55 | Background Simple, `SplitHorizontal` mirror |

These are source pixel dimensions before the HUD camera/custom scale. Size type `0` takes the atlas logical dimensions, type `1` takes configured pixel dimensions, and type `2` takes configured world dimensions. The existing source default orthographic size is 50, giving float32 pixel-to-world `100/1080` and displayed pixels proportional to viewport height divided by 1080. This remains conditional on that camera and unit custom scale. Prefab editor root translation is excluded from projected-anchor geometry; child transforms and root scale are retained.

Every resolved selected ActorInfo has HUD scale `(1000,1000,1000)`. The source `ScaleSoldierBloodBar` admits types 1, 12 and 13; `ScaleOrganBloodBar` admits types 2 and 6. Neither proves an ActorInfo scale multiplication for these monster types. Height retains the established source float32 conversion `float32(rawHeight * float32(.001))`.

The native `CreateHUDPrefab` jump table admits HUD type 7 at `0x68c7d70`, type 8 at `0x68c7d7c`, and type 4 at `0x68c7d34`. The first two load separate literal slots. The boss branch checks MengJingZhouHui and the virtual `CLevelContext.IsSoulGrow` method (slot 221), and outer custom path, special cfg and mode branches can also replace the candidate. Mirror value 1 is metadata `EnumMirrorType.SplitHorizontal`, distinct from `FlipHorizontal` value 4. Five paired typed String reads now corroborate the exact code-slot resources. Type 7 selects `Monster_Small` and type 8 selects `Monster_Big`. Type 4 first checks MengJing (`Monster_Boss_MJ`, not exported here), then `IsSoulGrow`: true selects `Monster_Boss` (`4:soulGrow`); false selects `PVE_Boss` (`4`). These are conditional source selections, not observed active monster HUD instances. The source `IsSoulGrow` getter reads context bytes `+0x600 || +0x618`; `IsMengJingZhouHuiMap` compares context word `+0x5cc` with `0x15f94`. Current context flags remain unobserved.

The default HUD implementation identifies HP with `Fore` and background with `BloodHud`; this proof uses only their direct-child nodes for those roles. `ShowMonsterHud` can change visibility after authored initialization. Wounded visibility, deduction animation, shield/endurance and punish overlays remain separate source consumers. This artifact supplies inputs, not a claim that all authored-active nodes appear in a current native battle.

Run:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_monster_overhead.py
node --test tests/native-monster-overhead.test.mjs
npx tsc --noEmit
```
