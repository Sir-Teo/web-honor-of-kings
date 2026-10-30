import {nativeHouYiS2PreparedSpawn} from './native-hou-yi-s2-spawn';
import {createNativeHouYiS2HitClock,advanceNativeHouYiS2HitClock,type NativeHouYiS2HitClock,type NativeHouYiS2AcceptedHistory} from './native-hou-yi-s2-hit-policy';
import type {NativeRawPoint} from './native-movement';
export interface BrowserHouYiS2Track {
  part:'outer'|'inner';radiusRaw:3000|1500;slowCombineId:169291|169290;
  clock:NativeHouYiS2HitClock;history:Map<number,NativeHouYiS2AcceptedHistory>;
}
export interface BrowserHouYiS2Action {
  positionRaw:NativeRawPoint;forwardRaw:NativeRawPoint;requestedChildMs:number;ended:boolean;tracks:BrowserHouYiS2Track[];
}
/** Browser selects a fresh child, unchanged target packet and flat
 * primary source transform. This does not observe native scheduler/pooling. */
export function createBrowserHouYiS2Action(targetAtSpawn:NativeRawPoint,forwardAtSpawn:NativeRawPoint):BrowserHouYiS2Action {
  const spawned=nativeHouYiS2PreparedSpawn({resolvedTargetRaw:[targetAtSpawn.x,targetAtSpawn.y,targetAtSpawn.z],sourcePhysicalForwardAtSpawnRaw:[forwardAtSpawn.x,forwardAtSpawn.y,forwardAtSpawn.z],
    sourceContextValid:true,primaryPhysicalTransform:true,contextOverride1ea:false,sameCellZeroInteger:true});
  const [x,y,z]=spawned.positionRaw,[fx,fy,fz]=spawned.forwardRaw;
  return{positionRaw:{x,y,z},forwardRaw:{x:fx,y:fy,z:fz},requestedChildMs:0,ended:false,tracks:[
    {part:'outer',radiusRaw:3000,slowCombineId:169291,clock:createNativeHouYiS2HitClock(),history:new Map()},
    {part:'inner',radiusRaw:1500,slowCombineId:169290,clock:createNativeHouYiS2HitClock(),history:new Map()},
  ]};
}
/** Selected child frame delta is caller-owned. Window crossing at700 does not
 * add a final hit; whole action1000 is a distinct clamped lifetime. */
export function advanceBrowserHouYiS2Action(action:BrowserHouYiS2Action,deltaMs:number){
  if(!Number.isInteger(deltaMs)||deltaMs<0||deltaMs>10000)throw new RangeError('Explicit bounded integer browser child delta required');
  if(action.ended)return[];
  action.requestedChildMs+=deltaMs;
  const now=Math.min(action.requestedChildMs,1000),requests:{track:BrowserHouYiS2Track;relativeEventMs:number}[]=[];
  for(const track of action.tracks){
    const q=advanceNativeHouYiS2HitClock(track.clock,now,true);track.clock=q.state;
    if(q.workerInvoked)requests.push({track,relativeEventMs:q.relativeEventMs!});
  }
  action.ended=action.requestedChildMs>1000;
  return requests;
}
