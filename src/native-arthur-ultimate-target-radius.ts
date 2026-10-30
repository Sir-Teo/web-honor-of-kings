import{NATIVE_ACTOR_COLLISION_CONFIG_PROFILES}from'./native-actor-collision-config-profile';
export{NATIVE_ARTHUR_ULTIMATE_TARGETING_CURRENT_GUARDS_SOURCE}from'./native-arthur-ultimate-targeting-current-guards-profile';
export{NATIVE_ARTHUR_ULTIMATE_TARGET_RADIUS_SOURCE}from'./native-arthur-ultimate-target-radius-profile';
export interface NativeArthurUltimateConfiguredSphereRadiusAdmission{
 selectedOrdinaryHeroControllerF0Implementation358ae9c:true;
 selectedValidEntityCollisionHandleDirectOrIndexed:true;
 selectedInstalledSphere2AndNoShapeReplacement:true;
 sourceConfiguredSpherePolicyWithoutActorInfoInstallerClaim:true;
 alreadyUpdatedCleanShapeAndNoNumericRatioOrLaterRadiusMutation:true;
 noInterveningControllerEntityOrShapeCallbackMutation:true;
}
/** SourceF0→actualcollisionvirtualA8→cleanSphere effective88. Equality to
 * configured sizeX is admitted ONLY under the explicit chosen unchangedSphere
 * installation policy and matching84/88. This does not observe current native
 * assignment from ActorInfo alone. Generic resolvedradius777 remainslegal for
 * the separate range helper, but is outside this configuredSphere policy. */
export function nativeArthurUltimateConfiguredSphereTargetRadiusPrepared(heroId:142|166|169,shape:{rawRadius84:number;effectiveRadius88:number;shapeFlags30:number},g:NativeArthurUltimateConfiguredSphereRadiusAdmission){
 for(const k of['selectedOrdinaryHeroControllerF0Implementation358ae9c','selectedValidEntityCollisionHandleDirectOrIndexed','selectedInstalledSphere2AndNoShapeReplacement','sourceConfiguredSpherePolicyWithoutActorInfoInstallerClaim','alreadyUpdatedCleanShapeAndNoNumericRatioOrLaterRadiusMutation','noInterveningControllerEntityOrShapeCallbackMutation']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 if(![142,166,169].includes(heroId))throw new RangeError('Sourceconfigured142/166/169 Sphere2 profiles required');
 const profile=NATIVE_ACTOR_COLLISION_CONFIG_PROFILES.heroes[heroId];
 if(profile.typeRaw!==2||!Number.isInteger(shape.shapeFlags30)||shape.shapeFlags30<0||shape.shapeFlags30>255||(shape.shapeFlags30&1)!==0||shape.rawRadius84!==profile.browserRadiusRaw||shape.effectiveRadius88!==shape.rawRadius84)throw new RangeError('Actual clean unchanged sourceconfiguredSphere84==88 required');
 return{radiusRaw:shape.effectiveRadius88,configuredRadiusRaw:profile.browserRadiusRaw,installedKind:2 as const,policy:'prepared-sourceConfiguredSphere2' as const,currentNativeShapeObserved:false as const};
}
