import {dist} from './kits.js'

export const repairRate=55
export function engageCrystal(c,t){c.repairAt=t+5}
export function repairing(c,t){
  return c.kind==='base'&&c.hp>0&&c.hp<c.max&&t>=(c.repairAt??0)
}
export function repairCrystal(c,t,dt){
  if(repairing(c,t))c.hp=Math.min(c.max,c.hp+repairRate*Math.min(dt,t-(c.repairAt??0)))
}
export function covered(g,d){
  return g.units.some(m=>m.kind==='minion'&&m.team!==d.team&&m.hp>0&&dist(d,m)<=d.range)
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
