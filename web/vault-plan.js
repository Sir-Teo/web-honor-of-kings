import {shape} from './aim.js'
import {vaultApproach,vaultContact,vaultReach,vaultTracks} from './yu-timing.js'
import {skillDelay} from './skill-buffer.js'
import {indicatorPoint} from './targeting.js'
import {steeringPath,steeringInput} from './ground-steering.js'
import {projectilePoint} from './kaizer.js'
import {drawInterrupted} from './control.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {projectileStride,strideSamples} from './stride.js'
import {advanceNimbus,copyNimbus} from './wukong.js'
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
  // The cast starts before this tick's walk. Silence allows steering,
  // including when it cancels an Oak Bolt draw on the next tick.
  const drawing=u.oak&&!drawInterrupted(u,impactTime(t,0))
  const walk=wait&&!drawing&&!u.vault&&!(u.fearUntil>t)&&steeringInput(g)&&steeringPath(g,u)
  const {x,y}=walk?walk(start):u
  const origin={x,y},returnPoint=x!==u.x||y!==u.y?origin:undefined
  const dash=!!v.tempestDash
  const track=!dash&&!v.nimbus&&g.settings.leadAim&&projectileStride(g,u,v)
  const last=Math.ceil(vaultContact*tickRate-1e-8)
  const points=track&&strideSamples(v,track,Array.from({length:wait+last+1},(_,n)=>({n})))
  // Release and each approach step precede the rider's walk. Keep
  // the last safe landing as well as the contact pose above terrain.
  const rider=v.nimbus?{x:v.x,y:v.y,recall:v.recall}:null
  if(rider)copyNimbus(rider,v)
  let tick=0
  function point(n){
    // Both takeoff and the approach resolve after Blade Tempest moves,
    // regardless of hero order or the setting for ordinary walk lead.
    if(dash&&n)return projectilePoint(g,v,advanceTime(t,n/tickRate))
    if(!rider)return points?.[n]??v
    while(tick<n-1){
      const time=advanceTime(t,++tick/tickRate)
      if(time>=rider.recall)return
      advanceNimbus(rider,time)
    }
    return rider
  }
  // A drag can lose its mark even if the target comes back by release.
  // Tempest steps precede the check, then the caster can walk before
  // the second check at the end of the same tick.
  const aim=i.skillIndicator
  const retains=(from,p)=>p&&indicatorPoint(aim,from,p)?.distance2<=aim.range*aim.range
  if(aim)for(let n=1;n<wait;n++){
    const p=point(n),at=advanceTime(t,n/tickRate)
    if(!retains(walk?walk(at):u,p)||dash&&walk&&!retains(walk(advanceTime(at,1/tickRate)),p))
      return {out:true,unmarked:true,target:v,returnPoint,miss:p}
  }
  const target=point(wait)
  if(!target||dist(origin,target)>vaultReach)return {out:true,target:v,returnPoint,miss:target}
  if(wait&&aim&&!retains(origin,target))return {out:true,unmarked:true,target:v,returnPoint,miss:target}
  const steps=[]
  for(let n=1;n<=last;n++){
    const p=point(wait+n),k=vaultApproach(n/tickRate)
    if(!p||!vaultTracks(origin,p))return {out:true,lost:true,target:v,returnPoint,miss:p}
    steps.push({x:origin.x+(p.x-origin.x)*k,y:origin.y+(p.y-origin.y)*k})
  }
  const impact=steps.at(-1)
  const yaw=dist(origin,impact)?Math.atan2(impact.x-origin.x,impact.y-origin.y):Math.atan2(u.face.x,u.face.y)
  return {target:v,start,origin,returnPoint,steps,impact,yaw,track,rider,dash,at:advanceTime(start,last/tickRate)}
}
