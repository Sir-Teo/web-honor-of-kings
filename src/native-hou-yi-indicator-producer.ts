/** Caller supplies actual context and source-handle admission. Tick requires the no-injection branch. */
export function nativeHouYiIndicatorProducerPrepared(a:{kind:'tick'|'fail';contextValid:boolean;sourceValid:boolean;currentMs:number;startMs:number;durationMs:number;slot:number;contextD0:number;ordinaryTickNoInjection:true},sourceActorId:number){
 if(a.kind==='tick'&&a.ordinaryTickNoInjection!==true)throw new RangeError('Unadmitted indicator parameter injection');
 if(!a.contextValid||!a.sourceValid)return[];
 if(a.kind==='fail'&&((a.currentMs|0)<(a.startMs|0)||(a.currentMs|0)>=((a.startMs+a.durationMs)|0)))return[];
 return[{kind:a.kind==='tick'?'event':'fail',words:[sourceActorId>>>0,a.slot>>>0,a.contextD0>>>0]}];
}
export{NATIVE_HOU_YI_INDICATOR_PRODUCER_SOURCE}from'./native-hou-yi-indicator-producer-profile';
