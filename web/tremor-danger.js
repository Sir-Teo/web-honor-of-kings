import {dist} from './kits.js'
import {dashPath,dashContact} from './dash-contacts.js'
import {shroudGuardEnd} from './wukong.js'
import {impactCountdown} from './match-clock.js'

// A blocked Ram spends Shroud before a simultaneous fist. Its short
// invulnerability can cover that fist, but not every subsequent strike.
export function tremorProtected(g,u,w,at,point=u){
  if(u.immune>at&&u.indomitable>at)return true
  if(!(u.shroud>at))return false
  const path=w.strike.u.sweepDash&&dashPath(g,w.strike.u,u)
  const ram=path&&dashContact(path,u,point)
  return !ram||ram.at>at||u.invulnerable>ram.at||shroudGuardEnd(ram.at)>at
}

export function tremorName(u,zone,at){
  const control=!(u.indomitable>at)
  const action=control&&zone.index===2?'Launch':control&&u.immune>at?'Slow':'Tremor'
  return action+' '+(zone.index+1)+'/3'
}

export function tremorLabel(u,{zone,name,exit},flashing){
  const here=dist(u,zone)>zone.radius?'Turn risk '+(zone.index+1)+'/3':name
  if(flashing)return 'Here · '+here
  if(exit?.prep)return here+' · Move now'
  if(exit?.turn)return here+' · Keep moving'
  return here+(exit?.partial?' · Leave center':'')
}

export function tremorLanding(g,point,{zone,at,name}){
  const u=g.player,d=dist(point,zone)
  const here=dist(u,zone)<=zone.radius+zone.drift&&!(u.recall&&u.recall<at-1e-8)&&!tremorProtected(g,u,zone,at)
  const clock=here?'':' · '+impactCountdown(at,g.time)
  if(d>zone.radius)return {clear:false,partial:true,label:'Turn risk '+(zone.index+1)+'/3'+clock}
  const edge=here&&!(u.immune>at)&&d>zone.inner+zone.drift+1e-8&&dist(u,zone)<=zone.inner+1e-8
  if(edge)return {clear:false,partial:true,label:name+' · Edge'}
  return {clear:false,label:name+' · Hit'+clock}
}
