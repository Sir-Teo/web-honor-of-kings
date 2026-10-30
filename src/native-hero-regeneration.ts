export interface NativeHeroRegenerationInput{accumulatorMs:number;actorDeltaMs:number;controlState:number;currentHP:number;property16:number}
/** Ordinary ValueProperty virtual90→100. This emits a setter request; actual HP setter admission/cap is separate. */
export function nativeHeroRegenerationPulse(input:NativeHeroRegenerationInput,admittedOrdinaryValueProperty:true){
 if(admittedOrdinaryValueProperty!==true)throw new RangeError('Ordinary ValueProperty current virtual90/100 admission required');
 for(const n of Object.values(input))if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 input required');
 if(input.controlState===1)return{accumulatorMs:0,request:null};
 let accumulatorMs=(input.accumulatorMs+input.actorDeltaMs)|0;
 if(accumulatorMs<5000)return{accumulatorMs,request:null};
 const request={desiredHP:(input.currentHP+input.property16)|0,w2:0,w3:0,w4:0};
 accumulatorMs=(accumulatorMs-5000)|0;
 return{accumulatorMs,request};
}
/** Source function4 Property16 with the captured no-ratio/no-cap/no-parent branch.
 * flat58 must be supplied; its native producer has not been attributed. */
export function nativeHeroRegenerationProperty16Prepared(input:{base:number;growthRaw:number;level:number;flat58:number},admittedSimpleFunction4:true){
 if(admittedSimpleFunction4!==true||input.level<1)throw new RangeError('Function4 simple branch and positive role level required');
 for(const n of Object.values(input))if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Signed32 property terms required');
 return Math.max(0,((input.base+Math.trunc(Math.imul(input.growthRaw,(input.level-1)|0)/10000)|0)+input.flat58)|0);
}
/** Admitted ordinary direct setter's integer clamp, including unchanged outcome.
 * Caller must resolve positive-delta EB permission and absence of override/hook mutation. */
export function nativeHeroRegenerationHPCommitPrepared(input:{currentHP:number;desiredHP:number;maximumHP:number},admission:{positiveDeltaPermissionResolved:true;ordinarySetterNoOverride:true;noSetterHookMutation:true}){
 for(const a of Object.values(admission))if(a!==true)throw new RangeError('Setter permission/override/hook admissions required');
 for(const n of Object.values(input))if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native integer HP required');
 if(input.currentHP<0||input.maximumHP<0)throw new RangeError('Nonnegative current/max HP required');
 return Math.min(input.maximumHP,Math.max(0,input.desiredHP));
}
