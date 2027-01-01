import {riverActions} from './assets/river-actions.js'
import {chainTarget} from './chain-target.js'
import {advanceTime,tickRate} from './match-clock.js'
import {reignDamage} from './river-rewards.js'

const reward=riverActions.reign
export const reignRadius=reward.radius/1000,reignInterval=reward.interval/1000,reignDuration=reward.lifetime/1000
export const reignTargets=reward.targets
export function grantReign(u,t,dark){
  u.reign=advanceTime(t,reignDuration)
  u.boltReady=0
  u.darkReign=dark
}

export const reignReady=(u,t)=>u.reign>t&&!(u.boltReady>t)
export function reignContact(u,t){
  if(!reignReady(u,t)||u.reignQueued===u.life)return
  const at=advanceTime(t,1/tickRate)
  if(u.reign>at)return at
}

// The Tyrant buff resolves its contacts together. Keep the area effect
// independent of sight in combat, but never consult hidden units for a hint.
export function reignChain(g,u,target,at,apply,forecast,preview=false){
  let from=u
  const struck=new Set()
  while(target){
    struck.add(target)
    apply(from,target)
    if(struck.size===reignTargets)break
    from=target
    target=chainTarget(g,u,from,struck,reignRadius,at,forecast,preview)
  }
}

export function queueReign(g,u,v){
  if(u.reignQueued===u.life)return
  const life=v.life
  u.reignQueued=u.life
  function land(){
    delete u.reignQueued
    // A lethal contact can still arc from the fallen unit. A replacement
    // life at the spring must never become the origin of that discharge.
    if(!v.retired&&(!v.hp||v.life===life))lightning(g,u,v)
  }
  if(v.kind==='minion'&&u.reign>advanceTime(g.time,1/tickRate))
    land.laneItem={target:v,life,power:reignDamage(u,false),magic:true}
  g.later(u,.01,land)
}

export function lightning(g,u,v){
  if(!reignReady(u,g.time)||v.kind==='tower'||v.kind==='base')return
  u.boltReady=advanceTime(g.time,reignInterval)
  g.cue(u,'reign')
  const {duration,height}=riverActions.reign
  reignChain(g,u,v,g.time,(from,target)=>{
    const arc=g.effect('bolt',from,target,'#e0b4ff',duration/1000,.45)
    arc.reign=true
    arc.owner=from
    arc.target=target
    arc.ownerLife=from.life
    arc.targetLife=target.life
    arc.height=arc.endHeight=height/1000
    if(target.hp)g.hurt(u,target,reignDamage(u,target.hero),true,false,true,'Lightning')
  })
}
