import {advanceTime} from './match-clock.js'
import {startRecovery,pickupEstimates} from './recovery.js'
import {dist} from './kits.js'

export const firstDew=60,dewRegrowth=75,dewRadius=1.45
export const needsDew=h=>h.hp>0&&(h.hp<h.max||h.mana<h.maxMana)

function partner(g,u,spot=u){
  // Use the same proximity as roaming auras. The holder of the roaming
  // item can be on either end of the transfer, even with a starter gem.
  return g.heroes.filter(a=>a!==u&&a.team===u.team&&(a.roam||u.roam)&&
    needsDew(a)&&dist(spot,a)<=8)
    .sort((a,b)=>a.hp/a.max-b.hp/b.max||dist(spot,a)-dist(spot,b))[0]
}

function dewGrant(collector,shared=false){
  const scale=shared?.6:1
  return {health:(210+15*collector.level+.025*(collector.bonus?.health||0))*scale,
    mana:(12+4*collector.level)*scale,source:shared?collector:undefined}
}

// Project the first contact on a direct approach. Reevaluate the actual
// ally at collection because paths, injuries and equipment can change.
export function dewPreview(g,drop){
  const u=g.player
  if(!needsDew(u)||!drop.tower.hp||drop.tower.team!==u.team||drop.ready>g.time)return
  const d=dist(u,drop),f=d>dewRadius?dewRadius/d:1
  const spot={x:drop.x+(u.x-drop.x)*f,y:drop.y+(u.y-drop.y)*f}
  const ally=partner(g,u,spot)
  const grants=[{u,key:'dewUntil',grant:dewGrant(u)}]
  if(ally)grants.push({u:ally,key:'sharedDewUntil',grant:dewGrant(u,true)})
  const [direct,shared]=pickupEstimates(g,grants)
  return {direct,shared,ally}
}

function applyDew(g,collector,u){
  const shared=collector!==u,key=shared?'sharedDewUntil':'dewUntil'
  if(u===g.player)g.notice(shared?'Shared Healing Dew':'Healing Dew')
  startRecovery(g,u,key,dewGrant(collector,shared))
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
    drop.pickup={at:g.time,ready:drop.ready,collector:g.heroes.indexOf(u),partner:ally?g.heroes.indexOf(ally):null}
    applyDew(g,u,u)
    if(ally)applyDew(g,u,ally)
  }
}
