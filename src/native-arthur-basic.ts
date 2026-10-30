export {NATIVE_ARTHUR_BASIC} from './native-arthur-basic-profile';

const int=(n:number)=>{if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new RangeError('Native signed32 required');return n;};
export interface NativeArthurBasicQueryClock {first:boolean;previousRelativeMs:number;accumulatorMs:number}
export const createNativeArthurBasicQueryClock=():NativeArthurBasicQueryClock=>({first:true,previousRelativeMs:0,accumulatorMs:0});

/** Normal Update only; entry/leave/forced-collision callbacks and query admission
 * remain independent. Shared original2f48dac cadence, selected1000 interval. */
export function advanceNativeArthurBasicNormalQuery(previous:NativeArthurBasicQueryClock,actionMs:number,eligible:boolean,g:{
  ordinaryOriginalReceiverAndFixed1000:true;entryExitDispatchHandledSeparately:true;actualNormalUpdateInsideTrackWindow:true;
}){
  if(Object.values(g).some(v=>v!==true)||g.ordinaryOriginalReceiverAndFixed1000!==true||g.entryExitDispatchHandledSeparately!==true||g.actualNormalUpdateInsideTrackWindow!==true)throw new RangeError('Admitted original normal query required');
  int(actionMs);int(previous.previousRelativeMs);int(previous.accumulatorMs);
  const now=actionMs-200;
  if(actionMs<200||actionMs>500||previous.previousRelativeMs<0||previous.previousRelativeMs>now||previous.accumulatorMs<0||typeof previous.first!=='boolean'||typeof eligible!=='boolean')throw new RangeError('Actual normal action window200..500 required');
  if(!eligible)return{state:{...previous},workerInvoked:false};
  if(previous.first)return{state:{first:false,previousRelativeMs:now,accumulatorMs:previous.accumulatorMs},workerInvoked:true};
  let accumulator=(previous.accumulatorMs+now-previous.previousRelativeMs)|0;
  const workerInvoked=accumulator>=1000;if(workerInvoked)accumulator=(accumulator-1000)|0;
  return{state:{first:false,previousRelativeMs:now,accumulatorMs:accumulator},workerInvoked};
}

/** Original166000 selector0 normal amount before all final modifiers. Actual
 * effective property36 and AD snapshot phases are caller-supplied inputs. */
export function nativeArthurBasicAmountPrepared(input:{physicalAttackSnapshot:number;attackIntensitySnapshot:number;attackIntensityEnabled:boolean},g:{
  original166000SingleOverlay:true;ordinaryNoSplitOrOptionalTerms:true;actualSnapshotValuesAndHurtFlagAdmitted:true;
}){
  if(g.original166000SingleOverlay!==true||g.ordinaryNoSplitOrOptionalTerms!==true||g.actualSnapshotValuesAndHurtFlagAdmitted!==true)throw new RangeError('Original166000 normal calculator admission required');
  const ad=int(input.physicalAttackSnapshot),d4=int(input.attackIntensitySnapshot);
  if(ad<0||d4<0||typeof input.attackIntensityEnabled!=='boolean'||ad+(input.attackIntensityEnabled?d4:0)>2147483647)throw new RangeError('Nonnegative ordinary snapshots without overflow required');
  return ad+(input.attackIntensityEnabled?d4:0);
}

export function nativeArthurBasicHurtStartupPrepared(contextImmediateOverrideFalse:true,freshActionBornInsideCurrentSnapshot:true){
  if(contextImmediateOverrideFalse!==true||freshActionBornInsideCurrentSnapshot!==true)throw new RangeError('Original immediate0/contextfalse/freshsnapshot required');
  return{initializationUpdateRequested:false as const,earliestNormalUpdate:'next-manager-pass' as const};
}
export function nativeArthurBasicHurtTickPrepared(actionMs:number,consumed:boolean,actualSourceTickDriverAdmitted:true){
  if(actualSourceTickDriverAdmitted!==true||typeof consumed!=='boolean'||int(actionMs)<0||actionMs>500)throw new RangeError('Actual clamped166000 hurt clock required');
  return !consumed&&actionMs>0;
}
