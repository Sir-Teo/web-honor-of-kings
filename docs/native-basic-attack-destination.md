Ordinary basic target-point producer

`nativeOrdinaryBasicDestination` in `src/native-basic-attack-destination.ts` reproduces the selected2efae94 adjustment under explicit valid actor/asset and prepared physical-point inputs. The immutable proof is `/reference/native-combat/basic-attack-destination.json`; `tools/extraction/build_native_basic_attack_destination.py` reproduces it without target calls. Six fixtures execute the whole original adjustment body, including normalization/square root, signed scaling and destination additions. Only its selected physical-position getter is replaced with an identity on prepared position packets.

For omitted gravity0 and bTargetPrecisePositionfalse, the destination is:

1. Form moving−target, then setY to0.
2. Normalize that horizontal vector to1000 using native integer arithmetic.
3. Scale each normalized component by native CActorInfo.iCollisionSize.x /1000, with native signed rounding.
4. Add this offset to the target physical position.
5. Add native CActorInfo.iBulletHeight plus targetActorRoot380 to destinationY, preserving signed32 additions.

The native reflection schema binds iCollisionSize at+c0 and iBulletHeight at+d8. These are native CActorInfo fields; the managed CActorInfo layout differs. Existing collision-resource-route proof binds the loaded native asset handle to ActorRoot+b0. Using iCollisionSize.x as this coefficient does not establish its interpretation as an actual current collider radius or diameter.

ActorRoot reset3875574 storeszero to+380 at3875c84, and the constructor calls that reset through4b4fe20→3875574. This is a reset value, not proof that a current target has retainedzero. The helper therefore requires targetActorRoot380Raw explicitly. Its semantic name, later producers and current value remain open. The source normalization-factor1000 has an independently retained passive binding in angela-s1-direction.json; this work makes no new active-state observation.

The resulting resolvedDestinationRaw can feed `nativeOrdinaryBasicSpatialStep` if its separate guards hold. That stage preserves fullXYZ normalization for default gravity0 andXZ-only arrival. Applying the helper to a configured unchanged ActorInfo and choosingActorRoot380=0 under a browser no-vertical-effect policy is a conditional reconstruction choice; it must not be labeled a current native observation.

Target validity, current physical selector, source field mutation, coordinate conversions, physical receiver corrections, arrival dispatch, cancellation and HP application remain separate. No Game/UI code or target state was changed.
