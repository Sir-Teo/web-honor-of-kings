# S1 particle LOD path: source enum is not the filename number

The source's current particle-quality cache contains **4**, and the retained primary suffix table maps source enum **4 to `_LOD3`**. Source enum **5 maps to `_LOD4`**. This rules out interpreting cached quality4 as evidence for the browser's fixed LOD4 choice. It does **not** yet establish which reference, overrides, availability fallback, or pool item the selected S1 fly used.

The reproducible ledger is [angela-s1-particle-lod.json](../public/reference/native-projectiles/angela-s1-particle-lod.json). Run `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_angela_s1_particle_lod.py`; its code ranges retain exact bytes, SHA256 and disassembly, and passive receipts retain timestamps and process-specific addresses. The small helper `nativeParticleLodSuffixCandidates` accepts a caller-established source enum; it performs no quality selection.

`AGEWrapTriggerParticle.Create` at `5c26d0c..34` supplies `Info.resPathIdc` to `ResPathBuilder.BuildResPath`. At `6948d08..d9c`, the reference byte30 selects one of six delegates. The retained installed table binds kind2 to `GetSkinedResPath694a0c0` and kind4 to `GetLodResPath694b2a0`; finding kind4's implementation is not proof that every particle uses kind4.

For kind4, `694b370..388` makes a nonzero reference byte32 an explicit source enum `5−byte`. Otherwise mask0x800 requests `LODManager.GetLod562b45c`, with mask0x2 supplying its particle/model selector. Without mask0x800 it requests enum5. On the ordinary particle branch `562b800..80c`, `GetLod` calls `GameSettings.ParticleLOD59009a4`, which forwards to `BattleParticleQuality590047c`. The model branch calls `GetModelLod562bc34` separately. Dimension/quality interfaces and `GetDynamicLod5629b40` can alter the result.

The passive `GameSettings` static-field receipt has validbyte1e8=1 and cachedvalue1ec=4. `BattleParticleQuality` additionally checks an extension interface before admitting that cache. Its uncached route obtains `CPlayerGraphicSettings`, calls `GetParticleQuality(false)`, and invokes particle-provider38 virtual268. The retained provider class is exactly `PlayerParitcleSetting`, with virtual268=`497c3f8`; its inner raw value0 is a configuration key, **not** a final LOD. The default table lookup/conversion and current callback validity remain separate from the captured cache bytes.

`GetPathWithLodWithoutExtName56289d4` indexes the primary suffix array at static+8 by the requested source enum, then tries the alternate array at static+0 if the primary resource is absent. Both tables and their installed strings were passively captured:

| Source enum | Primary | Alternate |
| --- | --- | --- |
| 0 | `_hdd` | `_hdd` |
| 1 | `_LOD0` | `_hd` |
| 2 | `_LOD1` | `_high` |
| 3 | `_LOD2` | `_mid` |
| 4 | `_LOD3` | `_low` |
| 5 | `_LOD4` | `_low` |

At `5628ba0..bc8`, the source indexes and concatenates the primary suffix; `5628c30..ca4` checks the alternate. Both absent returns null. `GetLodPathInfo5629150` has further fallback logic, including enum5→4. AGE Init retains the already-resolved path at wrapper108 and supplies the path struct to `LivingLoader.LoadUnityObject`; the loader's pool/cache therefore receives a resolved path, rather than deciding from ModelLOD at rendering time.

The selected-fly admission gap is concrete: native `2c88bb4` initializes the reference kind as0, and `2c8a7f0..83c` passes the Info pointer through event3, selected by context38. That callback's actual reference producer has not been joined. Kind2/4, flags, cache validity, dynamic overrides and final resource availability must be established before changing the browser's selected fly prefab. There was no native cast, target call, write, hook or UI interaction in this proof, and no Game/render file changed.
