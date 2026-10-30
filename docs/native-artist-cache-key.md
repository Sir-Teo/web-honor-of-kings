# Exact managed artist cache key

The source-derived Lowest candidate has managed resource-cache key`0x4865b5bf0613a8cc`:

`SceneExport/Artist/ART_Valley_01_Lowest_Artist/ART_Valley_01_Lowest_Artist.asset`

`CResource.GetResourceKey`6d5ff4c selects the initialized delegate captured in snapshoti. The range adapter58ea994 ends the range at the first dot (or full string length). The actual delegate is the named`StringExtension.JavaHashCodeIgnoreCaseInt64`7b56624. It lowers ASCII A–Z and computes`h = (31*h + UTF16_unit) mod 2^64`. The `.asset` extension is excluded. This managed key does **not** include the Qts`Shared/` namespace and is distinct from the resource registry's twin33 hash.

`tools/extraction/build_native_artist_cache_key.py` verifies the retained code receipt and exact loop instructions, then executes that loop in isolated host ARM64 emulation. Three fixtures cover case boundaries, the full source-derived candidate and its lowercase equivalent. The host supplies String.get_Chars results; no native target function is invoked. Output`public/reference/native-scene/artist-cache-key.json` retains source/capture hashes and matching computed/emulated keys.

Snapshoti's only populated policy slot3 is`CResourcePolicy_BuiltinPublish_I18N`. Its cache fields+18/+20 are`DictionaryView`2` objects, not ordinary dictionary headers. Source TryGet e1d37b0 unwraps each view's field+8 and calls the underlying dictionary through the exact generic MethodInfo RGCTX+a0. An80-byte read starting at a16-byte view can include adjacent objects; these bytes must not be assigned invented dictionary fields.

The prepared`--resource-view-fields` collector follows only these two underlying pointers and the exact TryGet code. It does not scan bucket/entry arrays. The next obligation is to derive that dictionary's single-key bucket/chain traversal from its actual code, then look up this exact key and retain the matched CResource/content identity. Key calculation alone is not a cache hit or proof of loaded terrain.

## Bound FindEntry algorithm

Snapshotk resolves the exact underlying FindEntry to e55cfb0. With dictionary comparer field+28 null, it calls hash helper cea5204: XOR the key's low/high32-bit halves, then mask with7fffffff. Lowest's resulting hash is`0x4e761d73`. The selected bucket is`hash % bucketArrayLength`; the bucket word is a1-based entry index, so source subtracts1. Each24-byte entry contains hash at0, signed next index at4,64-bit key at8 and value pointer at16. Array headers remain distinct from entries.

The prepared`--resource-single-key` collector follows only this selected bucket's linked collision chain, with a64-node/cycle bound. Before entering arrays it resolves the actual default comparer and accepts only an exact source numeric equality body. If the body differs, it stops for further bounded analysis. The collector checks full key and hash, respects first-cache-before-second order, and brackets every used pointer/header/bucket/visited entry. A hit may retain the typed CResource/content fields, but loaded-content identity and actual scene renderer/sharedMesh remain separate conclusions. No cache hit is claimed before that fresh capture.

## Generic equality wrapper

Snapshotl stopped before entries because the default comparer was a generic wrapper7ab0ba4 rather than the initially allowed three-instruction body. Its semantics are now source-bound: it stores the entry key on the stack, forwards the requested key unchanged, obtains the key MethodInfo from EqMI declaring-class RGCTX+10, and calls fixed slotecb1de8→cea51e4. That helper loads the full64-bit stack value and compares it with the requested64-bit value. The collector now admits this specific wrapper only after fresh exact wrapper/helper bytes, slot target and non-null/non-encoded RGCTX entry checks; it never invokes a lazy resolver.

The key generator adds four isolated host ARM64 equality fixtures, including unequal keys with the same31-bit dictionary hash and a differing sign bit. These verify full-key equality rather than a hash-only match. Current runtime admission remains conditional on the collector's explicit checks. No cache entry was read in snapshotl.

## Current exact-key miss

Snapshot m admits the full equality wrapper and records two empty selected buckets: the first dictionary has length1931/bucket935/head0; the second has length197/bucket179/head0. No entry, CResource value or content was read. All used pointer, code, bucket and string endpoint anchors remained equal. The receipt-checked observation is retained in `artist-load-path.json` as `exactCandidateCacheMissObservation`.

This proves a current miss for this conditional candidate in those two source-priority caches. It does not prove terrain absent, a different key selected, or a release. No alternative keys or cache entry scans are justified by the miss.

The loader-to-key edge is exact: `GetResourceAsync` preserves its input x0 string in x21 at6d62e24 and passes that same pointer to `GetResourceKey` at6d62f08..14. It then passes the same string and returned key to `ChooseResourcePolicy` at6d62f3c..50. No extra prefix/type/LOD rewrite occurs on this edge.

Generic `CResource.Release`6d5f4a4 decrements refcount+50 and calls `RemoveCachedResource` at <=0; `CResourcePolicy.ReleaseCachedResource`6ec0b9c can select this path. A release call for the selected artist load has **not** been bound. The newbie coroutine consumes a TextAsset's bytes as BinaryDomDocument; this resource is scene configuration input, whose lifetime is distinct from instantiated meshes. Its current cache absence cannot identify the rendered mesh.

The next source obligation is persistent loader input or an actual loaded artist hierarchy, followed by its SceneMesh MeshFilter/sharedMesh. The managed lighting singleton offers a separately source-bound component entry point, but its colors or quality setting alone must not stand in for terrain identity.
