# Source camera startup profile

`src/native-camera-profile.ts` exports the packaged scene constants and the original normal-camera offset calculation with unresolved settings supplied explicitly. It contains no asserted active follow distance. `public/reference/native-camera/profile.json` binds it to scene and table-family hashes, registered field offsets, exact configuration text-index entries, native global value2502, static methods and bounded passive code reads.

Reproduce and validate without a device:

```sh
python3 tools/reference/build_native_camera_profile.py
node --test tests/native-camera-profile.test.mjs
```

The generator checks the retained library SHA, exact equality of four live code ranges to that library, source text index IDs/offsets/values, full global-table resident equality, all scene camera scales/quaternions and the independent level-family policy.

## Source family and initialization

The exact PVP16 scene/art strings match27 packaged map rows, not a unique active map ID. Their camera-switch fields are equivalent: `bFixCameraHight=0`, `iCameraAdditionHeight=0`, and both camera X/Z offsets0, including the missing-switch zero-fill fallback. The independently registered nested layouts and full table4/table422 equality are in [the level policy report](native-camera-level-table-reference.md).

Native `Moba_Camera.Start`0x480a49c..4b0 loads the serialized default zoom18 into current zoom. The configured minimum/maximum are15/19. At0x480a4ec..588 it obtains the level context and invokes interface `ICLevelContext` slot69, metadata name `get_CameraAdditionHeight`, then converts its integer return to float and multiplies by.001. Actual `CLevelContext` getter0x6984978 reads+0x844, which is inline `levelSwitch`+0x44. Thus this scene family adds0; additional zoom is not inferred from the absence of a serialized camera property.

`CameraSystem.PrepareFight`0x5af4c28..40 explicitly constructs AGE zoom rate1. At0x5af4c58..70 it copies context+0x83a (`levelSwitch.bFixCameraHight`) into CameraSystem+0x78. Registered offsets independently name that field `bFixedNormalizedZoomRate`. If true, `GetNonUniformZoomRate` returns native Vector3.one. For this source family it is false, so the original body uses GameSettings' isotropic rate and multiplies by AGE zoom rate.

PrepareFight0x5af4d30..4dc4 supplies uniform rate, nonuniform vector, original FOV and rotation offset to `SetGameSettingParam`0x480bf24. Its original body writes each axis through TssSdtFloat setters to camera+0xb0/+0xb8/+0xc0. The FOV getter0x5afaf8c returns MobaCamera.originalFOV+0x18. The retained Camera component serializes vertical FOV30. `GameSettings.get_CameraRotationOffsetX`0x59013b8 explicitly constructs a zero float, so the original setup's pitch offset is0. The camera scene's local pitch setting is42°.

The retained Camera→CameraOffset→MainCamera→scene chain has identity quaternions and unit scales. This rules out a hidden **serialized** enclosing scale in that chain. Runtime camera movement/camp orientation and arbitrary transform overrides are separate; no loaded battle pose was observed.

## Screen and setting branches

The configuration strings are read through native `CTextManager.GetText`, not an external config guess. Its existing Java UTF16 hash proof joins the exact keys to the retained text table:

| Key | ID | Source value |
|---|---|---:|
|`PAD_Aspect_Ratio`|`0xb96b1c11d101d1b0`|1.44|
|`Default_Open_Camera_Adapt_Ratio`|`0x2d1101cd47febe4b`|1.778|

`CalcIsNarrowScreenDevice`0x581d714 compares original screen width/height against parsed PAD ratio; narrow means≤1.44. Parse failure leaves narrow false. `GetCameraHeight` clamps its stored selection to0/1. With no original hot-update override, base rate selection is:

| Screen | Height0 | Height1 |
|---|---:|---:|
|narrow|1.2|1.2|
|wide|1.0|1.2|

The actual retained float32 rate is1.2000000476837158. Legal-gate selection0 was observed before battle. It does not establish a later battle's selected value.

Device feature21 from `DetectDeviceDefaultConf.GetDefaultValue` gates the screen-adaptation extra. Its selected active result remains explicit. When enabled, `GetCameraDynamicHeightByScreenRatio` adds0 when aspect≥1.778. Otherwise it clamps aspect to at least1 and evaluates the original power curve. The exponent is the exact retained double0.009999999776482582; maximum extra comes from native global2502=800 divided by1000, namely.8. Native table91 (`globalInfoDatabin.FindByKey`0x53ef63c) resident bytes exactly equal retained source key `d35a73e1a13e5716`, SHA256 `91b056762abba796ca2a39dee8eff6221b378cf592d8eef3911617a6e86dacc7`.

Ignoring float32 round trips for readability, the curve for aspect below threshold is:

```text
T = 1.778; p = 0.009999999776482582; A = 0.8
extra = clamp((A*T^p/(T^p-1))/max(aspect,1)^p - A/(T^p-1), 0, A)
```

Height1 additionally adds the device extra height in that below-threshold path. A positive GM extra-height override supersedes the computed extra. Those values remain inputs. The module preserves the observed float32 round trips around native single-precision arithmetic; this is not a claim that browser Math.pow reproduces every native library rounding bit.

Finally `axisRate=(base+extra)*AGErate`; the original camera displacement is `-rotatedForward*(zoom+additionZoom)*axisRate`. For the source pitch42° and normal orientation, its local vector is `(0,sin(42°)*distance,-cos(42°)*distance)`.

## Conditional numerical results

With height0, AGE1, no GM override and this scene family's source defaults:

| Aspect | Adaptation disabled | Adaptation enabled |
|---|---:|---:|
|16:9|18|18.00326|
|4:3|21.6|28.79130|
|2:1|18|18|

These are explicit input scenarios. They provide a source-derived replacement policy for the arbitrary distance40 once the browser chooses its emulated settings; they do not assert one active native battle distance. Device extra height, selected height, device feature21, runtime transform/AGE changes and hot-update guards remain qualifications. The profile deliberately records `verifiedActiveFollowDistance:null`.

This work did not edit `native-battlefield.ts`, Game or frozen skill exports. Code/metadata match retained12.1.1.6; runtime assets may contain startup-merged12.1.1.7 content. Relevant tables were independently compared byte for byte. No target invocation or UI input was used.
