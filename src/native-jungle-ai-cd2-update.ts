/** Source-selected nonnull658/CD2/max-reached, far-stamp branch. No object-role guess. */
export interface NativeJungleAiCd2Prepared {
 ordinaryMonsterType1:true; controller658Present:true; byte101:0; byteCd:2;
 controller3a0:number; controller3a4:number; controller6c8:number; controller6cc:number;
 actorStamp4c:number; logical80:number; threshold440:number;
 actor34:number; logicalFrame5c:number; period14:number;
 disabledDc:boolean; resourceEnabledDd:boolean; controllerHandleValid:boolean; force107:boolean;
}
export function nativeJungleAiCd2UpdatePrepared(p:NativeJungleAiCd2Prepared){
 if(p.ordinaryMonsterType1!==true||p.controller658Present!==true||p.byte101!==0||p.byteCd!==2)throw new Error('Unadmitted nonnull658 branch');
 for(const n of[p.controller3a0,p.controller3a4,p.threshold440])if(!Number.isInteger(n)||n< -2147483648||n>2147483647)throw new Error('Expected native int32');
 for(const n of[p.controller6c8,p.controller6cc,p.actorStamp4c,p.logical80,p.actor34,p.logicalFrame5c,p.period14])if(!Number.isInteger(n)||n<0||n>0xffffffff)throw new Error('Expected native uint32');
 if(p.controller3a4<p.controller3a0||(!p.controller6c8&&!p.controller6cc))throw new Error('Different controller branch');
 const difference=(p.logical80-p.actorStamp4c)|0, absolute=difference<0?(-difference)|0:difference;
 if(absolute<p.threshold440)throw new Error('Unadmitted callback-adjusted frame branch');
 if(p.disabledDc||!p.resourceEnabledDd)return {treeUpdateCalls:0,postUpdateCalls:0,force107:p.force107} as const;
 const sum=(p.actor34+p.logicalFrame5c)>>>0,rem=p.period14===0?sum:sum%p.period14;
 return {treeUpdateCalls:p.controllerHandleValid&&(p.force107||rem===0)?1:0,postUpdateCalls:1,force107:false} as const;
}
