import {riverActions} from './assets/river-actions.js'
import {enemyDistance} from './targeting.js'
import {advanceTime,matchSecond,tenthsLeft} from './match-clock.js'

const strike=riverActions.awakening
// The action's scan period checks for targets. The cooldown between
// discharges is still an estimate, independent of that scan.
export const boltRange=strike.radius/1000,boltInterval=3,shieldDelay=strike.refill/1000
export const awakeningDuration=strike.lifetime/1000
export const awakened=(u,t)=>u.stormUntil>t+1e-8
export function stormCapacity(u,t){
  const {start,step,base,growth,maximum}=strike.shield
  const elapsed=Math.max(0,matchSecond(t)*1000-start)
  const rate=Math.min(maximum,base+growth*Math.floor(elapsed/step))
  return Math.round(u.max*rate/10000)
}

function replenish(u,t){
  u.stormShield=stormCapacity(u,t)
  u.refreshStorm=0
}

export function awaken(u,t){
  u.stormUntil=advanceTime(t,awakeningDuration)
  u.stormBolt=t
  replenish(u,t)
}

export const stormDamage=e=>e.max*(e.hero?strike.hero:strike.other)
export function stormTarget(g,u,e,t,origin=u,point=e){
  return (e.hero||e.kind==='minion'||e.buff)&&enemyDistance(u,e,origin,boltRange,t,point)>=0&&!g.concealed(e,u.team)
}

export function stormTick(g,u){
  if(!u.stormUntil)return
  const t=g.time
  if(!awakened(u,t)){
    u.refreshStorm=u.stormShield=u.stormBolt=u.stormUntil=0
    return
  }
  if(!u.hp)return
  if(u.refreshStorm&&t+1e-8>=u.refreshStorm)replenish(u,t)
  if(t+1e-8<u.stormBolt)return
  // Only a real strike spends the cooldown. A wave crossing the edge
  // should be hit on its first visible tick, even after a long idle.
  // Snapshot before damage can change vision. No allocation on idle ticks.
  let enemies
  for(const e of g.units){
    if(!stormTarget(g,u,e,t))continue
    enemies??=[]
    enemies.push(e)
  }
  if(!enemies)return
  u.stormBolt=advanceTime(t,boltInterval)
  g.cue(u,'reign')
  for(const e of enemies){
    const fx=g.effect('bolt',e,e,'#99eaff',strike.span/1000,.55)
    fx.awakening=true
    fx.target=e
    fx.targetLife=e.life
    fx.height=strike.height/1000
    g.hurt(u,e,stormDamage(e),false,true,true,'Storm Awakening')
  }
}

export function awakeningStatus(u,t){
  if(!awakened(u,t))return null
  const amount=Math.ceil(u.stormShield||0)
  const pending=u.refreshStorm>t+1e-8&&u.stormShield<stormCapacity(u,u.refreshStorm)
  const returns=pending&&u.refreshStorm+1e-8<u.stormUntil
  const shield=amount+' HP'+(returns?' · Refill in '+tenthsLeft(u.refreshStorm,t)+'s':pending?' · No refill':'')
  const ready=!(u.stormBolt>t+1e-8)
  const wait=!ready&&u.stormBolt+1e-8<u.stormUntil?tenthsLeft(u.stormBolt,t)+'s':''
  const bolt=ready?'Ready':wait?'In '+wait:'No more strikes'
  const label=ready?'Bolt ready':wait?'Bolt in '+wait:'Bolt spent'
  return {amount,shield,bolt,label}
}
