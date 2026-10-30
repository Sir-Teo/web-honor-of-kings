export type NativeUltimateCdState={remaining:number;total:number;cache:number;ready:boolean};
/** Selected11018 function16 op0/mask8 amount100000, after actual delivery. */
export function nativeArthurUltimateSubtractCdPrepared(s:NativeUltimateCdState):NativeUltimateCdState&{readyCallback:boolean}{
 for(const v of [s.remaining,s.total,s.cache])if(!Number.isInteger(v)||v<0||v>2147483647)throw new RangeError('Prepared nonnegative native cooldown values required');
 if(s.ready)return{...s,readyCallback:false};
 const remaining=(s.remaining-100000)|0;
 if(remaining<0)return{remaining:0,total:0,cache:s.cache,ready:true,readyCallback:true};
 return{...s,remaining,total:Math.max(s.total,remaining),readyCallback:false};
}
/** Ordinary already-started Tick tracks6/18 in source forward order, no overrides. */
export function nativeArthurUltimateCdTickPrepared(currentMs:number,previousMs:number,stopConsumed:boolean,requestConsumed:boolean,track18Active:boolean){
 if(!Number.isInteger(currentMs)||!Number.isInteger(previousMs)||previousMs<0||currentMs<previousMs||currentMs>2000)throw new RangeError('Prepared monotonic root clock required');
 const stop=!stopConsumed&&previousMs<=150&&currentMs>150;
 const request=!stop&&track18Active&&!requestConsumed&&previousMs<=0&&currentMs>0;
 return{stop,request,stopConsumed:stopConsumed||stop,requestConsumed:requestConsumed||request,track18Active:track18Active&&!stop};
}
