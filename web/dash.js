import {tempestPath} from './kaizer.js'
import {tempestDistance} from './kaizer-motion.js'
import {arenaRadius,halberdInterrupt} from './lu-bu.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {castOrigin,previewWait} from './skill-buffer.js'
import {dashLanding,open} from './nav.js'
import {steerBefore} from './ground-steering.js'
import {dashDuration,thunderPoint} from './devara-motion.js'
import {lianOrigin} from './lian-po-release.js'
import {hammerLanding,hammerReach} from './wuyan.js'
import {commonSkills,flashLanding} from './common.js'
import {areaLanding,reach,shape as skillShape,skillLockChange} from './aim.js'
import {strikePath,strikeRoute} from './gao.js'
import {vaultPath,vaultReach} from './wukong.js'
import {cloudReach} from './ying.js'
import {starburn} from './starburn.js'
import {rangePoints} from './movement.js'
import {chargeInRange} from './arthur.js'

// Directional movement only. Targeted leaps, area placement, common spells
// and Ying's second ultimate cast keep their normal targeting rules.
export function directionalDash(u,i,t){
  const id=u.hero.id
  if(i===0)return id===105||id===117||id===166||id===537
  if(i===1)return id===167||id===193||id===538
  return i===2&&(id===153||id===538&&!(u.star?.until>t))
}

// A queued tap rechecks its target at release. Preserve the joystick
// heading captured on release and leave the live lock untouched.
export function queuedHeading(g,q,origin){
  const {player:u}=g
  const change=skillLockChange(g,q)
  if(q.life!==u.life||change==='changed'||change==='lost')return
  const {portrait,move,aim}=q
  if(portrait&&(portrait.life!==q.portraitLife||!g.portraitVisible(portrait)))return
  if(!portrait&&aim)return {dir:aim.x||aim.y?aim:u.face}
  if(!portrait&&directionalDash(u,q.i,g.time)&&g.settings.dashAim==='move'&&(move.x||move.y)){
    const length=Math.hypot(move.x,move.y)
    return {dir:{x:move.x/length,y:move.y/length}}
  }
  const lock=q.lock?.target
  const target=portrait??(lock?.hero&&change!=='unrelated'?lock:g.tapTarget(q.i,skillShape(u.hero,q.i),false,origin))
  if(!target)return {dir:u.face}
  if(!g.canFocus(target))return
  const x=target.x-origin.x,y=target.y-origin.y,length=Math.hypot(x,y)
  return {target,dir:length?{x:x/length,y:y/length}:u.face}
}

// Strike can finish before silence wears off. Only the unused part of
// the landing tick is available to walk before the buffered throw.
export function gaoOrigin(g,u,i,wait){
  const origin=castOrigin(u,i,g.time)??u
  if(!wait)return origin
  const resume=u.strike&&origin===u.strike.end?u.strike.finish:g.time
  return steerBefore(g,u,advanceTime(g.time,wait),resume,origin)
}

export function thunderOrigin(g,u,wait){
  const origin=castOrigin(u,0,g.time)??u
  if(!wait||u.rising>g.time)return origin
  const dash=u.lightningDash
  const resume=dash&&origin===dash.end?advanceTime(dash.at,dashDuration):g.time
  return steerBefore(g,u,advanceTime(g.time,wait),resume,origin)
}

// Thunderblaze moves before Lu Bu lands, then the queued skill releases.
// A knockup can catch the dash partway even when the endpoint is safe.
export function thunderInterrupt(g,u,e,origin,start,release=start){
  const interrupted=halberdInterrupt(g,u,e,release)
  if(!interrupted)return
  const {at,center}=interrupted,dash=u.lightningDash
  const point=dash&&!(u.stun>impactTime(g.time,0))&&at<=start+1e-8?
    thunderPoint(dash.start,dash.end,dash.length,at-dash.at):origin
  if(Math.hypot(point.x-center.x,point.y-center.y)<=arenaRadius+1e-8)return interrupted
}

// The sweep on the knockup tick still deals damage. On the next tick
// a dash inside terrain snaps back to its last traversable sample.
export function thunderStop(g,u,d,hidden,team=u.team){
  const end=advanceTime(d.at,dashDuration)
  for(const e of g.heroes){
    if(!e.halberd||!e.hp||e.team===u.team||e.retired||(hidden?hidden.has(e):g.concealed(e,team)))continue
    const stop=halberdInterrupt(g,u,e,end)
    if(!stop||stop.at>=end)continue
    if(stop.at<=d.at){
      if(thunderInterrupt(g,u,e,d.start,d.at))return {...stop,before:true}
      continue
    }
    const position=t=>thunderPoint(d.start,d.end,d.length,t-d.at)
    const point=position(stop.at)
    if(Math.hypot(point.x-stop.center.x,point.y-stop.center.y)>arenaRadius+1e-8)continue
    let to=point
    for(let t=stop.at;!open(to.x,to.y);){
      t-=1/tickRate
      if(t<=Math.max(g.time,d.at)+1e-8){
        to=d.safe??d.start
        break
      }
      to=position(t)
    }
    return {...stop,point,to}
  }
}

export function yingOrigin(g,u,slot,wait){
  const origin=castOrigin(u,slot,g.time)??u
  if(!wait)return origin
  const resume=origin===u?g.time:u.star?.returnAt>g.time?u.star.returnAt:u.sweepDash.end
  return steerBefore(g,u,advanceTime(g.time,wait),resume,origin)
}

export function dashGuide(g,u,i,v,manual){
  if(!directionalDash(u,i,g.time))return
  const straight=distance=>({end:dashLanding(u,v,distance),distance})
  switch(u.hero.id){
    case 193:{
      const origin=u===g.player?castOrigin(u,i,g.time):undefined
      const {mid,to}=tempestPath(origin??u,v)
      return {origin,mid,end:to,distance:tempestDistance}
    }
    case 167:{
      const player=u===g.player
      const start=player?advanceTime(g.time,previewWait(g,i)):g.time
      const origin=player?castOrigin(u,i,g.time):undefined
      const path=vaultPath(g,u,v,{start,origin,leadAim:player&&g.settings.leadAim})
      // Hitting a visible unit starts a second jump, not a wall collision.
      if(!path.victim)path.distance=vaultReach
      return path
    }
    case 153:return strikeRoute(gaoOrigin(g,u,i,u===g.player&&previewWait(g,i)),v)
    case 537:{
      const distance=skillShape(u.hero,i).reach
      const wait=u===g.player&&previewWait(g,i)
      const origin=thunderOrigin(g,u,wait)
      return {...strikePath(origin,v,distance),distance}
    }
    case 166:
      if(!manual||chargeInRange(g,u))return
      return straight(skillShape(u.hero,i).reach)
    case 105:{
      const distance=skillShape(u.hero,i).reach
      const wait=u===g.player&&previewWait(g,i)
      if(!wait)return straight(distance)
      const origin=lianOrigin(g,i,advanceTime(g.time,wait))
      return {origin,end:dashLanding(origin,v,distance),distance}
    }
    case 538:{
      const distance=i===1?cloudReach(u,g.time):starburn.reach
      const wait=u===g.player&&previewWait(g,i)
      if(!wait)return straight(distance)
      const origin=yingOrigin(g,u,i,wait)
      return {origin,end:dashLanding(origin,v,distance),distance}
    }
    case 117:{
      const steps=u===g.player?[]:undefined
      return {end:hammerLanding(u,v,Infinity,steps),distance:hammerReach,steps}
    }
  }
}

// Compare endpoints, not intervening cells. A dash that can cross a wall
// and reach open ground on the other side needs no warning.
export function landingWarning(player,slot,{preview,shape,dashPath},enabled,t=0){
  const flash=slot===3&&player.common==='flash'
  if(!flash&&!enabled)return
  const origin=dashPath?.origin??(shape?.snap&&slot===2?castOrigin(player,slot,t):null)??player
  let distance=dashPath?.distance,end=dashPath?.end
  if(flash){
    distance=commonSkills.flash.reach
    end=flashLanding(player,preview)
  }else if(shape.snap){
    distance=reach(shape,preview)
    end=areaLanding(origin,shape,preview,distance)
  }
  if(!distance||(!enabled&&end))return
  const x=origin.x+preview.x*distance,y=origin.y+preview.y*distance
  if(!end)return {point:enabled?{x,y}:undefined,blocked:true,text:'No room to Flash'}
  if(Math.hypot(end.x-x,end.y-y)<=.1)return
  const actual=rangePoints(Math.hypot(end.x-origin.x,end.y-origin.y))
  const full=rangePoints(distance)
  return {point:{x,y},text:actual<full?'Short landing · '+actual+'/'+full:'Landing shifted'}
}

// Geometry-only callers use the marker without the control caption.
export function collisionPoint(player,slot,input){
  return landingWarning(player,slot,input,true)?.point
}
