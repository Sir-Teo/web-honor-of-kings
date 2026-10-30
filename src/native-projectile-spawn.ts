import {nativeDisplayLocalPoint,type NativeRawPoint} from './native-movement';
export const NATIVE_PROJECTILE_SPAWN_SOURCE={
  proofSha256:'cb07cae26ac1717d94c203fc04cef70048531e6c60eebe79998913467eaa349f',
  freshContextProofSha256:'0dea71cdd73bf0637a159717a32486ffa2a7cd60f4df76f88976fadacde360af',
  standardFreshChildContextAdmitted:true,activeCastContextObserved:false,
  scope:'Standard fresh S1 source context copies override=false; ordinary integer/cell0 transform with supplied raw parent position/forward. External context changes and world/render parent remain separate.'
}as const;
function point(p:NativeRawPoint){
  for(const value of [p.x,p.y,p.z])if(!Number.isInteger(value)||value < -2147483648||value > 2147483647)throw new RangeError('Signed32 spawn vector required');
  return p;
}
const round1000=(value:number)=>Math.trunc(((value+((value>>30)|1)*500)|0)/1000)|0;
/** Source4334b1c cross and4334c68 affine transform. Parent forward is already
 * quantized native data: do not normalize it or replace it with orbit angles. */
export function nativeOrdinarySpawnRaw(parentPosition:NativeRawPoint,parentForward:NativeRawPoint,localTranslation:NativeRawPoint,contextOverrideEnabled:boolean){
  if(contextOverrideEnabled!==false)throw new RangeError('Ordinary spawn branch requires context override disabled');
  const p=point(parentPosition),f=point(parentForward),t=point(localTranslation);
  const up={x:0,y:1000,z:0};
  const right={x:round1000((Math.imul(up.y,f.z)-Math.imul(up.z,f.y))|0),
    y:round1000((Math.imul(up.z,f.x)-Math.imul(up.x,f.z))|0),
    z:round1000((Math.imul(up.x,f.y)-Math.imul(up.y,f.x))|0)};
  const component=(axis:'x'|'y'|'z')=>(p[axis]+round1000((Math.imul(t.x,right[axis])+Math.imul(t.y,up[axis])+Math.imul(t.z,f[axis]))|0))|0;
  const position={x:component('x'),y:component('y'),z:component('z')};
  return{right,position,displayLocal:nativeDisplayLocalPoint(position)};
}
