# Independent native renderer review

Reviewed `native-assets.ts`, `native-hero.ts`, `native-animation.ts`, `native-battlefield.ts`, `native-viewer.ts`, and the match integration in `main.ts`. This review covers concrete implementation behavior rather than the separately tracked fidelity gaps. No application source was edited.

## Actionable findings

1. **Alive heroes replay their death animation after respawn.** `game.ts` resets health/control/position at respawn but retains the preceding `animationName = 'Dead'` and sequence. `NativeBattlefield.render` removes the corpse actor after the Dead clip duration and creates a new animator at respawn. That animator starts with sequence `-1`, consumes the unchanged Dead event, and plays it once on the alive hero. Independently creating a new animator with that retained event selected Dead on all three actual hero datasets. Reset the event to Idle and increment the animation sequence during respawn, or explicitly initialize a newly created actor without replaying a stale death event. A regression should kill a hero, advance beyond corpse removal and respawn, then assert the fresh actor is not playing Dead.

2. **Animated heroes retain their saved-pose culling sphere.** `createNativeHeroRig` computes the SkinnedMesh bounds once. The animator changes the bones, but no caller refreshes those bounds or disables frustum culling. Testing every vertex at each actual clip midpoint found vertices outside the stored sphere: maximum excess Arthur 1.1031 native units, Angela 1.6992, Hou Yi 3.1734 (largest observed in Dead). Thus a limb/corpse can remain visible while its saved sphere lies outside the view frustum. Refresh animated bounds, precompute conservative bounds from the actual clips, or disable actor frustum culling until such bounds exist. Do not expand bounds by an invented arbitrary margin.

3. **Inspector cleanup is registered after the initial asynchronous load.** `mountNativeViewer` starts the ResizeObserver and render loop, then awaits `select(initialAsset)`, then registers pagehide. Navigating through Return to game while the first hero/map is loading misses cleanup; rejection of that load also bypasses registration. Register lifecycle cleanup before starting the initial load and invalidate pending selections when closing. The hero selection path also leaves a newly loaded group undisposed if the subsequent animation request rejects before the group is assigned to `model`; cover that local resource with try/finally or catch disposal.

## Checks without a finding

The compensated Three bind matrices are correct: skeleton inverse = recovered bind pose × inverse(binding mesh world), and bind matrix = binding mesh world. The existing three real-asset tests pass comparisons of every vertex under translated/rotated actors and verify clone bone independence. Source bind matrices are not replaced with rest inverses.

The ground projection and minimap overview use consistent X/Z reflections: simulator left maps to native maximum X, simulator top to maximum Z; the top-down camera's right vector is negative X and up is positive Z. No concrete projection inversion was found.

All 43 shipped decoded clips were inspected for empty root paths; none contain one. Arthur's 12 clips bind without missing transform paths. Angela Idle/Run each report three missing Footsteps tracks. Hou Yi still has absent higher-detail finger/toe/helper paths in several clips despite the now-complete recovered low-LOD prefab subtree. The binder reports and omits these paths rather than silently retargeting. Resolving the correct source animation/LOD association remains separate work; missing names alone do not justify adding invented bones or remapping tracks.

The observed floating Hou Yi piece is not attributed to a renderer binding defect by this review. Full hierarchy completion preserved every weighted bone, bind pose, skin weight, and existing transform. Any proposed visibility/scale correction needs actual source-clip/controller evidence.

## Resolution update

The three actionable findings above are fixed: respawn clears/increments the death event (regression in game.test.mjs), animated skins disable saved-pose frustum culling, and inspector cleanup is registered before initial asynchronous loading with local disposal on animation-fetch failure. The later HouYi floating weapon discrepancy was traced to suffix path matching: a root-only Bone041 track had incorrectly targeted a nested weighted Bone041. Exact component-relative binding now rejects that match, with a source-fixture regression. The prior paragraph declining attribution records the earlier review state and is superseded by this verified binding correction.
