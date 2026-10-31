const i32=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 Recovery input required');return n;};
export interface NativeRecoveryPeriodicState{previousRelativeMs:number;accumulatorMs:number}
/** Phase0 belongs to the separate periodic Enter callback. This is normal
 * Update only, with source frequency1000 and omitted accurateTiming=false. */
export function nativeRecoveryPeriodicStepPrepared(state:NativeRecoveryPeriodicState,relativeMs:number,admittedOrdinaryPeriodic:true){
 if(admittedOrdinaryPeriodic!==true||i32(relativeMs)<0||i32(state.previousRelativeMs)<0||relativeMs<state.previousRelativeMs||i32(state.accumulatorMs)<0)throw new RangeError('Admitted monotonic Recovery periodic clock required');
 const accumulated=i32(state.accumulatorMs+relativeMs-state.previousRelativeMs),dispatchPhase1=accumulated>=1000;
 return{state:{previousRelativeMs:relativeMs,accumulatorMs:dispatchPhase1?0:accumulated},dispatchPhase1};
}
/** Ordinary type3 nominal amount, before final heal modifiers and HP commit.
 * Literal Recovery rows have no growth or optional coefficient contributions. */
export function nativeRecoveryHealthBaselinePrepared(maximumHp:number,mode:0|1,amount:number,admittedLiteralRecoveryRow:true){
 if(admittedLiteralRecoveryRow!==true||i32(maximumHp)<0||i32(amount)<0||![0,1].includes(mode))throw new RangeError('Literal Recovery amount and actual maximum HP required');
 return mode===0?amount:Number(BigInt(maximumHp)*BigInt(amount)/100n);
}
/** Nonbasic source countdown after rate adjustment, without special flags,
 * callbacks or notification mutations. Equality reaches ready; no overshoot. */
export function nativeRecoveryCooldownStepPrepared(state:{remainingMs:number;ready:boolean},deltaMs:number,admittedOrdinarySlot5:true){
 if(admittedOrdinarySlot5!==true||i32(state.remainingMs)<0||i32(deltaMs)<0||typeof state.ready!=='boolean')throw new RangeError('Ordinary prepared Recovery slot5 countdown required');
 if(state.ready)return{...state};
 const remaining=(state.remainingMs-deltaMs)|0;
 return{remainingMs:Math.max(0,remaining),ready:remaining<=0};
}
