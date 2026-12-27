import {tempestPath} from './kaizer.js'
import {tempestDistance} from './kaizer-motion.js'
import {advanceTime} from './match-clock.js'
import {castOrigin,previewWait} from './skill-buffer.js'
import {dashLanding} from './nav.js'
import {steerBefore} from './ground-danger.js'
import {hammerLanding,hammerReach} from './wuyan.js'
import {commonSkills,flashLanding} from './common.js'
import {areaLanding,reach,shape as skillShape} from './aim.js'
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
    case 153:return strikeRoute(u,v)
    case 537:{
      const distance=skillShape(u.hero,i).reach
      return {...strikePath(castOrigin(u,i,g.time)??u,v,distance),distance}
    }
    case 166:
      if(!manual||chargeInRange(g,u))return
      return straight(skillShape(u.hero,i).reach)
    case 105:{
      const distance=skillShape(u.hero,i).reach
      const wait=u===g.player&&previewWait(g,i)
      if(!wait)return straight(distance)
      const origin=steerBefore(g,u,advanceTime(g.time,wait))
      return {origin,end:dashLanding(origin,v,distance),distance}
    }
    case 538:return straight(i===1?cloudReach(u,g.time):starburn.reach)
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
