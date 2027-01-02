import {fork} from './unit.js'
import {committedRoute,strikeDashPoint} from './strike-motion.js'
import {travel} from './nav.js'
import {advanceNimbus,copyNimbus,endRecall,nimbusPoint,recallTick,shroudGuardEnd} from './wukong.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {stridePositions} from './stride.js'
import {enemyDistance} from './targeting.js'
import {bombRadius,slowOrdnance} from './luban.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {curtainReady,darkCurtain} from './weapons.js'

// Only registered drops can change a runner's pace. On ties the scout
// searches before damage, then shells land in registration order.
export function dropsBefore(g,at=Infinity,team){
  const drops=[]
  for(const b of g.bombs??[]){
    if(team==null?b.u!==g.player:b.u.team!==team||b.u.retired)continue
    const time=impactTime(g.time,b.at-g.time)
    if(time<at)drops.push({b,time})
  }
  return drops.sort((a,b)=>a.time-b.time)
}

// Test the fixed site against the position before the impact tick's
// walk. Replaying earlier hits spends shields and Shroud only on copies.
export function projectDrop(g,e,p,{b,time},hits){
  if(!p||enemyDistance(b.u,e,b.center,bombRadius(b.kind),time,p)<0)return
  const guarded=e.teleportGuards||g.practice?.guard.has(e)
  const hit={at:time,u:b.u,ordnance:b.kind,rank:b.rank,power:guarded?0:b.damage,spell:true,slowAfterDamage:true}
  hits.push(hit)
  const events=e.hero?projectSequence(g,e,hits,e,b.u.team):farmHits(g,e,hits)
  const last=events.at(-1)
  if(last?.hit===hit)return last
}

export function slowedRunner(e,{b,time},event,runner=fork(e)){
  // Entering combat reduces Sprint even through an absorb shield.
  if(event.damage>0)runner.lastFight=time
  if(!event.controlImmune)slowOrdnance({time},runner,b.kind,b.rank)
  return runner
}

// A shield can absorb a shell that still interrupts Recall. Physical
// immunity lets the slow through without interrupting the channel.
function interruptsRecall(g,e,time){
  return !(e.immune>time)&&!e.teleportGuards&&!g.practice?.guard.has(e)
}

// Project each impact before extending the path to the following one.
// Never give the live unit a slow or consume its shields while aiming.
function candidate(g,e,at,drops,position,runners){
  let recall=e.recall>g.time&&e.recall<at-1e-8
  if(!drops.length)return recall?undefined:position(e,at)
  const hits=[]
  for(const drop of drops){
    if(recall&&e.recall<drop.time-1e-8)return
    const last=projectDrop(g,e,position(e,drop.time),drop,hits)
    if(!last||last.blocked)continue
    if(last.hp===0&&(!e.hero||!curtainReady(e,last.hit.at)))return
    if(recall&&interruptsRecall(g,e,drop.time))recall=false
    if(runners&&last.hp)runners.set(e,slowedRunner(e,drop,last,runners.get(e)))
  }
  if(!recall)return position(e,at)
}

// Nimbus is a committed route, even without an observed walking
// speed. A shell can interrupt the ride above a wall, so retain
// the last safe landing while simulating earlier registered drops.
function flightPoint(g,e,at,drops){
  const recall=recallTick(e,g.time)
  if(!drops.length){
    if(recall<at-1e-8)return
    if(at<=g.time+1/tickRate+1e-8)return e
    const point={}
    nimbusPoint(e,advanceTime(at,-1/tickRate),point)
    return point
  }
  const body={target:e,x:e.x,y:e.y,hp:e.hp,invulnerable:e.invulnerable,recall}
  copyNimbus(body,e)
  let index=0
  for(let n=1;;n++){
    const time=advanceTime(g.time,n/tickRate)
    if(time>=at-1e-8)break
    while(drops[index]?.time===time)applyDrop(g,body,drops[index++])
    if(!body.hp||body.recall&&body.recall<=time)return
    if(body.nimbus)advanceNimbus(body,time)
  }
  return {x:body.x,y:body.y}
}

// A scan and a ground spell both sample the position before that
// tick's walk. Build a fresh path per forecast, using only visible steps.
export function ordnancePath(g,at){
  const {player:u,time:t}=g,lead=g.settings.leadAim,drops=dropsBefore(g,at)
  const runners=lead&&new Map()
  const position=runners?stridePositions(g,u,(e,time,dir,speed)=>{
    const copy=runners.get(e)
    if(copy)return g.walkSpeed(copy,dir,time)
    // Keep measured speed until the visible penalty expires.
    if(e.bombSlow>t&&e.bombSlow<=time||e.grenadeSlow>t&&e.grenadeSlow<=time)
      return g.walkSpeed(e,dir,time)
    return speed
  }):e=>e
  return e=>{
    if(e.nimbus)return flightPoint(g,e,at,drops)
    const route=e.halberd?time=>strikeDashPoint(g,e,time):committedRoute(g,u,e)
    return candidate(g,e,at,drops,route?(_,time)=>route(time):position,runners)
  }
}

// The shove can send a hero out of a marked shell or into another.
// Only a shell that actually connects can change the interception.
export function applyDrop(g,body,drop){
  if(!body.hp||body.invulnerable>drop.time)return
  const e=body.target
  const event=projectDrop(g,e,body,drop,body.prior??=[])
  if(!event)return
  if(event.blocked==='Shroud'){
    body.spent=true
    body.invulnerable=shroudGuardEnd(drop.time)
  }
  if(event.blocked)return
  if(body.recall&&interruptsRecall(g,e,drop.time))endRecall(body)
  if(!event.hp){
    if(!curtainReady(e,drop.time)){body.hp=0;return}
    const copy=fork(e)
    darkCurtain(copy,drop.time)
    body.invulnerable=copy.invulnerable
    body.hp=1
    return
  }
  body.runner=slowedRunner(e,drop,event,body.runner)
}

export function walkAfterDrop(g,body,path,time){
  let speed=path.speed
  if(body.runner){
    // A bank slide may already have reduced the measured approach.
    // Preserve that fraction as the bomb changes the walking speed.
    const base=g.walkSpeed(body.target,path.dir,g.time)
    if(base>0)speed*=g.walkSpeed(body.runner,path.dir,time)/base
  }
  travel(body,path.dir,speed/tickRate)
}
