import type {Team} from './types';
export interface BrowserIncomeRecipient {
 id:number;team:Team|'neutral';alive:boolean;positionRaw:{x:number;z:number};
}
/** Ordinary browser recipients. Native actor generations, state callbacks,
 * equipment/hunter filters and redirected owners remain caller integrations.
 * The credited living hero is pre-appended before the source radius test. */
export function browserCreepIncomeRecipients(input:{camp:Team|'neutral';creditedHeroId:number|null;
 rangeOriginRaw:{x:number;z:number};rangeRadiusRaw:number;heroes:readonly BrowserIncomeRecipient[]}){
 const coordinate=(n:number)=>{if(!Number.isInteger(n)||Math.abs(n)>1000000)throw new RangeError('Bounded selected-map raw coordinate required');return BigInt(n);};
 if(!Number.isInteger(input.rangeRadiusRaw)||input.rangeRadiusRaw<0||input.rangeRadiusRaw>1000000)throw new RangeError('Bounded nonnegative income radius required');
 const x=coordinate(input.rangeOriginRaw.x),z=coordinate(input.rangeOriginRaw.z),radius=BigInt(input.rangeRadiusRaw);
 const eligible=input.heroes.filter(h=>h.alive&&h.team===input.camp),credited=eligible.find(h=>h.id===input.creditedHeroId);
 const rangeIds:number[]=[],seen=new Set<number>();
 if(credited){rangeIds.push(credited.id);seen.add(credited.id);}
 for(const hero of eligible){
  const dx=coordinate(hero.positionRaw.x)-x,dz=coordinate(hero.positionRaw.z)-z;
  if(seen.has(hero.id))continue;
  if(radius===0n||dx*dx+dz*dz<radius*radius){rangeIds.push(hero.id);seen.add(hero.id);}
 }
 return{rangeIds,lastKillIds:credited?[credited.id]:[],nativeRecipientCallbacksComplete:false as const};
}
