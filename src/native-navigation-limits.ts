/** Callback-prepared source limit stages; no installed receiver or no-limit inference. */
import type{NativeRawInt3}from'./native-navigation-wall-kernels';
export interface NativeLimitQueryReply {allowed:boolean;flags:number}
export type NativeLimitQueryCallback=(flags:number)=>NativeLimitQueryReply;
/** Caller supplies only an admitted generation-valid extension; absent/stale is null. */
export function nativeLimitQueryDispatchPrepared(extension:NativeLimitQueryCallback|null,context:NativeLimitQueryCallback,initialFlags=0):NativeLimitQueryReply{
 let flags=initialFlags>>>0;if(extension){const first=extension(flags);flags=first.flags>>>0;if(!first.allowed)return{allowed:false,flags};}const last=context(flags);return{allowed:last.allowed,flags:last.flags>>>0};
}
/**2a11740, after the selected manager's dynamic candidate preprocessing. */
export function nativeLimitCandidateQueryPrepared(items:readonly{generationValid:boolean;allowed:boolean;flags:number}[]):NativeLimitQueryReply{
 for(const item of items)if(item.generationValid&&!item.allowed)return{allowed:false,flags:item.flags>>>0};return{allowed:true,flags:0};
}
/**40fe094: false extension result suppresses the context callback; no correction meaning is inferred. */
export function nativeLimitPostMoveDispatchPrepared(extension:(()=>boolean)|null,context:()=>boolean):boolean{return extension&&!extension()?false:context();}
export interface NativeLimitPacket {position:NativeRawInt3;direction:NativeRawInt3;auxiliaryPoint:NativeRawInt3}
export interface NativeLimitCorrectionRequest {current:NativeRawInt3;candidate:NativeRawInt3;direction:NativeRawInt3}
export interface NativeLimitCorrectionReply {succeeded:boolean;packet:NativeLimitPacket}
export type NativeLimitCorrectionCallback=(packet:NativeLimitPacket,request:NativeLimitCorrectionRequest,flags:number)=>NativeLimitCorrectionReply;
/**40fe3e4: extension success handles; extension failure falls through to the context. */
export function nativeLimitCorrectionDispatchPrepared(extension:NativeLimitCorrectionCallback|null,context:NativeLimitCorrectionCallback,packet:NativeLimitPacket,request:NativeLimitCorrectionRequest,flags:number):NativeLimitCorrectionReply{
 if(extension){const first=extension(packet,request,flags>>>0);packet=first.packet;if(first.succeeded)return first;}return context(packet,request,flags>>>0);
}
/**40fe484 normalized/frame0 branch. Callback writes persist even if a stage returns false. */
export function nativeLimitCorrectionRequeryPrepared(current:NativeRawInt3,candidate:NativeRawInt3,direction:NativeRawInt3,auxiliaryPoint:NativeRawInt3,initialFlags:number,callbacks:{correct:NativeLimitCorrectionCallback;candidateAdmitted:(position:NativeRawInt3)=>boolean;query:(current:NativeRawInt3,candidate:NativeRawInt3,flags:number)=>NativeLimitQueryReply}):NativeLimitCorrectionReply{
 const request={current,candidate,direction};let packet:NativeLimitPacket={position:[...candidate]as[number,number,number],direction:[...direction]as[number,number,number],auxiliaryPoint:[...auxiliaryPoint]as[number,number,number]};const originalFlags=initialFlags>>>0;
 for(let attempt=0,flags=originalFlags;attempt<2;attempt++){
  const correction=callbacks.correct(packet,request,flags);packet=correction.packet;if(!correction.succeeded||!callbacks.candidateAdmitted(packet.position))return{succeeded:false,packet};
  const reply=callbacks.query(current,packet.position,flags);if(reply.allowed)return{succeeded:true,packet:{position:[packet.position[0],current[1],packet.position[2]],direction:packet.direction,auxiliaryPoint:packet.auxiliaryPoint}};
  const next=reply.flags>>>0;if(attempt!==0||next===0||next===originalFlags)return{succeeded:false,packet};flags=next;
 }
 return{succeeded:false,packet};
}

/**40fc8ac normalized/frame0 branch; zeroPoint is an explicitly admitted initialized constant. */
export function nativeLimitRememberAuxiliaryPrepared(state:{present:boolean;point:NativeRawInt3},auxiliaryPoint:NativeRawInt3,zeroPoint:NativeRawInt3){
 if(!state.present&&auxiliaryPoint.some((v,j)=>v!==zeroPoint[j]))return{present:true,point:[...auxiliaryPoint]as[number,number,number]};return{present:state.present,point:[...state.point]as[number,number,number]};
}
