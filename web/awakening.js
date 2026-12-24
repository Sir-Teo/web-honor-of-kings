import {enemyDistance} from './targeting.js'
import {advanceTime,matchSecond,tenthsLeft} from './match-clock.js'
import {stormSpawn} from './river-clock.js'

export const boltRange=8,boltInterval=3,shieldDelay=5
export const awakened=(u,t)=>u.stormUntil>t+1e-8
export function stormCapacity(u,t){
  const growth=Math.max(0,matchSecond(t-stormSpawn))
  return Math.round(u.max*Math.min(.5,.2+.015*Math.floor(growth/30)))
}

function replenish(u,t){
  u.stormShield=stormCapacity(u,t)
  u.refreshStorm=0
}

export function awaken(u,t){
  u.stormUntil=advanceTime(t,90)
  u.stormBolt=t
  replenish(u,t)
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
    if(enemyDistance(u,e,u,boltRange,t)<0||!(e.hero||e.kind==='minion'||e.buff)||g.concealed(e,u.team))continue
    enemies??=[]
    enemies.push(e)
  }
  if(!enemies)return
  u.stormBolt=advanceTime(t,boltInterval)
  g.cue(u,'reign')
  for(const e of enemies){
    g.effect('bolt',u,e,'#99eaff',.32,.55)
    if(!(e.indomitable>t)&&!g.damageBlocked(e,false))e.slow=Math.max(e.slow,t+1)
    g.hurt(u,e,e.max*(e.hero?.05:.2),false,true,true,'Storm Awakening')
  }
}

export function awakeningStatus(u,t){
  if(!awakened(u,t))return null
  const amount=Math.ceil(u.stormShield||0)
  const pending=u.refreshStorm>t+1e-8&&u.stormShield<stormCapacity(u,u.refreshStorm)
  const returns=pending&&u.refreshStorm+1e-8<u.stormUntil
  const shield=amount+' HP'+(returns?' · Refill in '+tenthsLeft(u.refreshStorm,t)+'s':pending?' · No refill':'')
  const bolt=u.stormBolt>t+1e-8?(u.stormBolt+1e-8<u.stormUntil?'In '+tenthsLeft(u.stormBolt,t)+'s':'No more strikes'):'Ready'
  return {amount,shield,bolt}
}
