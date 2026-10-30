# Actual five-map ground callback outcomes

`nativeArthurFiveMapCoreGroundResult` in `src/native-arthur-five-map-ground.ts` adds the actual callback false case under the already proved five-map core admission. Its proof is `public/reference/native-combat/arthur-five-map-ground.json`, SHA-256 `7b9098c8ae2e5a47eca020e72706b9ec6d0ee41158ce7791a4565845bedc8200`.

The helper requires current five-map/mask/frame/geometry guards and the actual primary height receiver's cached worldY0. Positive queries use the original barycentric computation and return usable height/material outputs. Negative queries return `callbackAccepted:false` and `usableOutputs:false`, with no `outputHeightRaw` or `outputMetadataByte` fields. The physical caller must retain its own source output seeds when its ground wrapper rejects the callback.

There is a distinction between callback-local outputs and the physical caller's outputs:2385180 writes its local outHeight=input pointY before querying, even when it later returns false. On a null point it leaves local material unchanged. The helper records this as `localHeightBeforeDiscardRaw`; it does not turn that discarded local height into a usable physical output. This preserves the parent's independently proved40fe714/40fe684 false-result behavior instead of inventing zero height or zero material.

Thirty-five original whole2385180→35b3e24 cases execute with the actual five-map metadata and installed barycentric/A8 height chain. Twenty-six succeed and nine fail, including failed points with positive/negative inputY. Sentinels height23/material27 expose each output mutation. All returned XYZ remains unchanged. Ground outputs are never stubbed. Two differential tests and TypeScript pass. No Game or prior proof edits were made.
