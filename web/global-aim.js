import {previewWait} from './skill-buffer.js'
import {intercept,sunBox,rocketBox,rocketCenter,sunBlast,rocketBlast,cannonPush,cannonKnockback,recoilRange,rocketWindup} from './projectiles.js'
import {advanceTime} from './match-clock.js'
import {shotArrival,shotForecast} from './shot-forecast.js'
import {travel,flightRange} from './nav.js'
import {shape as skillShape} from './aim.js'
import {flashLine} from './flash-combo.js'
import {globalMotion,globalSweep,drawingGlobal} from './global-motion.js'

function globalRay(game){
  const {player:u,input}=game
  const rocket=u.hero.id===112
  if(!u.hp||!rocket&&u.hero.id!==169||input.cancel||input.castError)return
  const lead=game.settings.leadAim&&!game.botPlayer&&!game.replay&&game.winner==null
  const draw=lead&&drawingGlobal(game,u)
  const blink=draw&&flashLine(game)
  if(draw&&input.preview&&!blink)return
  const origin=blink?.origin||u
  const shape=draw?skillShape(u.hero,rocket?1:2):input.shape
  const v=blink?.v||(draw?{x:draw.dx,y:draw.dy}:input.preview)
  if(!v||shape?.kind!=='line'||shape.reach<100)return
  const length=Math.hypot(v.x,v.y)
  if(!length)return
  const dx=v.x/length,dy=v.y/length
  return {dx,dy,rocket,shape,lead,origin,blink,draw,range:flightRange(origin,dx,dy,shape.reach)}
}

// Compute one ray for the minimap, world guide and inset. The visible
// path ends at the first known contact or at the edge of playable terrain.
export function globalGuide(game,hidden){
  const ray=globalRay(game)
  if(!ray)return
  ray.hit=globalImpact(game,hidden,ray)
  ray.distance=ray.hit?.distance??ray.range
  const hit=ray.hit
  if(ray.recall&&!game.replay&&game.winner==null){
    const {at}=ray.recall
    ray.recall.forecast={at,delay:at-game.time,recalling:true}
  }
  if(hit&&!game.replay&&game.winner==null){
    hit.forecast=shotForecast(game,game.player,hit.target,hit.distance,hit.at,false,hit.prior)
    if(hit.victims)for(const {target,prior} of hit.victims){
      if(target===hit.target)continue
      hit.splash??=new Map()
      hit.splash.set(target,shotForecast(game,game.player,target,hit.distance,hit.at,true,prior))
    }
  }
  return ray
}

// Predict from visible positions only. Flight still tests every hero each tick.
export function globalImpact(game,hidden,ray=globalRay(game)){
  if(!ray)return
  const {dx,dy,rocket,range}=ray,u=game.player
  // Immunity can expire after the nose arrives and before the back
  // of the projectile passes. Resolve those ticks even with lead off,
  // holding walkers still and following committed Nimbus rides.
  const timed=!ray.lead&&game.heroes.some(e=>
    e.team!==u.team&&e.hp&&!hidden.has(e)&&(e.invulnerable>game.time||e.recall))
  const marked=game.bombs?.some(b=>b.u.team===u.team&&!b.u.retired)
  if(ray.lead||timed||marked){
    const plan=globalMotion(game,u,rocket,e=>hidden.has(e),ray.draw)
    const hit=globalSweep(plan,ray.origin,dx,dy,range,!ray.lead,ray)
    if(!ray.lead)return hit
    ray.trails=[]
    for(const path of plan.paths){
      const e=path.target
      if(!path.dir&&!e.nimbus)continue
      const p=hit?.victims.find(b=>b.target===e)
      if(p)ray.trails.push({target:e,p,inside:true})
      else{
        // Mark a runner leaving the current line at the time the shot
        // would reach them, but never draw through an earlier blocker.
        const x=e.x-ray.origin.x,y=e.y-ray.origin.y,d=x*dx+y*dy
        if(d<0||Math.abs(x*dy-y*dx)>plan.shape.radius||d>(hit?.distance??range)+plan.shape.front)continue
        const i=plan.steps.findIndex(step=>step.hi>=d)
        if(i>=0&&(!e.nimbus||plan.steps[i].time<=path.recall))ray.trails.push({target:e,p:path.points[i],inside:false})
      }
    }
    return hit
  }
  const candidates=[]
  const start=advanceTime(game.time,previewWait(game,rocket?1:2))
  const launch=rocket?advanceTime(start,rocketWindup):start
  for(const e of game.heroes){
    if(e.team===u.team||!e.hp||hidden.has(e))continue
    // Shark Cannon knocks nearby heroes back before launching. Preview on
    // a copy so aiming cannot move units or consume Wukong's shroud.
    if(rocket&&Math.hypot(e.x-u.x,e.y-u.y)<=recoilRange&&!(e.untargetableUntil>launch)&&cannonPush({time:launch},u,dx,dy,e)){
      if(e.shroud>launch)continue
      const point={x:e.x,y:e.y,hp:e.hp,team:e.team,target:e}
      travel(point,{x:dx,y:dy},cannonKnockback)
      candidates.push(point)
    }else candidates.push(e)
  }
  const hit=intercept(game,{u,x:u.x,y:u.y,dx,dy},range,rocket?rocketBox:sunBox,candidates)
  if(!hit)return
  const {first,distance}=hit
  const center=rocket?rocketCenter(u,dx,dy,distance):{x:first.x,y:first.y}
  return {target:first.hero?first:first.target,center,distance,radius:rocket?rocketBlast:sunBlast,
    at:shotArrival(start,rocket,distance)}
}

// Keep the camera on the shot line so a sidestep is visible. While leading
// a moving target, allow a short miss on either side of that line.
export function aimWindow(game,hidden,hit,onScreen,ray=globalRay(game)){
  if(!ray||game.settings.aimInset===false||game.winner!=null)return
  const {dx,dy,range}=ray,u=ray.origin
  const along=e=>(e.x-u.x)*dx+(e.y-u.y)*dy
  let target=hit?.target
  if(target){
    if(hidden.has(target)||!target.hp||onScreen(target))return
  }else{
    let best=5
    for(const e of game.heroes){
      if(e.team===game.player.team||!e.hp||hidden.has(e)||e.invulnerable>game.time||onScreen(e))continue
      const d=along(e)
      if(d<=0||d>range)continue
      const miss=Math.abs((e.x-u.x)*dy-(e.y-u.y)*dx)
      if(miss<best){target=e;best=miss}
    }
  }
  if(!target)return
  const d=along(hit?.center||target)
  return {x:u.x+dx*d,y:u.y+dy*d,dx,dy,d,target,width:ray.shape.width,trails:ray.trails}
}
