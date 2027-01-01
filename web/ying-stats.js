import {yingActions} from './assets/ying-actions.js'
import {advanceTime} from './match-clock.js'
import {effectRate} from './effect-values.js'
import {open} from './nav.js'

const {peace,thrust,final,wildfire,charge,slow}=yingActions.stats
const levelValue=(u,row)=>row.base+row.increase*(u.level-1)/row.levels
const withHealth=(u,row)=>levelValue(u,row)+row.health/10000*(u.bonus?.health||0)
const missing=(hp,max)=>max>0?Math.max(0,1-hp/max):0

export const spearShield=u=>withHealth(u,peace.shield)
export const spearShieldTime=peace.shield.duration/1000
export const peaceMove=u=>levelValue(u,peace.speed)/10
export const spearHeal=(u,pass=0,hp=u.hp)=>{
  const row=pass===2?final.heal:thrust.heal
  return withHealth(u,row)*(1+row.missing/10000*missing(hp,u.max))
}
export const thrustSlow=final.slow.rate/10000,thrustTime=final.slow.duration/1000
export const cloudSlow=rank=>effectRate(slow,rank)
export const cloudTime=slow.duration/1000
export const cloudSpeed=rank=>effectRate(charge,rank)
export function chargeSpeed(u,t){
  const elapsed=Math.max(0,t-u.chargingAt)*1000
  const steps=Math.floor(elapsed/charge.interval+1e-8)
  return cloudSpeed(u.ranks[1]-1)*Math.min(1,steps*charge.interval/charge.ramp)
}

export const wildfireMove=wildfire.speed/10000
export const wildfireGuard=u=>effectRate(wildfire.guard,u.level-1)
export const wildfireThreshold=wildfire.threshold/10000
export const wildfireFactor=(hp,max)=>1+wildfire.missing/10000*Math.min(1,missing(hp,max)/(1-wildfireThreshold))
export function spearPower(u,e,n,j,hp){
  const row=n===3?wildfire:n===1?peace:j===2?final:thrust
  const base=levelValue(u,row)+row.attack/10000*u.atk
  return n===3?base*wildfireFactor(hp??e.hp,e.max):base
}

// The speed and terrain effects start at windup, independently of
// attack speed. Forecasts arm these on a private runner.
export function spearStride(u,n,t){
  if(n===1)u.peaceUntil=advanceTime(t,peace.speed.duration/1000)
  if(n===3){
    u.wildUntil=advanceTime(t,wildfire.duration/1000)
    u.wildLanding=u.skyLanding??{x:u.x,y:u.y}
  }
}
export function landWildfire(u,t){
  if(!u.wildLanding||u.wildUntil>t)return
  if(!u.skyLanding&&!open(u.x,u.y))Object.assign(u,u.wildLanding)
  u.wildLanding=null
  u.route=null
}
