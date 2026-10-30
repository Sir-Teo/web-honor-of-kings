# Packaged ActorInfo XML evidence

`tools/extraction/extract_actorinfo_xml.py` examines only the 964 manifest-classified XML files in the recovered built-in volume. It finds 633 exact `Root Type="Assets.Scripts.GameLogic.CActorInfo"` documents. The external `recovered/actorinfo-xml-index.json` records each file hash, ActorName, ArtPrefabLOD paths and SoundBanks. Three unique documents contain the exact base model path IDs 14200, 16600, and 16900; their original bytes and typed fields are retained in `public/reference/native-actorinfo/hero-actorinfo.json` and adjacent XML files.

The native loader confirms this is the relevant format: `CActorInfo.LoadActorInfo` RVA `0x569c88c` adds the `.actorinfo` suffix if needed, then `ReadFileCentent` reads resource data. `ActorInfoParser.Deserialize` RVA `0x5781d2c` calls `SecurityParser.LoadXml` via runtime-resolved slot `0xea7ab30`. The suffix literal's observed BSS slot still contained metadata usage `0xa0001d53`; decoding string-literal index 3753 yields exactly `.actorinfo`.

The logical resource mapping is now resolved: hash lowercase `/RawAssets/Shared/` + exact TDR ActorInfo path + `.actorinfo` with the native VFS twin33 hash. The prefab object registry hashes lowercase `Shared/` + exact ArtPrefabLOD path, without an extension. `resource-path-proof.json` independently checks the complete 64-bit result for three hero XMLs and seven hero/structure prefab oracles. Native Shared resource-policy branching corroborates this namespace; live pointer observation confirms the actual VFS callback implementation.

| Hero/model ID | XML resource | ActorName | Native SoundBanks |
|---|---|---|---|
| 142 | `302cceb702fb5312` | 梅林 | Hero_MeiLin_VO, Hero_MeiLin_SFX |
| 166 | `509d47ee62b10830` | 亚瑟王 | Hero_YaSeWang_SFX, Hero_YaSeWang_VO |
| 169 | `104f95ed6254c70a` | 后羿 | Hero_HouYi_VO, Hero_HouYi_SFX |

The 142 XML references `14200_CaiWenJi_LOD1/3/4` explicitly, but names MeiLin sound banks. This is evidence against selecting a sound bank by the prefab's CaiWenJi spelling. The Shared path hash now binds this XML directly to hero 142's TDR ActorInfo path.

## Scale and dimensions

Native `CActorInfo.GetScale` RVA `0x569891c` separates lobby and battle paths. In the non-lobby branch it calls `GetTransformConfigIfHaveOne(1)`, uses that element's Scale (or 1 if absent), then overrides with positive SkinElement.BattleScale if present. `GetTransformConfigIfHaveOne` RVA `0x569d8f8` indexes TransConfigs with the given index; it does not multiply both elements. Native hotfix branches exist and are not asserted inactive by this static interpretation.

| Field | 142 | 166 | 169 |
|---|---|---|---|
| TransConfigs[0].Scale | 1 | 1 | 1 |
| TransConfigs[1].Scale | 1 | 1.05 | 1 |
| Both TransformConfig Offset vectors | (0,0,0) | (0,0,0) | (0,0,0) |
| LobbyScale / LobbyScale2 | 1.18 / 0.95 | 1.02 / 1 | 1.12 / 1.05 |
| collisionType | 2 | 2 | 2 |
| iCollisionCenter, VInt3 | (0,0,0) | (0,200,0) | (0,200,0) |
| iCollisionSize, VInt3 | (400,400,400) | (400,400,400) | (500,400,400) |
| iBulletHeight | 1000 | 1200 | 1200 |
| iAttackLineHeight | 4500 | 4500 | 4500 |
| hudHeight | 3000 | 3000 | 3000 |
| hudScale, VInt3 | (1000,1000,1000) | (1000,1000,1000) | (1000,1000,1000) |
| shadowHeight | 2.146377 | 2.495401 | 2.623497 |
| actorVolume / actorHeight / fowVolume | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |

Each first SkinPrefab entry has BattleScale `-1`; all skin entries are preserved individually. Do not treat that sentinel as a negative scale or assume it describes the selected skin. The default unoverridden battle scale derives from TransConfigs[1], not LobbyScale. Packaged enum CollisionShapeType (type definition 28596) declares Sphere = 2 and Capsule = 6, so these fields select Sphere. The exact enum defaults and metadata byte offsets are recorded in native-loader-proof.json. VInt3 radius usage and unit conversion remain untraced here. Zero actorHeight does not mean the mesh has zero physical extent.

The source model import transform, parent actor bridge, battle scale, lobby scale and HUD scale are separate operations. These fields do not establish a camera follow-distance correction. No app source was changed.

`src/native-hero-profile.ts` now exposes the exact base-model battle branch as `NATIVE_HERO_PROFILE[id].battleScale`, `battleScaleNativeFloat32`, and `battleOffset`. Reproduce it with `python3 tools/reference/build_native_hero_profile.py`; the durable reference is `public/reference/native-actorinfo/hero-render-profile.json`. The generator joins original XML hashes, full64 Shared logical resource proofs and native GetScale/GetTransformConfigIfHaveOne code hashes. Arthur's XML decimal 1.05 becomes 1.0499999523162842 as native float32; both representations are retained. The two dedicated fixture tests verify slot1 values and distinguish lobby scale. Selected skin or hotfix overrides remain outside this base profile.
