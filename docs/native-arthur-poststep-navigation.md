# Move12 actual poststep navigation

`src/native-arthur-poststep-navigation.ts` closes the selected2383d24 navigation chain rather than accepting a supplied navigation endpoint. Its proof is `public/reference/native-combat/arthur-poststep-navigation.json`, SHA-256 `94c3e17a24d598b957d9e943fc66ae86c71409a0fc0575633a019b1fdd6fffc8`.

Fresh guarded capture `poststep-height-inputs-1029-ba` binds the actual default state handle at4d6c3f0 to null/gen0, EntityF4=true, the indexed physical transform to current frame0/initialized, transform parent28=null, rawB0/B4=0 and generation-valid Entity height-term owner+80=0. Paired bytes and full maps were stable. The state supplied by2383d24 is this global default handle; the wrapper does not reuse the player's separate valid walking state.

The helper takes current physical XYZ, requested delta and explicit current rawB0/B4/dynamic-height80 terms. Required admissions include C5false navigation selection, null default state, actual five-map core admission, current point matching the indexed getter, no-parent frame0 height policy and unchanged relevant state. It retains the chosen full primary grid/cache policy. Steps are horizontal with per-component X/Z delta<=6000 and core coordinates within±100000; unknown policies and rare unported post-ring rational repair remain unsupported.

The original chain is2383d24→2383444→23834ec→2384060. The source physical getter supplies current position; flags are0/0.35b42bc chooses a point or segment entry before23878c0/238686c perform the existing native stateless wall, neighbor, corner and ring rules. No valid wall state is created at any recursive wall call.

Normal geometry returns status=geometryY and sets EntityE0 when resolvedXZ differs from requestedXZ. The forwarded wrapper `outputCollision` is false in this admitted frame0 branch: it forwards the result's frame byte, not the diagnostic that the wall handler executed. The helper exposes `wallHandlerEntered` separately. Source zero-horizontal-input and no-initial-node branches preserve currentXZ, force EntityE0=true and retain the initial status=rawB0. These are source-defined early outcomes, not identity-navigation substitutions.

Normal height composition follows22ceb68:

- Internal endpointY is signed max(wrap32(dynamic80+geometryY+inputDeltaY), wrap32(B4+geometryY)).
-2383d24 then clamps endpointY to at least wrap32(rawB0+B4), and subtracts the supplied current physical point to return adjusted delta.

Height fields remain actual inputs; rawB0 is not assumed always zero. The same proof retains the MoveActor caller's380dc78..dcb4 height-seed branch. That code loads the indexed transform's **parent28 handle**. With the actual null parent it reads rawB0 directly at380dcb0; virtualA8 at380dca0 is skipped. A future valid-parent case requires that parent's resolved A8 output and is outside this no-parent admission.

After navigation, current templateF8=0 makes38107f4 false, skipping the optional2383778 correction. The helper requires this selected template gate. Physical world/ground validation, collision/commit and later Move12 completion remain separate stages.

The differential runs695 complete original wrapper/orchestrator executions with original geometry, not supplied endpoints:658 point entries,25 segment entries, six no-node cases and six zero-input cases. There are240 wall-handler cases; every observed recursive wall-state handle is null. Additional fixtures exercise nonzero and wrapped height fields. All695 JavaScript results match returned delta, endpoint, status, forwarded flag and EntityE0. Two tests and TypeScript pass.

The host harness adds scratch byte-vector reserve/append/free adapters and correct byte-key Find semantics for the wrapper's temporary frame-key vector. It does not stub geometry, collision, endpoint or height results. No live target call, hook, write, UI gesture, Game change or old proof mutation was performed.
