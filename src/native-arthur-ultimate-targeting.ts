import type{NativeRawPoint as Point}from'./native-movement';
export{NATIVE_ARTHUR_ULTIMATE_TARGETING_SOURCE}from'./native-arthur-ultimate-targeting-profile';
export const NATIVE_ARTHUR_ULTIMATE_TARGETING_CONFIG={skillId:16630,slot:3,requestKind:1,rangeAppointType:1,skillUseRule:1,skillTargetRule:1,
 configuredAttackRangeRaw:6000,configuredGuideRangeRaw:6000,configuredFixedRangeRaw:6000,configuredSearchRangeRaw:10000,configuredAddSearchRangeRaw:1000,configuredChaseRangeRaw:12500,
 categoryExclusionMask:278,shieldMonsterSubtypeMask:8,selectionAndAimRankingRecovered:false}as const;
const integer=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 targeting input required');return n;};
const point=(p:Point)=>{for(const k of['x','y','z']as const)integer(p[k]);};
/** Ordinary sourceHero/slot3 only. This is the source requestkind implication,
 * not successful skill execution, target selection, or all SkillCanCast gates. */
export function nativeArthurUltimateRequestKindPrepared(requestKind:number,g:{actualOrdinaryHeroOwnerType0Slot3AndConfigRangeAppoint1:true}){
 if(g.actualOrdinaryHeroOwnerType0Slot3AndConfigRangeAppoint1!==true)throw new RangeError('Actual unchanged U1 ordinary request route required');return integer(requestKind)===1;
}
/** Selected36878bc valid-config/slotextension path. Search10000 is a different
 * configured field and cannot silently replace this attackrange getter. */
export function nativeArthurUltimateConfiguredCastRangeRaw(slotExtensionRaw:number){return(6000+integer(slotExtensionRaw))|0;}
export interface NativeArthurUltimateTargetRangeAdmission{
 actualOrdinaryHeroRequestKind1AndSlot3U1Config:true;
 actualSelectedGenerationValidTargetAndPropertyAcceptance:true;actualRangeOriginAfterCachedSlot3Resolution:true;
 actualValidTargetControllerF0RadiusGetterResolved:true;
 actualSlotRangeExtensionAndRequestEeResolved:true;
 initializedCommonIntegerFrameAndNoInterveningPoseMutation:true;
}
/** Original2fab258..700 targeted commit seam. Radius is actual target getter
 * output, not an inferred browser sphere radius. Requestee0 uses12000/10000;
 * ee1 skips that expansion. XZ center comparison is inclusive; Y is ignored. */
export function nativeArthurUltimateTargetWithinRangePrepared(input:{rangeOrigin:Point;target:Point;slotExtensionRaw:number;targetResolvedRadiusRaw:number;actualRequestEe:boolean},g:NativeArthurUltimateTargetRangeAdmission){
 for(const k of['actualOrdinaryHeroRequestKind1AndSlot3U1Config','actualSelectedGenerationValidTargetAndPropertyAcceptance','actualRangeOriginAfterCachedSlot3Resolution','actualValidTargetControllerF0RadiusGetterResolved','actualSlotRangeExtensionAndRequestEeResolved','initializedCommonIntegerFrameAndNoInterveningPoseMutation']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 point(input.rangeOrigin);point(input.target);const r=nativeArthurUltimateConfiguredCastRangeRaw(input.slotExtensionRaw),radius=integer(input.targetResolvedRadiusRaw);if(r<0||r>1000000||radius<0||radius>1000000||typeof input.actualRequestEe!=='boolean')throw new RangeError('Selected nonnegative ordinary range/radius domain required');
 const effectiveThresholdRaw=radius+(input.actualRequestEe?r:Math.trunc(r*12000/10000)),dx=BigInt((input.rangeOrigin.x-input.target.x)|0),dz=BigInt((input.rangeOrigin.z-input.target.z)|0);
 return{accepted:BigInt.asUintN(64,dx*dx+dz*dz)<=BigInt.asUintN(64,BigInt(effectiveThresholdRaw)**2n),effectiveSlotRangeRaw:r,effectiveThresholdRaw,targetRadiusAdded:true as const,searchSelectionPerformed:false as const};
}
export interface NativeArthurUltimateOrdinaryTargetAdmission{
 actualUnchangedU1SelectedConfigRule1Mask278AndNoSource218Overrides:true;
 actualCapturedRule1AndMonsterSubtypeDispatchTables:true;
 actualSourceControllerProbeFalseAndTargetController278Nonpositive:true;
 actualNoAllianceRelationOverrideAndTarget280ComponentAbsent:true;
 actualGenerationValidStaticDataAndOrdinaryCallNotHeroMapped:true;
 noInterveningActorConfigCampOrTargetStateMutation:true;
}
/** Whole2fa859c ordinary rule1 subset. Raw type1/staticMonsterType3 is exempt
 * from general monster exclusion; its semantic subtype name is NOT inferred.
 * This predicate neither enumerates candidates nor picks nearest/aimed target. */
export function nativeArthurUltimateOrdinaryTargetEligiblePrepared(input:{targetHandleValid:boolean;targetActorType:0|1|2|4|8;staticMonsterType:number;sourceCamp:number;targetCamp:number;targetByte387:boolean},g:NativeArthurUltimateOrdinaryTargetAdmission){
 for(const k of['actualUnchangedU1SelectedConfigRule1Mask278AndNoSource218Overrides','actualCapturedRule1AndMonsterSubtypeDispatchTables','actualSourceControllerProbeFalseAndTargetController278Nonpositive','actualNoAllianceRelationOverrideAndTarget280ComponentAbsent','actualGenerationValidStaticDataAndOrdinaryCallNotHeroMapped','noInterveningActorConfigCampOrTargetStateMutation']as const)if(g[k]!==true)throw new RangeError(`Unproved ${k}`);
 for(const n of[input.sourceCamp,input.targetCamp,input.staticMonsterType])if(!Number.isInteger(n)||n<0||n>255)throw new RangeError('Native camp/subtype bytes required');
 if(typeof input.targetHandleValid!=='boolean'||typeof input.targetByte387!=='boolean'||![0,1,2,4,8].includes(input.targetActorType))throw new RangeError('Admitted raw actor category and actual source flags required');
 const categoryAllowed=input.targetActorType===0||(input.targetActorType===1&&input.staticMonsterType===3);
 return input.targetHandleValid&&input.sourceCamp!==input.targetCamp&&categoryAllowed&&input.targetByte387;
}

/** Source2fab068..154 may replace the owner anchor with a generation-valid
 * cached slot3 actor. This selects an origin ROLE only; supplied positions must
 * still come from that actual actor. No cached-actor semantic name is guessed. */
export function nativeArthurUltimateRangeOriginPrepared(input:{cachedActorPointerPresent:boolean;cachedGenerationMatches:boolean;cachedIsOwner:boolean},g:{actualOrdinaryHeroRule1AndInstalledModeGetterResolved:true;actualSlot3CachedActorLookupAndNonMutatingRefCallbacks:true}){
 if(g.actualOrdinaryHeroRule1AndInstalledModeGetterResolved!==true||g.actualSlot3CachedActorLookupAndNonMutatingRefCallbacks!==true)throw new RangeError('Actual original cached slot3 origin lookup required');for(const k of['cachedActorPointerPresent','cachedGenerationMatches','cachedIsOwner']as const)if(typeof input[k]!=='boolean')throw new RangeError('Actual handle resolution required');
 return input.cachedActorPointerPresent&&input.cachedGenerationMatches&&!input.cachedIsOwner?'cached-slot3-actor' as const:'owner' as const;
}
