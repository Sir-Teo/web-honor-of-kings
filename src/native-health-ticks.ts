import {NATIVE_OVERHEAD_RENDER_PROFILE as source} from './native-overhead-profile';
import {NATIVE_HEALTH_TICK_PROFILE as policy} from './native-health-tick-profile';
export type NativeHealthTickRole='smallTicks'|'largeTicks';
export interface NativeHealthTickQuad {
  left:number;right:number;bottom:number;top:number;uvRightFraction:number;uvLerpT:number;
}
const f=Math.fround;
const nodes=source.profiles.heroDefault.nodes.filter(n=>n.role==='smallTicks'||n.role==='largeTicks');
/** Recovered float32 repeat mesh. maxBarValue is not universally maxHP:
 * shields and other visible pools can enlarge it. Caller owns that admission. */
export function nativeHealthTickMesh(role:NativeHealthTickRole,maxBarValue:number,fillAmount:number){
  if(!Number.isFinite(maxBarValue)||maxBarValue<=0||!Number.isFinite(fillAmount))throw new RangeError('Positive finite maxBarValue and finite fill required');
  const node=nodes.find(n=>n.role===role);if(!node)throw new RangeError('Selected ordinary tick role required');
  const rect=node.rootRelativeWorldRect,unit=f(node.repeat.unitWidthWorld),width=f(rect.width);
  const interval=role==='smallTicks'?policy.smallHpInterval:policy.bigHpInterval;
  const space=f(width/f(f(maxBarValue)/f(interval))),fill=f(Math.max(0,Math.min(1,fillAmount)));
  if(!Number.isFinite(space)||space<=0)throw new RangeError('Positive finite repeat space required');
  const visibleExtent=f(width*fill);
  let count=fill>0?Math.ceil(f(visibleExtent/space)):0;
  if(count>0&&f(f(f(count)*space)-unit)>visibleExtent)count--;
  // Bound browser work explicitly; native overflow/allocation behavior is
  // outside the admitted ordinary mesh subset.
  if(!Number.isSafeInteger(count)||count>100000)throw new RangeError('Tick allocation outside ordinary browser subset');
  const quads:NativeHealthTickQuad[]=[];
  for(let i=0;i<count;i++){
    const left=f(f(f(rect.x)+f(space*f(i)))+f(space-unit));
    const right=Math.min(f(left+unit),f(f(rect.x)+visibleExtent));
    const uvRightFraction=f(f(right-left)/unit);
    quads.push({left,right,bottom:rect.y,top:f(rect.y+node.repeat.unitHeightWorld),uvRightFraction,
      uvLerpT:f(Math.max(0,Math.min(1,uvRightFraction)))});
  }
  return{space,visibleExtent,count,quads};
}
