import {firstRespawn} from './ace.js'
import {dist} from './kits.js'

export const repairRate=55
export function engageCrystal(c,t){c.repairAt=t+5}
export function repairing(c,t){
  return c.kind==='base'&&c.hp>0&&c.hp<c.max&&t>=(c.repairAt??0)
}
export function repairCrystal(c,t,dt){
  if(repairing(c,t))c.hp=Math.min(c.max,c.hp+repairRate*Math.min(dt,t-(c.repairAt??0)))
}
export const unsupportedDamage=.45
export const plateWindow=240
export function plateThresholds(d,t){
  return d.hp&&d.tier===3&&t<plateWindow?Math.max(0,3-d.plates):0
}

export function guarded(g,d){
  return !!d.hp&&(d.kind==='tower'||d.kind==='base')&&!g.locked(d)&&!covered(g,d)
}

export function covered(g,d){
  return g.units.some(m=>m.kind==='minion'&&m.team!==d.team&&m.hp>0&&dist(d,m)<=d.range)
}

// After an Ace, use the wave already drawing fire. Reserve time for a
// swing before the first defender returns. Recheck cover on every decision.
export function acePush(g,u){
  const remaining=firstRespawn(g,1-u.team)-g.time
  if(remaining<=1||u.camp?.boss&&u.camp.hp||u.hp<u.max*.3)return
  if(g.defenses.some(d=>d.hp&&d.team===u.team&&d.underAttackUntil>g.time&&
    (d.kind==='base'||dist(d,u)<18)))return
  let best,nearest=Infinity
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team||d.focus===u)continue
    const distance=dist(d,u)
    if(distance>28||distance>u.range+u.speed*(remaining-1))continue
    if(g.locked(d)||!covered(g,d))continue
    if(d.kind==='base')return d
    if(distance<nearest){best=d;nearest=distance}
  }
  return best
}

// Avoid walking into unsupported fire, but keep farming targets outside the ring.
export function siege(g,u,target){
  let push=null
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team||d.stun>g.time)continue
    const gap=dist(d,u)-d.range
    if(gap>1.2)continue
    if(gap<=0&&d.focus===u)return 'leave'
    if(!covered(g,d)){
      if(gap<=0)return 'leave'
      if(!target||dist(d,target)<=d.range)return 'wait'
    }else if(d.focus?.kind==='minion'&&target?.hero&&dist(d,target)<=d.range&&!g.locked(d)){
      push=d
    }
  }
  return push
}

// Chain counts shots already launched at the current hero.
export const shotMultiplier=d=>Math.min(3,1+.6*(d.chain||0))

export function defenseWarning(d,player,t){
  if(!d.hp||!player.hp||d.team===player.team||dist(d,player)>=d.range+7)return
  if(d.stun>t)return 'disabled'
  if(!d.focus?.hp||dist(d,d.focus)>d.range)return 'idle'
  return d.focus===player?'locked':'distracted'
}

// Visual timing only. The simulation owns attack cadence, including Fortify.
export function defenseLight(d,t){
  if(!d.hp||d.stun>t)return 0
  const age=t-d.attackAt
  if(age>=0&&age<.14)return 1-age/.14
  if(!d.focus?.hp||dist(d,d.focus)>d.range)return 0
  const left=d.next-t
  return left>0&&left<.32?1-left/.32:0
}

// A released bolt follows its target even if its source changes focus or falls.
export function incomingDefense(shots,player){
  if(!player.hp)return
  let towers=0,crystals=0
  for(const s of shots){
    if(s.done||s.v!==player||s.life!==player.life||s.u.team===player.team)continue
    if(s.u.kind==='fountain')return 'Fountain shot incoming'
    if(s.u.kind==='tower')towers++
    if(s.u.kind==='base')crystals++
  }
  const count=towers+crystals
  if(count>1)return count+' shots incoming'
  if(count)return towers?'Tower shot incoming':'Crystal shot incoming'
}
