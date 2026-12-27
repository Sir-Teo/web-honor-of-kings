import {basicDeadline,attackTapWindow} from './attack-speed.js'
import {impactTime,tickRate} from './match-clock.js'
import {steerBefore,walkStep} from './ground-danger.js'
import {walkGround} from './ground-motion.js'
import {dist} from './kits.js'

export const stopToStay='Stop to stay in range'

// A reservation must survive each step of recovery. On the ready tick
// the player can hold a step to fire, or walk into a newly shorter range.
// Use only the visible position. Never change the actual command or lock.
export function tapRangeRisk(g,target){
  const {player:u,time:t,input:{move,flick}}=g
  const due=basicDeadline(u)
  if(!target||due>t+attackTapWindow+1e-8||u.chargeDash||u.sweepDash||u.rising>t)return
  const at=impactTime(t,due-t),reach=g.attackReach(u,at),gap=dist(u,target)
  const short=gap>reach
  if(!short&&due<=t+1/tickRate+1e-8)return
  if(!(move.x||move.y)){
    if(flick){
      const point={x:u.x,y:u.y}
      walkGround(point,flick,walkStep(g,u,flick,t+1/tickRate,1/tickRate))
      if(dist(point,target)>reach)return short?'Range boost ending':'Step leaves range'
      return
    }
    return short?'Range boost ending':undefined
  }
  let lost=false
  const pos=steerBefore(g,u,at,(p,time)=>{
    lost=dist(p,target)>g.attackReach(u,time)
    return lost
  })
  if(!lost&&dist(pos,target)>reach){
    walkGround(pos,move,walkStep(g,u,move,at,1/tickRate))
    lost=dist(pos,target)>reach
  }
  if(lost)return short?'Range boost ending':stopToStay
}
