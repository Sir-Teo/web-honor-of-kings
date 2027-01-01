import {skillCost} from './skill-mana.js'
import {shape,pendingSkillTarget} from './aim.js'
import {vaultApproach,vaultContact,vaultReach,vaultTracks} from './yu-timing.js'
import {previewMark,queuedSkill,skillDelay} from './skill-buffer.js'
import {steeringPath,steeringInput} from './ground-steering.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {drawInterrupted} from './control.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {projectileStride,strideSamples} from './stride.js'
import {advanceNimbus,copyNimbus} from './wukong.js'
import {dist} from './kits.js'

// Follow the hero selected by tap, portrait or drag. A walk into range
// has no known takeoff time. Leave that gesture to the pursuit guide.
export function vaultPlan(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==174||!u.hp||g.replay||g.botPlayer||g.winner!=null)return
  // A queued lock retains its victim. An unmarked smart tap can still
  // pick a different hero on release, so never guess that selection.
  const held=i.preview&&i.shape===shape(u.hero,2)&&!i.cancel&&!i.castError&&i.skillIndicator?.approach==null
  const v=held?i.castTarget:queuedSkill(g,2)&&pendingSkillTarget(g,hidden)
  if(!v?.hero||v.retired||
     !u.ranks[2]||u.cd[2]>t||u.mana<skillCost(u,2)||u.teleport||u.moonUntil>t||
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
  const dash=strikeDash(v)
  const track=!dash&&!v.nimbus&&g.settings.leadAim&&projectileStride(g,u,v)
  const last=Math.ceil(vaultContact*tickRate-1e-8)
  const points=track&&strideSamples(v,track,Array.from({length:wait+last+1},(_,n)=>({n})))
  // Release and each approach step precede the rider's walk. Keep
  // the last safe landing as well as the contact pose above terrain.
  const rider=v.nimbus?{x:v.x,y:v.y,recall:v.recall}:null
  if(rider)copyNimbus(rider,v)
  let tick=0
  function point(n){
    // Both takeoff and the approach resolve after committed dashes,
    // regardless of hero order or the setting for ordinary walk lead.
    if(dash&&n)return strikeDashPoint(g,v,advanceTime(t,n/tickRate))
    if(!rider)return points?.[n]??v
    while(tick<n-1){
      const time=advanceTime(t,++tick/tickRate)
      if(time>=rider.recall)return
      advanceNimbus(rider,time)
    }
    return rider
  }
  const lost=previewMark(g,v,wait,walk,point)
  if(lost&&lost.tick<wait)return {out:true,unmarked:true,target:v,returnPoint,miss:lost.point}
  const target=lost?lost.point:point(wait)
  if(!target||dist(origin,target)>vaultReach)return {out:true,target:v,returnPoint,miss:target}
  if(lost)return {out:true,unmarked:true,target:v,returnPoint,miss:target}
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
