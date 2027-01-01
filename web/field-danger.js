import {visibleField,fieldContact,nextScan,scanEnd,fixedField,remainingPulses,cudgelLabel} from './pulse-fields.js'
import {blastMotion} from './river-motion.js'
import {halberdPoint} from './lu-bu.js'
import {dist} from './kits.js'
import {clearLine} from './nav.js'
import {reacted} from './difficulty.js'
import {tickRate,impactCountdown,pulseLabel} from './match-clock.js'
import {recallTick} from './wukong.js'
import {steering,steeringPath} from './ground-steering.js'
import {cudgelForecast,horizon} from './skill-threats.js'
import {exposed,dodgeFlash} from './bot-common.js'
import {groundExit,walkBudget,walkLocked,fieldName} from './ground-danger.js'
import {crossesRing,distanceOut} from './ground-route.js'

// A straight path must clear every overlapping circle. Prefer fewer
// contacts, then a short walk and, on ties, a step toward home.
export function fieldExit(g,u,fields,manual=false){
  if(walkLocked(g,u))return
  // Cudgel and equipment bursts hit once. Check the movement budget
  // before the first contact, including attack recovery and input lag.
  if(fields.length===1&&(fields[0].kind==='cudgel'||fields[0].item)){
    const f=fields[0]
    const at=fieldContact(u,f)
    if(at!=null)return groundExit(g,u,f,at,manual?undefined:1/tickRate)
    return
  }
  const first=fields[0],away=dist(first,u)<.01?Math.atan2(u.spawn.y-u.y,u.spawn.x-u.x):
    Math.atan2(u.y-first.y,u.x-first.x)
  let best=Infinity,exit
  const start=g.time+(manual?1/tickRate:0)
  for(let i=0;i<24;i++){
    const angle=away+i*Math.PI/12
    const v={x:Math.cos(angle),y:Math.sin(angle)}
    const speed=g.walkSpeed(u,v)
    if(!(speed>0))continue
    let distance=0,hits=0,avoided=false
    for(const f of fields){
      const d=distanceOut(u,v,f)
      distance=Math.max(distance,d)
      const out=start+d/speed
      for(let j=nextScan(u,f),end=scanEnd(u,f,j);j<end;j+=f.stride){
        if(f.times[j]<=out+1e-8)hits++
        else {avoided=true;break}
      }
    }
    if(!avoided)continue
    v.d=distance+.45
    const end={x:u.x+v.x*v.d,y:u.y+v.y*v.d}
    const score=hits*10+distance/speed+.012*dist(end,u.spawn)
    if(score>=best||!clearLine(u,end)||exposed(g,u,end))continue
    // Do not cut across a different visible field just to reach a
    // safe endpoint on its far side.
    if(g.pulseFields.some(f=>!fields.includes(f)&&visibleField(g,u,f)&&
      crossesRing(u,end,{x:f.x,y:f.y,range:f.radius})))continue
    best=score
    exit=v
  }
  return exit
}

function insideFields(g,u,dt){
  let fields
  for(const f of g.pulseFields){
    if(!visibleField(g,u,f))continue
    const gap=dist(u,f)-f.radius
    if(dt!=null&&(gap>3||!reacted(g,u,f,dt)))continue
    if(gap>0||fieldContact(u,f)==null)continue
    fields??=[]
    fields.push(f)
  }
  return fields
}

export function pulseCaption(hit,t){
  const {zone,entering,leaving,left,at}=hit
  if(zone.kind==='cudgel'||zone.item){
    const state=entering?' · Entering':leaving?' · Moving clear':''
    return (hit.name||fieldName(zone))+state+' · '+impactCountdown(at,t)
  }
  const state=entering?'Entering':leaving?'Moving clear':pulseLabel(left)
  return (zone.kind==='seal'?'Seal':fieldName(zone))+' · '+state+' · '+impactCountdown(at,t)
}

export function fieldWarning(g,flashing=false){
  const u=g.player
  if(g.replay||!g.pulseFields.length||g.winner!=null||!u.hp||g.settings.shotWarnings===false||
    g.practice?.guard.has(u)||u.teleportGuards)return
  const dash=!flashing&&blastMotion(g,u)
  const walking=!flashing&&(u.nimbus||dash||steering(g,u))
  const recall=recallTick(u,g.time)
  const fields=[],pulses=[]
  let path,clearing=0
  for(const f of g.pulseFields){
    if(!visibleField(g,u,f))continue
    const inside=dist(u,f)<=f.radius
    if(f.kind==='cudgel'){
      const hit=cudgelForecast(g,u,f)
      if(!hit)continue
      if(inside)fields.push(f)
      if(hit.leaving)clearing++
      pulses.push({zone:f,name:cudgelLabel(u,hit.at),entering:!inside,leaving:false,...hit})
      continue
    }
    if(u.halberd&&fixedField(f)&&!flashing){
      // The landing is already committed. An overlapping flight path
      // is harmless and cannot steer clear or consume a visit.
      const at=fieldContact(u,f,recall)
      if(at==null)continue
      if(inside)fields.push(f)
      pulses.push({zone:f,at,route:halberdPoint(u,at),entering:!inside,left:remainingPulses(u,f,at)})
      continue
    }
    const here=inside?fieldContact(u,f,recall):undefined
    if(here!=null)fields.push(f)
    // The landed seal stays in place. Moving auras and the one-shot
    // Cudgel use different collision rules.
    if(!fixedField(f)&&!(f.kind==='seal'&&walking))continue
    let at=here,route,leaving=false
    if(walking){
      path??=dash||steeringPath(g,u)
      const until=g.time+horizon
      const contact=fieldContact(u,f,recall,path,until)
      if(contact!=null){
        at=contact
        route=path(at)
      }else if(here!=null&&here<=until+1e-8){
        route=path(here)
        leaving=dist(route,f)>f.radius
        if(leaving)clearing++
      }
    }
    if(at!=null)pulses.push({zone:f,at,route,entering:!inside,leaving,left:remainingPulses(u,f,at)})
  }
  if(!fields.length&&!pulses.length)return
  pulses.sort((a,b)=>a.leaving-b.leaving||a.at-b.at)
  // A second arrow pointing in a different direction can turn a
  // successful exit back into a hit. Keep it for unresolved hazards.
  const clear=fields.length===clearing
  const exit=clear||flashing||u.nimbus||u.stun>g.time||u.beam>g.time||u.teleport?null:fieldExit(g,u,fields,true)
  return {fields,pulses,exit}
}

export function evadeField(g,u,dt){
  if(!g.pulseFields.length||g.practice?.guard.has(u)||u.teleportGuards)return false
  const fields=insideFields(g,u,dt)
  if(!fields)return false
  const exit=fieldExit(g,u,fields)
  if(u.common==='flash'&&u.hp<=u.max*.2)for(const f of fields){
    const at=fieldContact(u,f)
    if(f.kind==='cudgel'&&u.immune>at&&u.indomitable>at)continue
    if(exit&&walkBudget(g,u,exit,at,dt)>distanceOut(u,exit,f)+1e-8)continue
    if(dodgeFlash(g,u,f,at))return true
  }
  if(!exit)return false
  g.walk(u,exit,dt,exit.d)
  return true
}

const sides=new WeakMap()

// Slide around a visible circle when resuming pursuit. A bot can
// attack across the boundary, but shouldn't walk back to its center.
export function skirtField(g,u,v,goal,dt,limit){
  for(const f of g.pulseFields){
    const x=u.x-f.x,y=u.y-f.y,d=Math.hypot(x,y)
    if(d<=f.radius||d>f.radius+3||!visibleField(g,u,f)||!reacted(g,u,f,dt))continue
    const toward=-(x*v.x+y*v.y)/d
    if(toward<=0||d-toward*Math.min(limit,g.walkSpeed(u,v)*dt)>f.radius+.15)continue
    if(fieldContact(u,f)==null)continue
    // Pick the tangent that makes progress toward the original goal.
    // Persist the side for head-on approaches until one side is clearly nearer.
    const cross=(goal.y-f.y)*x-(goal.x-f.x)*y
    let side=Math.sign(cross)||1
    const previous=sides.get(u)
    if(previous?.field===f&&Math.abs(cross)<d*.6)side=previous.side
    for(const sign of [side,-side]){
      const dir={x:-sign*y/d,y:sign*x/d}
      const end={x:u.x+dir.x*.55,y:u.y+dir.y*.55}
      if(!clearLine(u,end)||exposed(g,u,end,f))continue
      if(dist(goal,f)<=f.radius&&dist(end,goal)>=dist(u,goal))return null
      if(previous?.field!==f||previous.side!==sign)sides.set(u,{field:f,side:sign})
      return dir
    }
    return null
  }
  return v
}
