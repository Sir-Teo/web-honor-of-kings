# Native player-ID alpha and browser presentation

The recovered body program6 writes `_PlayerId` to output alpha in its Gamma/reset branch and `_PlayerId²` in its positive-matrix branch. Alpha is internal metadata. The saved material has PlayerId0; the live tutorial169 instance has8/255, independently decoded in `tutorial-hero-material.json`. Neither value represents browser transparency.

Installed Three0.186.1's `WebGLRenderer` constructs its context attributes with `alpha:true` even when the renderer's `alpha` option/default isfalse. This is distinct from its background-clear policy. Presenting the native shader output directly through that canvas allowed browser composition to treat hero pixels as transparent. The defect reproduced on Angela's saved pose with the outline both enabled and disabled, and on practice heroes. CPU source-pose checks showed finite/nonsingular bones and skinned normals; the problem did not require animation.

`src/native-presentation-renderer.ts` now requests an explicit WebGL2 context with `alpha:false` and verifies the actual context attribute before constructing Three. The battlefield and body shader inspector use it. Shader source, native alpha arithmetic, source material properties, texture decode and pose curves remain unchanged. Browser inspection confirmed the opaque-context guard and restored Angela's texture on the saved pose, original Spell1 curves at.417s, and a live practice cast, with no captured warning/error logs.

This makes the page's final presentation opaque. It does not preserve a player-ID attachment in the browser's default canvas framebuffer; future native postprocessing/picking requires a separate RGBA render target. Actual native active GPU program/uniform selection and final postprocessing remain unresolved. The native CPU material/texture proofs do not claim GPU readback.

Regression and corrected captures are retained in `/Users/teodev/Developer/hok-reference/browser-proof/native-angela-render-regression.png`, `native-opaque-angela-source-spell1.png`, and `native-opaque-angela-practice-spell1.png`. They document the presentation defect/correction, not paired native visual parity.
