# Angela S1 ordinary spawn-space transform

The ordinary SpawnObjectDuration branch converts each authored local offset into native coordinates using the parent object's **raw quantized forward vector**. It builds a right vector from up=(0,1000,0), then applies the offset in that basis:

```text
R = round1000(cross(U, F))
N = P + round1000(tx*R + ty*U + tz*F)    // componentwise
```

For ordinary bounded products, `round1000(s)` is signed truncation of `(s + (s<0 ? -500 : 500))/1000`. Native MUL/MADD intermediates are32-bit. The helper does not normalize the parent forward again. It applies no parent scale in this position calculation.

The five source offsets therefore form a lateral row with height1000 and backward offset2000 native counts, relative to the parent's basis. They contain no orbit angles. With parent forward(0,0,1000), their local X/Y/Z meanings survive directly. For a retained host forward(716,0,698), right is(698,0,−716). Parent position(−53780,0,−53860) and the first offset(0,1000,−2000) produce(−55212,1000,−55256). This is a source arithmetic example using a passive host sample, not an observed S1 cast.

SpawnObjectDuration's registered factory reaches constructor2e04220 and vtable47502c0. Actual enter2dfdf38 resolves explicit objectSpaceId0 through the action actor getter and retains it at component+A0. Captured template constructor2892168 defaults superTranslation=false, modifyTranslation=true, bEyeObj=false, bBlockObj=false and world-offset=false. The selected ordinary worker2dfee28 calls position helper2e019f0. Its local branch reads parent forward at transform+90 and position through virtual98. Native helpers4334b1c and4334c68 perform the basis arithmetic above.

The computed tagged native position passes from2dff73c to spawn manager3dd6d20, then to ActorRoot initialization38761c0 and its position/forward path387771c. An independent retained host transform receiver closes a useful movement-output edge: virtual138→389a7e4's same-cell path reaches389aa9c and writes three integer coordinates into the pointer at object+60. Its virtual98 getter and display virtual1F0 read that same position storage. This bounds the ordinary receiver family; installation of that family on an active S1 projectile remains separate.

The linked display-position proof converts each raw coordinate with `f32(f32(raw) * f32(0.001))`, using native float bits3a83126f. Thus1000 raw counts map to one Unity **local-position** coordinate unit on that route. Parent/cell/origin rules are not an absolute Unity world-position proof.

A selected child-context gap remains: position helper2e019f0 first checks execution-context byte1ea. When true, it uses context+68/+78 directly and bypasses the ordinary object-space calculation. The SpawnBulletTick producer's applicability of that override has not yet been joined. The actionable formula is therefore conditional on byte1ea=false and ordinary integer/same-cell vectors. Different-cell rebasing, float-tagged values, queued child creation, render parents and collision behavior remain separate.

[Evidence](../public/reference/native-combat/angela-s1-spawn-space.json) includes25 fixtures executing the retained pure ARM64 cross/affine functions in isolated host Unicorn emulation. No native game functions were invoked. Reproduce offline with `tools/extraction/build_native_angela_spawn_space.py`; verify with `node --test tests/native-angela-s1-spawn-space.test.mjs`. No Game code changed.
