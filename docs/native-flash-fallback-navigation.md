Flash's optimized-search failure forwards the original movement displacement into the ordinary navigator. Outer2388cfc saves originalx1 intox21 at2388d30 and passes it as wrapper2383444's x1 at2388f88. The other pointer,4d6c3f0, is the captured null MoveDirectionState handle. Wrapper2383444, receiver23834ec and core2384060 all preserve the original displacement. Reading the null-state argument as a zero movement vector would produce an incorrect identity fallback.

Twenty-seven whole native fallback executions use the retained five-map metadata and actual chosen primary grid, vertices, point/segment queries, stateless wall handling and height arithmetic. No point, geometry or endpoint output is supplied by a host provider. The original source routines produce, with B0=70,B4=30 and dynamic-height term0:

| Current | Displacement | Returned point |
| --- | --- | --- |
| `(0,70,0)` | `(4000,0,0)` | `(4000,30,0)` |
| `(-13164,70,77)` | `(4000,0,0)` | `(-9668,30,76)` |
| `(54000,70,0)` | `(4000,0,0)` | `(54150,30,0)` |
| `(-9164,70,77)` | `(-4000,0,0)` | `(-11709,30,1714)` |
| `(-90000,37,-90000)` | `(-5000,0,-5000)` | `(-90000,37,-90000)` |

The unadmitted start in the fourth row uses the original segment-entry query; the last row returns current because no initial node is found. It is not evidence of a zero-displacement bypass. A truly zero horizontal input does take an early branch. Zero/no-node returns preserve currentXYZ, retain status rawB0 and set result35=1. In the admitted frame0, result34 is0 and result35 is copied by the outer wrapper into ownerE0.

This wrapper does not apply the later2383d24 height floor. Normal resolved geometry uses `max(wrap32(dynamic80+geometryY+deltaY), wrap32(B4+geometryY))`. RawB0 is not an extra minimum here. Zero/no-node early paths preserve currentY even when B0+B4 is larger. The fixture matrix varies B0, B4 and dynamic80, including extreme signed B0, and verifies the actual source arithmetic.

[native-flash-fallback-navigation.ts](../src/native-flash-fallback-navigation.ts) matches all27 fixtures. It reuses the existing source-bound stateless point/segment/wall resolver under explicit initialized frame0, masks129/0/0, E4/E7=0,FA=1, F4=true, null default state, null transform parent and unchanged geometry/height admissions. It preserves unsupported results for out-of-domain steps and the existing rare unported post-ring rational repair. No actor position is committed by this helper.

Evidence: [flash-fallback-navigation.json](../public/reference/native-combat/flash-fallback-navigation.json) and its [generator](../tools/extraction/build_native_flash_fallback_navigation.py). Five portable tests verify receipts, argument forwarding, native output equality and guarded boundaries. The direct fixtures exercise fallback independently; they do not claim every input makes the preceding Flash optimized search fail. Later41017d0, keepY, physical storage and Leave remain separate.
