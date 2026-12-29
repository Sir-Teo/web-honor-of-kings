import {tempestCast} from './tempest-aim.js'
import {tempestPoint} from './kaizer-motion.js'
import {advancePlan} from './advance-aim.js'
import {castOrigin} from './skill-buffer.js'
import {ramPreview,tremorPreview} from './lian-po-release.js'
import {areaLanding,shape as skillShape} from './aim.js'
import {vaultPlan} from './vault-plan.js'
import {leapPlan} from './leap-plan.js'
import {chargeMotion} from './assets/arthur-motion.js'
import {chargePoint} from './arthur.js'
import {chargeDash} from './arthur-timing.js'
import {sweepPoint} from './dash-sweep.js'
import {tremorPoint} from './lian-po.js'
import {ramTravel,tremorStart,tremorTravel} from './lian-po-timing.js'
import {recastMode} from './recast.js'
import {dashDuration,thunderPoint} from './devara-motion.js'
import {tickRate} from './match-clock.js'
import {dashLanding,open} from './nav.js'
import {approachDelay,approachDuration,vaultReach,leapPoint,vaultDuration} from './wukong.js'
import {strikePlan} from './gao-aim.js'
import {strikeLaunch,strikePoint,strikeTravel} from './gao-motion.js'
import {thunderPlan} from './thunder-aim.js'
import {cloudPlan} from './cloud-aim.js'

// During a wall crossing the simulation can jump from one bank to the
// other. A defense only sees the positions occupied on simulation ticks.
function sample(duration,point){
  const steps=[]
  for(let i=1;i/tickRate<duration-1e-8;i++)steps.push(point(i/tickRate))
  return steps
}

function thunderSteps(u,t,path,duration=dashDuration){
  const d=u.lightningDash
  const age=d?t-d.at:0
  const steps=d&&!(u.stun>t+1/tickRate)
    ?sample(dashDuration-age,dt=>thunderPoint(d.start,d.end,d.length,age+dt)):[]
  // Include the turn itself. A dash back out can still cross tower
  // range for exactly one tick at the end of the first Thunderblaze.
  if(d)steps.push(path.origin)
  return steps.concat(sample(duration,dt=>thunderPoint(path.origin,path.end,path.left,dt)))
}

function vaultSteps(u,v,path){
  const start=approachDelay+approachDuration*path.approach/vaultReach
  const leap={...path.contact,v,start}
  return sample(path.stop?.age??start+(path.victim?vaultDuration:0),t=>{
    if(t<=approachDelay)return u
    if(t>=start)return leapPoint(leap,t)
    return dashLanding(u,v,(t-approachDelay)*vaultReach/approachDuration)
  })
}

// Read the same aim snapshot the player sees. Never search for a
// new target here, especially on a vault that can intercept a hidden unit.
export function skillPath(g,leap){
  const {player:u,input}=g
  const {shape,preview,castTarget:target,dashPath:path}=input
  if(u.hero.id===153&&(preview?shape===skillShape(u.hero,2):input.bufferedSkill?.i===2)){
    const plan=strikePlan(g)
    if(!plan||plan.stop?.before)return
    const {dash,origin,to,wait,stop}=plan,start=dash.launch-strikeLaunch
    const steps=sample(stop?stop.at-start:strikeLaunch+strikeTravel,t=>strikePoint(dash,start+t))
    if(stop&&stop.point!==to)steps.push(stop.point)
    if(wait)steps.unshift(origin)
    return {end:to,steps}
  }
  if(u.hero.id===537&&(preview?shape===skillShape(u.hero,0):input.bufferedSkill?.i===0)){
    const plan=thunderPlan(g)
    if(!plan||plan.stop?.before)return
    const steps=thunderSteps(u,g.time,plan.path,plan.stop&&plan.stop.at-plan.dash.at)
    if(plan.stop&&plan.stop.point!==plan.to)steps.push(plan.stop.point)
    if(plan.wait&&!u.lightningDash)steps.unshift(plan.origin)
    return {end:plan.to,steps}
  }
  if(u.hero.id===538&&(preview?shape?.trail:input.bufferedSkill?.i===1)){
    const plan=cloudPlan(g)
    if(!plan)return
    const {dash,origin,to,wait}=plan
    const steps=sample(dash.duration,t=>sweepPoint(dash,dash.wave.start+t))
    if(wait)steps.unshift(origin)
    return {end:to,steps}
  }
  if(u.hero.id===105&&(!preview?input.bufferedSkill?.i===0:shape===skillShape(u.hero,0))){
    const plan=ramPreview(g)
    if(plan){
      const {dash,start,origin}=plan
      const steps=sample(ramTravel,t=>sweepPoint(dash,start+t))
      if(plan.ticks)steps.unshift(origin)
      return {end:dash.to,steps}
    }
  }
  if(u.hero.id===105&&(!preview?input.bufferedSkill?.i===2:shape===skillShape(u.hero,2))){
    const plan=tremorPreview(g)
    if(!plan)return
    const leap={...plan,start:0}
    const steps=sample(tremorStart+tremorTravel,t=>tremorPoint(leap,t)).filter(p=>open(p.x,p.y))
    // A queued jump can leave tower range after the ram has crossed it.
    if(plan.ticks&&u.sweepDash&&castOrigin(u,2,g.time)===u.sweepDash.to)
      steps.unshift(...sample(plan.ticks/tickRate,t=>sweepPoint(u.sweepDash,g.time+t)))
    return {end:plan.goal,steps}
  }
  if(u.hero.id===193&&(preview?shape===skillShape(u.hero,1):input.bufferedSkill?.i===1)){
    const plan=tempestCast(g)
    if(!plan)return
    const {dash,stop}=plan
    const end=stop?.point??dash.to
    const steps=sample((stop?.at??dash.end)-dash.start,t=>tempestPoint(dash,dash.start+t))
    if(dash.from!==u&&!stop?.before)steps.unshift(dash.from)
    return {end,steps}
  }
  if(u.hero.id===167&&(preview?shape===skillShape(u.hero,1):input.bufferedSkill?.i===1)){
    const plan=advancePlan(g)
    if(!plan)return
    const {path,dir}=plan
    const steps=vaultSteps(path.origin??u,dir,path)
    if(path.origin&&!(path.stop?.age<=0))steps.unshift(path.origin)
    return {end:path.end,steps}
  }
  const id=u.hero.id
  const ultimate=preview?shape===skillShape(u.hero,2):input.bufferedSkill?.i===2
  if(ultimate&&(id===166||id===129||id===174)){
    // A committed lock keeps its landing warning through the queue.
    // The plans drop lost marks and never rerank an unmarked smart tap.
    if(preview&&(input.cancel||input.castError||input.skillIndicator?.approach!=null||!target||!g.canFocus(target)))return
    const plan=leap??(id===174?vaultPlan(g):leapPlan(g))
    if(plan?.impact)return {end:plan.impact,steps:plan.steps,returns:true,returnPoint:plan.returnPoint}
    if(plan?.end)return {end:plan.end,steps:plan.steps}
    return
  }
  if(!preview||!shape||input.cancel||input.castError||input.skillIndicator?.approach!=null)return
  if(!path&&!shape.snap)return
  // Cloudchaser rebuilds its shape as the charge grows.
  const slot=ultimate?2:shape===skillShape(u.hero,0)?0:1
  if(!u.ranks[slot]||!recastMode(u,slot,g.time)&&(u.cd[slot]>g.time||u.mana<u.hero.cost[slot]))return
  if(path){
    const {end}=path
    if(id===166){
      const origin=path.origin??u
      const dash={wave:{p:origin,start:0},to:end,samples:chargeMotion.Spell1}
      const steps=sample(chargeDash,t=>chargePoint(dash,t))
      if(origin!==u)steps.unshift(origin)
      return {end,steps}
    }
    if(id===105){
      const duration=ramTravel
      const sweep={wave:{p:u,start:0},to:end,duration}
      return {end,steps:sample(duration,t=>sweepPoint(sweep,t))}
    }
    if(path.steps)return {end,steps:path.steps}
    const turn=path.sweep?.origin||path.mid
    return {via:turn?[turn]:[],end,returns:id===538&&slot===2}
  }
  // Lu Bu is untargetable in flight. Only the destination is exposed.
  if(shape.snap)return {end:areaLanding(u,shape,preview),airborne:true}
}
