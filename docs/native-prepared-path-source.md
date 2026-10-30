# Prepared destination path source boundary

`prepared-path-source.json` binds a source route separate from joystick per-step wall resolution. The typed destination request3800f18 invokes the valid path controller atPM90;3808d34..84 calls35b29c0. That routine applies35b42bc endpoint admission in each direction. The same-mesh branch invokes3df903c, which initializes/searches through3df28b0/3df2d6c, clears scratch at3df2814 and conditionally continues through3df30c8/3df3140.35b32c8..3334 later copies12-byte request pathpoints into tagged outer path storage.

The source search consumer4346254 resolves the previously uninterpreted second adjacency word for this path. Lower30bits are the base cost; upper2bits select a source edge for endpoint-specific cost calculation. All2910 captured adjacency records match the original immutable mesh words, with valid edge indices0..2. Search expands neighbors in **reverse source order**, whereas the per-step shared-edge lookup has a different forward walk.

An endpoint-marked node invokes3df34f8. Direct start↔goal adjacency uses integer3D endpoint distance. Other endpoint edges project the endpoint onto the selected edge before measuring distance. Ordinary node penalties add5000 only when nonzero context150 and node24 disagree. The heuristic consumer3df379c switches on context14c; its effective source default/producer is not yet bound here. An alternative context34 path uses a separate consumer.

These source bindings do not establish an arbitrary A* as native. Endpoint projection arithmetic, open-queue tie behavior, alternative mode, funnel/output arithmetic and actual bot request admission remain unported. No browser bot movement or Game code changes were made. The source Solo mesh remains distinct from a universal plain-PvP installation.

Regenerate with `tools/extraction/build_native_prepared_path_source.py`; validate with `node --test tests/native-prepared-path-source.test.mjs`.
