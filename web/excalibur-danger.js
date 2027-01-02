import {fork} from './unit.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'
import {impactTime} from './match-clock.js'
import {excaliburLanding,tracksExcalibur,sealRate,sealBurn} from './arthur.js'
import {excaliburContact,launchWindow,seal} from './arthur-timing.js'

// Only the chosen hero can move the seal. A Flash into brush may
// break the lock, but landing inside the old circle can still launch.
export function excaliburImpact(g,u,h,point=h){
  const leap=u.excalibur
  if(!leap||!u.hp||u.retired||u.team===h.team||g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const next=impactTime(g.time,0)
  if(u.stun>next)return
  const target=leap.target===h&&point!==h?Object.assign(fork(h),point):leap.target
  const tracking=tracksExcalibur(g,u,target,next)
  const center=tracking?target:leap.center
  if(dist(center,point)>seal.radius)return
  const start=leap.start+excaliburContact
  // Invulnerability skips scans without using the first visit. Once the
  // landing has passed, the sword cannot deliver its max-HP hit again.
  let i=0,at=impactTime(g.time,start-g.time)
  while(h.untargetableUntil>at||h.invulnerable>at){
    if(++i*seal.scan>=seal.duration)return
    at=impactTime(g.time,start+i*seal.scan-g.time)
  }
  const locked=tracking&&leap.target===h
  const zone={x:center.x,y:center.y,start:leap.start,radius:seal.radius}
  return {zone,at,locked,age:i*seal.scan,name:locked?'Excalibur follows':'Excalibur'}
}

// The launch check precedes the first burn. A locked target takes a
// separate max-HP hit. Holy Mark can proc on each damaging contact.
export function sealHits(u,h,source,at,launch,primary,burn,add,attackPoint){
  const hit={u,source,at,attackPoint,magic:true,slot:2,spell:true}
  const marked=h.holyMark?.owner===u&&h.holyMark.until>at
  function mark(){
    if(marked)add({u,source,at,attackPoint,power:.01*h.max,magic:true,secondary:true})
  }
  if(launch){
    add({...hit,power:primary,stun:true})
    if(primary)mark()
  }
  add({...hit,power:burn})
  mark()
}

export function excaliburThreats(g,u,h,add){
  const impact=excaliburImpact(g,u,h)
  if(!impact)return
  const leap=u.excalibur
  const primary=impact.locked&&!impact.age?sealRate(leap.rank)*h.max:0
  sealHits(u,h,leap,impact.at,impact.age<launchWindow,primary,sealBurn(leap.rank),add,excaliburLanding(leap.from,impact.zone))
}

export function sealThreats(f,h,i,add){
  const launch=i*f.scan<launchWindow&&f.visits.get(h)?.life!==h.life
  sealHits(f.u,h,f,f.times[i],launch,0,f.power,add)
}
