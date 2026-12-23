import {advanceTime} from './match-clock.js'
import {dist,restore} from './kits.js'

export const firstDew=60,dewRegrowth=75,dewRadius=1.45
const dewDuration=5
const needsDew=h=>h.hp>0&&(h.hp<h.max||h.mana<h.maxMana)

function partner(g,u){
  // Use the same proximity as roaming auras. The holder of the roaming
  // item can be on either end of the transfer, even with a starter gem.
  return g.heroes.filter(a=>a!==u&&a.team===u.team&&(a.roam||u.roam)&&
    needsDew(a)&&dist(u,a)<=8)
    .sort((a,b)=>a.hp/a.max-b.hp/b.max||dist(u,a)-dist(u,b))[0]
}

function applyDew(g,collector,u){
  const shared=collector!==u,key=shared?'sharedDewUntil':'dewUntil'
  const until=advanceTime(g.time,dewDuration),scale=shared?.6:1
  const health=(210+15*collector.level+.025*(collector.bonus?.health||0))*scale
  const mana=(12+4*collector.level)*scale
  u[key]=until
  if(u===g.player)g.notice(shared?'Shared Healing Dew':'Healing Dew')
  const pulse=()=>{
    if(u[key]!==until||!u.hp)return
    restore(g,u,health,shared?collector:undefined)
    u.mana=Math.min(u.maxMana,u.mana+mana)
    g.healingPulse(u,'dew',1.8,key)
  }
  pulse()
  for(let i=1;i<dewDuration;i++)g.later(u,i,pulse)
}

export function collectDew(g){
  for(const drop of g.dew){
    if(!drop.tower.hp||drop.ready>g.time)continue
    const u=g.heroes.filter(h=>h.team===drop.tower.team&&needsDew(h)&&dist(h,drop)<=dewRadius)
      .sort((a,b)=>dist(a,drop)-dist(b,drop))[0]
    if(!u)continue
    drop.ready=advanceTime(g.time,dewRegrowth)
    g.cue(u,'tower-heal')
    const ally=partner(g,u)
    applyDew(g,u,u)
    if(ally)applyDew(g,u,ally)
  }
}
