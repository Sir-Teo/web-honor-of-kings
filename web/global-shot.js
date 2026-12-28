import {drawInterrupted} from './control.js'
import {finishDraw} from './movement.js'
import {advanceTime} from './match-clock.js'
import {fieldLift} from './attack-motion.js'

// Freeze the bearing at cast time but let displacement move the launcher.
// Only a released projectile can reach the map, observers or collision.
export function prepareShot(g,shot,delay,hold=delay){
  const {u}=shot,release=advanceTime(g.time,delay)
  u.shotReady=hold===delay?release:advanceTime(g.time,hold)
  return {...shot,travel:0,release,sourceLife:u.life,drawing:true}
}

// Called only while drawing. Keep an interrupted shot distinct from one
// released on the tick boundary, which can hit at zero travel.
export function releaseShot(g,shot,dt){
  const {u}=shot
  if(!u.hp||u.life!==shot.sourceLife)return null
  if(drawInterrupted(u,g.time)){
    u.shotReady=u.busy=0
    u.castMotion=null
    return null
  }
  if(g.time+1e-8<shot.release)return 0
  shot.drawing=false
  finishDraw(u,g.time)
  shot.x=u.x
  shot.y=u.y
  return g.time-shot.release<1e-8?0:Math.min(dt,g.time-shot.release)
}

// Model-space offset converges on the aim line without changing the
// projectile's collision radius, distance or minimap bearing.
export function launchPoint(shot,[,,forward,side,height],level,travel=shot.travel??4){
  const {x,y,dx,dy}=shot
  const k=Math.max(0,1-travel/4)
  return {x:x+k*(dx*forward+dy*side),y:y+k*(dy*forward-dx*side),
    height:level+k*(height+fieldLift-level)}
}
