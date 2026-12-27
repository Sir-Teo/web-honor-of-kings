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
import {chase,cloudProgress} from './ying-timing.js'

// During a wall crossing the simulation can jump from one bank to the
// other. A defense only sees the positions occupied on simulation ticks.
function sample(duration,point){
  const steps=[]
  for(let i=1;i/tickRate<duration-1e-8;i++)steps.push(point(i/tickRate))
  return steps
}

function thunderSteps(u,t,path){
  const d=u.lightningDash
  const age=d?t-d.at:0
  const steps=d&&!(u.stun>t+1/tickRate)
    ?sample(dashDuration-age,dt=>thunderPoint(d.start,d.end,d.length,age+dt)):[]
  // Include the turn itself. A dash back out can still cross tower
  // range for exactly one tick at the end of the first Thunderblaze.
  if(d)steps.push(path.origin)
  return steps.concat(sample(dashDuration,dt=>thunderPoint(path.origin,path.end,path.left,dt)))
}

function vaultSteps(u,v,path){
  const start=approachDelay+approachDuration*path.approach/vaultReach
  const leap={...path.contact,v,start}
  return sample(start+(path.victim?vaultDuration:0),t=>{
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
  if(!preview||!shape||input.cancel||input.castError||input.skillIndicator?.approach!=null)return
  const id=u.hero.id
  const ultimate=shape===skillShape(u.hero,2)
  if(!path&&!shape.snap&&!(ultimate&&target&&(id===166||id===129||id===174)))return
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
    if(id===537)return {end,steps:thunderSteps(u,g.time,path)}
    if(id===167){
      const steps=vaultSteps(path.origin??u,preview,path)
      if(path.origin)steps.unshift(path.origin)
      return {end,steps}
    }
    if(id===105||id===538&&slot===1){
      const duration=id===105?ramTravel:chase.travel
      const sweep={wave:{p:u,start:0},to:end,duration,progress:id===538?cloudProgress:null}
      return {end,steps:sample(duration,t=>sweepPoint(sweep,t))}
    }
    if(path.steps)return {end,steps:path.steps}
    const turn=path.sweep?.origin||path.mid
    return {via:turn?[turn]:[],end,returns:id===538&&slot===2}
  }
  // Tremor Smash can be steered after the first landing. Lu Bu is
  // untargetable in flight, so only his destination is exposed.
  if(shape.snap){
    const end=areaLanding(u,shape,preview)
    if(id===123)return {end,airborne:true}
    const leap={origin:u,goal:end,start:0}
    return {end,steps:sample(tremorStart+tremorTravel,t=>tremorPoint(leap,t)).filter(p=>open(p.x,p.y))}
  }
  if(!g.canFocus(target))return
  if(id===166||id===129){
    const plan=leap??leapPlan(g)
    if(plan?.end)return {end:plan.end,steps:plan.steps}
  }
  if(id===174){
    const plan=leap??vaultPlan(g)
    if(plan?.impact)return {end:plan.impact,steps:plan.steps,returns:true}
  }
}
