import {attackBoundary} from './attack-limits.js'
import {attackScene} from './attack-landing.js'
import {basicDeadline,attackTapWindow} from './attack-speed.js'
import {impactTime,tickRate,advanceTime} from './match-clock.js'
import {walkStep} from './ground-steering.js'
import {leapSamples} from './leap-plan.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {supportDash,skillMotion} from './support-motion.js'
import {takeoffTick} from './lu-bu.js'
import {walkGround} from './ground-motion.js'
import {dist} from './kits.js'
import {chaseGap} from './targeting.js'

export const stopToStay='Stop to stay in range'

// Lifting Attack closes the wheel and commits a new lock before the
// next movement sample. A second finger on Last Hit or Tower leaves it open.
export function afterPrecisionLift(g){
  const scene=Object.create(g)
  scene.input={...g.input,precision:null,bufferedAttack:null}
  return scene
}

// Reuse the short sample schedules across portraits, precision aim and
// queued strikes. The first sample precedes the enemy's next walk.
const tapFrames=Array.from({length:1+Math.ceil(attackTapWindow*tickRate)},(_,ticks)=>
  Array.from({length:ticks},(_,i)=>({n:i+1})))
const beforeSwing=(target,t)=>strikeDash(target)||!target.leap&&skillMotion(target,t)
const movesFirst=(g,target)=>g.units.indexOf(target)<g.units.indexOf(g.livePlayer??g.player)
const beforeTap=(g,target)=>beforeSwing(target,g.time)||target.leap&&movesFirst(g,target)
export function tapSteps(g,target,ticks){
  const frames=tapFrames[ticks]
  if(!frames)return
  // An attack dash advances before the player acts, even on a ready tap.
  // Nimbus and walking advance later in the movement pass.
  if(strikeDash(target))return frames.map(({n})=>strikeDashPoint(g,target,advanceTime(g.time,n/tickRate)))
  if(target.leap||beforeSwing(target,g.time)){
    // Advance scans ahead of every swing. From contact onwards the
    // airborne steps run in unit order, just like normal movement.
    const earlier=(target.sweepDash?.kind==='advance'||target.leap)&&movesFirst(g,target)
    const route=supportDash(g,target,g.player.team,g.player,!!earlier)
    if(route){
      const steps=frames.map(({n})=>route(advanceTime(g.time,n/tickRate)))
      if(!earlier&&route.leap)steps.walkFrom=route.contactAt
      return steps
    }
  }
  if(ticks>1)return leapSamples(g,target,frames)
}

// Simulate a tap against a stationary or tracked target. Live input can take this
// step, while a tap from the HUD starts on the next tick. A reservation
// must stay in reach throughout recovery. A completed flick moves once.
// For a tracked enemy, positions[i] is its location as the player acts on tick i+1.
// The player swings before enemies take their next walking step.
export function tapPosition(g,target,at,lead=1,positions,steer=true,reserved=!!g.input.bufferedAttack){
  const {player:u,time:t,input:{move,flick}}=g
  const held=steer&&(move.x||move.y)?move:null
  const first=held||steer&&lead&&flick
  const reach=attackBoundary(g.attackReach(u,at))
  if(!first&&!positions)return dist(u,target)<=reach?u:null
  // A boost can expire partway through the queue. Even a stationary
  // attacker must check the reach in effect on each enemy step.
  const point=first?{x:u.x,y:u.y}:u,last=Math.round((at-t)*tickRate)
  for(let i=lead;i<=last;i++){
    const time=advanceTime(t,i/tickRate)
    const current=positions?.[i-1]??target
    const dir=i===lead?first:held
    // A ready attack takes precedence over a step out of range. With
    // chase while moving enabled a held button fires in place. A
    // released reservation takes the last step if it stays in reach.
    if(i===last&&dist(point,current)<=reach){
      if(!dir)return point
      const chasing=reserved?g.input.attack:i===lead
      if(chasing&&g.settings.chaseWhenMove&&chaseGap(g.settings.chase)&&
         !g.input.precision&&!g.input.aiming&&!g.input.preview)return point
      const next={x:point.x,y:point.y}
      walkGround(next,dir,walkStep(g,u,dir,time,1/tickRate,next))
      return dist(next,current)>reach?point:next
    }
    if(dir)walkGround(point,dir,walkStep(g,u,dir,time,1/tickRate,point))
    const range=attackBoundary(g.attackReach(u,time))
    // A fresh minion tap selects before walking. Its first range
    // check follows both steps. Later ticks must also retain the
    // reservation between the player's move and the wave's move.
    const fresh=target.kind==='minion'&&positions&&i===lead&&!reserved
    // A dash step belongs to the next tick. The player can catch up
    // on that tick before the reservation is tested again.
    const after=(!beforeTap(g,target)||positions?.walkFrom<=time)&&positions?.[i]
    if(!fresh&&dist(point,current)>range||after&&dist(point,after)>range)return null
    if(!held&&!positions)break
  }
  return dist(point,positions?.at(-1)??target)<=reach?point:null
}

export function tapRangeRisk(g,target){
  g=attackScene(g)
  const {player:u,time:t,input:{move}}=g
  const due=basicDeadline(u)
  if(!target||due>t+attackTapWindow+1e-8||u.chargeDash||u.sweepDash||u.rising>t)return
  const at=impactTime(t,due-t)
  const short=dist(u,target)>attackBoundary(g.attackReach(u,at))
  if(target.halberd&&takeoffTick(target,t)<=at)return 'Takeoff breaks lock'
  if(!short&&!beforeTap(g,target)&&due<=t+1/tickRate+1e-8)return
  // Only the walks before windup count. The target can break a
  // reservation after our step even if we could catch up next tick.
  const ticks=Math.round((at-t)*tickRate)
  const path=target.hero?tapSteps(g,target,ticks):undefined
  if(tapPosition(g,target,at,1,path))return
  if(path){
    // Never tell a retreating player to stop if the runner will
    // escape even from the spot where the player is standing now.
    const canStop=(move.x||move.y||g.input.flick)&&tapPosition(g,target,at,1,path,false)
    if(!canStop)return short?'Range boost ending':'Enemy leaving range'
  }else if(short)return 'Range boost ending'
  return move.x||move.y?stopToStay:'Step leaves range'
}
