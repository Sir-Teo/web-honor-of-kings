import {basicDeadline,attackTapWindow} from './attack-speed.js'
import {impactTime,tickRate,advanceTime} from './match-clock.js'
import {walkStep} from './ground-danger.js'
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

// Simulate a tap against a stationary target. Live input can take this
// step, while a tap from the HUD starts on the next tick. A reservation
// must stay in reach throughout recovery. A completed flick moves once.
export function tapPosition(g,target,at,lead=1){
  const {player:u,time:t,input:{move,flick}}=g
  const held=move.x||move.y,dir=held?move:lead&&flick
  const reach=g.attackReach(u,at)
  if(!dir)return dist(u,target)<=reach?u:null
  const point={x:u.x,y:u.y},last=Math.round((at-t)*tickRate)
  for(let i=lead;i<=last;i++){
    const time=advanceTime(t,i/tickRate)
    // A ready attack takes precedence over a step out of range. With
    // chase while moving enabled a held button fires in place. A
    // released reservation takes the last step if it stays in reach.
    if(i===last&&dist(point,target)<=reach){
      const chasing=g.input.bufferedAttack?g.input.attack:i===lead
      if(chasing&&g.settings.chaseWhenMove&&chaseGap(g.settings.chase)&&
         !g.input.precision&&!g.input.aiming&&!g.input.preview)return point
      const next={x:point.x,y:point.y}
      walkGround(next,dir,walkStep(g,u,dir,time,1/tickRate))
      return dist(next,target)>reach?point:next
    }
    walkGround(point,dir,walkStep(g,u,dir,time,1/tickRate))
    if(dist(point,target)>g.attackReach(u,time))return null
    if(!held)break
  }
  return dist(point,target)<=reach?point:null
}

export function tapRangeRisk(g,target){
  const {player:u,time:t,input:{move}}=g
  const due=basicDeadline(u)
  if(!target||due>t+attackTapWindow+1e-8||u.chargeDash||u.sweepDash||u.rising>t)return
  const at=impactTime(t,due-t)
  const short=dist(u,target)>g.attackReach(u,at)
  if(!short&&due<=t+1/tickRate+1e-8)return
  if(tapPosition(g,target,at))return
  if(short)return 'Range boost ending'
  return move.x||move.y?stopToStay:'Step leaves range'
}
