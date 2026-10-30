# Rendered actor elevation correction

The combat simulation and health-bar projection already carried `nativeElevation`, but the dynamic hero/minion renderer called `nativePoint(unit.pos,state)` without it. The mesh group stayed atY0 during a source-backed knockup. NativeBattlefield now supplies the resolved elevation to dynamic actor placement, as it already did for static actors and projectiles. The unrecovered fallback marker also follows the supplied elevation.

The visible ultimate scene now creates the red lane minion with its complete source template/config/death metadata instead of a placeholder marker. Its physics profile remains an explicitly prepared configured source actor; the fixture does not claim normal progression or a current native shape installation.

Actual rendered `Group.position.y` values are published separately from Game physics diagnostics. At the first deferred field hit, all three target physics heights are495raw. Their actual model-group heights are0.49500003457069397, exactly the existing source float32 display conversion `f32(f32(495)*f32(.001))`. The caster stays at0. After field completion all four model groups return to0, three flights have landed and all tracked control counters are cleared. No warnings/errors were captured.

The same final scene observes hero HP8022 and9616:10000−1600−5×85+47 and10000−5×85+41. This corroborates the composed browser damage and ordinary-regeneration paths with the explicit0-MDEF targets. It does not prove the complete native packet/modifier pipeline. The source red minion ends at1661 after its five separately mitigated field hits.

The production build and the standalone scene build pass. This renderer correction is verified through the actual renderer and visible scene; the preceding1888-test full suite is retained as historical mechanical regression evidence, rather than described as a new renderer test. Source world/display interpolation, Animator/controller layers, shadow/effect parity and paired native trajectory/pixel validation remain open.

The [validation record](native-browser-actor-elevation-validation.json) binds the current source, builds and browser artifacts. Earlier ultimate screenshots verified physics/control requests but did not establish correct mesh elevation; those images remain historical.
