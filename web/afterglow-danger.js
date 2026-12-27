import {dist} from './kits.js'
import {impactTime,impactCountdown} from './match-clock.js'
import {shroudGuardEnd} from './wukong.js'
import {skillThreats} from './skill-threats.js'
import {visibleWarning} from './vision.js'

// A visible detached field can spend Shroud even after its archer leaves
// sight. Never read the archer's current position, rank or equipment.
export function afterglowProtected(g,u,zone,at,point=u){
  if(!(u.shroud>g.time))return false
  let first=Infinity
  const canBlock=t=>t<at&&u.shroud>t&&!(u.invulnerable>t||u.untargetableUntil>t)
  for(const other of g.warnings){
    if(other===zone||other.kind!=='afterglow'||other.team===u.team||other.at<=g.time+1e-8||
       dist(point,other)>other.radius||!visibleWarning(g,other,u))continue
    const t=impactTime(g.time,other.at-g.time)
    if(canBlock(t))first=Math.min(first,t)
  }
  // Committed skills can consume the same single block. Keep real target
  // identity for locked hits. Recheck ground strikes at a Flash landing.
  const target=point===u?u:Object.assign(Object.create(u),{x:point.x,y:point.y})
  skillThreats(g,u,hit=>{
    if(!hit.spell||!canBlock(hit.at)||hit.requiresContact&&!hit.pure&&u.immune>hit.at)return
    first=Math.min(first,hit.at)
  },target)
  return first===Infinity?u.shroud>at:shroudGuardEnd(first)>at
}

export function sunTier(zone,p){
  const d=dist(zone,p)
  return d>zone.radius?'Clear':d>zone.inner?'Rim':'Center'
}

export function afterglowLabel(u,{zone,route,exit},flash){
  const here=sunTier(zone,u)
  if(flash)return 'Here · Afterglow '+here.toLowerCase()
  if(route){
    const next=sunTier(zone,route)
    if(here==='Clear')return 'Afterglow · Entering '+next.toLowerCase()
    if(next!==here)return 'Afterglow · '+here+' → '+next
  }
  return 'Afterglow · '+(exit?.partial?'Leave center':here)
}

export function afterglowLanding(g,point,{zone,at}){
  const u=g.player
  const here=sunTier(zone,u),tier=sunTier(zone,point)
  const exposed=here!=='Clear'&&!(u.recall&&u.recall<at-1e-8)&&!afterglowProtected(g,u,zone,at,u)
  const label='Afterglow · '+tier+(exposed?'':' · '+impactCountdown(at,g.time))
  return exposed&&here==='Center'&&tier==='Rim'?{clear:false,partial:true,label}:{clear:false,label}
}
