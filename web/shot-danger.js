import {dist} from './kits.js'
import {inSight} from './vision.js'
import {fieldDiagonal} from './nav.js'
import {impactTime} from './match-clock.js'
import {sunSpeed} from './hou-yi.js'
import {intercept,sunBox,sunBlast,rocketBox,rocketCenter,rocketContact,rocketBlast} from './projectiles.js'

// Only heroes on the defending team can intercept these shots. Their
// positions are known even when the shooter is still in fog.
export function shotContact(g,p,rocket){
  const shape=rocket?rocketBox:sunBox
  const hit=intercept(g,p,rocket?Infinity:fieldDiagonal-(p.travel||0),shape)
  if(!hit)return
  const {first,distance}=hit
  const center=rocket?rocketCenter(p,p.dx,p.dy,distance):first
  const wait=rocket?rocketContact(p,distance):distance/sunSpeed
  return {first,center,wait,at:impactTime(g.time,wait),shot:p,shape,rocket,radius:rocket?rocketBlast:sunBlast}
}

export function exposedToShot(u,hit){
  return !(u.untargetableUntil>hit.at||u.invulnerable>hit.at||u.recall&&u.recall<hit.at-1e-8)&&
    dist(u,hit.center)<=hit.radius
}

// Warn about geometry only. Do not read the distant shooter's equipment,
// rank or position. The live collision still runs before the next walk.
export function shotWarning(g){
  const u=g.player
  if(g.replay||g.winner!=null||!u.hp||g.settings.shotWarnings===false||
     !g.rockets.length&&!g.sunArrows.length)return
  let first
  function check(p,rocket){
    if(p.u.team===u.team||p.u.retired||p.drawing||!inSight(g,p,u.team,u))return
    const hit=shotContact(g,p,rocket)
    if(!hit||hit.wait>.9||first&&first.wait<=hit.wait||!exposedToShot(u,hit))return
    first=hit
  }
  for(const p of g.sunArrows)check(p,false)
  for(const p of g.rockets)check(p,true)
  return first
}
