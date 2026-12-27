import {shape} from './aim.js'
import {vaultApproach,vaultContact,vaultReach,vaultTracks} from './yu-timing.js'
import {skillDelay} from './skill-buffer.js'
import {advanceTime,tickRate} from './match-clock.js'
import {projectileStride,strideSamples} from './stride.js'
import {dist} from './kits.js'

// Follow the hero selected by tap, portrait or drag. A walk into range
// has no known takeoff time. Leave that gesture to the pursuit guide.
export function vaultPlan(g,hidden){
  const {player:u,input:i,time:t}=g,v=i.castTarget
  if(u.hero.id!==174||!i.preview||i.shape!==shape(u.hero,2)||i.cancel||i.castError||
     i.skillIndicator?.approach!=null||!v?.hero||v.retired||!u.hp||g.replay||g.botPlayer||g.winner!=null||
     !u.ranks[2]||u.cd[2]>t||u.mana<u.hero.cost[2]||u.teleport||u.moonUntil>t||
     v.invulnerable>t||!g.canFocus(v,hidden)||dist(u,v)>vaultReach)return
  const delay=skillDelay(g,2)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=delay?.ticks??0,start=advanceTime(t,wait/tickRate)
  const origin={x:u.x,y:u.y},track=g.settings.leadAim&&projectileStride(g,u,v)
  const last=Math.ceil(vaultContact*tickRate-1e-8)
  const points=track&&strideSamples(v,track,Array.from({length:last+1},(_,j)=>({n:wait+j})))
  const target=points?.[0]??v
  if(dist(origin,target)>vaultReach)return {out:true,target:v}
  const steps=[]
  for(let n=1;n<=last;n++){
    const p=points?.[n]??v,k=vaultApproach(n/tickRate)
    if(!vaultTracks(origin,p))return {out:true,target:v}
    steps.push({x:origin.x+(p.x-origin.x)*k,y:origin.y+(p.y-origin.y)*k})
  }
  const impact=steps.at(-1)
  const yaw=dist(origin,impact)?Math.atan2(impact.x-origin.x,impact.y-origin.y):Math.atan2(u.face.x,u.face.y)
  return {target:v,start,origin,steps,impact,yaw,track,at:advanceTime(start,last/tickRate)}
}
