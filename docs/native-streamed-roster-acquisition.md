# Bounded publisher roster acquisition

The source ledger is [streamed-acquisition.json](../public/reference/native-roster/streamed-acquisition.json). It retains the public publisher URL, exact NIFS physical names/offsets, compressed and decoded SHA256, native MD5 checks, reconstruction manifest hashes, class/root identities, dependency edges and stream bounds.

This pass acquired nine package pairs from publisher resource12.1.1.7: the five already-proved root memberships6014202/3,6016602/3,6054201, followed by four exact header-proved reachable dependency packages6014207/8,6016601 and1600. Package-pair HTTP ranges total16,555,588 bytes, decoding to20,905,984 bytes of Qts package files. The whole41.9GB archive was not downloaded.

All reconstructed files remain outside the source APK volume, under `/Users/teodev/Developer/hok-reference/official-resources-12.1.1.7/package<id>/volume`. The APK is12.1.1.6. Shared file keys/root IDs do not prove byte equality to absent APK payloads; the ledger records retained APK file equality only when both actual byte strings exist. No cross-version fallback is used to complete these graphs. All nine packages reconstruct ordinary files; each also has the same explicit special/unsupported metadata key559ff297e7ad2be1. That record is not silently decoded as an asset.

| Hero | Package | Actual root GameObject | Reachable result | Missing publisher7 objects |
|---|---:|---|---|---:|
|142 Angela|6014203|14200_CaiWenJi_LOD1|41nodes,1mesh,2textures,17clips|1 shared shader|
|142 Angela|6014202|14200_CaiWenJi_LOD3|42nodes,2meshes,3textures,17clips|2 shared shaders|
|166 Arthur|6016603|16600_YaSeWang_LOD1|42nodes,mesh/avatar,material|3 shared dependencies|
|166 Arthur|6016602|16600_YaSeWang_LOD3|42nodes,skinned/static renderers|6 shared dependencies|
|542 Feyd|6054201|54200_YuCheng_LOD4|75nodes,7meshes,5textures,28clips|6 shared dependencies|

The exact fileKey and signed root pathID from the retained APK registry resolve to actual GameObject objects in every acquired root. The five graphs reach95 distinct serialized files and620 objects. All11 observed mesh/texture stream extents resolve inside acquired publisher7 files. This is source availability, not a claim of native render, shader, animation, material or gameplay parity.

Angela LOD1 has complete retained geometry, hierarchy, textures and17 animation clips, but shader c80007369abf3adf is absent from acquired publisher7 packages. It exists in the older APK; that fact is recorded without substituting its bytes. Existing cached public package headers do not map the remaining shared keys. A further exact NIFS index lookup found1/1.db; its separate83,322-byte HTTP header fetch (16,638,910 bytes including package pairs) contains none of the unresolved graph keys, and its payload was not acquired. Missing package ownership remains the next acquisition question. Hou Yi higher-LOD roots still lack a source-proved publisher header join in this pass.

Reproduce the bounded graph inspection and verification:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/inspect_native_streamed_roster.py --reference /Users/teodev/Developer/hok-reference
node --test tests/native-streamed-roster.test.mjs
```

To reproduce each acquired package pair, invoke `download_native_package.py` with the retained `recovered/audio-runtime/full.json`, `resource-12.1.1.7.iemeta`, exact package ID and separate output path. It verifies HTTPS publisher host, native index MD5/size, exact ranges, per-file MD5/size and reconstructed segment extents. Existing reconstructed output directories are deliberately preserved; use acquisition hash verification separately before regenerating a new inspection.

No app, renderer, export interface or APK6 source files were changed. No game target call, account action, terms action or device/user identifier was used.

## Native packaged/update fallback investigation

[base-package-zero-query.json](../public/reference/native-roster/base-package-zero-query.json) records exact retained-index misses for `0/0.db` and `0/0_0.db`, including their Jenkins64 name hashes and indexSHA. These metadata-only queries issued no network request. Absence is not proof of unchanged packaged content.

[vfs-overlay-policy.json](../public/reference/native-roster/vfs-overlay-policy.json), reproduced by `build_native_vfs_overlay_policy.py`, retains bounded offline native lookup/compatibility instructions. Export VFS_OpenFileByHash1AC60C reaches251ED8, then24D488. After its cache miss, the latter reads package context+8 and queries212754; if no entry is returned, it queries context+0. The two slots are now source-bound: E_QTSF_PACKAGE_USAGE metadata defines PRIME0 and OVERRIDE1; VFS_QueryPackageInfo1BA9C4 preserves usage argumentw1, reads context+0 for0 and context+8 for1. Its24C204 and ordinary lookup249004 read the same system+18 name tree and return node+30 context values. This proves override-first, then prime only when the override file entry is absent. A present but invalid/deleted entry is not admitted as an absent-entry fallback.

The separate native compatibility branch24D0B4..C8 compares two64-bit values. The bound assertion explicitly names them `primePackage->GetCurPackageHash() == overridePackage->GetBasePackageHash()`; unequal values fail the repeated comparison before success. This proves a native package-hash compatibility condition, not that the specific APK6 base and publisher7 resource set satisfy it. The exported VFS_GetBaseVersion returns zero unconditionally and supplies no release compatibility proof.

The mount installer is also joined: VFS_MountPackage1B2C3C forwards usage through247F60 into transaction+8 at218D98. Worker218EE8 reads it at2190BC. Its override branch calls compatibility24CAA8 with prime=context+0 and newly opened override=transaction+38; after success219A04 stores the new handle atcontext+8. The prime branch checks24D1AC then219B6C stores the new handle atcontext+0. Both write a context backpointer into the package.

Remaining required evidence is exact shared-file package ownership/global index and the actual selected APK6-prime-current/publisher7-override-base hashes. Until then, APK6 common shader bytes remain excluded from a claimed complete publisher7 graph. No fallback has been admitted based on repeated file keys, missing CDN entries or source function names.

The header-to-comparison hash installation is now explicit. Package open20FD58 keeps its package pointer inx19;210138 passes package+40 into decoder20C42C. After `QTSF_PACKAGE` and format validation,20C798 deserializes aligned fields into header+40/+44 (package+80/+84, current hash high/low) and header+48/+4C (package+88/+8C, base hash high/low). These are serialized value offsets80/84 and88/92. They are precisely the words assembled by the native compatibility comparison. The ledger preserves all120 metadata bytes and source/header hashes for APK6 package0 and all nine publisher7 packages.

APK6 package0 current/base hash is F71EA506C4B85E22. Each acquired publisher7 package has its own source-bound current/base hashes, but none is package0. Comparing a hero package's base hash directly to the unrelated package0 hash would be invalid. There is still no publisher7 common-file owner/global index or same-package0 override hash that proves the required cross-release relationship. The fallback qualification therefore remains in force despite the now-complete generic installer and header decoding chains.
