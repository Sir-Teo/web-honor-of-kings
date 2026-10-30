# Native camera and scene reference

Recovered on 2026-10-27 from packaged Unity serialization and the native size-framed level DOM. [Compact browser-safe evidence](../public/reference/native-scene/config.json) contains source hashes, path IDs, camera settings, camera bounds, both camps' birth points and crystal positions. These are serialized configuration facts and derived transforms; live camera overrides, current mode selection and the browser coordinate bridge remain separate work.

## Decoded scene evidence

`tools/extraction/export_scene_config.py` uses the exact packaged type trees from resource `7e9a5d098c1ae3fa`. It decodes the two retained PVP design variants `a52159d957e9f607` and `1cd66375ce632345`, including 939/1,147 MonoBehaviours, 1,333/1,537 GameObjects and the same number of transforms, with zero decode errors. Complete output is `/Users/teodev/Developer/hok-reference/recovered/native-scene-config.json`.

The previous camera component error came from resolving a script reference through the virtual external `unity_buildin_payload/resourcesvolumecontext.asset`. It is not an extracted file to load by its GUID. Each non-null script path ID instead has exactly one MonoScript identity in the retained object catalog; the exporter uses that unique identity without claiming the missing virtual-context loader has been reconstructed. MonoBehaviour values themselves decode against their packaged type trees.

`tools/extraction/summarize_scene_config.py` composes every selected source transform using `parent × translation × quaternionRotation × scale` with column vectors. It checks quaternion normalization and ancestor cycles. Its full result is `/Users/teodev/Developer/hok-reference/recovered/native-scene-spatial-summary.json`. Native Unity coordinates are retained; no browser reflection, art scaling or gameplay-coordinate remapping is applied.

## Camera settings

The primary design's Moba_Camera component path ID is `4455467908068183204`; its referenced Camera component is `-28336737515233190`.

| Source field | Retained value |
| --- | --- |
| Camera `field of view` | 30 |
| Camera near / far clipping | 0.3 / 1000 |
| `settings.rotation.defualtRotation` | (42, 0) |
| `settings.rotation.lockRotationX/Y` | true / true |
| `settings.zoom.defaultZoom` | 18 |
| `settings.zoom.minZoom/maxZoom` | 15 / 19 |
| `settings.zoom.zoomRate` | 10 |
| `settings.movement.cameraMovementRate` | 20 |
| `settings.movement.lockTransitionRate` | 1 |
| `settings.movement.MoveTime` | approximately 0.1 |
| `settings.targetHeight/targetOffsetHeight` | 0 / 0 |
| `settings.useBoundaries` | true |

Both design variants agree within floating-point serialization rounding. The camera/pivot/offset serialized transforms are identity. Thus reading only the Camera transform misses settings applied by its controller. The raw zoom value has **not** been traced to a Euclidean follow distance, so the compact reference explicitly stores `followDistance: null`.

The one serialized active, order-zero camera boundary uses an inner BoxCollider at world origin. Its transform scale is (94, 34, 95), local collider size approximately (1.07, 1, 1.07), and derived world half-extents approximately (50.2900025, 17, 50.8250025). Four additional camera boundaries are inactive. This is a camera constraint volume, not a recovered walkable-map perimeter or evidence that players must be clipped to these dimensions.

## Birth points and structures

Camp 1's revive-region origin is (−55, 0, −55); camp 2's is (+55, 0, +55). Five ordinary birth points per camp and five extra birth points per camp are retained in the compact JSON. Camp 1's ordinary points, rounded here for readability, are:

| Point | Native world X | Y | Native world Z |
| --- | --- | --- | --- |
| 0 | −56.37886 | 0 | −53.36658 |
| 1 | −57.67286 | 0 | −55.76368 |
| 2 | −53.91106 | 0 | −53.93934 |
| 3 | −55.76367 | 0 | −57.57387 |
| 4 | −53.41608 | 0 | −56.41421 |

The named BornCenterPoint objects are elevated to Y ≈ 3.2, whereas actual birth-point transforms have Y = 0. Crystal actor configurations are at (−44.7, 0, −44.7) and (+44.7, 0, +44.7); spring towers are around ±58.9 on X/Z at Y ≈ 1.12. Player births, crystals and courtyards are distinct anchors and must not be equated to derive an art scale.

The primary design also contains 24 ActorConfig objects, 18 WaypointsHolder objects referencing 198 Waypoint objects, 22 CommonSpawnGroup objects, 9 CommonSpawnPoint objects and 8 SimpleSpawner objects. Source actor IDs, camps, spawning fields and paths remain in the full summary. The alternative variant has 35 spawn groups and 5 individual spawn points, so runtime/mode selection still matters.

## Independent native DOM corroboration

`tools/extraction/export_artist_sources.py` retains TextAsset `d4926a1e86cda453`, named `PVP_16_Design`, and `tools/extraction/decode_scene_dom.py` validates its complete 3,044,132-byte payload: 30,747 nodes with exact block/count/child extents. Full decoded output is `/Users/teodev/Developer/hok-reference/recovered/design-dom-decoded.json`.

The DOM object `/Design/MainCamera` contains a typed `Moba_Camera` component. Its serialized scalar zoom is `18`, movement time `0.1`, and typed Vector2 rotation has integer representation `[42000,0]`, matching the prefab's (42,0). For all ten ordinary birth points, DOM transform `P` divided by 1000 matches the independently composed prefab **world** position within 0.00051 Unity units. These comparisons, raw values and DOM node offsets are included in the compact reference. The DOM P values must not be composed again as local translations.

This corroborates packaged defaults through two serialization forms; it still does not record live runtime camera state.

## Nav and grass evidence

The browser's temporary2400×1600 coordinate bridge has unequal X/Z scale. Actor yaw now transforms the heading vector through that bridge before deriving the native OBJ rotation, so its forward axis agrees with its rendered path on diagonals. This geometric correction preserves cardinal directions and does not establish native controller speed, position quantization, collision or navigation.

Each design variant contains 25 NavMeshCutWrapper objects. Every cut's integer `bound.center / 1000` matches its owning transform's composed world position within 0.000499 Unity units. Raw cut polygons and their native integer coordinates are retained. These are obstacle/cut records, not a complete recovered walkable navmesh. Sixteen GeoPolygon objects and 34 grass records are retained in the primary source, with source references and resolved vertices where present; some source vertex references are null and remain null.

The script also decodes 72/66 colliders in the two variants. Colliders, camera constraints, spawn regions and gameplay navigation data are kept distinct; a camera boundary is not substituted for navigation collision.

## Artist pairing and unresolved geometry scale

A complete literal scan of non-TDR resource bytes found the named native artist asset `5bb9cae2e99de1b6`, `ART_Valley_01_High_Artist`, whose `levelDom` references TextAsset `ff179b6c4dcd50e6`. Its 75,664-byte DOM payload validates as 1,251 framed nodes. Root attributes name `SceneExport/Artist/ART_Valley_01_High_Artist/PrefabAssets/ART_Valley_01_High_Artist_ref.asset` and four reference assets.

The decoded reference asset `4cdd8e611eaaf5be`, named `ART_Valley_01_High_Artist_ref_2`, directly references HIGH SceneMesh_Export resource `180d2e4ecac9edbb`, object path ID `-1109128703366196595`. The artist DOM's SceneMesh node has `PFB=PrefabAssets4` and an empty transform-override node. The first two reference assets each contain two objects, so this is consistent with flattened reference index four selecting that HIGH mesh; the native loader's indexing implementation remains untraced. Root artist transform bytes contain P (0,0,0), R1 (0,0,0,1000000), S (1000,1000,1000). No 1.3 scale was observed at the root or SceneMesh node.

The current LOW geometry source `b4656865e637bd37` has not yet been bound to that artist path. Neither PVP design prefab contains an art-renderer instance or an outer scale for it: their external references are self and virtual/built-in resources. Therefore a scale chosen to fit LOW courtyard imagery to player births would be a hypothesis, not a recovered native transform.

`tools/extraction/find_scene_table_paths.py` finds native TDR rows pairing `PVP_16_Design` with `ART_Valley_01_High_Artist`, including IDs 20011/20111/20211 in source `8fca13837d265d67` and many rows in `2bacdc9d1922ec69`. Other rows pair the same design name with `ART_PGD_32Phase5_High_Artist`. Full source hashes, row indices, byte offsets and dictionary references are retained in `/Users/teodev/Developer/hok-reference/recovered/scene-tdr-path-hits.json`. Named row-schema and active-mode selection remain unverified, so design name alone cannot select the artist.

## Reproduction

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_scene_config.py /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/recovered/native-scene-config.json
python3 tools/extraction/summarize_scene_config.py /Users/teodev/Developer/hok-reference/recovered/native-scene-config.json /Users/teodev/Developer/hok-reference/recovered/native-scene-spatial-summary.json
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_artist_sources.py /Users/teodev/Developer/hok-reference/volume-0 /Users/teodev/Developer/hok-reference/recovered --key d4926a1e86cda453 --key ae8ade447cd2187c
python3 tools/extraction/decode_scene_dom.py /Users/teodev/Developer/hok-reference/recovered/d4926a1e86cda453-TextAsset.bin /Users/teodev/Developer/hok-reference/recovered/design-dom-decoded.json
python3 tools/extraction/decode_scene_dom.py /Users/teodev/Developer/hok-reference/recovered/ff179b6c4dcd50e6-TextAsset.bin /Users/teodev/Developer/hok-reference/recovered/artist-dom-decoded.json
python3 tools/extraction/build_scene_reference.py /Users/teodev/Developer/hok-reference/recovered/native-scene-spatial-summary.json public/assets/native/map-full/native-cameras.json public/reference/native-scene/config.json --design-dom /Users/teodev/Developer/hok-reference/recovered/design-dom-decoded.json --artist-assets /Users/teodev/Developer/hok-reference/recovered/artist-reference-assets.json
```

No gameplay, renderer or UI source was edited by this recovery. Only the final TDR paragraph in `docs/fidelity.md` was corrected at the parent task's request.
