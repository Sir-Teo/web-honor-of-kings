/** Prepared3808ff0 post40fbf04 stage; frame0/single-transform/no-reentrancy branch only. */
import {nativeDirectionDisplacementRaw,nativeFloorSquareRoot64} from './native-movement';
import type {NativeRawInt3} from './native-navigation-wall-kernels';
const i=(n:number)=>n|0;
const copy=(p:NativeRawInt3):[number,number,number]=>[...p];
export interface NativePreparedPathPostResponse {positionRawInt3:NativeRawInt3;basisRaw10:number;frameByte14:number;entityFlag15:number;arrival16:boolean;accepted17:boolean;byte18:number}
export interface NativePreparedPathCommitInput {oldPositionRawInt3:NativeRawInt3;targetRawInt3:NativeRawInt3;response:NativePreparedPathPostResponse;deltaMs:number;controller66:boolean;counter60:number;playerMovement108:boolean;playerMovement102:boolean;playerMovement101:boolean;playerMovementCC:number;noReentrantStateMutation:true;entityF3:false;entityE7:false;transformBA:false;transformParentNull:true;singleTransform:true}
const roundedRate=(value:number,dt:number)=>{if(dt===0)return 0;const n=BigInt(value)*1000n,d=BigInt(dt),half=d/2n,sign=((n^d)>>62n)|1n;return i(Number(BigInt.asIntN(64,n+sign*half)/d));};
export function nativePreparedPathPostCommit(input:NativePreparedPathCommitInput){
 const {response:r}=input;
 if(input.noReentrantStateMutation!==true||input.entityF3!==false||input.entityE7!==false||input.transformBA!==false||input.transformParentNull!==true||input.singleTransform!==true||r.frameByte14!==0||[...input.oldPositionRawInt3,...input.targetRawInt3,...r.positionRawInt3,input.deltaMs,input.counter60,r.basisRaw10].some(v=>!Number.isInteger(v)||v!==(v|0))||!Number.isInteger(r.entityFlag15)||r.entityFlag15<0||r.entityFlag15>255||!Number.isInteger(r.byte18)||r.byte18<0||r.byte18>255)return{status:'unsupported'as const,reason:'outside-prepared-postcommit-domain'};
 const effects:string[]=[];let controller66=input.controller66,counter60=input.counter60;
 if(r.arrival16){controller66=true;effects.push('clear-controller-vector48','set-controller66','release-path-handle10');}
 const delta:[number,number,number]=[i(r.positionRawInt3[0]-input.oldPositionRawInt3[0]),i(r.positionRawInt3[1]-input.oldPositionRawInt3[1]),i(r.positionRawInt3[2]-input.oldPositionRawInt3[2])];
 const changed=r.accepted17&&delta.some(v=>v!==0);
 let direction:[number,number,number]=[0,0,0],physicalPosition=copy(input.oldPositionRawInt3),velocity:[number,number,number]|null=null,basisRaw10:number|null=null,entityFlag15:number|null=null;
 let playerMovement101=input.playerMovement101,playerMovementCC=input.playerMovementCC;
 if(changed){
  const d=nativeDirectionDisplacementRaw({x:delta[0],y:0,z:delta[2]},1000);direction=[d.x,d.y,d.z];
  if(input.playerMovement108&&!controller66){
   velocity=[roundedRate(delta[0],input.deltaMs),0,roundedRate(delta[2],input.deltaMs)];effects.push('set-player-movement-velocity9c');
   if(velocity[0]===0&&velocity[2]===0){if(input.playerMovement102)playerMovement101=true;playerMovementCC=0;}
  }else{
   effects.push('apply-transform-frame14','store-physical-position','notify-position-callback-boundary','store-entity-e0','store-transform-b0');physicalPosition=copy(r.positionRawInt3);basisRaw10=r.basisRaw10;entityFlag15=r.entityFlag15;
   if(controller66){const dx=BigInt(i(input.targetRawInt3[0]-input.oldPositionRawInt3[0])),dz=BigInt(i(input.targetRawInt3[2]-input.oldPositionRawInt3[2]));const distance=Number(nativeFloorSquareRoot64(BigInt.asIntN(64,dx*dx+dz*dz)));counter60=input.deltaMs===0?0:i(Math.trunc(Math.imul(distance,1000)/input.deltaMs));effects.push('store-controller60');}
  }
 }
 return{status:'resolved'as const,changed,directionRawInt3:direction,physicalPositionRawInt3:physicalPosition,velocityRawInt3:velocity,basisRaw10,entityFlag15,controller66,counter60,clearVector48:r.arrival16,releasePathHandle10:r.arrival16,playerMovement101,playerMovementCC,effects,outerResponse:r};
}
