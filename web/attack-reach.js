import {basicDeadline,attackTapWindow} from './attack-speed.js'
import {impactTime,tickRate,advanceTime} from './match-clock.js'
import {walkStep} from './ground-steering.js'
import {leapSamples} from './leap-plan.js'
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
export function tapSteps(g,target,ticks){
  if(ticks>1&&tapFrames[ticks])return leapSamples(g,target,tapFrames[ticks])
}

// Simulate a tap against a stationary or tracked target. Live input can take this
// step, while a tap from the HUD starts on the next tick. A reservation
// must stay in reach throughout recovery. A completed flick moves once.
// For a tracked enemy, positions[i] is its location after i steps.
// The player swings before enemies take their next walking step.
export function tapPosition(g,target,at,lead=1,positions,steer=true,reserved=!!g.input.bufferedAttack){
  const {player:u,time:t,input:{move,flick}}=g
  const held=steer&&(move.x||move.y)?move:null
  const first=held||steer&&lead&&flick
  const reach=g.attackReach(u,at)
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
      walkGround(next,dir,walkStep(g,u,dir,time,1/tickRate))
      return dist(next,current)>reach?point:next
    }
    if(dir)walkGround(point,dir,walkStep(g,u,dir,time,1/tickRate))
    const range=g.attackReach(u,time)
    // A fresh minion tap selects before walking. Its first range
    // check follows both steps. Later ticks must also retain the
    // reservation between the player's move and the wave's move.
    const fresh=target.kind==='minion'&&positions&&i===lead&&!reserved
    if(!fresh&&dist(point,current)>range||positions?.[i]&&dist(point,positions[i])>range)return null
    if(!held&&!positions)break
  }
  return dist(point,positions?.at(-1)??target)<=reach?point:null
}

export function tapRangeRisk(g,target){
  const {player:u,time:t,input:{move}}=g
  const due=basicDeadline(u)
  if(!target||due>t+attackTapWindow+1e-8||u.chargeDash||u.sweepDash||u.rising>t)return
  const at=impactTime(t,due-t)
  const short=dist(u,target)>g.attackReach(u,at)
  if(!short&&due<=t+1/tickRate+1e-8)return
  // Only the walks before windup count. The target can break a
  // reservation after our step even if we could catch up next tick.
  const ticks=Math.round((at-t)*tickRate)
  const path=target.hero&&g.settings.leadAim?tapSteps(g,target,ticks):undefined
  if(tapPosition(g,target,at,1,path))return
  if(path){
    // Never tell a retreating player to stop if the runner will
    // escape even from the spot where the player is standing now.
    const canStop=(move.x||move.y||g.input.flick)&&tapPosition(g,target,at,1,path,false)
    if(!canStop)return short?'Range boost ending':'Enemy leaving range'
  }else if(short)return 'Range boost ending'
  return move.x||move.y?stopToStay:'Step leaves range'
}
