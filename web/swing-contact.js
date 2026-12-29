import {arenaRadius,halberdInterrupt,halberdPoint} from './lu-bu.js'
import {tempestPoint} from './kaizer.js'
import {staffPoint} from './wukong.js'
import {steerBefore} from './ground-steering.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {swingInReach} from './melee.js'
import {structure} from './melee-area.js'
import {dist} from './kits.js'

// Movement runs before the landing launch, which precedes melee contact.
// A dash can cross the arena even when its endpoint is outside.
function attacker(g,u,plan,start,time){
  if(time<=start)return u
  const to=plan.origin
  if(plan.tempest)return tempestPoint(u.tempestDash??{from:u,to,start},time)
  if(plan.staff&&to)return staffPoint(u.staffDash??{from:u,to,start},time)
  if(u.hero.id===538&&g.player===u&&!g.botPlayer&&!g.replay)return steerBefore(g,u,time,start)
  return to??u
}

// Match the primary's continuous lock and the single scan of the other
// bodies on impact. Keep the real objects for crit order and item ownership.
export function swingContact(g,u,v,plan,at,{hidden,point,clock=g,start=g.time,viewer=u.team}={}){
  const origin=plan.origin??u
  const visible=e=>!(hidden?hidden.has(e):g.concealed(e,viewer))
  if(v.halberd&&halberdPoint(v,at)!==v)return {lost:true,targets:[]}
  let landings
  for(const e of g.heroes){
    if(!e.halberd||!e.hp||e.retired||e.team===u.team||!visible(e))continue
    const launch=halberdInterrupt(clock,u,e,at)
    if(launch&&dist(attacker(clock,u,plan,start,launch.at),launch.center)<=arenaRadius+1e-8)
      return {interrupted:e,targets:[]}
    const p=halberdPoint(e,at)
    if(p&&p!==e)(landings??=new Map()).set(e,p)
  }
  const position=e=>e.halberd?halberdPoint(e,at):point?point(e,at):e
  const lock=position(v)
  const connects=plan.tempest?dist(origin,lock)<=plan.reach:swingInReach(plan,origin,lock)
  if(!connects)return {lock,targets:[]}
  let bodies=g.enemies(u,point?Infinity:strikeRange(plan)+1e-8,origin)
  if(landings){
    // A current airborne body is missing from enemies(). Restore it in
    // spawn order without resurrecting soldiers removed by the lane forecast.
    const present=new Set(bodies)
    bodies=g.units.filter(e=>present.has(e)||landings.has(e))
  }
  const targets=[]
  for(const e of bodies){
    if(e===v||structure(e)||!visible(e))continue
    const p=position(e)
    if(p&&coversStrike(plan,origin,plan.dir,p))targets.push(e)
  }
  if(landings)for(const e of landings.keys())if(!targets.includes(e))landings.delete(e)
  return {connects,lock,targets,landings}
}
