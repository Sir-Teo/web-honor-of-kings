/** Source283cbcc maps serialized flags9 to template68; ActionStart skips68/69/6a. */
export function nativeArthurU1InitialTrackStatesPrepared(){return{
 track6:{active:true,eligible79:true,starts:1,template68:false},
 track7:{active:true,eligible79:true,starts:1,template68:false},
 track18:{active:false,eligible79:true,starts:0,template68:true},
};}
/** Stop-phase interior only; caller must supply actual root23a and eligibility after Stop6. */
export function nativeArthurU1StopOnlyRequestPrepared(actualRoot23a:boolean,actualTrack18Eligible79:boolean){
 if(typeof actualRoot23a!=='boolean'||typeof actualTrack18Eligible79!=='boolean')throw new RangeError('Actual source flags required');
 return actualRoot23a&&actualTrack18Eligible79;
}
