/** Conditional900032 nominal Action/event duration; caller owns installation,
 * actual Action rate, current progress and lifecycle delivery. */
export const NATIVE_JUNGLE_BORN_DURATION_SOURCE={url:'/reference/native-entities/jungle-born-duration.json',sha256:'2d6ec43ac7303836eebe92c722d5cc2da3bc49eb532082f464aa9565079a03a4'} as const;
export function nativeJungleBornDurationPrepared(g:{actualUnchanged900032RowAndR4E1Program:true;actualZeroContext78OverrideAndNoSpecialSourceMultiplier:true;actualNoSourceDurationObserversFunction148OrExternalOverrides:true;actualScalableFullSpanForbidDurationClass:true}){
 if(g.actualUnchanged900032RowAndR4E1Program!==true||g.actualZeroContext78OverrideAndNoSpecialSourceMultiplier!==true||g.actualNoSourceDurationObserversFunction148OrExternalOverrides!==true||g.actualScalableFullSpanForbidDurationClass!==true)throw new RangeError('Selected original900032 duration branch required');
 return{combineId:900032 as const,authoredActionMs:4000 as const,effectiveActionMs:2000 as const,eventStartMs:0 as const,effectiveForbidDurationMs:2000 as const,recipientTenacityOrControlReductionRead:false as const};
}
