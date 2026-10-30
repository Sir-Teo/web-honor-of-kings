/** Prepared managed MiniAreaCamera receiver/lifecycle. No current setting, object or rendered camera claim. */
export interface NativeMiniCameraState {ageVirtualId:number;delayActive:boolean;remainingMs:number}
export type NativeMiniActorHandle=readonly[word:number,pointer:bigint];
export type NativeMiniCameraEvent={kind:string;[key:string]:unknown};
const same=(a:NativeMiniActorHandle,b:NativeMiniActorHandle)=>(a[0]>>>0)===(b[0]>>>0)&&a[1]===b[1];
function scope(initial:NativeMiniCameraState){const state={...initial,ageVirtualId:initial.ageVirtualId>>>0,remainingMs:initial.remainingMs|0},events:NativeMiniCameraEvent[]=[];
 const clear=(id:number)=>{id>>>=0;events.push({kind:'clearAgeVirtualId',virtualId:id});if(state.ageVirtualId===id)state.ageVirtualId=0;};
 const close=()=>{events.push({kind:'closeAttempt',ageVirtualId:state.ageVirtualId});if(state.ageVirtualId!==0)return;events.push({kind:'setTarget',present:false},{kind:'innerPicShow',value:false},{kind:'cameraEnabled',value:false},{kind:'closeExtraBloodShow'});};
 const delay=(start:boolean,time:number,closeOld:boolean)=>{events.push({kind:'setDelayEnd',start,time:time|0,close:closeOld});if(state.delayActive!==start&&!start&&closeOld){clear(state.ageVirtualId);close();}state.delayActive=start;state.remainingMs=start?time|0:0;};
 return{state,events,clear,close,delay};}
/** The native resolver supplies the actor/host handle pair and Unity object alive result. */
export function nativeMiniCameraEnterPrepared(initial:NativeMiniCameraState,input:{objId:number;virtualId:number;params:readonly[number,number,number,number,number];skillPIP:boolean;sourceHandle:NativeMiniActorHandle;hostHandle:NativeMiniActorHandle;targetGameObjectAlive:boolean}){
 const s=scope(initial);if(!input.skillPIP||(input.objId>>>0)===0||!same(input.sourceHandle,input.hostHandle)||(input.virtualId>>>0)===0)return{state:s.state,events:s.events};
 s.events.push({kind:'getGameObject',virtualId:input.virtualId>>>0,flag:false});if(!input.targetGameObjectAlive)return{state:s.state,events:s.events};
 s.delay(false,0,true);s.state.ageVirtualId=input.virtualId>>>0;s.events.push({kind:'setTarget',present:true},{kind:'setCameraParam',values:input.params.map(v=>v>>>0)});return{state:s.state,events:s.events};
}
/** A positive delay arms the current manager without comparing the leave virtualId. */
export function nativeMiniCameraLeavePrepared(initial:NativeMiniCameraState,input:{objId:number;virtualId:number;delayEndTime:number;sourceHandle:NativeMiniActorHandle;hostHandle:NativeMiniActorHandle}){
 const s=scope(initial);if((input.objId>>>0)===0||!same(input.sourceHandle,input.hostHandle))return{state:s.state,events:s.events};
 if((input.delayEndTime|0)>0)s.delay(true,input.delayEndTime,false);else{s.clear(input.virtualId);s.close();}return{state:s.state,events:s.events};
}
/** LateUpdate delay prefix only. Unity deltaTime is an external float32 input. */
export function nativeMiniCameraDelayPrepared(initial:NativeMiniCameraState,deltaTimeSeconds:number){
 if(!Number.isFinite(deltaTimeSeconds)||deltaTimeSeconds<0||deltaTimeSeconds>1000)throw new RangeError('Outside admitted finite nonnegative Unity deltaTime');
 const s=scope(initial);if(s.state.delayActive){const tick=Math.trunc(Math.fround(Math.fround(deltaTimeSeconds)*1000));s.state.remainingMs=(s.state.remainingMs-tick)|0;if(s.state.remainingMs<=0){s.state.delayActive=false;s.state.remainingMs=0;s.clear(s.state.ageVirtualId);s.close();}}return{state:s.state,events:s.events};
}
