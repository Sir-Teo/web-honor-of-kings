# Exact jungle LOD4 asset package

`public/reference/native-entities/jungle-assets.json` seals the independent `public/assets/native/jungle` subtree. Source version is APK 12.1.1.6. The source profile and resource-binding proofs provide exact cfg:difficulty → ActorInfo → LOD4 PPtr joins; the asset packager does not infer a model from its name or appearance. LOD4 is an explicit browser choice, not an observation of active native LOD selection.

There are 25 resolved configuration keys, 18 distinct models, 45 renderer pieces (30 skinned and 15 static), 21 original Animation/Animator components and 181 referenced clips. Every material slot, submesh, texture, transform hierarchy and renderer is retained. Source activeSelf/renderer enabled flags remain meaningful. The literal ActorInfo suffix for 16410 is unresolved: no map entry or substitute exists. Difficulty0 is not remapped to difficulty1.

The generated asset map is `src/native-jungle-asset-profile.ts`. The existing `src/native-jungle-profile.ts` remains the separate 33-record gameplay source inventory. Its source JSON is unchanged.

## Runtime API

`src/native-jungle.ts` exports:

- `nativeJungleModelForCfg(cfgId, difficulty)` returns an exact asset mapping or undefined.
- `loadNativeJungleEntity(cfgId, difficulty)` loads all pieces and all component animation data. Unknown keys reject.
- `cloneNativeJungleEntity(entity)` creates independent geometry, material, texture and skeleton resources. Immutable animation data is shared.
- `disposeNativeJungleEntity(entity)` disposes the instance's resources; it is idempotent.
- `new NativeJungleAnimator(entity, {idleClip, movingClip})` exposes `clips: Map<string,{duration:number}>`, `play(exactName, once?)`, `update(dt, {animationSequence,animationName}, moving)` and `dispose()`.

Idle/moving clip names are caller-supplied exact original names. This is an explicit browser action-selection and sampled-pose policy. The original component/controller records remain accessible on `entity.animations.manifest`; the loader does not implement native Mecanim controller arbitration, transition timing or native state aliases. Animator disposal and entity disposal are separate.

All 181 clips retain original raw typetrees and original curve data alongside sampled browser tracks. Four Mecanim models have 530 unresolved bindings, including 18 renderer-property bindings. These did not resolve through exact Avatar m_TOS or complete prefab-relative Transform CRC32 paths. The animator exposes them through `unsupportedPropertyTracks` and missing per-piece bindings through `missingBindings`; none are retargeted by a similar bone name. Four original Oppressor rest/bind deviations are retained without correction. Source curves and original controllers are available for a future exact binding port.

## Materials and static shadows

All materials retain source identity, shader PPtr plus resolved shader identity, complete serialized pass states, queue, keywords, disabled passes, textures and UV transforms. Body/effect materials currently use an explicit unlit main-texture approximation; native lighting, property application and other GPU shader behavior are incomplete.

The static-shadow material resolves to shader `90c06b5002568f3e:6525344282585980407`, `S_Game_SceneCommon/Alpha_Multiply`. Its single pass specifies source factor Zero, destination factor SrcColor, Add, RGB-only mask14, ZWrite0, ZTest4 (LEqual), Cull2 (back), with material queue2004. The PNG is fully opaque: its white border is neutral under multiplication; alpha blending is not its native mechanism. The loader selects the multiplicative policy using exact shader identity and guards the pass values. It preserves destination alpha through independent Zero/One alpha factors, disables depth writing, retains depth testing/cull and uses renderOrder2004. It does not choose this policy from a material or object name.

The original segmented shader GLSL is retained in each material's `shaderSource.programs`. Its vertex stage projects onto `_GroundLevel`; vertex color/height modulates the sampled RGB. Those vertex operations remain unimplemented in the current inspection material. Source multiplier textures use no automatic sRGB conversion and no tone mapping in the browser approximation; this does not establish full native framebuffer/color-space parity. Browser opaque/transparent queues and ordering remain Three policy. No shadow pieces were omitted to conceal these gaps.

## Reproduction and validation

Use the existing retained volume and dedicated work directory; all commands run from the project root:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_jungle_assets.py --help
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/package_native_jungle_assets.py --inventory /Users/teodev/Developer/hok-reference/recovered/jungle-assets-1029/inventory.json --work /Users/teodev/Developer/hok-reference/recovered/jungle-assets-1029/export
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_jungle_animations.py --help
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_asset_proof.py
node --test tests/native-jungle.test.mjs
npx tsc --noEmit
```

The seal verifies every source carrier, OBJ, rig, PNG, clip/raw/curve reference, complete rig hierarchy, material slot and exact key; unreferenced owned assets fail. Identical clip files are content-addressed without merging model/controller/component identities. The tests load every model, exercise independent multi-piece clones/disposal, retain all unsupported animation records, verify the exact multiplicative shader policy and prevent the original profile filename collision. No shared entity manifest, Game, battlefield, live target or UI was changed by this extraction.

The append-only [Tempest effect repair](native-jungle-effect-materials.md) supersedes the generic unlit policy for its two exact effect materials. It restores original vertexRGBA and source tint/additive/two-texture bend branches without changing this package's sealed assets or historical proof. Runtime-global qualifications remain explicit.
